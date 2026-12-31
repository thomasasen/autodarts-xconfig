import {arcadeSound} from "../../shared/party-games/arcade-local-sfx.js";
import { PARTY_SOUND_ASSETS } from "../../shared/party-games/licensed-audio.js";
import { SOUND_ASSETS } from "./sound-assets.js";
import { CASTLE_COLLAPSE_MS } from "./logic.js";

const STORAGE_KEY = "autodarts-xconfig.cannon-clash.audio";
const DEFAULT = { volume: 0.65, muted: false };
const MAX_VOICES = 4;
const clamp = (n) => Math.max(0, Math.min(1, n));

export function createCannonClashAudio(windowRef, { assets = {...SOUND_ASSETS,...PARTY_SOUND_ASSETS.cannon} } = {}) {
  let prefs = { ...DEFAULT };
  try {
    const saved = JSON.parse(windowRef?.localStorage?.getItem(STORAGE_KEY) || "null");
    if (typeof saved?.volume === "number" && Number.isFinite(saved.volume)) prefs.volume = clamp(saved.volume);
    if (typeof saved?.muted === "boolean") prefs.muted = saved.muted;
  } catch { /* Storage may be disabled. */ }
  let ctx = null;
  let master = null;
  let ready = false;
  let disposed = false;
  let loading = null;
  const buffers = new Map();
  const voices = new Set();

  function stop() {
    for (const voice of voices) {
      try { voice.stop(); } catch { /* Already ended. */ }
      try { voice.disconnect(); } catch { /* Already released. */ }
    }
    voices.clear();
  }

  function update(next) {
    if (typeof next.volume === "number" && Number.isFinite(next.volume)) prefs.volume = clamp(next.volume);
    if (typeof next.muted === "boolean") prefs.muted = next.muted;
    if (master) master.gain.value = prefs.muted ? 0 : prefs.volume * 0.7;
    if (prefs.muted) stop();
    try { windowRef?.localStorage?.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch { /* Optional persistence. */ }
    return { ...prefs };
  }

  // Construct/resume only during a genuine interaction; do not queue sounds
  // while loading or blocked (a delayed burst would be out of sync).
  async function unlock() {
    if (disposed || prefs.muted || !windowRef) return false;
    try {
      if (!ctx) {
        const AudioContext = windowRef.AudioContext || windowRef.webkitAudioContext;
        if (typeof AudioContext !== "function") return false;
        ctx = new AudioContext();
        master = ctx.createGain();
        master.gain.value = prefs.volume * 0.7;
        master.connect(ctx.destination);
      }
      const current = ctx;
      const resume = current.state !== "running" ? current.resume() : Promise.resolve();
      if (!loading) {
        loading = Promise.all(Object.entries(assets).map(async ([name, encoded]) => {
          const bytes = Uint8Array.from(globalThis.atob(encoded), (char) => char.codePointAt(0));
          const buffer = await current.decodeAudioData(bytes.buffer);
          if (!disposed) buffers.set(name, buffer);
        })).then(() => { ready = !disposed; }).catch(() => { loading = null; });
      }
      await Promise.all([resume, loading]);
      return ready && current.state === "running";
    } catch { return false; }
  }

  function play(name, { delay = 0, durationMs, gain = 1 } = {}) {
    const localKey={shot:"cannon-shot",medium:"cannon-impact",big:"cannon-impact",collapse:"cannon-collapse",splash:"cannon-water"}[name];
    const local=arcadeSound(windowRef,localKey),buffer=local??buffers.get(name);
    if (disposed || prefs.muted || !ready || ctx?.state !== "running" || !buffer) return;
    if (voices.size >= MAX_VOICES) {
      const oldest = voices.values().next().value;
      voices.delete(oldest);
      try { oldest.stop(); } catch { /* Already ended. */ }
      try { oldest.disconnect(); } catch { /* Already released. */ }
    }
    try {
      const voice = ctx.createBufferSource();
      voice.buffer = buffer;
      const volume = ctx.createGain();
      volume.gain.value = gain*(local&&name==="medium"?.62:1);
      voice.connect(volume);
      volume.connect(master);
      if (durationMs > 0) voice.playbackRate.value = voice.buffer.duration / (durationMs / 1000);
      voices.add(voice);
      voice.onended = () => {
        voices.delete(voice);
        voice.disconnect();
        volume.disconnect();
      };
      voice.start(ctx.currentTime + delay);
    } catch { /* Audio availability never affects the game. */ }
  }

  function handle(event) {
    switch (event.type) {
      case "cancel": stop(); break;
      case "shot":
        play("shot");
        play("flight", { durationMs: event.durationMs });
        break;
      case "victory":
        if (!event.reducedMotion) play("collapse", { gain: 0.75 });
        play("victory", { delay: event.reducedMotion ? 0.15 : CASTLE_COLLAPSE_MS / 1000 });
        break;
      case "impact": {
        if (event.reducedMotion) stop();
        let impact = "small";
        if (event.score >= 40) impact = "big";
        else if (event.score >= 20) impact = "medium";
        play(impact);
        if (event.fire) play("fire", { gain: 0.65 });
        if (event.won) {
          if (!event.reducedMotion) play("collapse", { gain: 0.75 });
          play("victory", { delay: event.reducedMotion ? 0.15 : CASTLE_COLLAPSE_MS / 1000 });
        }
        break;
      }
      case "miss":
        if (event.reducedMotion) stop();
        play("splash");
        break;
      case "turn": play("turn"); break;
      default: break;
    }
  }

  return {
    unlock, handle, stop, update,
    getPreferences: () => ({ ...prefs }),
    dispose() {
      disposed = true;
      stop();
      buffers.clear();
      try { ctx?.close()?.catch?.(() => {}); } catch { /* Already closed. */ }
    },
  };
}
