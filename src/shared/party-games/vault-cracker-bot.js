import { isReachableVaultCrackerTotal, VAULT_CRACKER_BOT_DART_MS, VAULT_CRACKER_BOT_TAKEOUT_MS, VAULT_CRACKER_CLOCK_MS, getActiveVault } from "../../domain/vault-cracker-rules.js";
import { BOT_PROFILES, sampleBotDart } from "./bot-engine.js";
import { SEGMENT_ORDER } from "../dartboard-geometry.js";

const targets = [
  ...Array.from({ length: 20 }, (_, i) => ({ target: `S${i + 1}`, score: i + 1, difficulty: 0 })),
  { target: "S25", score: 25, difficulty: 1 }, { target: "D25", score: 50, difficulty: 2 },
  ...Array.from({ length: 20 }, (_, i) => ({ target: `D${i + 1}`, score: 2 * (i + 1), difficulty: 1 })),
  ...Array.from({ length: 20 }, (_, i) => ({ target: `T${i + 1}`, score: 3 * (i + 1), difficulty: 1 })),
];
const MAX_NEED = 151;
const SAMPLE_COUNT = 8192;
const policies = new Map();
const sequencePolicies = new Map();
const MAX_SEQUENCE_POLICIES = 12;
const MIN_SEQUENCE_GAIN = 0.001;

function validNeed(need, dartsRemaining) {
  return Number.isInteger(need) && need >= 1 && need <= MAX_NEED &&
    Number.isInteger(dartsRemaining) && dartsRemaining >= 1 && dartsRemaining <= 3;
}

function attainableTargets(need, dartsRemaining) {
  const safe = targets.filter((entry) => entry.score <= need);
  const feasible = safe.filter((entry) => isReachableVaultCrackerTotal(need - entry.score, dartsRemaining - 1));
  return (feasible.length ? feasible : safe).sort((a, b) => Number(b.score === need) - Number(a.score === need) ||
    b.score - a.score || a.difficulty - b.difficulty);
}

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed + 0.5) / 4294967296;
  };
}

function outcomeDistributions(level) {
  // Isotropic scatter and equal sector widths make a rotated ring target
  // equivalent. Sample five canonical aims and rotate the classified sectors,
  // not the score, for the other numbers. No live RNG or geometry changes.
  const canonical = ["S20", "D20", "T20", "S25", "D25"];
  const samples = new Map(canonical.map((target, index) => {
    const random = seeded((level * 7919 + index * 104729 + 12345) >>> 0);
    const counts = new Map();
    for (let n = 0; n < SAMPLE_COUNT; n += 1) {
      const { segment } = sampleBotDart({ level, target, random });
      counts.set(segment, (counts.get(segment) ?? 0) + 1);
    }
    return [target, counts];
  }));
  return new Map(targets.map(({ target }) => {
    const number = Number(target.substring(1));
    const ring = target[0];
    const base = number === 25 ? target : ring + "20";
    const offset = number === 25 ? 0 : SEGMENT_ORDER.indexOf(number);
    const counts = new Uint16Array(61);
    for (const [segment, count] of samples.get(base)) {
      if (segment === "MISS") { counts[0] += count; continue; }
      const hit = Number(segment.substring(1));
      const rotated = hit === 25 ? 25 : SEGMENT_ORDER[(SEGMENT_ORDER.indexOf(hit) + offset) % 20];
      const factor = { S: 1, D: 2, T: 3 }[segment[0]];
      counts[rotated * factor] += count;
    }
    const outcomes = [];
    counts.forEach((count, score) => {
      if (count) outcomes.push({ score, probability: count / SAMPLE_COUNT });
    });
    return [target, outcomes];
  }));
}

// A visit has at most three darts; a bust or incomplete visit loses the
// partial sum. Plan using the calibrated scatter model without consuming the
// player's live RNG. Cache a bounded table per level: 3 x 151 decisions.
function buildPolicy(level) {
  const distributions = outcomeDistributions(level);
  const probabilities = Array.from({ length: 4 }, () => new Float64Array(MAX_NEED + 1));
  const decisions = Array.from({ length: 4 }, () => new Array(MAX_NEED + 1));
  for (const row of probabilities) row[0] = 1;
  for (let darts = 1; darts <= 3; darts += 1) {
    for (let need = 1; need <= MAX_NEED; need += 1) {
      let best = -1;
      for (const { target } of attainableTargets(need, darts)) {
        let probability = 0;
        for (const outcome of distributions.get(target)) {
          if (outcome.score <= need) {
            probability += outcome.probability * probabilities[darts - 1][need - outcome.score];
          }
        }
        // Stable ties retain the original legal, attainable route.
        if (probability > best + 1e-12) {
          best = probability;
          decisions[darts][need] = target;
        }
      }
      probabilities[darts][need] = Math.max(0, best);
    }
  }
  return {decisions,distributions,probabilities};
}

export function chooseVaultCrackerBotTarget(need, dartsRemaining, level) {
  if (!validNeed(need, dartsRemaining)) return null;
  // Preserve the deterministic legal-route helper when no skill is supplied.
  if (level === undefined) return attainableTargets(need, dartsRemaining)[0]?.target ?? null;
  if (!Number.isInteger(level) || !BOT_PROFILES[level - 1]) throw new RangeError("Invalid bot level");
  if (!policies.has(level)) policies.set(level, buildPolicy(level));
  return policies.get(level).decisions[dartsRemaining][need] ?? null;
}


// Bounded lookahead in actual Vault rules. A failed visit loses only the
// current partial sum; the next visit starts the same full code. A successful
// dart immediately advances to the next visible code if darts are left.
// Value is expected codes opened by the end of one/two visits (not a guarantee
// or a full 5-minute optimal-control promise). Keep the R4 route for model ties.
const aimIndex=new Map(targets.map(({target},index)=>[target,index]));
function planVisit(codes, boundary, policy) {
  const values=Array.from({length:4},()=>codes.map(code=>new Float64Array(code+1)));
  const picks=Array.from({length:4},()=>codes.map(code=>new Uint8Array(code+1)));
  const outcomes=targets.map(({target})=>policy.distributions.get(target));
  const continuation=new Float64Array(61);
  for(let darts=1;darts<=3;darts++){
    for(let i=codes.length-1;i>=0;i--){
      let following=0;
      if(i+1<codes.length){following=darts===1?boundary[i+1]:values[darts-1][i+1][codes[i+1]];}
      const completed=1+following;
      for(let need=1;need<=codes[i];need++){
        for(let score=0;score<=60;score++){
          if(score===need){continuation[score]=completed;}
          else if(score>need||darts===1){continuation[score]=boundary[i];}
          else{continuation[score]=values[darts-1][i][need-score];}
        }
        const fallback=aimIndex.get(policy.decisions[darts][need]);
        let bestValue=-1,bestAim=fallback,fallbackValue=0;
        for(let aim=0;aim<targets.length;aim++){
          if(targets[aim].score>need)continue; // never deliberately aim beyond the exact remaining total
          let value=0;for(const {score,probability} of outcomes[aim])value+=probability*continuation[score];
          if(aim===fallback)fallbackValue=value;
          if(value>bestValue+1e-12){bestAim=aim;bestValue=value;}
        }
        if(bestValue-fallbackValue<MIN_SEQUENCE_GAIN){bestAim=fallback;bestValue=fallbackValue;}
        values[darts][i][need]=bestValue;picks[darts][i][need]=bestAim;
      }
    }
  }
  return {picks,full:codes.map((code,i)=>values[3][i][code])};
}
// Policy iteration for expected scored seconds across the entire remaining
// code sequence. For a fixed policy within one visit the value is affine in
// the unknown restart cost: A + B*restart. The full-code restart value is
// A/(1-B), so we can evaluate a policy without simulating thousands of visits.
// A small iteration bound and ceiling prevent degenerate weak-bot estimates
// from holding up input. The time-budgeted progress policy is used when the
// estimated complete sequence does not comfortably fit the remaining clock.
const EXPECTED_TIME_LIMIT=1e9;
const DART_SECONDS=VAULT_CRACKER_BOT_DART_MS/1000;
const TAKEOUT_SECONDS=VAULT_CRACKER_BOT_TAKEOUT_MS/1000;
function planFinishTime(codes,policy){
  const values=Array.from({length:4},()=>codes.map(code=>new Float64Array(code+1)));
  const picks=Array.from({length:4},()=>codes.map(code=>new Uint8Array(code+1)));
  const outcomes=targets.map(({target})=>policy.distributions.get(target));
  const c=new Float64Array(61),r=new Float64Array(61);
  for(let i=codes.length-1;i>=0;i--){
    const code=codes[i],nextFull=i+1<codes.length?values[3][i+1][codes[i+1]]:0;
    if(nextFull>=VAULT_CRACKER_CLOCK_MS/1000){for(let d=1;d<=3;d++){for(let need=1;need<=code;need++){values[d][i][need]=EXPECTED_TIME_LIMIT;picks[d][i][need]=aimIndex.get(policy.decisions[d][need]);}}continue;}
    let restart=Math.min(EXPECTED_TIME_LIMIT,nextFull+30/Math.max(1e-8,policy.probabilities[3][code]));
    const constant=Array.from({length:4},()=>new Float64Array(code+1)),repeat=Array.from({length:4},()=>new Float64Array(code+1));
    for(let iteration=0;iteration<4;iteration++){
      for(let d=1;d<=3;d++){
        let success=0;
        if(i+1<codes.length){success=d>1?values[d-1][i+1][codes[i+1]]:TAKEOUT_SECONDS+nextFull;}
        for(let need=1;need<=code;need++){
          for(let score=0;score<=60;score++){
            if(score===need){c[score]=success;r[score]=0;}
            else if(score>need||d===1){c[score]=TAKEOUT_SECONDS;r[score]=1;}
            else{c[score]=constant[d-1][need-score];r[score]=repeat[d-1][need-score];}
          }
          const fallback=aimIndex.get(policy.decisions[d][need]);let bestCost=Infinity,bestDependent=0,bestConstant=0,bestAim=fallback,fc=0,fr=0,fv=Infinity;
          for(let aim=0;aim<targets.length;aim++){
            if(targets[aim].score>need)continue;
            let base=DART_SECONDS,prob=0;for(const {score,probability} of outcomes[aim]){base+=probability*c[score];prob+=probability*r[score];}
            const value=base+prob*restart;
            if(aim===fallback){fc=base;fr=prob;fv=value;}
            if(value<bestCost-1e-9){bestCost=value;bestDependent=prob;bestConstant=base;bestAim=aim;}
          }
          if(fv-bestCost<.02){bestAim=fallback;bestConstant=fc;bestDependent=fr;}
          constant[d][need]=bestConstant;repeat[d][need]=bestDependent;picks[d][i][need]=bestAim;
        }
      }
      const improved=Math.min(EXPECTED_TIME_LIMIT,constant[3][code]/Math.max(1e-12,1-repeat[3][code]));
      const converged=Math.abs(improved-restart)<Math.max(.001,restart*.0001);restart=improved;if(converged)break;
    }
    for(let d=1;d<=3;d++)for(let need=1;need<=code;need++)values[d][i][need]=Math.min(EXPECTED_TIME_LIMIT,constant[d][need]+repeat[d][need]*restart);
  }
  return {values,picks};
}
function sequencePolicy(level,codes,withFuture){
  const key=level+":"+codes.join(",");
  let result=sequencePolicies.get(key);
  if(result)sequencePolicies.delete(key);
  else{
    if(!policies.has(level))policies.set(level,buildPolicy(level));
    const one=planVisit(codes,codes.map(()=>0),policies.get(level));result={one:one.picks,oneFull:one.full};
  }
  if(withFuture&&!result.finish){const policy=policies.get(level);result.two=planVisit(codes,result.oneFull,policy).picks;result.finish=planFinishTime(codes,policy);}
  sequencePolicies.set(key,result);
  if(sequencePolicies.size>MAX_SEQUENCE_POLICIES)sequencePolicies.delete(sequencePolicies.keys().next().value);
  return result;
}

// Tuning preselection: meaningful paired progress/completion gain or material
// faster completion without a material loss of opened codes. Independent
// holdout validation may only remove cells, never add new ones.
const SEQUENCE_ENABLED={easy:new Set([7,8,9,10,11]),medium:new Set([11]),hard:new Set()};
export function isVaultCrackerSequenceEnabled(level,difficulty){return Object.hasOwn(SEQUENCE_ENABLED,difficulty)&&SEQUENCE_ENABLED[difficulty].has(level);}
function affordableDarts(dartsRemaining,remainingMs){
  return Number.isFinite(remainingMs)?Math.max(0,Math.min(dartsRemaining,Math.ceil(remainingMs/VAULT_CRACKER_BOT_DART_MS)-1)):dartsRemaining;
}
export function evaluateVaultCrackerSequenceTarget({codes,codeIndex,need,dartsRemaining,level,remainingMs,allowFutureVisits=true}={}){
  if(!validNeed(need,dartsRemaining))return null;
  const affordable=affordableDarts(dartsRemaining,remainingMs);
  const fallback=chooseVaultCrackerBotTarget(need,affordable,level);
  if(!fallback||!Number.isInteger(level)||!Array.isArray(codes)||codes.length!==5||new Set(codes).size!==codes.length||codes.some(code=>!Number.isInteger(code)||code<1||code>MAX_NEED||!isReachableVaultCrackerTotal(code))||
    !Number.isInteger(codeIndex)||codeIndex<0||codeIndex>=codes.length||need>codes[codeIndex]||!Number.isFinite(remainingMs))return fallback;
  // Exactly hitting zero means timeout before the throw. Never plan an
  // unaffordable dart or assume a complete second visit when budget is short.
  const nextFullVisit=allowFutureVisits&&remainingMs>affordable*VAULT_CRACKER_BOT_DART_MS+VAULT_CRACKER_BOT_TAKEOUT_MS+3*VAULT_CRACKER_BOT_DART_MS;
  const prepared=sequencePolicy(level,codes,allowFutureVisits);
  const timeFits=allowFutureVisits&&affordable===dartsRemaining&&prepared.finish.values[affordable][codeIndex][need]*1000<=remainingMs*.8;
  let picks;
  if(timeFits){picks=prepared.finish.picks;}
  else{picks=nextFullVisit?prepared.two:prepared.one;}
  return targets[picks[affordable][codeIndex][need]].target;
}

export function chooseVaultCrackerBotSequenceTarget(context={}){
  if(!validNeed(context.need,context.dartsRemaining))return null;
  if(context.allowFutureVisits===false||!isVaultCrackerSequenceEnabled(context.level,context.difficulty))return chooseVaultCrackerBotTarget(context.need,affordableDarts(context.dartsRemaining,context.remainingMs),context.level);
  return evaluateVaultCrackerSequenceTarget(context);
}

// All codes are visibly shown in the lobby's game HUD. Battle keeps a personal
// vault; shared mixed visits may have different skill, so only plan the active
// bot's own remaining darts rather than attributing its skill to a teammate.
export function chooseVaultCrackerBotTargetForState(state){
  const p=state?.players[state.activePlayerIndex];if(p?.kind!=="bot")return null;
  const v=getActiveVault(state);
  const allowFutureVisits=state.mode==="battle"||state.players.every(player=>player.kind==="bot"&&player.botLevel===p.botLevel);
  return chooseVaultCrackerBotSequenceTarget({difficulty:state.difficulty,codes:state.codes,codeIndex:v.codeIndex,need:state.codes[v.codeIndex]-state.visit.total,
    dartsRemaining:3-state.visit.darts.length,level:p.botLevel,remainingMs:v.remainingMs,allowFutureVisits});
}

export function vaultCrackerPlannerCacheInfo(){return {levels:policies.size,sequences:sequencePolicies.size,maxSequences:MAX_SEQUENCE_POLICIES};}

export function sampleVaultCrackerBotDart({need,dartsRemaining,level,random=Math.random,...context}) {
  const target=context.codes?chooseVaultCrackerBotSequenceTarget({need,dartsRemaining,level,...context}):chooseVaultCrackerBotTarget(need,dartsRemaining,level);
  return target ? sampleBotDart({ level, target, random }) : null;
}
