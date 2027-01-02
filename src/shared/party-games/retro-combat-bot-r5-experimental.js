// Experimental R5 policy. No production entry imports this module; it is
// evaluated by deterministic benchmark and focused unit tests only.
import {getRetroCombatScoringHealth,getRetroCombatBalance} from "../../domain/retro-combat-rules.js";
import {chooseRetroCombatBotTargetR4,retroBotPlanningState,retroBotEstimateAim as estimateAim,retroBotImpact as impact,retroBotOutcome as outcome,retroBotRank as rank,retroBotScoreImpact as scoreImpact,retroBotHpClamp as hpClamp} from "./retro-combat-bot.js";
const RINGS=["S","D","T"],TREE_CACHE=new WeakMap();

// R5 uses a bounded stochastic expectimax rollout, with independent model
// probabilities, not actual future darts. At most three root actions, three
// quantile representatives at intermediate chance nodes, and exact final
// dart expectation. The continuation policy re-evaluates the actual branch.
const TREE_WIDTH=3,ROOT_WIDTH=3,MIN_TREE_GAIN=1;
function weightedOutcomes(state,level,target){
  const dist=estimateAim(level,target[0],Number(target.slice(1))),p=state.activePlayerIndex;
  const h=getRetroCombatScoringHealth(state),balance=getRetroCombatBalance(state);
  const base={level,hp:h[p],enemy:h[1-p],fair:!!state.exchange,enemyRaw:state.planningEnemyRaw??h[1-p],recoveryCap:3*(balance.recovery.at(-1)+(balance.clutchHealing??0))+balance.perfectComboHealing};
  const branches=[];let hit=0;
  for(const n of [...state.visit.targets.attack,...state.visit.targets.recovery])for(const ring of RINGS){
    const segment=ring+n,probability=dist.get(segment)??0;if(!probability){continue;}const score=impact(state,segment);hit+=probability;
    branches.push({segment,probability,score,value:scoreImpact(base,score)});
  }
  if(hit<1-1e-10)branches.push({segment:"MISS",probability:Math.max(0,1-hit),score:impact(state,"MISS"),value:0});
  return branches.sort((a,b)=>a.value-b.value||a.segment.localeCompare(b.segment));
}
function quantileBranches(branches,width=TREE_WIDTH){
  if(branches.length<=width)return branches;
  const sampled=new Map();for(let i=0;i<width;i++){
    const q=(i+0.5)/width;let cumulative=0,chosen=branches.at(-1);
    for(const branch of branches){cumulative+=branch.probability;if(cumulative>=q){chosen=branch;break;}}
    sampled.set(chosen.segment,{...chosen,probability:(sampled.get(chosen.segment)?.probability??0)+1/width});
  }return [...sampled.values()];
}
function independentResponse(publicState,original){
  if(!publicState.exchange)return [];
  const p=publicState.activePlayerIndex,r=1-p,h=original.exchange.startHealth;
  // Public roster/initial HP, same target group and pair pressure. Human
  // opponent skill is deliberately a neutral model, not an observed claim.
  const level=original.players[r].kind==="bot"?original.players[r].botLevel:5;
  const neutral={...publicState,activePlayerIndex:r,health:[...h],planningEnemyRaw:h[p],exchange:{...publicState.exchange,startHealth:h,damage:[0,0],healing:[0,0]},visit:{...publicState.visit,darts:[],streak:{kind:null,count:0}}};
  const responses=[];
  // Three stratified model scenarios, independent of live RNG; fixed quantiles are
  // permuted by dart index, never sampled from the live random stream.
  for(let i=0;i<TREE_WIDTH;i++){
    let state=neutral,damage=0,healing=0;
    for(let d=0;d<3;d++){
      const target=rank(state,level)[0]?.target;if(!target)break;
      const branches=weightedOutcomes(state,level,target),q=((i+d*2)%TREE_WIDTH+0.5)/TREE_WIDTH;
      let cumulative=0,branch=branches.at(-1);for(const candidate of branches){cumulative+=candidate.probability;if(cumulative>=q){branch=candidate;break;}}
      damage+=branch.score.rawDamage;healing+=branch.score.rawHealing;state=outcome(state,branch.segment,branch.score);
    }
    responses.push({damage,healing,probability:1/TREE_WIDTH});
  }
  return responses;
}
function outcomeBonus(win,lose){
  if(win){return 10;}
  return lose?-10:0;
}
function responseValue(state,responses){
  if(!responses.length)return 0;
  const p=state.activePlayerIndex,h=getRetroCombatScoringHealth(state),rawEnemy=state.planningEnemyRaw??h[1-p];let value=0;
  for(const response of responses){const own=h[p]-response.damage,enemy=rawEnemy+response.healing;
    // Outcome risk after an equally informed hypothetical reply. If both
    // reach zero, the larger raw HP wins (equal = sudden death). Bounded
    // risk adjustment leaves R4 empirical action utility the primary term.
    const win=enemy<=0&&(own>0||own>enemy),lose=own<=0&&(enemy>0||enemy>own);
    value+=response.probability*(outcomeBonus(win,lose)+0.04*(hpClamp(own)-hpClamp(enemy)));
  }return value;
}
function rollout(state,level,target,responses){
  const last=state.visit.darts.length>=2,branches=weightedOutcomes(state,level,target),chance=last?branches:quantileBranches(branches);
  const immediate=branches.reduce((sum,branch)=>sum+branch.probability*branch.value,0);let continuation=0;
  for(const branch of chance){const next=outcome(state,branch.segment,branch.score),health=getRetroCombatScoringHealth(next);
    const terminal=last||(!next.exchange&&health[1-next.activePlayerIndex]===0);
    // Exact final outcome or bounded continuation. The next aim uses the
    // observed hypothetical outcome, including MISS/combo failure.
    const future=terminal?responseValue(next,responses):rollout(next,level,rank(next,level)[0].target,responses);
    continuation+=branch.probability*future*0.78;
  }return immediate+continuation;
}
export function chooseRetroCombatBotTargetR5(state){
  const incumbent=chooseRetroCombatBotTargetR4(state);
  if(!incumbent||state.status!=="active-visit")return incumbent;
  if(TREE_CACHE.has(state))return TREE_CACHE.get(state);
  const level=state.players[state.activePlayerIndex].botLevel;
  // Screening found virtually no action changes at the extreme skill
  // profiles. Keep their proven R4 decision and its lower CPU cost.
  if(level===1||level>=10)return incumbent;
  const publicState=retroBotPlanningState(state),ranked=rank(publicState,level);
  const roots=[incumbent,...ranked.filter(x=>x.target!==incumbent).slice(0,ROOT_WIDTH-1).map(x=>x.target)];
  const p=state.activePlayerIndex,h=getRetroCombatScoringHealth(state);
  // Only calculate opponent-risk scenarios when HP is strategically relevant.
  const responses=publicState.exchange&&Math.min(h[p],h[1-p])<=55?independentResponse(publicState,state):[];
  let best=incumbent,bestValue=rollout(publicState,level,incumbent,responses)+MIN_TREE_GAIN;
  for(const target of roots.slice(1)){const value=rollout(publicState,level,target,responses);if(value>bestValue){best=target;bestValue=value;}}
  TREE_CACHE.set(state,best);return best;
}
