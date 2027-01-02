import { createPartyStreamMusic } from "../../shared/party-games/stream-music.js";
import { PARTY_MUSIC_STREAMS } from "../../shared/party-games/licensed-audio.js";
import { VAULT_CRACKER_MUSIC_OGG } from "./music-asset.js";

// The approved original Ogg asset is bundled locally. It is decoded once per
// audio context and looped as one buffer – no runtime requests, reconstruction,
// procedural replacement, or playback before an explicit user interaction.
const STORAGE_KEY = "autodarts-xconfig.vault-cracker.music";
const DEFAULT = { enabled: true, volume: 0.22 };
const FADE_IN = 0.16;
const FADE_OUT = 0.2;
const clamp = (n) => Math.max(0, Math.min(1, n));

function exactAssetBytes(encoded) {
  if (encoded instanceof ArrayBuffer) return encoded.slice(0);
  if (encoded instanceof Uint8Array) return Uint8Array.from(encoded).buffer;
  if (typeof encoded !== "string") throw new TypeError("Vault Cracker music requires a bundled audio asset");
  const base64 = encoded.startsWith("data:audio/ogg;base64,") ? encoded.slice("data:audio/ogg;base64,".length) : encoded;
  return Uint8Array.from(globalThis.atob(base64), (char) => char.codePointAt(0)).buffer;
}

function createLocalVaultMusic(windowRef, { encoded = VAULT_CRACKER_MUSIC_OGG, storageKey = STORAGE_KEY } = {}) {
  let prefs = { ...DEFAULT };
  try {
    const saved = JSON.parse(windowRef?.localStorage?.getItem(storageKey) || "null");
    if (typeof saved?.enabled === "boolean") prefs.enabled = saved.enabled;
    if (typeof saved?.volume === "number" && Number.isFinite(saved.volume)) prefs.volume = clamp(saved.volume);
  } catch { /* Optional local storage. */ }
  let playbackVolume = prefs.volume * 0.65;
  let context = null;
  let master = null;
  let buffer = null;
  let loading = null;
  let voice = null;
  let pending = null;
  let generation = 0;
  let offset = 0;
  let disposed = false;

  function releaseVoice(target, immediate) {
    if (!target || target.released) return;
    target.released = true;
    if (voice === target) voice = null;
    if (immediate) {
      try { target.source.stop(); } catch { /* Already ended or scheduled. */ }
    }
    try { target.source.disconnect(); } catch { /* Already released. */ }
    try { target.gain.disconnect(); } catch { /* Already released. */ }
  }

  function invalidatePending() {
    generation += 1;
    pending = null;
  }

  function fadeOut(keepOffset) {
    invalidatePending();
    if (keepOffset && voice && !voice.fading) {
      offset = (voice.offset + Math.max(0, context.currentTime - voice.startedAt)) % buffer.duration;
    } else if (!keepOffset) offset = 0;
    if (!voice || voice.fading) return;
    const target = voice;
    target.fading = true;
    const at = context.currentTime;
    try {
      const param = target.gain.gain;
      param.cancelScheduledValues(at);
      param.setValueAtTime(param.value, at);
      param.linearRampToValueAtTime(0, at + FADE_OUT);
      target.source.stop(at + FADE_OUT);
    } catch { releaseVoice(target, true); }
  }

  function pause() { fadeOut(true); }
  function stop() { fadeOut(false); }

  function update(next) {
    if (typeof next?.enabled === "boolean") prefs.enabled = next.enabled;
    if (typeof next?.volume === "number" && Number.isFinite(next.volume)) prefs.volume = clamp(next.volume);
    playbackVolume = prefs.volume * 0.65;
    if (master) master.gain.value = playbackVolume;
    if (!prefs.enabled) stop();
    try { windowRef?.localStorage?.setItem(storageKey, JSON.stringify(prefs)); } catch { /* Optional storage. */ }
    return { ...prefs };
  }

  function loadAsset() {
    if (buffer) return Promise.resolve(buffer);
    if (loading) return loading;
    const current = context;
    const attempt = Promise.resolve().then(() => current.decodeAudioData(exactAssetBytes(encoded))).then((decoded) => {
      if (!Number.isFinite(decoded?.duration) || decoded.duration <= 0) throw new RangeError("Invalid Vault Cracker music duration");
      if (!disposed && context === current) buffer = decoded;
      return decoded;
    });
    loading = attempt;
    // Clear on failure so a subsequent explicit user gesture may retry. A
    // stopped or disposed game never automatically retries or starts music.
    void attempt.then(() => { if (loading === attempt) loading = null; }, () => { if (loading === attempt) loading = null; });
    return attempt;
  }

  async function begin(epoch) {
    let target = null;
    try {
      if (!context) {
        const AudioContext = windowRef.AudioContext || windowRef.webkitAudioContext;
        if (typeof AudioContext !== "function") return false;
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = playbackVolume;
        master.connect(context.destination);
      }
      if (context.state !== "running") await context.resume();
      if (disposed || generation !== epoch || !prefs.enabled || context.state !== "running") return false;
      if (voice && !voice.fading) return true;
      const decoded = await loadAsset();
      if (disposed || generation !== epoch || !prefs.enabled || context.state !== "running") return false;
      // Cut any previous fading voice before starting the new one. There is
      // exactly one loop voice, including quick off/on or reset/start actions.
      releaseVoice(voice, true);
      const source = context.createBufferSource();
      const gain = context.createGain();
      const at = context.currentTime;
      const startOffset = offset % decoded.duration;
      target = { source, gain, startedAt: at, offset: startOffset, fading: false, released: false };
      voice = target;
      source.buffer = decoded;
      source.loop = true;
      source.loopStart = 0;
      source.loopEnd = decoded.duration;
      source.connect(gain);
      gain.connect(master);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(1, at + FADE_IN);
      source.onended = () => releaseVoice(target, false);
      source.start(at, startOffset);
      return true;
    } catch {
      releaseVoice(target, true);
      return false;
    }
  }

  // Caller uses only an explicit game-start/resume/enable user gesture. A
  // denied autoplay request is not retried or queued behind any game event.
  function start() {
    if (disposed || !windowRef || !prefs.enabled) return Promise.resolve(false);
    if (voice && !voice.fading && context?.state === "running") return Promise.resolve(true);
    if (pending) return pending;
    const epoch = ++generation;
    const attempt = begin(epoch);
    pending = attempt;
    void attempt.then(() => { if (pending === attempt) pending = null; });
    return attempt;
  }

  return { start, pause, stop, newSession:stop, update, setPlaybackVolume(value){playbackVolume=clamp(value);if(master)master.gain.value=playbackVolume;}, getPreferences: () => ({ ...prefs }), dispose() {
    disposed = true;
    invalidatePending();
    releaseVoice(voice, true);
    buffer = null;
    loading = null;
    try { context?.close()?.catch?.(() => {}); } catch { /* Already closed. */ }
  } };
}

// Native direct streams only; no fetch/decode of third-party music. The prior
// licensed original local loop remains available if every stream fails.
export function createVaultCrackerMusic(windowRef, { encoded = VAULT_CRACKER_MUSIC_OGG, tracks = PARTY_MUSIC_STREAMS.vault, storageKey = STORAGE_KEY, fallbackGain=.977 } = {}) {
  const local = createLocalVaultMusic(windowRef,{encoded,storageKey});
  if(!tracks.length||typeof windowRef?.Audio!=="function")return local;
  const stream=createPartyStreamMusic(windowRef,{tracks,rotationKey:storageKey+".rotation",fallback:{start:local.start,stop:local.stop,setVolume:value=>local.setPlaybackVolume(value*fallbackGain)}});
  function update(prefs){const result=local.update(prefs);stream.setVolume(result.volume*.65);if(!result.enabled){stream.stop();}return result;}
  stream.setVolume(local.getPreferences().volume*.65);
  return {start(){return local.getPreferences().enabled?stream.start():Promise.resolve(false);},pause:stream.stop,stop:stream.stop,newSession:stream.newSession,update,getPreferences:local.getPreferences,dispose(){stream.dispose();local.dispose();}};
}