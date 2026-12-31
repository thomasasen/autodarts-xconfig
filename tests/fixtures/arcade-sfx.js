import {createHash} from "node:crypto";
import {ARCADE_SFX_IDS} from "../../src/shared/party-games/arcade-local-sfx.js";

// Original deterministic non-musical noise bursts solely for contract tests.
export function arcadeSfxFixture(){
 const cues={};let i=0;
 for(const [key,sourceId] of Object.entries(ARCADE_SFX_IDS)){
  const durationMs=101+17*i++,rate=8000,n=durationMs*8,b=Buffer.alloc(44+n*2);
  b.write("RIFF",0);b.writeUInt32LE(b.length-8,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(n*2,40);
  let random=sourceId|0;for(let j=0;j<n;j++){random^=random<<13;random^=random>>>17;random^=random<<5;b.writeInt16LE(Math.round((random/2147483648)*9000*(1-j/n)*Math.min(1,j/30)),44+j*2);}
  cues[key]={mime:"audio/wav",base64:b.toString("base64"),bytes:b.length,durationMs,sourceId,creator:"Original test fixture, not provider audio"};
 }
 const value={schema:"xc-arcade-sfx",version:"1",cues};return fixtureText(JSON.stringify(value),value);
}
export function fixtureText(text,value){return {text,value,file:{size:Buffer.byteLength(text),text:async()=>text},descriptor:{bytes:Buffer.byteLength(text),sha256:createHash("sha256").update(text).digest("hex")}};}
