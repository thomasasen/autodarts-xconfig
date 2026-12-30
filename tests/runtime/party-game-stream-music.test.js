import test from "node:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { createPartyStreamMusic } from "../../src/shared/party-games/stream-music.js";
import { PARTY_MUSIC_STREAMS, PARTY_SOUND_ASSETS } from "../../src/shared/party-games/licensed-audio.js";

function fixture(){const made=[],timers=new Map(),fallback=[];let serial=0;
  class Audio extends EventTarget{constructor(){super();made.push(this);this.paused=true;this.volume=1;this.src="";this.currentTime=0;this.duration=60;}
    play(){this.playCount=(this.playCount??0)+1;this.paused=false;return new Promise((resolve,reject)=>{this.playResolve=resolve;this.playReject=reject;});}
    pause(){this.paused=true;}removeAttribute(){this.src="";}load(){}fire(event){this.dispatchEvent(new Event(event));}}
  const stream=createPartyStreamMusic({Audio},{tracks:[{url:"https://fixture.invalid/a",gain:.5},{url:"https://fixture.invalid/b",gain:.25}],timeoutMs:100,schedule(fn){const id=++serial;timers.set(id,fn);return id;},unschedule(id){timers.delete(id);},fallback:{start(){fallback.push("start");return true;},stop(){fallback.push("stop");},setVolume(v){fallback.push(v);}}});
  return {stream,made,timers,fallback,expire(){const id=[...timers.keys()].at(-1),fn=timers.get(id);assert.ok(fn);timers.delete(id);fn();}};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test("stream failures advance once, measured gain and live mute/duck survive replacement, fallback stops",async()=>{
  const f=fixture();f.stream.setVolume(.2);const pending=f.stream.start();assert.equal(f.made.length,1);assert.equal(f.made[0].volume,.1);assert.equal(f.made[0].loop,true);assert.equal(f.stream.start(),pending);
  f.made[0].fire("error");assert.equal(f.made.length,2);assert.equal(f.made[0].paused,true);assert.equal(f.made[0].src,"");assert.equal(f.made[1].volume,.05);
  f.made[0].playReject(Error("stale"));await flush();assert.equal(f.made.length,2);f.made[1].playResolve();assert.equal(await pending,true);
  f.stream.duck(1);assert.equal(f.made[1].volume,.021);f.stream.setVolume(.4);assert.equal(f.made[1].volume,.042);f.expire();assert.equal(f.made[1].volume,.1);
  f.made[1].fire("waiting");f.expire();await flush();assert.deepEqual(f.fallback,[.4,"start"]);assert.equal(f.made[1].paused,true);f.stream.stop();assert.equal(f.fallback.at(-1),"stop");assert.equal(f.timers.size,0);
});
test("startup timeout or rejected play is bounded; stop and dispose ignore delayed media callbacks",async()=>{
  const f=fixture();const p=f.stream.start();f.expire();assert.equal(f.made.length,2);f.made[1].playReject(Error("network"));assert.equal(await p,true);assert.equal(f.fallback.includes("start"),true);f.stream.stop();
  f.stream.newSession();const p2=f.stream.start();assert.equal(f.made.length,3);f.stream.stop();assert.equal(await p2,false);f.made[2].playResolve();f.made[2].fire("error");await flush();assert.equal(f.made.length,3);f.stream.dispose();assert.equal(await f.stream.start(),false);
});
test("permanent verified music includes calibrated gains, embedded cues are nonempty Ogg",()=>{
  assert.deepEqual(Object.keys(PARTY_MUSIC_STREAMS).map(key=>PARTY_MUSIC_STREAMS[key].length),[6,11,12]);
  for(const tracks of Object.values(PARTY_MUSIC_STREAMS))for(const track of tracks){assert.match(track.url,/^https:\/\/(?:static\.3dvalley\.com\/|github\.com\/thomasasen\/autodarts-xconfig\/releases\/download\/v3\.12\.2\/)/);assert.match(track.source,/^https:\/\//);if(track.url.includes('/releases/download/')){assert.equal(track.gain,1);assert.ok(Math.abs(track.lufs+18)<=.6);}else{assert.ok(Math.abs(track.gain-10**((-18-track.lufs)/20))<.002);}}
  assert.equal(Object.values(PARTY_SOUND_ASSETS).flatMap(Object.values).length,16);
  for(const encoded of Object.values(PARTY_SOUND_ASSETS).flatMap(Object.values))assert.equal(Buffer.from(encoded,"base64").subarray(0,4).toString(),"OggS");
});

test("distinct matches rotate initial streams; pause retains selected track and offset; failure wraps once",async()=>{
 const f=fixture();f.stream.newSession();let promise=f.stream.start();assert.equal(f.made[0].src,"https://fixture.invalid/a");f.made[0].playResolve();await promise;f.made[0].currentTime=14;f.stream.stop();promise=f.stream.start();assert.equal(f.made[1].src,"https://fixture.invalid/a");f.made[1].fire("loadedmetadata");assert.equal(f.made[1].currentTime,14);f.made[1].playResolve();await promise;
 f.stream.newSession();promise=f.stream.start();assert.equal(f.made[2].src,"https://fixture.invalid/b");f.made[2].fire("error");assert.equal(f.made[3].src,"https://fixture.invalid/a");f.made[3].fire("error");assert.equal(await promise,true);assert.equal(f.fallback.at(-1),"start");f.stream.stop();f.stream.newSession();promise=f.stream.start();assert.equal(f.made[4].src,"https://fixture.invalid/a");f.stream.stop();assert.equal(await promise,false);
});
test("release audio manifest pins all supplied normalized music and the embedded licensed victory",()=>{const manifest=JSON.parse(readFileSync(new URL("../../docs/party-games/audio-release-v3.12.2.json",import.meta.url),"utf8"));assert.equal(manifest.version,"3.12.2");assert.equal(manifest.media.length,21);const music=manifest.media.filter(entry=>entry.game!=="sfx");assert.equal(music.length,20);assert.equal(new Set(music.map(entry=>entry.url)).size,20);for(const entry of music){const track=PARTY_MUSIC_STREAMS[entry.game].find(track=>track.url===entry.url);assert.ok(track,entry.asset);assert.equal(track.source,entry.source);assert.equal(track.lufs,entry.lufs_i);assert.ok(Math.abs(entry.lufs_i+18)<=.6&&entry.true_peak_dbtp<=-1&&entry.boundary_sample_jump<=.025);assert.match(entry.sha256,/^[a-f0-9]{64}$/);assert.match(entry.source_sha256,/^[a-f0-9]{64}$/);assert.ok(entry.duration_s>10&&entry.bytes>1000&&entry.author&&entry.license_url);}const victory=manifest.media.at(-1);assert.equal(victory.game,"sfx");assert.equal(victory.sha256,createHash("sha256").update(Buffer.from(PARTY_SOUND_ASSETS.cannon.victory,"base64")).digest("hex"));});

test("unexpected native pause resumes at the same position, bounded retries advance, explicit stop never restarts",async()=>{
 const f=fixture();const p=f.stream.start();const a=f.made[0];a.playResolve();await p;a.currentTime=5.75;
 for(let retry=0;retry<2;retry++){a.paused=true;a.fire("pause");assert.equal(a.paused,false);assert.equal(a.currentTime,5.75);assert.equal(a.playCount,retry+2);a.playResolve();await flush();assert.equal(f.made.length,1);}
 a.paused=true;a.fire("pause");assert.equal(f.made.length,2);const b=f.made[1];b.playResolve();await flush();b.paused=true;b.fire("pause");b.playReject(Error("focus lost"));await flush();assert.equal(f.fallback.at(-1),"start");
 const count=f.made.length;f.stream.stop();a.fire("pause");b.fire("pause");await flush();assert.equal(f.made.length,count);assert.equal(f.timers.size,0);f.stream.dispose();
});
test("unexpected pause resume timeout and delayed completion cannot revive replaced media",async()=>{
 const f=fixture();const p=f.stream.start();const a=f.made[0];a.playResolve();await p;a.paused=true;a.fire("pause");const late=a.playResolve;f.expire();assert.equal(f.made.length,2);late();await flush();assert.equal(a.paused,true);assert.equal(a.src,"");f.stream.stop();assert.equal(f.timers.size,0);f.stream.dispose();
});
test("repeated waiting/stalled cannot extend an unexpected-pause recovery deadline",async()=>{
 const f=fixture();const p=f.stream.start();const a=f.made[0];a.playResolve();await p;a.paused=true;a.fire("pause");
 const deadline=[...f.timers.keys()];assert.equal(deadline.length,1);
 for(let i=0;i<5;i++){a.fire("waiting");a.fire("stalled");assert.deepEqual([...f.timers.keys()],deadline);}
 f.expire();assert.equal(f.made.length,2);const b=f.made[1];b.playReject(Error("no stream"));await flush();assert.equal(f.fallback.at(-1),"start");f.stream.stop();assert.equal(f.timers.size,0);f.stream.dispose();
});