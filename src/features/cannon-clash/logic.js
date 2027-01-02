import * as cannonClashRules from "../../domain/cannon-clash-rules.js";
import { cannonClashVisitDamage, CANNON_CLASH_TACTIC_VISIT_CAP } from "../../domain/cannon-clash-match.js";
import { sampleBotDart } from "../../shared/party-games/bot-engine.js";

// Demo-only preset. The alternating team assignment below is NOT a verified
// Autodarts rule; it only exists so the offline sandbox is playable.
export const DEMO_PLAYERS = Object.freeze([
  Object.freeze({ id: "p1", name: "Alice" }),
  Object.freeze({ id: "p2", name: "Ben" }),
  Object.freeze({ id: "p3", name: "Cara" }),
  Object.freeze({ id: "p4", name: "Dan" }),
]);

// Full demo roster for the pre-battle player selection (2-8 players).
export const DEMO_ROSTER = Object.freeze([
  ...DEMO_PLAYERS,
  Object.freeze({ id: "p5", name: "Eva" }),
  Object.freeze({ id: "p6", name: "Finn" }),
  Object.freeze({ id: "p7", name: "Greta" }),
  Object.freeze({ id: "p8", name: "Hugo" }),
]);

// Every dart score the board can produce (mirrors the domain contract:
// 0, singles 1-20/25, doubles 2-40/50, triples 3-60).
export const ATTAINABLE_DART_SCORES = Object.freeze([
  0,
  ...Array.from({ length: 20 }, (_, index) => index + 1),
  25,
  ...Array.from({ length: 20 }, (_, index) => (index + 1) * 2),
  50,
  ...Array.from({ length: 20 }, (_, index) => (index + 1) * 3),
]);

// Board simulation for the offline demo: the real game is scored by the
// board, so demo darts draw a random attainable score instead of manual
// input. `exclude` avoids re-rolling to the same value (corrections).
const SEGMENTS = ["MISS", "S25", "D25", ...Array.from({length:20},(_,i)=>["S","D","T"].map(bed=>bed+(i+1))).flat()];
export function randomCannonClashDart(random = Math.random) {
  const segment=SEGMENTS[Math.floor(random()*SEGMENTS.length)];
  const score=segment==="MISS"?0:Number(segment.slice(1))*({S:1,D:2,T:3}[segment[0]]);
  return {score,segment};
}

const targetCache=new Map();
export function cannonClashBotTarget(level, target, usedBonus=0) {
  if (!target || usedBonus>=CANNON_CLASH_TACTIC_VISIT_CAP) return "T20";
  const key=[level,target,usedBonus].join(":");
  if (targetCache.has(key)) return targetCache.get(key);
  const candidates=["T20",target===25?"D25":"T"+target,"S"+target,"D"+target].filter((value,index,all)=>all.indexOf(value)===index);
  let best=candidates[0],maximum=-1;
  for (const candidate of candidates) {
    let n=0x9e3779b9+level, sum=0;
    const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/2**32;};
    for(let i=0;i<256;i++){
      const result=sampleBotDart({level,target:candidate,random});
      sum+=cannonClashVisitDamage(result.score,result.segment,target,usedBonus).damage;
    }
    if(sum>maximum){maximum=sum;best=candidate;}
  }
  targetCache.set(key,best);
  return best;
}

export function randomAttainableScore(random = Math.random, exclude = null) {
  const pool = ATTAINABLE_DART_SCORES.filter((score) => score !== exclude);
  const list = pool.length > 0 ? pool : ATTAINABLE_DART_SCORES;
  return list[Math.floor(random() * list.length)];
}

// Deterministic "correct dart" step: next attainable score after `score`
// (wraps at the end), so corrections are predictable and testable.
export function nextAttainableScore(score) {
  const index = ATTAINABLE_DART_SCORES.indexOf(score);
  return ATTAINABLE_DART_SCORES[(index + 1) % ATTAINABLE_DART_SCORES.length];
}

export function createAlternatingDemoTeams(players) {
  const blue = [];
  const red = [];
  players.forEach((player, index) => {
    (index % 2 === 0 ? blue : red).push(player.id);
  });
  return { blue, red };
}

export function createDemoInitialState(players = DEMO_PLAYERS) {
  return cannonClashRules.createInitialState({
    players: players.map((player) => ({ id: player.id, name: player.name })),
    teams: createAlternatingDemoTeams(players),
  });
}

// Muzzle tips of the raised pack barrels (pivot 116,125, raised -35°,
// cannon placed at scale 0.55 with baseline at the lower cannon ground).
export const CANNON_POSITIONS = Object.freeze({
  blue: Object.freeze({ x: 293, y: 376 }),
  red: Object.freeze({ x: 667, y: 376 }),
});

export const CASTLE_TARGETS = Object.freeze({
  blue: Object.freeze({ x: 205, y: 370 }),
  red: Object.freeze({ x: 755, y: 370 }),
});

export function ballPositionAt(from, to, progress, lift = 120) {
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
  return {
    x: from.x + (to.x - from.x) * clamped,
    y: from.y + (to.y - from.y) * clamped - Math.sin(Math.PI * clamped) * lift,
  };
}

export function flightForEvent(event) {
  if (event?.type !== "dartFired" || !cannonClashRules.isAttainableDartScore(event.score)) {
    return null;
  }
  const from = CANNON_POSITIONS[event.team] || CANNON_POSITIONS.blue;
  const miss = event.score === 0;
  // The river lies between the two cartoon castles. Mirror each landing.
  const riverLanding = { x: event.team === "red" ? 510 : 450, y: 424 };
  const targetTeam = event.team === "blue" ? "red" : "blue";
  const to = miss ? riverLanding : CASTLE_TARGETS[targetTeam];
  return {
    visitId: event.visitId,
    dartIndex: event.dartIndex,
    team: event.team,
    playerId: event.playerId,
    score: event.score,
    ...(event.segment ? {segment:event.segment} : {}),
    ...(event.bonus ? {bonus:event.bonus} : {}),
    from: { ...from },
    to: { ...to },
    durationMs: miss ? 650 : 500 + event.score * 5,
    lift: miss ? 105 : 110 + event.score * 0.8,
  };
}

// These four attainable scores uniquely identify T20/T19/T18 and center bull.
const BIG_HIT_SEGMENTS = Object.freeze({ 60: "T20", 57: "T19", 54: "T18", 50: "BULLSEYE" });
export function bigHitSegment(score) {
  return Object.hasOwn(BIG_HIT_SEGMENTS, score) ? BIG_HIT_SEGMENTS[score] : null;
}

export function explosionRadiusForScore(score) {
  const value = Number(score);
  if (!Number.isFinite(value) || value <= 0) {
    return 14;
  }
  const radius = 14 + Math.min(60, value) * 0.35;
  return Math.round(radius * (bigHitSegment(value) ? 1.4 : 1));
}

export function shakeClassForScore(score) {
  const value = Number(score);
  if (!Number.isFinite(value) || value <= 0) {
    return "";
  }
  if (value >= 40) {
    return "xc-cc-scene--shake-strong";
  }
  if (value >= 20) {
    return "xc-cc-scene--shake";
  }
  return "xc-cc-scene--shake-light";
}

export const CONFETTI_COLORS = Object.freeze(["#fbbf24", "#38bdf8", "#fb923c", "#a3e635", "#f472b6", "#f8fafc"]);

export function createConfettiPieces(count = 28) {
  const total = Math.max(0, Math.min(64, Math.floor(Number(count)) || 0));
  return Array.from({ length: total }, (_, index) => ({
    leftPercent: (index * 37) % 100,
    delayMs: (index * 53) % 600,
    durationMs: 1400 + ((index * 97) % 1200),
    color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    rotationDeg: (index * 47) % 360,
    widthPx: 8 + ((index * 3) % 6),
    heightPx: 14 + ((index * 5) % 8),
  }));
}

// Big hits freeze the flight frame briefly before the explosion lands.
export const HIT_STOP_MIN_SCORE = 50;
export const HIT_STOP_MS = 90;
export const CASTLE_COLLAPSE_MS = 900;

export function createAnimationQueue({
  requestFrame,
  cancelFrame,
  onFlightStart,
  onFlightComplete,
  reducedMotion = false,
} = {}) {
  const queue = [];
  let active = null;
  let frameHandle = null;
  let scheduled = false;
  let generation = 0;

  const isReduced = () => (typeof reducedMotion === "function" ? Boolean(reducedMotion()) : Boolean(reducedMotion));


  function schedule() {
    if (scheduled || typeof requestFrame !== "function") {
      return;
    }
    scheduled = true;
    const scheduledGeneration = generation;
    frameHandle = requestFrame((timestamp) => {
      if (scheduledGeneration !== generation) {
        return;
      }
      scheduled = false;
      frameHandle = null;
      step(Number.isFinite(timestamp) ? timestamp : now());
    });
  }

  function step(timestamp) {
    if (!Number.isFinite(timestamp)) {
      timestamp = now();
    }
    if (active) {
      const progress = Math.max(0, Math.min(1, (timestamp - active.startedAt) / active.durationMs));
      onFlightStart?.(active, progress);
      if (progress >= 1) {
        // Hit-stop: big hits freeze the frame briefly before the
        // explosion lands. Skipped for reduced motion.
        if (!isReduced() && bigHitSegment(active.score)) {
          if (active.freezeDeadline === undefined) {
            active.freezeDeadline = timestamp + HIT_STOP_MS;
          }
          if (timestamp < active.freezeDeadline) {
            schedule();
            return;
          }
        }
        const done = active;
        active = null;
        onFlightComplete?.(done);
        pump(timestamp);
      } else {
        schedule();
      }
      return;
    }
    pump(timestamp);
  }

  function pump(timestamp) {
    if (!Number.isFinite(timestamp)) {
      timestamp = now();
    }
    if (active || queue.length === 0) {
      return;
    }
    const next = queue.shift();
    if (!(next.durationMs > 0)) {
      onFlightStart?.(next, 1);
      onFlightComplete?.(next);
      pump(timestamp);
      return;
    }
    if (isReduced()) {
      onFlightStart?.(next, 1);
      onFlightComplete?.(next);
      pump(timestamp);
      return;
    }
    active = { ...next, startedAt: timestamp };
    onFlightStart?.(active, 0);
    schedule();
  }

  function drainReducedMotion() {
    while (queue.length > 0) {
      const next = queue.shift();
      onFlightStart?.(next, 1);
      onFlightComplete?.(next);
    }
  }

  function enqueue(flight) {
    if (!flight) {
      return;
    }
    queue.push(flight);
    if (isReduced()) {
      drainReducedMotion();
      return;
    }
    if (!active && !scheduled) {
      schedule();
    }
  }

  function enqueueEvents(events = []) {
    events.forEach((event) => enqueue(flightForEvent(event)));
  }

  function cancelAll() {
    generation += 1;
    queue.length = 0;
    active = null;
    if (frameHandle !== null && typeof cancelFrame === "function") {
      cancelFrame(frameHandle);
    }
    frameHandle = null;
    scheduled = false;
  }

  return {
    enqueue,
    enqueueEvents,
    cancelAll,
    step,
    get pendingCount() {
      return queue.length + (active ? 1 : 0);
    },
    get activeFlight() {
      return active;
    },
  };
}

// Only animate newly observed darts within the same visit and match. Never
// replay historical darts on attach, guess through a correction, or project
// unobserved damage when the authoritative snapshots disagree.
function liveDartDelta(previous, next) {
  const before = previous?.currentVisit;
  const after = next?.currentVisit;
  if (!before || !after || previous.gameId !== next.gameId ||
      before.visitId !== after.visitId || before.playerId !== after.playerId ||
      before.team !== after.team || previous.visitSequence !== next.visitSequence ||
      previous.phase === "finished" || !["blue", "red"].includes(after.team) ||
      after.darts.length <= before.darts.length ||
      !before.darts.every((score, index) => score === after.darts[index])) {
    return null;
  }
  const opponent = after.team === "blue" ? "red" : "blue";
  const oldXp = previous.teams[opponent].xp;
  const added = after.darts.slice(before.darts.length);
  if (!added.every(cannonClashRules.isAttainableDartScore) ||
      previous.teams[after.team].xp !== next.teams[after.team].xp ||
      previous.teams.blue.maxXp !== next.teams.blue.maxXp ||
      previous.teams.red.maxXp !== next.teams.red.maxXp ||
      Math.max(0, oldXp - added.reduce((sum, score) => sum + score, 0)) !== next.teams[opponent].xp) {
    return null;
  }
  let xp = oldXp;
  const flights = [];
  added.forEach((score, offset) => {
    const dartIndex = before.darts.length + offset + 1;
    const appliedDamage = Math.min(xp, score);
    xp -= appliedDamage;
    const flight = flightForEvent({ type: "dartFired", visitId: after.visitId,
      dartIndex, playerId: after.playerId, team: after.team, score });
    if (flight) {
      const darts = after.darts.slice(0, dartIndex);
      const resultState = {
        ...next, phase: "visit", winner: null,
        teams: { ...next.teams, [opponent]: { ...next.teams[opponent], xp } },
        currentVisit: { ...after, darts, visitTotal: darts.reduce((sum, value) => sum + value, 0) },
      };
      const fire = score > 0 && dartIndex > 1 && darts.at(-2) > 0;
      flights.push({ ...flight, fire, appliedDamage, resultState });
    }
  });
  if (flights.length) flights.at(-1).resultState = next;
  return { flights };
}

function now() {
  return typeof performance !== "undefined" && Number.isFinite(performance.now?.()) ? performance.now() : 0;
}

export function createCannonClashController({
  requestFrame,
  cancelFrame,
  reducedMotion = false,
  onRender = () => {},
  onSound = () => {},
  domain = cannonClashRules,
} = {}) {
  let state = null;
  let lastLiveState = null;
  // Previous states before each dart throw / correction, so "Rückgängig"
  // can delete the last dart (including a 3rd dart that ended the visit).
  let undoStack = [];
  const cloneState = (snapshot) => JSON.parse(JSON.stringify(snapshot));
  const isReduced = () => (typeof reducedMotion === "function" ? Boolean(reducedMotion()) : Boolean(reducedMotion));
  // The HUD reads the latest domain state immediately. The scene advances
  // one snapshot per impact, even when darts arrive faster than flights.
  let landedState = null;
  let pendingOutcome = null;
  const soundedFlights = new WeakSet();
  const queue = createAnimationQueue({
    requestFrame,
    cancelFrame,
    reducedMotion: () => isReduced() || typeof requestFrame !== "function",
    onFlightStart: (flight, progress) => {
      if (progress === 0 && !isReduced() && !soundedFlights.has(flight)) {
        soundedFlights.add(flight);
        onSound({ type: "shot", durationMs: flight.durationMs });
      }
      onRender({ state, live: lastLiveState !== null, sceneState: landedState, flight: { ...flight, progress, position: ballPositionAt(flight.from, flight.to, progress, flight.lift) }, explosion: null, reducedMotion: isReduced() });
    },
    onFlightComplete: (flight) => {
      const outcome = queue.pendingCount===0 ? pendingOutcome : null;
      landedState = outcome?.state ?? flight.resultState;
      if (outcome) pendingOutcome=null;
      const missed = flight.score === 0;
      if (missed) onSound({ type: "miss", reducedMotion: isReduced() });
      else if(flight.tieBreak) onSound({type:"turn"});
      else onSound({ type: "impact", score: flight.score, fire: flight.fire, won: Boolean(landedState?.winner) && landedState?.phase === "finished", reducedMotion: isReduced() });
      if ((missed||flight.tieBreak) && outcome?.state.winner) onSound({type:"victory",won:true,reducedMotion:isReduced()});
      onRender({ state, live: lastLiveState !== null, sceneState: landedState, flight: null, explosion: missed||flight.tieBreak ? null : flight,
        tieBreakScore:flight.tieBreak&&!missed?flight:null,splash: missed ? flight : null, reducedMotion: isReduced(), outcomeConfirmed:Boolean(outcome) });
    },
  });

  function render(extra = {}) {
    const sceneState = queue.pendingCount && requestFrame ? landedState : state;
    onRender({ state, sceneState, flight: null, explosion: null, reducedMotion: isReduced(), ...extra });
  }

  function cancelEffects() {
    queue.cancelAll();
    pendingOutcome = null;
    onSound({ type: "cancel" });
  }

  function dispatch(result, extra = {}) {
    lastLiveState = null;
    const dart = result.events.find((event) => event.type === "dartFired");
    const flight = flightForEvent(dart);
    const previousDarts = state?.currentVisit?.darts ?? [];
    const outcomeConfirmed = result.events.some(event=>event.type==="gameWon"||event.type==="gameDrawn")&&!flight;
    const waitForOutcome = outcomeConfirmed && queue.pendingCount>0;
    const effectsCancelled = !flight && result.state !== state && !outcomeConfirmed;
    if (effectsCancelled) {
      // Corrections and turn changes supersede outstanding visuals.
      cancelEffects();
    }
    if (flight && !queue.pendingCount) landedState = state;
    state = result.state;
    if (waitForOutcome) pendingOutcome={state};
    else if(outcomeConfirmed && state.winner) onSound({type:"victory",won:true,reducedMotion:isReduced()});
    if (flight) {
      const damage = result.events.find((event) => event.type === "castleDamaged");
      const fire = flight.score > 0 && previousDarts.length > 0 && previousDarts.at(-1) > 0;
      queue.enqueue({ ...flight, fire, tieBreak:Boolean(state.tieBreak), appliedDamage: damage?.appliedDamage, resultState: state });
    }
    if (result.events.some((event) => event.type === "visitStarted")) onSound({ type: "turn" });
    render({ effectsCancelled, outcomeConfirmed:outcomeConfirmed&&!waitForOutcome, ...extra });
    return result;
  }

  function invalidScore(score) {
    const message = `Ungültiger Dartwert: ${score}`;
    render({ notice: message, error: true });
    return { state, events: [], error: message };
  }

  function startDemo() {
    lastLiveState = null;
    const result = domain.createInitialState({
      players: DEMO_PLAYERS.map((player) => ({ id: player.id, name: player.name })),
      teams: createAlternatingDemoTeams(DEMO_PLAYERS),
    });
    cancelEffects();
    undoStack = [];
    state = result.state;
    queue.enqueueEvents(result.events);
    render({ effectsCancelled: true });
    return result;
  }

  function startMatch(players, teams, xpPerPlayer = 180) {
    lastLiveState = null;
    const config=typeof xpPerPlayer==="number"?{xpPerPlayer}:xpPerPlayer;
    const result = domain.createInitialState({ players, teams, config });
    cancelEffects();
    undoStack = [];
    state = result.state;
    queue.enqueueEvents(result.events);
    render({ effectsCancelled: true });
    return result;
  }

  function startVisit() {
    if (!state) {
      return startDemo();
    }
    const previous = state;
    const result = dispatch(domain.startVisit(state));
    if (result.state !== previous) {
      undoStack = [];
    }
    return result;
  }

  function applyScore(score,segment=null) {
    if (!state) {
      return { state: null, events: [] };
    }
    const previous = state;
    try {
      const result = dispatch(domain.applyDart(state, score, segment));
      if(result.state!==previous) undoStack.push(cloneState(previous));
      return result;
    } catch (error) {
      if (error instanceof RangeError) {
        return invalidScore(score);
      }
      throw error;
    }
  }

  function endVisit() {
    if (!state) {
      return { state: null, events: [] };
    }
    if (!state.currentVisit || state.currentVisit.darts.length === 0) {
      render({ notice: "Pfeile abziehen: kein Dart geworfen" });
      return { state, events: [] };
    }
    undoStack = [];
    return dispatch(domain.endVisit(state));
  }

  function replaceLastDart(score,segment=null) {
    if (!state) {
      return { state: null, events: [] };
    }
    const previous = state.currentVisit?.darts.at(-1);
    const previousState = state;
    try {
      const result = domain.replaceLastDart(state, score, segment);
      const corrected = result.events.some((event) => event.type === "dartCorrected");
      const dispatched = dispatch(result, corrected && typeof previous === "number" ? { notice: `Korrektur: ${previous} → ${score}` } : {});
      if (corrected) {
        undoStack.push(cloneState(previousState));
      }
      return dispatched;
    } catch (error) {
      if (error instanceof RangeError) {
        return invalidScore(score);
      }
      throw error;
    }
  }

  // Next: end the current player's set (early = take-out, announced in
  // the banner) and open the next player's visit in one step.
  function nextTurn() {
    if (!state) {
      return startDemo();
    }
    if (state.currentVisit) {
      const early = state.currentVisit.darts.length < state.dartsPerVisit;
      undoStack = [];
      const previous = state;
      const ended = dispatch(domain.endVisit(previous));
      if (ended.state === previous) {
        return ended;
      }
      const started = domain.startVisit(ended.state);
      if (started.state === ended.state) {
        return ended;
      }
      const nextPlayer = started.state.players?.find(
        (player) => player.id === started.state.currentVisit?.playerId,
      );
      return dispatch(
        started,
        early ? { announcement: `Vorzeitig abgezogen · Nächster: ${nextPlayer?.name ?? "Spieler"}` } : {},
      );
    }
    // No open visit: a completed visit was just taken out (or the battle
    // is starting). Announce the player who comes up next.
    const previous = state;
    const started = domain.startVisit(state);
    if (started.state === previous) {
      return dispatch(started);
    }
    const nextPlayer = started.state.players?.find(
      (player) => player.id === started.state.currentVisit?.playerId,
    );
    return dispatch(started, { announcement: `Nächster Spieler: ${nextPlayer?.name ?? "Spieler"}` });
  }

  // The API is read-only. Only confirmed snapshot deltas trigger visuals;
  // no game-rules mutations or undo history are generated by live playback.
  function setLiveState(liveState, extra = {}) {
    if (!liveState) {
      return { state, events: [] };
    }
    const previous = lastLiveState;
    undoStack = [];
    if (previous && JSON.stringify(previous) === JSON.stringify(liveState)) {
      return { state, events: [] };
    }
    const delta = liveDartDelta(previous, liveState);
    if (!delta) {
      cancelEffects();
      landedState = liveState;
    } else if (!queue.pendingCount) {
      landedState = previous;
    }
    state = liveState;
    lastLiveState = liveState;
    delta?.flights.forEach((flight) => queue.enqueue(flight));
    render({ live: true, liveSnapshot: true, liveDartAdded: Boolean(delta), effectsCancelled: !delta, ...extra });
    return { state, events: [] };
  }

  function undo() {
    if (!state || undoStack.length === 0) {
      return { state, events: [] };
    }
    cancelEffects();
    state = undoStack.pop();
    render({ notice: "Wurf rückgängig gemacht", undo: true });
    return { state, events: [] };
  }

  function replaceAcceptedDarts(darts) {
    if(!state?.currentVisit||state.play?.finish!=="fair") return false;
    try {
      const result=domain.replaceFairVisitDarts(state,darts);
      if(result.state!==state) {undoStack=[];dispatch(result,{notice:"Wurfkorrektur übernommen",undo:true});}
      return true;
    } catch (error) {if(error instanceof RangeError){return false;}throw error;}
  }

  function canUndo() {
    return undoStack.length > 0;
  }

  function reset() {
    if (!state) {
      return startDemo();
    }
    cancelEffects();
    undoStack = [];
    return dispatch(domain.resetGame(state));
  }

  return {
    startDemo,
    startMatch,
    startVisit,
    nextTurn,
    applyScore,
    endVisit,
    replaceLastDart,
    replaceAcceptedDarts,
    setLiveState,
    undo,
    canUndo,
    reset,
    cancelAll() {
      cancelEffects();
      if (state) render({ effectsCancelled: true });
    },
    getState() {
      return state;
    },
    get queue() {
      return queue;
    },
  };
}
