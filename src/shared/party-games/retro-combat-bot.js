import { SEGMENT_ORDER } from "../dartboard-geometry.js";
import { sampleBotDart } from "./bot-engine.js";
import {getRetroCombatComboProgress,getRetroCombatScoringHealth,getRetroCombatBalance,getRetroCombatPaceBonus,previewRetroCombatImpact} from "../../domain/retro-combat-rules.js";

// Model the same calibrated scatter the real throw uses. Independent fixed
// samples are an offline probability table, never the live random stream.
// A reflected, rotated distribution keeps equivalent board locations equal.
const RINGS=["S","D","T"],ORDER=SEGMENT_ORDER,INDEX=new Map(ORDER.map((n,i)=>[n,i]));
const AIM_TABLE=new Map(),PLAN_CACHE=new WeakMap();
function estimateAim(level,ring,number){
  const key=`${level}:${ring}:${number}`;
  if(AIM_TABLE.has(key))return AIM_TABLE.get(key);
  const baseKey=`${level}:${ring}:relative`;
  let relative=AIM_TABLE.get(baseKey);
  if(!relative){
    const counts=new Map();let seed=(0x83a1e711+level*3571)>>>0;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const add=(code)=>counts.set(code,(counts.get(code)??0)+1);
    for(let i=0;i<2048;i++){
      const {segment}=sampleBotDart({level,target:ring+ORDER[0],random});
      if(segment==="MISS"||segment.endsWith("25")){add(segment);add(segment);continue;}
      const offset=INDEX.get(Number(segment.slice(1)));add(segment[0]+offset);add(segment[0]+((20-offset)%20));
    }
    relative=[...counts].map(([code,n])=>[code,n/4096]);AIM_TABLE.set(baseKey,relative);
  }
  const center=INDEX.get(number),outcomes=new Map();
  for(const [code,p] of relative){const segment=code==="MISS"||code.endsWith("25")?code:code[0]+ORDER[(center+Number(code.slice(1)))%20];outcomes.set(segment,p);}
  AIM_TABLE.set(key,outcomes);return outcomes;
}
const hpClamp=hp=>Math.max(0,Math.min(100,hp));
// Fair's chooser sees the same scoring information available to an opener,
// never the opponent's provisional reply damage, healing, or actual RNG.
export function retroBotPlanningState(state){
  const health=getRetroCombatScoringHealth(state);
  if(!state.exchange)return state;
  const p=state.activePlayerIndex;
  const planningEnemyRaw=state.planningEnemyRaw??state.exchange.startHealth[1-p]-state.exchange.damage[p];
  return {...state,health,planningEnemyRaw,exchange:{...state.exchange,phase:"opening",startHealth:health,damage:[0,0],healing:[0,0]}};
}
function impact(state,segment){
  const number=Number(segment.slice(1));return previewRetroCombatImpact(state,{number,ring:segment[0]});
}
function outcome(state,segment,score){
  const p=state.activePlayerIndex,r=1-p,health=[...getRetroCombatScoringHealth(state)];
  health[p]=hpClamp(health[p]+score.rawHealing);health[r]=hpClamp(health[r]-score.rawDamage);
  const dart={kind:score.kind,number:Number(segment.slice(1)),ring:segment[0],perfectCombo:score.perfectCombo,perfectRecovery:score.perfectRecovery,trait:score.redistributed.trait};
  const visit={...state.visit,darts:[...state.visit.darts,dart],streak:{kind:score.count?score.kind:null,count:score.count}};
  return {...state,health,visit,...(state.exchange?{planningEnemyRaw:state.planningEnemyRaw-score.rawDamage}:{}),exchange:state.exchange?{...state.exchange,startHealth:health,damage:[0,0],healing:[0,0]}:null};
}
function scoreImpact(base,result){
  const damage=Math.min(base.enemy,result.rawDamage),healing=Math.min(100-base.hp,result.rawHealing);
  // In Fair an opener may legitimately score beyond projected zero to
  // offset the rival's still-unknown recovery. Bound this using public
  // rules and cumulative own damage only, never actual rival healing.
  const excess=base.fair?Math.min(Math.max(0,base.recoveryCap+Math.min(0,base.enemyRaw)),Math.max(0,result.rawDamage-damage)):0;
  // Stronger bots trade damage for survival only when genuinely critical;
  // the lower-level conservative recovery margin is wider.
  let healWeight;
  if(base.level>=8){healWeight=0.6+0.07*Math.max(0,25-base.hp);}
  else if(base.level>=5){healWeight=0.6+0.06*Math.max(0,40-base.hp);}
  else{healWeight=0.6+0.04*Math.max(0,55-base.hp);}
  // Direct KO is more useful than excess damage. A Fair KO is only a
  // scoring-basis projection, not a guaranteed win or response exploit.
  let ko=0;
  if(base.enemy>0&&damage>=base.enemy){ko=base.fair?12:25;}
  return damage+0.65*excess+healing*healWeight+ko;
}
function comboPotential(state,level,score,segment){
  const left=2-state.visit.darts.length;if(left<=0||score.kind==="blocked")return 0;
  const combo=getRetroCombatComboProgress(state,score.kind),number=Number(segment.slice(1));
  if(!combo.possible||!combo.missingTargets.includes(number))return 0;
  const next=combo.missingTargets.filter(n=>n!==number);
  if(next.length!==left)return 0;
  let probability=1;
  for(const n of next){let best=0;for(const ring of RINGS){const dist=estimateAim(level,ring,n);let p=0;for(const r of RINGS){p+=dist.get(r+n)??0;}best=Math.max(best,p);}probability*=best;}
  const rules=getRetroCombatBalance(state);return probability*(score.kind==="attack"?rules.perfectComboDamage:rules.perfectComboHealing)*0.55;
}
function recoveryAimNumbers(canAimRecovery,healCombo,recovery){
  if(!canAimRecovery){return [];}
  return healCombo.possible&&healCombo.hits>0?healCombo.missingTargets:recovery;
}
function rank(state,level){
  const p=state.activePlayerIndex,h=getRetroCombatScoringHealth(state),balance=getRetroCombatBalance(state),base={level,hp:h[p],enemy:h[1-p],fair:!!state.exchange,enemyRaw:state.planningEnemyRaw??h[1-p],recoveryCap:3*(balance.recovery.at(-1)+(balance.clutchHealing??0))+balance.perfectComboHealing};
  const targets=state.visit.targets.attack.concat(state.visit.targets.recovery),scores=new Map();
  for(const number of targets)for(const ring of RINGS){const seg=ring+number,score=impact(state,seg);scores.set(seg,{score,value:scoreImpact(base,score)+comboPotential(state,level,score,seg)});}
  const choices=[];
  const attack=state.visit.targets.attack,recovery=state.visit.targets.recovery;
  const attackCombo=getRetroCombatComboProgress(state,"attack"),healCombo=getRetroCombatComboProgress(state,"recovery");
  // Respect an actual in-progress combo; after a miss there is no such
  // restriction. At full HP, do not choose a meaningless healing target.
  const immediateKo=base.enemy<=getRetroCombatBalance(state).attack.at(-1)+getRetroCombatPaceBonus(state);
  const streak=state.visit.streak;
  // Proven strong-bot incumbent safeguard: no gratuitous defensive detours
  // while a near-KO attack or attack streak is available. The planner still
  // picks actual ring/number, applies traits and evaluates remaining darts.
  const canAimRecovery=base.hp<100&&(level<8||base.hp<=35&&!immediateKo&&
    (streak.kind==="recovery"||(streak.kind!=="attack"&&base.hp<=25)));
  const aimNumbers=(attackCombo.possible&&attackCombo.hits>0&&!immediateKo?attackCombo.missingTargets:attack)
    .concat(recoveryAimNumbers(canAimRecovery,healCombo,recovery));
  for(const number of aimNumbers)for(const ring of RINGS){
    const target=ring+number,dist=estimateAim(level,ring,number);let value=0,hit=0,representative=null,representativeP=0;
    for(const [seg,obj] of scores){const probability=dist.get(seg)??0;if(!probability){continue;}value+=probability*obj.value;hit+=probability;
      if(probability>representativeP){representative=seg;representativeP=probability;}}
    // Wide single bias progressively disappears; keeps low skill choices
    // conservative without forcing the outcome or changing scatter.
    if(ring!=="S")value-=Math.max(0,8-level)*0.16;
    if(representative===null||1-hit>representativeP){representative="MISS";representativeP=1-hit;}
    choices.push({target,value,representative,score:scores.get(representative)?.score??impact(state,"MISS"),hit,representativeP});
  }
  return choices.sort((a,b)=>b.value-a.value||((a.target.startsWith("S"))?0:1)-((b.target.startsWith("S"))?0:1)||Number(a.target.slice(1))-Number(b.target.slice(1))||a.target.localeCompare(b.target));
}
// Bounded 3-dart beam forecast: compare the two most promising immediate
// choices using a representative outcome and greedy continuation. This is
// deliberately not a full stochastic minimax; the real throw always samples
// fresh noise. Combo completion is additionally valued by explicit remaining
// distinct-target probabilities, not by an impossible combo after a miss.
function forecast(state,choice,level){
  let value=choice.value,weight=0.4,current=state,next=choice;
  while(current.visit.darts.length<2){
    current=outcome(current,next.representative,next.score);
    const health=getRetroCombatScoringHealth(current);
    if(!current.exchange&&health[1-current.activePlayerIndex]===0)break;
    next=rank(current,level)[0];if(!next)break;
    value+=weight*next.value;weight*=0.5;
  }
  return value;
}
export function chooseRetroCombatBotTarget(state) {
  const player=state.players[state.activePlayerIndex];
  if(player.kind!=="bot"||!["active-visit","waiting-finisher"].includes(state.status))return null;
  if(state.status==="waiting-finisher")return "S"+state.finisherTarget;
  if(PLAN_CACHE.has(state))return PLAN_CACHE.get(state);
  const publicState=retroBotPlanningState(state),level=player.botLevel,ranked=rank(publicState,level);
  let best=ranked[0],bestValue=best?forecast(publicState,best,level):-Infinity;
  for(const choice of ranked.slice(1,2)){const value=forecast(publicState,choice,level);if(value>bestValue+1e-8){best=choice;bestValue=value;}}
  const target=best?.target??null;PLAN_CACHE.set(state,target);return target;
}


// The production chooser is unchanged from R4. These named aliases expose
// existing pure model helpers to the isolated experimental benchmark only.
export {chooseRetroCombatBotTarget as chooseRetroCombatBotTargetR4,estimateAim as retroBotEstimateAim,impact as retroBotImpact,outcome as retroBotOutcome,rank as retroBotRank,scoreImpact as retroBotScoreImpact,hpClamp as retroBotHpClamp};

export function sampleRetroCombatBotDart(state,random){
  const target=chooseRetroCombatBotTarget(state);if(!target)return null;
  return sampleBotDart({level:state.players[state.activePlayerIndex].botLevel,target,random});
}
