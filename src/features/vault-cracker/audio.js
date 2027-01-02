import {arcadeSound} from "../../shared/party-games/arcade-local-sfx.js";
import { PARTY_SOUND_ASSETS } from "../../shared/party-games/licensed-audio.js";
// Original, synthesized interface sound effects. No music, recordings, or
// downloaded assets: the vault's clicks, latch, alarm and metal-door cues are
// generated once per audio context and played only for semantic game events.
const STORAGE_KEY = "autodarts-xconfig.vault-cracker.audio";
const DEFAULT = { volume: 0.6, muted: false };
const clamp = (value) => Math.max(0, Math.min(1, value));
const TAU = Math.PI * 2;

// A deterministic noise source keeps each generated cue consistent without
// consuming gameplay RNG or introducing dependency on any external asset.
function noiseSource() {
  let seed = 0x8629c21d;
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 0x80000000 - 1;
  };
}

function pulse(t, at, duration, attack, frequency, decay, shape = "tone") {
  const age = t - at;
  if (age < 0 || age >= duration) return 0;
  const envelope = Math.min(1, age / attack) * Math.pow(1 - age / duration, decay);
  const wave = Math.sin(TAU * frequency * age);
  return envelope * (shape === "metal" ? wave * 0.75 + Math.sin(TAU * frequency * 2.71 * age) * 0.25 : wave);
}

function scrape(t, at, duration, random, frequency = 115) {
  const age = t - at;
  if (age < 0 || age >= duration) return 0;
  const envelope = Math.min(1, age / 0.008) * Math.pow(1 - age / duration, 1.7);
  return envelope * (random() * 0.55 + Math.sin(TAU * (frequency * age - 35 * age * age)) * 0.45);
}

const CUES = {
  dart: [0.09, (t, noise) => pulse(t, 0, 0.075, 0.003, 980, 4, "metal") * 0.25 + scrape(t, 0, 0.045, noise) * 0.18],
  miss: [0.15, (t, noise) => scrape(t, 0, 0.13, noise, 160) * 0.42],
  // Physically received after bust/end; quiet neutral confirmation, no score reward.
  tracked: [0.065, (t, noise) => pulse(t, 0, 0.055, 0.002, 390, 4) * 0.17 + scrape(t, 0, 0.035, noise, 130) * 0.07],
  code: [0.28, (t, noise) => pulse(t, 0, 0.08, 0.002, 520, 3, "metal") * 0.3 +
    pulse(t, 0.065, 0.1, 0.003, 1040, 2, "metal") * 0.42 + scrape(t, 0.14, 0.11, noise, 190) * 0.26],
  bust: [0.32, (t, noise) => scrape(t, 0, 0.27, noise, 95) * 0.36 +
    pulse(t, 0, 0.24, 0.008, 135, 2, "metal") * 0.46],
  turn: [0.13, (t) => pulse(t, 0, 0.11, 0.008, 690, 3) * 0.25],
  warningTick: [0.09, (t) => pulse(t, 0, 0.075, 0.005, 810, 2) * 0.3],
  warning: [0.1, (t) => pulse(t, 0, 0.085, 0.005, 790, 2) * 0.34],
  urgent: [0.15, (t) => pulse(t, 0, 0.06, 0.004, 1130, 2) * 0.37 + pulse(t, 0.075, 0.06, 0.004, 1130, 2) * 0.32],
  vault: [0.75, (t, noise) => scrape(t, 0, 0.58, noise, 82) * 0.38 +
    pulse(t, 0.18, 0.25, 0.008, 155, 2, "metal") * 0.32 + pulse(t, 0.47, 0.25, 0.01, 850, 2, "metal") * 0.4],
  victory: [0.95, (t, noise) => scrape(t, 0, 0.68, noise, 100) * 0.44 +
    pulse(t, 0.1, 0.22, 0.006, 210, 2, "metal") * 0.3 + pulse(t, 0.6, 0.32, 0.008, 980, 2, "metal") * 0.4],
  timeout: [0.53, (t) => pulse(t, 0, 0.18, 0.008, 270, 2, "metal") * 0.38 +
    pulse(t, 0.2, 0.3, 0.008, 180, 2, "metal") * 0.45],
};

function makeBuffer(context, [duration, sample]) {
  const sampleRate = Number.isFinite(context.sampleRate) ? context.sampleRate : 22050;
  const buffer = context.createBuffer(1, Math.ceil(duration * sampleRate), sampleRate);
  const samples = buffer.getChannelData(0);
  const random = noiseSource();
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = Math.max(-1, Math.min(1, sample(index / sampleRate, random)));
  }
  return buffer;
}

export function renderVaultCrackerCueBuffers(context) {
  return new Map(Object.entries(CUES).map(([name, cue]) => [name, makeBuffer(context, cue)]));
}

export function createVaultCrackerAudio(windowRef, { assets=PARTY_SOUND_ASSETS.vault } = {}) {
  let prefs = { ...DEFAULT };
  try {
    const saved = JSON.parse(windowRef?.localStorage?.getItem(STORAGE_KEY) || "null");
    if (typeof saved?.volume === "number" && Number.isFinite(saved.volume)) prefs.volume = clamp(saved.volume);
    if (typeof saved?.muted === "boolean") prefs.muted = saved.muted;
  } catch { /* Optional local preference persistence. */ }
  let context = null;
  let master = null;
  let disposed = false;
  let lastSequence = -1, loading = null, cueEpoch = 0;
  const imported = new Set();
  const buffers = new Map();
  const voices = new Map();
  const countdowns = new Map();

  function release(voice, stopVoice) {
    const gain = voices.get(voice);
    if (!gain) return;
    voices.delete(voice);
    if (stopVoice) {
      try { voice.stop(); } catch { /* Already ended. */ }
    }
    try { voice.disconnect(); } catch { /* Already released. */ }
    try { gain.disconnect(); } catch { /* Already released. */ }
  }

  function stop() { cueEpoch++;
    for (const voice of voices.keys()) release(voice, true);
  }

  function update(next) {
    if (typeof next?.volume === "number" && Number.isFinite(next.volume)) prefs.volume = clamp(next.volume);
    if (typeof next?.muted === "boolean") prefs.muted = next.muted;
    if (master) master.gain.value = prefs.muted ? 0 : prefs.volume * 0.65;
    if (prefs.muted || prefs.volume === 0) stop();
    try { windowRef?.localStorage?.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch { /* Optional storage. */ }
    return { ...prefs };
  }

  // Caller invokes this only in a real user gesture. Never queue cues while
  // unavailable or suspended, because replay would be misleading.
  async function unlock() {
    if (disposed || prefs.muted || !windowRef) return false;
    try {
      if (!context) {
        const AudioContext = windowRef.AudioContext || windowRef.webkitAudioContext;
        if (typeof AudioContext !== "function") return false;
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = prefs.volume * 0.65;
        master.connect(context.destination);
      }
      if (context.state !== "running") await context.resume();
      if (disposed || context.state !== "running") return false;
      if (!buffers.size) {
        const generated = renderVaultCrackerCueBuffers(context);
        generated.forEach((buffer, name) => buffers.set(name, buffer));
        if(typeof context.decodeAudioData==="function")loading=Promise.all(Object.entries(assets).map(async([name,encoded])=>{try{const bytes=Uint8Array.from(globalThis.atob(encoded),c=>c.codePointAt(0)).buffer;const decoded=await context.decodeAudioData(bytes);if(!disposed){buffers.set(name,decoded);imported.add(name);}}catch { /* original fallback */ }}));
      }
      if(loading)await loading;
      return !disposed&&!prefs.muted;
    } catch { return false; }
  }

  function play(name) {
    const cueBuffer=key=>arcadeSound(windowRef,({bust:"vault-bust",vault:"vault-door"})[key])??buffers.get(key);
    const names=(Array.isArray(name)?name:[name]).filter(key=>cueBuffer(key));
    if (disposed || prefs.muted || prefs.volume === 0 || context?.state !== "running" || !names.length) return;
    // New semantic cues supersede any old voice. Never stack or delay darts.
    stop();
    let source;
    try {
      let at = context.currentTime;
      for(const key of names){source=context.createBufferSource();source.buffer=cueBuffer(key);const gain=context.createGain();voices.set(source,gain);source.connect(gain);gain.connect(master);const current=source;source.onended=()=>release(current,false);source.start(at);at+=source.buffer.duration+.12;}
    } catch {
      if (source) release(source, true);
      // Sound failure never changes the game state.
    }
  }

  // Each reducer dispatch is one semantic transition. Its score event can be
  // followed immediately by a code opening, bust or terminal event; choose
  // only the most specific sound rather than layering misleading clicks.
  function handle(eventOrEvents) {
    if (disposed) return;
    const events = Array.isArray(eventOrEvents) ? eventOrEvents : [eventOrEvents];
    let cue = null;
    let priority = -1, started = false, cracked = false;
    const choose = (name, rank) => {
      if (rank >= priority) { cue = name; priority = rank; }
    };
    const cancelCue = () => { cue = null; priority = -1; stop(); };
    for (const event of events) {
      if (!event) continue;
      if (Number.isSafeInteger(event.sequence)) {
        if (event.sequence <= lastSequence) continue;
        lastSequence = event.sequence;
      }
      switch (event.type) {
        case "gameStarted": countdowns.clear(); cancelCue(); started=true; break;
        case "gameReset": countdowns.clear(); cancelCue(); break;
        case "dartScored": choose(event.score === 0 ? "miss" : "dart", 1); break;
        case "dartTracked": choose("tracked", 1); break;
        case "codeOpened": choose("code", 3); break;
        case "visitEnded": if (event.reason === "bust") choose("bust", 3); break;
        case "turnChanged": choose("turn", 0); break;
        case "vaultCracked": cracked=true;choose("vault", 4); break;
        case "vaultTimedOut": choose("timeout", 4); break;
        case "gameFinished": choose(event.result?.winnerIds?.length || ["cracked", "fastestCrack", "clinchedMostCodes", "clinchedFastestCrack"].includes(event.result?.reason) ? "victory" : "timeout", 5); break;
        case "gamePaused": case "gameQuit": case "cancel": cancelCue(); break;
        default: break;
      }
    }
    if(cue){play(cue==="victory"&&cracked&&(imported.has("vault")||arcadeSound(windowRef,"vault-door"))?["vault","victory"]:cue);}
    else if(started&&context&&assets.ready){const token=cueEpoch;const ready=()=>{if(token===cueEpoch&&imported.has("ready"))play("ready");};void unlock().then(ready);}
  }

  function updateCountdown(state) {
    if (disposed || state?.status !== "playing") return;
    const key = state.mode === "collab" ? "shared" : state.activePlayerId;
    const vault = state.vaults?.[key];
    if (vault?.status !== "active" || !Number.isFinite(vault.remainingMs)) return;
    const seconds = Math.ceil(vault.remainingMs / 1000);
    if (!(seconds === 30 || (seconds >= 1 && seconds <= 10))) return;
    const seen = countdowns.get(key) ?? new Set();
    if (seen.has(seconds)) return;
    seen.add(seconds);
    countdowns.set(key, seen);
    // Consume a threshold even when muted/locked. Never replay a past warning.
    // Do not cut a dart, unlock, bust or outcome just to play a clock tick.
    if (voices.size === 0) {
      if (seconds <= 5) { play("urgent"); }
      else { play(imported.has("warning") && seconds!==30 && seconds!==10 ? "warningTick" : "warning"); }
    }
  }

  // A freshly created reducer state starts its event sequence again. This is
  // distinct from a normal reducer reset, whose sequence remains monotonic.
  function resetSession() {
    lastSequence = -1;
    countdowns.clear();
    stop();
  }

  return { unlock, handle, updateCountdown, stop, update, resetSession, getPreferences: () => ({ ...prefs }), dispose() {
    disposed = true;
    stop();
    buffers.clear();imported.clear();
    countdowns.clear();
    try { context?.close()?.catch?.(() => {}); } catch { /* Already closed. */ }
  } };
}
