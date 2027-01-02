// Verified stream URLs are supplied by the caller, never guessed or fetched into a buffer.
// A single candidate owns playback. Timeout/error/ended advances once to the
// next candidate, then the original local fallback. Stale callbacks cannot restart.
const clamp = value => Math.max(0, Math.min(1, value));
export function createPartyStreamMusic(windowRef, { tracks = [], fallback, timeoutMs = 8000, rotationKey = null,
  schedule = windowRef?.setTimeout?.bind(windowRef) ?? setTimeout,
  unschedule = windowRef?.clearTimeout?.bind(windowRef) ?? clearTimeout } = {}) {
  let volume = .2, duckGain = 1, generation = 0, cursor = 0, attempted = 0, resumeIndex = 0, resumeOffset = 0, nextIndex = 0, active = null, timer = null, duckTimer = null;
  let running = false, disposed = false, fallbackActive = false, settle = null, pending = null;
  const candidates = tracks.filter(track => typeof track?.url === "string" && /^https:\/\//.test(track.url));
  if(rotationKey&&candidates.length){try{const saved=Number(windowRef?.localStorage?.getItem(rotationKey));if(Number.isInteger(saved)&&saved>=0&&saved<candidates.length)nextIndex=saved;}catch { /* optional storage */ }}
  function newSession(){stop();resumeOffset=0;resumeIndex=nextIndex;nextIndex=candidates.length?(nextIndex+1)%candidates.length:0;if(rotationKey)try{windowRef?.localStorage?.setItem(rotationKey,String(nextIndex));}catch { /* optional storage */ }}
  function clearTimer(){if(timer!==null){unschedule(timer);timer=null;}}
  function clearDuck(){if(duckTimer!==null){unschedule(duckTimer);duckTimer=null;}duckGain=1;}
  function resolve(value){const done=settle;settle=null;pending=null;done?.(value);}
  function release(){clearTimer();const previous=active;active=null;if(!previous)return;
    for(const [event,callback] of previous.listeners) previous.audio.removeEventListener(event,callback);
    try{previous.audio.pause();previous.audio.removeAttribute("src");previous.audio.load?.();}catch { /* optional media teardown */ }
  }
  function refresh(){if(active){const gain=Number.isFinite(active.track.gain)?clamp(active.track.gain):1;active.audio.volume=clamp(volume*gain*duckGain);}if(fallbackActive)fallback?.setVolume?.(volume*duckGain);}
  function stop(){if(active&&Number.isFinite(active.audio.currentTime)){resumeOffset=active.audio.currentTime;}generation++;running=false;release();clearDuck();if(fallbackActive){fallbackActive=false;fallback?.stop?.();}resolve(false);}
  function tryFallback(token){if(token!==generation||!running||disposed){return;}resumeIndex=-1;fallbackActive=true;refresh();let result;
    try{result=fallback?.start?.();}catch{result=false;}
    Promise.resolve(result).then(value=>{if(token===generation&&running){if(!value){fallbackActive=false;}resolve(Boolean(value));}},()=>{if(token===generation&&running){fallbackActive=false;resolve(false);}});
  }
  function advance(token){if(token!==generation||!running||disposed){return;}release();
    if(attempted>=candidates.length||resumeIndex===-1){tryFallback(token);return;}
    const selected=cursor;cursor=(cursor+1)%candidates.length;attempted++;const track=candidates[selected];resumeIndex=selected;
    if(!track||typeof windowRef?.Audio!=="function"){tryFallback(token);return;}
    let audio;try{audio=new windowRef.Audio();}catch{advance(token);return;}
    const entry={audio,track,listeners:[],failed:false,pauseRetries:0,resumePending:false};active=entry;
    const valid=()=>token===generation&&running&&active===entry&&!disposed;
    const fail=()=>{if(!valid()||entry.failed){return;}entry.failed=true;resumeOffset=0;advance(token);};
    function listen(event,handler){audio.addEventListener(event,handler);entry.listeners.push([event,handler]);}
    function arm(ms=timeoutMs){if(!valid()){return;}clearTimer();timer=schedule(fail,entry.resumePending?Math.min(ms,1000):ms);}
    function playing(){if(!valid()){return;}entry.resumePending=false;clearTimer();resolve(true);}
    // Native media may pause without a JS pause() call (e.g. transient browser audio focus).
    // The controller owns playback; explicit stop/release removes these listeners first.
    function recoverPause(){if(!valid()||!audio.paused||audio.ended||entry.resumePending)return;
      if(entry.pauseRetries>=2){fail();return;}entry.pauseRetries++;entry.resumePending=true;
      arm(Math.min(timeoutMs,1000));
      try{Promise.resolve(audio.play()).then(()=>{if(!valid()){return;}if(audio.paused)fail();else playing();},fail);}catch{fail();}
    }
    listen("loadedmetadata",()=>{if(valid()&&resumeOffset>0&&Number.isFinite(audio.duration)&&audio.duration>0)try{audio.currentTime=resumeOffset%audio.duration;}catch { /* nonseekable stream */ }});listen("error",fail);listen("ended",fail);function waiting(){if(entry.resumePending&&timer!==null){return;}arm();}
    listen("waiting",waiting);listen("stalled",waiting);listen("playing",playing);listen("pause",recoverPause);listen("timeupdate",()=>{if(valid()&&!audio.paused&&!entry.resumePending)clearTimer();});
    try{audio.preload="none";audio.loop=true;refresh();audio.src=track.url;arm();
      Promise.resolve(audio.play()).then(()=>{if(valid())playing();},fail);
    }catch{fail();}
  }
  function start(){if(disposed){return Promise.resolve(false);}if(running)return pending??Promise.resolve(Boolean(active||fallbackActive));
    running=true;cursor=Math.max(0,resumeIndex);attempted=0;const token=++generation;const attempt=new Promise(done=>{settle=done;});pending=attempt;advance(token);return attempt;}
  function setVolume(value){if(Number.isFinite(value)){volume=clamp(value);}refresh();}
  function duck(seconds=.8){if(!running){return;}clearDuck();duckGain=.42;refresh();duckTimer=schedule(()=>{duckTimer=null;duckGain=1;refresh();},Math.max(0,seconds*1000));}
  return {start,stop,newSession,setVolume,duck,hasStreams:candidates.length>0,dispose(){stop();disposed=true;}};
}
