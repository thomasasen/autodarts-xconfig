import { SEGMENT_ORDER } from "../shared/dartboard-geometry.js";
import { redistributeRetroCombatTrait } from "./retro-combat-traits.js";

export const RETRO_COMBAT_FIGHTERS = Object.freeze(["tidal", "quake", "volt", "tempest", "monolith", "inferno", "thorn", "wraith"]);
export const RETRO_COMBAT_FIGHTER_PRESENTATION = Object.freeze({ tidal: "him", quake: "him", volt: "him", tempest: "her", monolith: "him", inferno: "him", thorn: "her", wraith: "her" });
export const RETRO_COMBAT_STAGES = Object.freeze(["foundry", "temple"]);
export const RETRO_COMBAT_DIFFICULTIES = Object.freeze({ easy: 3, medium: 3, hard: 3 });
export const RETRO_COMBAT_BEST_OF = Object.freeze([1, 3, 5, 7, 9]);
export const RETRO_COMBAT_BALANCE = Object.freeze({
  attack: Object.freeze([7, 12, 20]),
  recovery: Object.freeze([4, 7, 11]),
  ringTier: Object.freeze({ S: 1, D: 2, T: 3 }),
  perfectComboDamage: 10,
  perfectComboHealing: 10,
});
export const RETRO_COMBAT_DARTS = 3;
export const RETRO_COMBAT_ROUND_MODES = Object.freeze(["classic","exchange"]);
export const RETRO_COMBAT_BALANCE_MODES = Object.freeze(["classic","tactical"]);
export const RETRO_COMBAT_PACE_MODES = Object.freeze(["standard","accelerated"]);
export const RETRO_COMBAT_TACTICAL_BALANCE = Object.freeze({
  ...RETRO_COMBAT_BALANCE, perfectComboDamage:12, perfectComboHealing:12, clutchHealing:2, clutchThreshold:30,
});
export const RETRO_COMBAT_SUDDEN_DEATH_HP = 15;

/** Shared rule values for scoring, lobby and feedback; never infer bonus from artwork. */
export function getRetroCombatBalance(state) {
  return state.balanceMode==="tactical" ? RETRO_COMBAT_TACTICAL_BALANCE : RETRO_COMBAT_BALANCE;
}

/** Shared Fair round pressure: no damage from time, misses or takeout.
 * Each member of a pair receives the same disclosed bonus on real target hits.
 */
export function getRetroCombatPaceBonus(state) {
  const pair=state.exchange?.pairIndex??1;
  return state.roundMode==="exchange"&&state.difficulty==="hard"&&state.paceMode==="accelerated"&&pair>=7
    ? Math.min(28,7*(1+Math.floor((pair-7)/4))) : 0;
}

function randomStep(seed) {
  const next = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: next, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

function validSeed(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new RangeError("Invalid Retro Combat seed");
  return seed;
}

function randomPicker(seed) {
  let current = validSeed(seed);
  return {
    pick(pool) {
      const result = randomStep(current);
      current = result.seed;
      return pool[Math.floor(result.value * pool.length)];
    },
    get seed() { return current; },
  };
}

function segmentDistance(first, second) {
  const size = SEGMENT_ORDER.length;
  const distance = Math.abs(SEGMENT_ORDER.indexOf(first) - SEGMENT_ORDER.indexOf(second));
  return Math.min(distance, size - distance);
}

export function generateRetroCombatTargets(difficulty, seed, geometry = "classic") {
  if (!Object.hasOwn(RETRO_COMBAT_DIFFICULTIES, difficulty)) throw new RangeError("Invalid difficulty");
  const rng = randomPicker(seed);
  const available = new Set(SEGMENT_ORDER);
  function group() {
    const values = [];
    if (difficulty === "easy") {
      // A full contiguous triplet gives beginners a forgiving physical target
      // region. After removing the first triplet, the remaining circle still
      // contains a run of 17 segments, so the second pool cannot be empty.
      const adjacent = SEGMENT_ORDER.map((number, i) => geometry === "classic" ? [number, SEGMENT_ORDER[(i + 1) % SEGMENT_ORDER.length]] : [number, SEGMENT_ORDER[(i + 1) % SEGMENT_ORDER.length], SEGMENT_ORDER[(i + 2) % SEGMENT_ORDER.length]])
        .filter((triple) => triple.every((number) => available.has(number)));
      values.push(...rng.pick(adjacent));
      values.forEach((number) => available.delete(number));
    }
    while (values.length < RETRO_COMBAT_DIFFICULTIES[difficulty]) {
      // Hard: at least two unselected physical segments between any two
      // targets of a group. Three previously removed and at most ten excluded
      // segments still leave a nonempty pool on a twenty-segment board.
      const pool = difficulty === "hard" ? [...available].filter(number => values.every(n => segmentDistance(number, n) >= (geometry === "classic" ? 2 : 3))) : [...available];
      const number = rng.pick(pool);
      values.push(number);
      available.delete(number);
    }
    return values.sort((a, b) => a - b);
  }
  return { attack: group(), recovery: group(), seed: rng.seed };
}

export function normalizeRetroCombatSegment(segment) {
  if (segment === "MISS") return { segment, number: 0, ring: "M" };
  if (segment === "SB") segment = "S25";
  if (segment === "DB") segment = "D25";
  const match = typeof segment === "string" && /^([SDT])([1-9]|1\d|20|25)$/.exec(segment);
  if (!match || (match[2] === "25" && match[1] === "T")) return null;
  return { segment, number: Number(match[2]), ring: match[1] };
}

function normalizePlayers(players) {
  if (!Array.isArray(players) || players.length !== 2) throw new RangeError("Two participants required");
  const roster = players.map((player) => {
    if (!player || typeof player.id !== "string" || !player.id.trim() || typeof player.name !== "string" || !player.name.trim() ||
      !RETRO_COMBAT_FIGHTERS.includes(player.fighter) || !["human", "bot"].includes(player.kind)) throw new RangeError("Invalid participant");
    if (player.kind === "human") return { id: player.id, name: player.name, fighter: player.fighter, kind: player.kind };
    if (!Number.isInteger(player.botLevel) || player.botLevel < 1 || player.botLevel > 11 ||
      !["fast", "realistic"].includes(player.speed ?? "realistic")) throw new RangeError("Invalid bot");
    return { id: player.id, name: player.name, fighter: player.fighter, kind: player.kind, botLevel: player.botLevel, speed: player.speed ?? "realistic" };
  });
  if (roster[0].id === roster[1].id) throw new RangeError("Duplicate participant ID");
  return roster;
}

export function createRetroCombatState({players,difficulty="easy",bestOf=1,seed,generation=1,roundMode="classic",balanceMode="classic",traits=false,paceMode="standard"}) {
  if(!Object.hasOwn(RETRO_COMBAT_DIFFICULTIES,difficulty)||!RETRO_COMBAT_BEST_OF.includes(bestOf)||
    !Number.isSafeInteger(generation)||generation<1||!RETRO_COMBAT_ROUND_MODES.includes(roundMode)||
    !RETRO_COMBAT_BALANCE_MODES.includes(balanceMode)||!RETRO_COMBAT_PACE_MODES.includes(paceMode)||typeof traits!=="boolean"||((traits||paceMode==="accelerated")&&roundMode!=="exchange")||(paceMode==="accelerated"&&difficulty!=="hard"))throw new RangeError("Invalid Retro Combat settings");
  const initial = randomStep(validSeed(seed));
  const firstStarter = Math.floor(initial.value * 2);
  return {players:normalizePlayers(players),difficulty,bestOf,seed,rngState:initial.seed,generation,firstStarter,roundMode,balanceMode,traits,paceMode,exchange:null,
    status: "waiting-board-empty", round: 0, wins: [0, 0], health: [100, 100], activePlayerIndex: firstStarter,
    perfectComboPlayers: [], stage: null, stagePool: [], visit: null, visitCounter: 0, roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false, finisherTarget: null, seen: [] };
}

function startVisit(state, activePlayerIndex) {
  const old=state.exchange;
  const replying=state.roundMode==="exchange"&&old?.phase==="opening";
  let generated;
  if (replying) {
    generated = {...old.targets,seed:state.rngState};
  } else {
    generated = generateRetroCombatTargets(state.difficulty,state.rngState,state.roundMode==="classic"&&state.balanceMode==="classic"?"classic":"spread");
  }
  const {seed,...targets}=generated;
  const health=old?.draw?[RETRO_COMBAT_SUDDEN_DEATH_HP,RETRO_COMBAT_SUDDEN_DEATH_HP]:[...state.health];
  let exchange = null;
  if (state.roundMode === "exchange") {
    if (replying) {
      exchange = {...old,phase:"reply"};
    } else {
      exchange = {
        phase:"opening",starter:activePlayerIndex,pairIndex:(old?.pairIndex??0)+1,startHealth:health,damage:[0,0],healing:[0,0],targets,draw:false,suddenDeath:!!old?.draw||!!old?.suddenDeath,
      };
    }
  }
  const id=state.visitCounter+1;
  return {...state,activePlayerIndex,rngState:seed,status:"active-visit",visitCounter:id,health,exchange,visit:{
    id,targets,darts:[],streak:{kind:null,count:0},before:{health:[...health],wins:[...state.wins],exchange},
  }};
}

function exchangeRawHealth(exchange) {
  return exchange.startHealth.map((hp,i)=>hp+exchange.healing[i]-exchange.damage[1-i]);
}
function clampHp(hp) {return Math.max(0,Math.min(100,hp));}

/** A response gets the same scoring information as the opening visit.
 * Its own recovery capacity ignores damage received in the same exchange,
 * while an enemy's remaining target HP ignores their intervening recovery.
 * This prevents a second-moving bot from exploiting knowledge unavailable
 * to the opening bot; projected visual health still updates after each dart.
 */
export function getRetroCombatScoringHealth(state) {
  if(!state.exchange)return [...state.health];
  const p=state.activePlayerIndex,e=state.exchange;
  return e.startHealth.map((hp,i)=>clampHp(i===p?hp+e.healing[i]:hp-e.damage[p]));
}

function startRound(state) {
  const rng = randomPicker(state.rngState);
  const pool = state.stagePool.length ? state.stagePool : [...RETRO_COMBAT_STAGES];
  const stage = rng.pick(pool.filter((entry) => entry !== state.stage));
  return startVisit({ ...state, round: state.round + 1, health: [100, 100], exchange:null, roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false, finisherTarget: null,
    stage, stagePool: pool.filter((entry) => entry !== stage), rngState: rng.seed }, (state.firstStarter + state.round) % 2);
}

function result(state, events = []) { return { state, events }; }
function validEvent(state, event) {
  return event && event.generation === state.generation && typeof event.id === "string" && event.id.length > 0 &&
    !state.seen.includes(event.id);
}
function recorded(state, event) { return { ...state, seen: [...state.seen, event.id] }; }
function playerMatches(state, event) {
  const player = state.players[state.activePlayerIndex];
  return event.visitId === state.visit?.id && event.playerId === player.id && event.source === player.kind;
}

function finishEvent(state, mode, segment = null) {
  const playerIndex = state.activePlayerIndex;
  return { type: "finisher-triggered", mode, segment, playerIndex, fighter: state.players[playerIndex].fighter,
    defeatedFighter: state.players[1 - playerIndex].fighter, round: state.round, visitId: state.visit.id };
}

function finisherAvailable(state) {
  const playerIndex = state.activePlayerIndex;
  const defeatedFighter = state.players[1 - playerIndex].fighter;
  return { type: "finisher-available", playerIndex, fighter: state.players[playerIndex].fighter, defeatedFighter,
    prompt: RETRO_COMBAT_FIGHTER_PRESENTATION[defeatedFighter] === "her" ? "FINISH HER" : "FINISH HIM", target: state.finisherTarget,
    round: state.round, visitId: state.visit.id };
}

/** Progress concerns distinct accepted scoring darts, never cosmetic finisher attempts. */
export function getRetroCombatComboProgress(state, kind = "attack") {
  const darts = state.visit?.darts ?? [];
  const targets = state.visit?.targets[kind] ?? [];
  const hits = new Set(darts.filter(dart => dart.kind === kind).map(dart => dart.number));
  const missingTargets = targets.filter(number => !hits.has(number));
  const achieved = kind === "attack" ? darts.some(dart => dart.perfectCombo) : darts.some(dart => dart.perfectRecovery);
  const possible = state.status === "active-visit" && darts.length < RETRO_COMBAT_DARTS &&
    hits.size === darts.length && missingTargets.length <= RETRO_COMBAT_DARTS - darts.length;
  return { hits: hits.size, missingTargets, possible, achieved };
}
export function getRetroCombatPerfectComboProgress(state) { return getRetroCombatComboProgress(state, "attack"); }
const BASIC_MOVES = Object.freeze(["highpunch", "jumpkick", "roundhouse", "lowkick"]);
function chooseMove(state) {
  const key = (state.seed ^ Math.imul(state.visit.id, 0x9e3779b9) ^ Math.imul(state.visit.darts.length + 1, 0x85ebca6b)) >>> 0;
  return BASIC_MOVES[Math.floor(randomStep(key).value * BASIC_MOVES.length)];
}
function finishRound(state,winner,events,allowFinisher=true) {
  const wins=[...state.wins];wins[winner]+=1;
  const matchWon=wins[winner]>=Math.floor(state.bestOf/2)+1;
  const finished={...state,wins,roundWinner:winner,matchWinner:matchWon?winner:null,finisherPending:false,finisherPlayed:false,finisherTarget:null,status:"waiting-takeout"};
  const darts=state.visit.darts,targets=state.visit.targets.attack;
  const pending=allowFinisher&&winner===state.activePlayerIndex&&darts.length<RETRO_COMBAT_DARTS;
  const endEvents=[...events,{type:"round-ko",playerIndex:winner,round:state.round}];
  if(matchWon)endEvents.push({type:"match-won",playerIndex:winner});
  if(pending){
    finished.status="waiting-finisher";finished.finisherPending=true;
    finished.finisherTarget=targets.find(number=>!darts.some(d=>d.kind==="attack"&&d.number===number))??targets[0];
    endEvents.push(finisherAvailable(finished));
  }else endEvents.push({type:"finisher-skipped",playerIndex:winner},{type:"takeout-required",visitId:state.visit.id});
  return result(finished,endEvents);
}

function exchangeWinner(state,complete) {
  const e=state.exchange;
  if(e?.phase!=="reply")return null;
  const p=state.activePlayerIndex,rival=1-p;
  const raw=exchangeRawHealth(e);
  // A response KO is terminal early only if the responder is alive: no
  // later dart could reverse that win, leaving a valid cosmetic FINISH dart.
  // Mutual zero HP may still be resolved by a later physical scoring dart.
  if(raw[p]>0&&raw[rival]<=0)return p;
  if(!complete||Math.min(...raw)>0)return null;
  if(raw[0]===raw[1])return "draw";
  return raw[0]>raw[1]?0:1;
}

function completeExchange(state,events,allowFinisher=true) {
  const outcome=exchangeWinner(state,true);
  if(outcome==="draw")return result({...state,exchange:{...state.exchange,draw:true},status:"waiting-takeout"},
    [...events,{type:"round-draw",round:state.round},{type:"takeout-required",visitId:state.visit.id}]);
  if(outcome!==null)return finishRound(state,outcome,events,allowFinisher);
  return result({...state,status:"waiting-takeout"},[...events,{type:"takeout-required",visitId:state.visit.id}]);
}

function scoringLevel(state,kind,duplicate,ringTier) {
  const streak=state.visit.streak;
  const tactical=state.balanceMode==="tactical";
  let count;
  if (kind === "blocked") {
    count = 0;
  } else if (streak.kind === kind) {
    count = streak.count + (tactical && duplicate ? 0 : 1);
  } else {
    count = 1;
  }
  if(!count)return {count,level:0};
  if(state.difficulty==="hard"||(tactical&&duplicate))return {count,level:ringTier};
  const cap=tactical&&state.difficulty==="medium"?2:3;
  return {count,level:Math.max(ringTier,Math.min(cap,count))};
}

/** Pure score preview shared by the authoritative reducer and deterministic bot planning. */
export function previewRetroCombatImpact(state, parsed) {
  const player=state.activePlayerIndex;
  const {targets}=state.visit;
  const rules=getRetroCombatBalance(state);
  let kind = "blocked";
  if (targets.attack.includes(parsed.number)) {
    kind = "attack";
  } else if (targets.recovery.includes(parsed.number)) {
    kind = "recovery";
  }
  const duplicate=kind!=="blocked"&&state.visit.darts.some(d=>d.kind===kind&&d.number===parsed.number);
  const ringTier=rules.ringTier[parsed.ring]??0;
  const {count,level}=scoringLevel(state,kind,duplicate,ringTier);
  let bonus = null;
  if (level === 3) {
    bonus = "triple";
  } else if (level === 2) {
    bonus = "double";
  }
  const scoringHp=getRetroCombatScoringHealth(state)[player];
  const fullRecovery=kind==="recovery"&&scoringHp===100;
  const clutchHealing=kind==="recovery"&&scoringHp>0&&scoringHp<=(rules.clutchThreshold??0)?rules.clutchHealing:0;
  const effect=level===0?0:rules[kind][level-1];
  const combo=getRetroCombatComboProgress(state,kind);
  const qualifies=kind!=="blocked"&&state.visit.darts.length===RETRO_COMBAT_DARTS-1&&combo.possible&&combo.missingTargets.length===1&&combo.missingTargets[0]===parsed.number;
  const perfectCombo=qualifies&&kind==="attack",perfectRecovery=qualifies&&kind==="recovery";
  const capacity=100-scoringHp;
  const paceBonus=kind==="attack"?getRetroCombatPaceBonus(state):0;
  const ordinaryHealing=Math.min(capacity,kind==="recovery"?effect+clutchHealing:0);
  // Reserve the ordinary/Perfect healing first. A trait uses only remaining
  // capacity and never diminishes the already-earned Perfect bonus.
  const rawBonusHealing=perfectRecovery?Math.min(capacity-ordinaryHealing,rules.perfectComboHealing):0;
  const redistributed=redistributeRetroCombatTrait(state,{kind,parsed,scoringHp,perfectCombo,perfectRecovery,
    damage:kind==="attack"?effect+paceBonus:0,healing:ordinaryHealing,bonusHealing:rawBonusHealing});
  const potentialDamage=redistributed.damage,rawBaseHealing=redistributed.healing;
  const rawBonusDamage=perfectCombo?rules.perfectComboDamage:0;
  const rawDamage=potentialDamage+rawBonusDamage,rawHealing=rawBaseHealing+rawBonusHealing;
  return {kind,duplicate,ringTier,count,level,bonus,fullRecovery,clutchHealing,perfectCombo,perfectRecovery,paceBonus,redistributed,potentialDamage,rawBaseHealing,rawBonusHealing,rawBonusDamage,rawDamage,rawHealing};
}

function dartActionCause(level, ringTier) {
  if (level === 0) { return null; }
  return ringTier >= level ? "ring" : "combo";
}

function applyDart(state, parsed) {
  const player=state.activePlayerIndex,rival=1-player;
  const {kind,duplicate,ringTier,count,level,bonus,fullRecovery,clutchHealing,perfectCombo,perfectRecovery,paceBonus,redistributed,potentialDamage,rawBaseHealing,rawBonusHealing,rawBonusDamage,rawDamage,rawHealing}=previewRetroCombatImpact(state,parsed);
  const health=[...state.health];
  let exchange=state.exchange;
  let baseDamage=Math.min(health[rival],potentialDamage);
  let baseHealing=rawBaseHealing,perfectRecoveryHealing=rawBonusHealing;
  let perfectComboDamage=Math.min(health[rival]-baseDamage,rawBonusDamage);
  if(exchange){
    const damage=[...exchange.damage],healing=[...exchange.healing];
    damage[player]+=potentialDamage;healing[player]+=rawBaseHealing;
    const base=exchangeRawHealth({...exchange,damage,healing}).map(clampHp);
    baseDamage=health[rival]-base[rival];baseHealing=base[player]-health[player];
    damage[player]+=rawBonusDamage;healing[player]+=rawBonusHealing;
    exchange={...exchange,damage,healing};
    const final=exchangeRawHealth(exchange).map(clampHp);
    perfectComboDamage=base[rival]-final[rival];perfectRecoveryHealing=final[player]-base[player];
  }
  const damage=baseDamage+perfectComboDamage,healing=baseHealing+perfectRecoveryHealing;
  health[rival]-=damage;health[player]+=healing;
  const dart={...parsed,kind,duplicate,move:chooseMove(state),level,delta:kind==="recovery"?healing:damage,damage,baseDamage,perfectCombo,perfectComboDamage,
    healing,baseHealing,perfectRecovery,perfectRecoveryHealing,bonus,fullRecovery,ringTier,streakCount:count,actionCause:dartActionCause(level,ringTier),
    ...(state.balanceMode==="tactical"?{clutchHealing}:{}),...(exchange?{rawDamage,rawHealing,rawBaseDamage:potentialDamage,rawPerfectComboDamage:rawBonusDamage,provisional:true}:{}),
    ...(redistributed.trait?{trait:redistributed.trait}:{}),...(paceBonus?{paceBonus}:{}),
  };
  const events=[{type:"dart",...dart,playerIndex:player}];
  if(bonus)events.push({type:"big-hit",...dart,playerIndex:player});
  const darts=[...state.visit.darts,dart],completed=darts.length===RETRO_COMBAT_DARTS;
  const next={...state,health,exchange,visit:{...state.visit,darts,streak:{kind:count?kind:null,count}}};
  if(exchange){
    if(completed&&exchange.phase==="reply")return completeExchange(next,events);
    const winner=exchangeWinner(next,false);
    if(winner!==null)return finishRound(next,winner,events);
    if(completed)return result({...next,status:"waiting-takeout"},[...events,{type:"takeout-required",visitId:state.visit.id}]);
  }else{
    if(health[rival]===0)return finishRound(next,player,events);
    if(completed)return result({...next,status:"waiting-takeout"},[...events,{type:"takeout-required",visitId:state.visit.id}]);
  }
  return result(next,events);
}
function applyFinisher(state, parsed) {
  const success = parsed.number === state.finisherTarget;
  const dart = { ...parsed, kind: success ? "finisher" : "finisher-miss", move: chooseMove(state), level: 0, delta: 0, damage: 0, baseDamage: 0, perfectCombo: false, perfectComboDamage: 0, healing: 0, bonus: null,
    fullRecovery: false, ringTier: 0, streakCount: 0, actionCause: null };
  const darts = [...state.visit.darts, dart], exhausted = darts.length === RETRO_COMBAT_DARTS, pending = !success && !exhausted;
  const events = [{ type: "dart", ...dart, playerIndex: state.activePlayerIndex }];
  if(success) events.push(finishEvent(state, "dart", parsed.segment));
  else if(exhausted) events.push({type:"finisher-skipped",playerIndex:state.activePlayerIndex});
  if(!pending) events.push({ type: "takeout-required", visitId: state.visit.id });
  return result({ ...state, finisherPending: pending, finisherPlayed: success, finisherTarget: pending ? state.finisherTarget : null, status: pending ? "waiting-finisher" : "waiting-takeout", visit: { ...state.visit, darts } }, events);
}
export function reduceRetroCombat(state, event) {
  if (!validEvent(state, event)) return result(state);
  if (event.type === "begin") {
    if (state.status !== "waiting-board-empty" || event.empty !== true) return result(state);
    const next = startRound(recorded(state, event));
    return result(next, [{ type: "round-start", round: next.round }, { type: "visit-start", visitId: next.visit.id }]);
  }
  if (event.type === "dart") {
    const parsed = normalizeRetroCombatSegment(event.segment);
    if (!parsed || !["active-visit", "waiting-finisher"].includes(state.status) || !playerMatches(state, event) ||
      event.dartIndex !== state.visit.darts.length) return result(state);
    const accepted = recorded(state, event);
    return state.status === "waiting-finisher" ? applyFinisher(accepted, parsed) : applyDart(accepted, parsed);
  }
  if (event.type === "takeout") {
    const earlyTakeout = state.status === "active-visit" && state.visit.darts.length > 0 && event.confirmed === true;
    if ((!earlyTakeout && !["waiting-takeout", "waiting-finisher"].includes(state.status)) || event.empty !== true || !playerMatches(state, event)) return result(state);
    let settled=state;
    let events=state.finisherPending?[{type:"finisher-skipped",playerIndex:state.activePlayerIndex},{type:"takeout-required",visitId:state.visit.id}]:[];
    // A confirmed early removal is also the completion of a response. Never
    // grant an extra scoring visit or replay an already confirmed result.
    if(earlyTakeout&&state.exchange?.phase==="reply"){
      const outcome=completeExchange(state,[],false);settled=outcome.state;
      const roundResult={health:settled.health,wins:settled.wins,roundWinner:settled.roundWinner,matchWinner:settled.matchWinner,finisherPending:false};
      events=outcome.events.filter(e=>e.type!=="takeout-required").map(e=>({...e,roundResult}));
    }
    // Only confirmed visits count: correction/undo may remove a combo before takeout.
    const comboPlayers=state.perfectComboPlayers??[], playerId=state.players[state.activePlayerIndex].id;
    const perfectComboPlayers=state.visit.darts.some(dart=>dart.perfectCombo)&&!comboPlayers.includes(playerId)?[...comboPlayers,playerId]:comboPlayers;
    const accepted=recorded({...settled,perfectComboPlayers,finisherPending:false,finisherTarget:null},event);
    events.push({type:"takeout-confirmed",visitId:state.visit.id,early:earlyTakeout});
    if(settled.matchWinner!==null)return result({...accepted,status:"series-over"},events);
    // Alternate the opener of every completed pair. The respondent may start
    // the next pair, but only after confirmed physical removal.
    const nextPlayer=settled.exchange?.phase==="reply"?state.activePlayerIndex:1-state.activePlayerIndex;
    const next=settled.roundWinner===null?startVisit(accepted,nextPlayer):startRound(accepted);
    if(settled.roundWinner!==null||settled.exchange?.draw)events.push({type:"round-start",round:next.round,suddenDeath:!!settled.exchange?.draw});
    return result(next, [...events, { type: "visit-start", visitId: next.visit.id }]);
  }
  if (event.type === "correct-physical-visit") {
    if (event.confirmed !== true || event.source !== "human" || !playerMatches(state, event) ||
      !["active-visit", "waiting-finisher", "waiting-takeout"].includes(state.status) ||
      !Array.isArray(event.segments) || event.segments.length < state.visit.darts.length ||
      event.segments.length < 1 || event.segments.length > RETRO_COMBAT_DARTS) return result(state);
    const parsedDarts = event.segments.map(normalizeRetroCombatSegment);
    if (parsedDarts.some(dart => !dart)) return result(state);
    let next = { ...recorded(state, event), ...state.visit.before, status: "active-visit",
      roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false, finisherTarget: null,
      generation: state.generation + 1, visit: { ...state.visit, darts: [], streak: { kind: null, count: 0 } } };
    // Replay the physical list, not the old scoring list: a changed KO can
    // make a former cosmetic/ignored dart score, or vice versa.
    for (const parsed of parsedDarts) {
      if (next.status === "waiting-takeout") break;
      next = (next.status === "waiting-finisher" ? applyFinisher(next, parsed) : applyDart(next, parsed)).state;
    }
    return result(next, [{ type: "visit-rebuilt", visitId: next.visit.id }]);
  }
  if (event.type === "correct-last" || event.type === "undo-last") {
    if (!["active-visit", "waiting-finisher", "waiting-takeout"].includes(state.status) || !playerMatches(state, event) ||
      !state.visit.darts.length) return result(state);
    const scoringDarts = state.visit.darts.filter((dart) => !dart.kind.startsWith("finisher"));
    const cosmeticExists = scoringDarts.length !== state.visit.darts.length;
    // The controller must explicitly attest that physical extras were safely synchronized.
    if (event.dartIndex !== scoringDarts.length - 1 || (cosmeticExists && event.confirmed !== true)) return result(state);
    const parsed = event.type === "correct-last" ? normalizeRetroCombatSegment(event.segment) : null;
    if (event.type === "correct-last" && !parsed) return result(state);
    const accepted = recorded(state, event);
    let next = { ...accepted, ...state.visit.before, status: "active-visit", roundWinner: null, matchWinner: null, finisherPending: false, finisherPlayed: false, finisherTarget: null,
      generation: state.generation + 1, visit: { ...state.visit, darts: [], streak: { kind: null, count: 0 } } };
    const darts = scoringDarts.slice(0, -1);
    darts.forEach((dart) => { next = applyDart(next, normalizeRetroCombatSegment(dart.segment)).state; });
    if (parsed) next = applyDart(next, parsed).state;
    return result(next, [{ type: "visit-rebuilt", visitId: next.visit.id }]);
  }
  if (event.type === "pause" && ["active-visit", "waiting-finisher", "waiting-takeout"].includes(state.status)) {
    return result({ ...recorded(state, event), status: "paused", pausedFrom: state.status, generation: state.generation + 1 }, [{ type: "paused" }]);
  }
  if (event.type === "resume" && state.status === "paused" && event.confirmed === true) {
    return result({ ...recorded(state, event), status: state.pausedFrom, pausedFrom: null, generation: state.generation + 1 }, [{ type: "resumed" }]);
  }
  if (event.type === "quit" && event.confirmed === true && !["quit", "series-over"].includes(state.status)) {
    return result({ ...recorded(state, event), status: "quit", finisherPending: false, finisherTarget: null, generation: state.generation + 1 }, [{ type: "quit" }]);
  }
  if (event.type === "rematch" || event.type === "reset") {
    if (event.confirmed !== true || (event.type === "rematch" && state.status !== "series-over")) return result(state);
    return result(createRetroCombatState({ players: state.players, difficulty: state.difficulty, bestOf: state.bestOf,
      seed: randomStep(state.rngState).seed, generation: state.generation + 1,roundMode:state.roundMode,balanceMode:state.balanceMode,traits:state.traits,paceMode:state.paceMode }), [{ type: "reset" }]);
  }
  return result(state);
}
