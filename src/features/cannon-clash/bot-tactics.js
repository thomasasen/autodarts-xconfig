// Local, fictional arcade scoring only. The same geometry/scatter engine
// still throws each dart; the planner never inspects the actual throw RNG.
import { sampleBotDart } from "../../shared/party-games/bot-engine.js";
import { cannonClashVisitDamage, CANNON_CLASH_TACTIC_VISIT_CAP, CANNON_CLASH_TACTIC_TARGETS } from "../../domain/cannon-clash-match.js";
import { getOpponentTeam } from "../../domain/cannon-clash-rules.js";
import { cannonClashBotTarget } from "./logic.js";

const AIMS = Object.freeze(["T20","D25","S25", ...Array.from({length:20},(_,i)=>["S","D","T"].map(b=>b+(i+1))).flat().filter(aim=>aim!=="T20")]);
const RADIAL_STEPS=32, ANGULAR_STEPS=40, SAMPLE_COUNT=RADIAL_STEPS*ANGULAR_STEPS, MAX_MODELS=8, EPSILON=1e-10;
// Retain the proven incumbent within small finite-sample near-ties instead
// of changing aim for noise. These margins are not confidence intervals.
const MIN_PROBABILITY_GAIN=.015, MIN_MEAN_GAIN=.25;
const scatterByLevel=new Map(), models=new Map();
// The scatter sampler consumes two independent uniforms per dart. A
// stratified radial/angular integration grid with an angular count divisible
// by 20 avoids bias toward particular wedges on the rotationally symmetric
// board. The actual dart still draws independent, unmodified random values.
function integrationSample(){
  let sample=0, radial=true;
  return ()=>{
    const r=Math.floor(sample/ANGULAR_STEPS),a=sample%ANGULAR_STEPS;
    if(radial){radial=false;return (r+.5)/RADIAL_STEPS;}
    radial=true;sample++;
    return (a+.25+(r*.618033988749895)% .5)/ANGULAR_STEPS;
  };
}

// Common integration samples make comparison across aim points reproducible,
// without consuming or predicting the independent real dart draws.
function distribution(level){
  if(scatterByLevel.has(level))return scatterByLevel.get(level);
  const scatter=AIMS.map(aim=>{
    const random=integrationSample(), counts=new Map();
    for(let i=0;i<SAMPLE_COUNT;i++){
      const d=sampleBotDart({level,target:aim,random});
      const previous=counts.get(d.segment);
      if(previous)previous.weight++;else counts.set(d.segment,{segment:d.segment,score:d.score,weight:1});
    }
    return {aim, outcomes:[...counts.values()]};
  });
  scatterByLevel.set(level,scatter);return scatter;
}

function modelFor(level,target){
  const key=level+":"+(target??"none");
  if(models.has(key)){const model=models.get(key);models.delete(key);models.set(key,model);return model;}
  const plan={rows:new Map(),expected:new Map(),goal:new Map(),incumbent:new Map()};
  const scatter=distribution(level);
  for(const used of [0,15,30]){
    plan.incumbent.set(used,cannonClashBotTarget(level,target,used));
    plan.rows.set(used,scatter.map(({aim,outcomes})=>{
      const grouped=new Map();
      for(const dart of outcomes){
        const strike=cannonClashVisitDamage(dart.score,dart.segment,target,used);
        const nextUsed=used+strike.bonus, key=strike.damage+":"+nextUsed;
        const old=grouped.get(key);
        if(old)old.weight+=dart.weight;else grouped.set(key,{damage:strike.damage,used:nextUsed,weight:dart.weight});
      }
      return {aim, outcomes:[...grouped.values()]};
    }));
  }
  models.set(key,plan);if(models.size>MAX_MODELS)models.delete(models.keys().next().value);
  return plan;
}

function expected(plan,darts,used){
  if(darts<=0)return {aim:"T20",mean:0};
  const key=darts+":"+used;
  if(plan.expected.has(key))return plan.expected.get(key);
  let best={aim:"T20",mean:-1},incumbent=null;
  for(const row of plan.rows.get(used)){
    let sum=0;
    for(const outcome of row.outcomes){
      sum+=outcome.weight*(outcome.damage+expected(plan,darts-1,outcome.used).mean);
    }
    const mean=sum/SAMPLE_COUNT;
    if(row.aim===plan.incumbent.get(used))incumbent={aim:row.aim,mean};
    if(mean>best.mean+EPSILON)best={aim:row.aim,mean};
  }
  if(incumbent&&best.mean-incumbent.mean<MIN_MEAN_GAIN)best=incumbent;
  plan.expected.set(key,best);return best;
}

// A target within the visit can win; optimize completion probability over
// every legal aim and future dart. In a reply to a known tie-break score, an
// exact draw is valued at half a win (a neutral next-round estimate). If
// completion is impossible or already certain, maximize expected damage.
function optimize(plan,darts,used,need,allowTie){
  if(need<=0)return {...expected(plan,darts,used),value:1};
  if(darts<=0)return {aim:"T20",mean:0,value:allowTie&&need===1?.5:0};
  const maxDamage=darts*60+Math.min(darts*15,CANNON_CLASH_TACTIC_VISIT_CAP-used);
  if(need-(allowTie?1:0)>maxDamage)return {...expected(plan,darts,used),value:0};
  const key=[darts,used,need,Number(allowTie)].join(":");
  if(plan.goal.has(key))return plan.goal.get(key);
  let best={aim:"T20",mean:-1,value:-1},incumbent=null;
  for(const row of plan.rows.get(used)){
    let sum=0, valueSum=0;
    for(const outcome of row.outcomes){
      const continuation=optimize(plan,darts-1,outcome.used,need-outcome.damage,allowTie);
      valueSum+=outcome.weight*continuation.value;
      sum+=outcome.weight*(outcome.damage+continuation.mean);
    }
    const value=valueSum/SAMPLE_COUNT,mean=sum/SAMPLE_COUNT;
    if(row.aim===plan.incumbent.get(used))incumbent={aim:row.aim,mean,value};
    if(value>best.value+EPSILON||(Math.abs(value-best.value)<=EPSILON&&mean>best.mean+EPSILON))best={aim:row.aim,mean,value};
  }
  if(incumbent&&best.value-incumbent.value<MIN_PROBABILITY_GAIN&&!(Math.abs(best.value-incumbent.value)<=EPSILON&&best.mean-incumbent.mean>=MIN_MEAN_GAIN))best=incumbent;
  plan.goal.set(key,best);return best;
}

export function chooseCannonClashBotTarget(level,state){
  const visit=state?.currentVisit;
  if(!visit||state.phase!=="visit")return "T20";
  const remaining=Math.max(0,Math.min(3,state.dartsPerVisit-visit.darts.length));
  if(!remaining)return "T20";
  const other=getOpponentTeam(visit.team);
  const tacticTarget=state.tieBreak?null:visit.target??null;
  const bonus=tacticTarget==null?0:visit.bonus??0;
  // Only rule-valid bonus totals enter the planner.
  let used;
  if(bonus<=0)used=0;
  else if(bonus>=30)used=30;
  else used=15;
  const plan=modelFor(level,tacticTarget);
  if(state.tieBreak){
    const opponentScore=state.tieBreak.scores[other];
    if(opponentScore==null)return expected(plan,remaining,used).aim;
    return optimize(plan,remaining,used,opponentScore-visit.visitTotal+1,true).aim;
  }
  const need=state.teams[other].xp;
  return optimize(plan,remaining,used,need,false).aim;
}


// R5: bounded forecast of the next *team* visit, not hidden future throws.
// An unknown future tactic target is integrated over the public target set;
// the match seed and future target sequence are deliberately never read.
const FORECAST_VISITS=640, LOOKAHEAD_MIN_GAIN=.03, FUTURE_DISCOUNT=.92;
const forecasts=new Map(), lookaheads=new Map();
const forecastRng=seed=>()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/2**32;
};
function remember(cache,key,value,max){
  if(cache.has(key)){cache.delete(key);}cache.set(key,value);
  if(cache.size>max)cache.delete(cache.keys().next().value);
  return value;
}
function forecast(level,targetMode){
  const key=level+":"+targetMode;
  if(forecasts.has(key))return remember(forecasts,key,forecasts.get(key),64);
  const histogram=new Float64Array(211), random=forecastRng(0x27d4eb2d+level);
  for(let i=0;i<FORECAST_VISITS;i++){
    const target=targetMode==="unknown"?CANNON_CLASH_TACTIC_TARGETS[i%CANNON_CLASH_TACTIC_TARGETS.length]:targetMode;
    let damage=0, bonus=0;
    for(let n=0;n<3;n++){
      // Forecast a plausible mean-oriented target policy, not the opponent's
      // private strategy. The weakest profile benefits from centering the dart.
      const aim=(target==null||bonus>=30)&&level===1?"S25":cannonClashBotTarget(level,target,bonus);
      const hit=sampleBotDart({level,target:aim,random}), strike=cannonClashVisitDamage(hit.score,hit.segment,target,bonus);
      damage+=strike.damage;bonus+=strike.bonus;
    }
    histogram[damage]+=1/FORECAST_VISITS;
  }
  const tails=new Float64Array(212);
  for(let n=210;n>=0;n--)tails[n]=tails[n+1]+histogram[n];
  return remember(forecasts,key,{histogram,tails},64);
}
function chanceAtLeast(model,need){
  if(need<=0)return 1;
  return need>210?0:Math.min(1,model.tails[need]);
}
function playerLevel(state,team,offset,roster,humanPpr){
  const group=state.teams[team],id=group.playerIds[(group.nextPlayerIndex+offset)%group.playerIds.length];
  const player=roster.find(entry=>entry.id===id);
  if(!player)return null;
  if(player.kind==="bot")return Number.isInteger(player.botLevel)&&player.botLevel>=1&&player.botLevel<=11?player.botLevel:null;
  // Human strength is only a coarse proxy from the visible lobby setting.
  if(player.kind==="human"&&[20,54,90].includes(humanPpr))return Math.min(11,Math.max(1,Math.round(humanPpr/10)-1));
  return null;
}
function lookaheadFor(level,state,context){
  const visit=state.currentVisit,team=visit.team,other=getOpponentTeam(team);
  const ownXp=state.teams[team].xp;
  const fair=state.play?.finish==="fair", firstInPair=fair&&state.visitSequence%2===1;
  const tactic=Boolean(state.play?.tactics);
  const currentTarget=visit.target??null, unknownTarget=tactic?"unknown":null;
  const nextLevel=playerLevel(state,team,0,context.roster,context.humanPpr);
  const opposingLevel=playerLevel(state,other,0,context.roster,context.humanPpr);
  const secondOpposingLevel=firstInPair?playerLevel(state,other,1,context.roster,context.humanPpr):opposingLevel;
  if(!nextLevel||!opposingLevel||!secondOpposingLevel)return null;
  const opponentTarget=firstInPair?currentTarget:unknownTarget;
  let phase;
  if(fair)phase=firstInPair?"first":"reply";
  else phase="classic";
  const key=[level,currentTarget,phase,ownXp,nextLevel,opposingLevel,secondOpposingLevel,opponentTarget,unknownTarget].join(":");
  if(lookaheads.has(key))return remember(lookaheads,key,lookaheads.get(key),8);
  // For ordinary scoring, the next player's actual R4 finite-horizon
  // completion probability is available without guessing their future aim.
  // Unknown tactical targets still use the public-target mixture estimate.
  const teammate=tactic?forecast(nextLevel,unknownTarget):null;
  const nextPlan=tactic?null:modelFor(nextLevel,null);
  const rival=tactic||firstInPair?forecast(opposingLevel,opponentTarget):null;
  let risk;
  if(tactic)risk=chanceAtLeast(rival,ownXp);
  else if(ownXp>180)risk=0;
  else risk=optimize(modelFor(opposingLevel,null),3,0,ownXp,false).value;
  const nextChanceMemo=new Map();
  function nextChance(need){
    if(need<=0)return 1;
    if(nextChanceMemo.has(need))return nextChanceMemo.get(need);
    let value;
    if(tactic)value=chanceAtLeast(teammate,need);
    else if(need>180)value=0;
    else value=optimize(nextPlan,3,0,need,false).value;
    nextChanceMemo.set(need,value);return value;
  }
  let currentWin=1, futureWin=1-risk;
  if(fair&&firstInPair){
    // A provisional zero still allows the team's equal reply. If it also
    // reaches zero, the ensuing stechen is valued neutrally at half a win.
    currentWin=1-.5*risk;
    const secondRival=forecast(secondOpposingLevel,unknownTarget);
    futureWin=0;
    for(let damage=0;damage<=210&&damage<ownXp;damage++){
      futureWin+=rival.histogram[damage]*(1-.5*chanceAtLeast(secondRival,ownXp-damage));
    }
  }else if(fair){
    // In the next pair our side again receives its response, even if the
    // first side reaches zero; that opportunity is worth a possible draw.
    futureWin=1-.5*risk;
  }
  const plan=modelFor(level,currentTarget);
  const terminal=need=>need<=0?currentWin:FUTURE_DISCOUNT*futureWin*nextChance(need);
  return remember(lookaheads,key,{plan,terminal,memo:new Map()},8);
}
function projected(model,darts,used,need){
  if(darts<=0)return {aim:"T20",mean:0,value:model.terminal(need)};
  if(need<=0)return {...expected(model.plan,darts,used),value:model.terminal(need)};
  // If both complete team visits cannot reduce this pool to zero there is
  // no informative short-horizon result; prefer the proven R4 score policy.
  const ceiling=darts*60+Math.min(darts*15,30-used)+210;
  if(need>ceiling)return {...expected(model.plan,darts,used),value:0};
  const key=[darts,used,need].join(":");
  if(model.memo.has(key))return model.memo.get(key);
  const incumbentAim=optimize(model.plan,darts,used,need,false).aim;
  let best={aim:incumbentAim,mean:-1,value:-1},incumbent=null;
  for(const row of model.plan.rows.get(used)){
    let sum=0,valueSum=0;
    for(const outcome of row.outcomes){
      const next=projected(model,darts-1,outcome.used,need-outcome.damage);
      sum+=outcome.weight*(outcome.damage+next.mean);
      valueSum+=outcome.weight*next.value;
    }
    const value=valueSum/SAMPLE_COUNT,mean=sum/SAMPLE_COUNT;
    if(row.aim===incumbentAim)incumbent={aim:row.aim,mean,value};
    if(value>best.value+EPSILON||(Math.abs(value-best.value)<=EPSILON&&mean>best.mean+EPSILON))best={aim:row.aim,mean,value};
  }
  // No speculative switch if the bounded forecast only suggests a tiny gain.
  if(incumbent&&best.value-incumbent.value<LOOKAHEAD_MIN_GAIN)best=incumbent;
  model.memo.set(key,best);return best;
}
// Wider candidate retained for controlled research only; all normal
// game entry points use the evidence-gated wrapper below.
export function researchCannonClashBotTargetLookahead(level,state,context={}){
  const incumbent=chooseCannonClashBotTarget(level,state),visit=state?.currentVisit;
  if(!visit||state.phase!=="visit"||state.tieBreak||!Array.isArray(context.roster))return incumbent;
  const remaining=Math.max(0,Math.min(3,state.dartsPerVisit-visit.darts.length));
  const other=getOpponentTeam(visit.team), ownXp=state.teams[visit.team].xp, need=state.teams[other].xp;
  if(!remaining||ownXp<=0||need<=0||need>remaining*75+210)return incumbent;
  const bonusCapacity=visit.target==null?0:Math.min(remaining*15,CANNON_CLASH_TACTIC_VISIT_CAP-(visit.bonus??0));
  // Conservative boundary: for the strongest profiles when a finish is
  // out of reach, the R4 mean-damage policy is the supported estimate.
  if(level>=9&&need>remaining*60+bonusCapacity)return incumbent;
  const model=lookaheadFor(level,state,context);
  if(!model)return incumbent;
  const used=visit.target==null?0:Math.max(0,Math.min(30,visit.bonus??0));
  return projected(model,remaining,used,need).aim;
}

// Independent state-level improvement plus full-game parity was repeatable
// in Level 2 Classic without tactics. Other levels and Fair/stechen retain R4 until a new
// independent cohort supports broader activation.
export function chooseCannonClashBotTargetR5(level,state,context={}){
  if(level!==2||state?.play?.finish!=="classic"||state.play.tactics)return chooseCannonClashBotTarget(level,state);
  return researchCannonClashBotTargetLookahead(level,state,context);
}
