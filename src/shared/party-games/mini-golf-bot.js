import { BOT_PROFILES } from "./bot-engine.js";
import {RING_RATIOS,SEGMENT_ORDER,polar} from "../dartboard-geometry.js";
import {GOLF_BALL_RADIUS,golfShotOptions,normalizeGolfShot,recommendGolfShot,simulateGolfShot} from "../../domain/mini-golf-physics.js";
import {MINI_GOLF_MAX_STROKES} from "../../domain/mini-golf-rules.js";
const unit=x=>Math.max(Number.EPSILON,Math.min(1-Number.EPSILON,Number(x)||Number.EPSILON));
function targetPoint(shot){const r=RING_RATIOS;if(shot.bed==="db")return {x:0,y:0};
 if(shot.bed==="sb")return {x:0,y:-(r.outerBullInner+r.outerBullOuter)/2};
 const radius={inner:(r.outerBullOuter+r.tripleInner)/2,outer:(r.tripleOuter+r.doubleInner)/2,single:(r.outerBullOuter+r.tripleInner)/2,triple:(r.tripleInner+r.tripleOuter)/2,double:(r.doubleInner+r.doubleOuter)/2}[shot.bed];
 return polar(radius,SEGMENT_ORDER.indexOf(shot.number)*18);
}
export function classifyGolfBotPoint(x,y,compatibility=false){
 const r=RING_RATIOS,d=Math.hypot(x,y);if(d>r.doubleOuter)return {number:0,bed:"miss"};
 if(d<r.outerBullInner)return {number:25,bed:"db"};
 if(d<r.outerBullOuter)return {number:25,bed:"sb"};
 const angle=(Math.atan2(x,-y)*180/Math.PI+369)%360,number=SEGMENT_ORDER[Math.floor(angle/18)];
 let bed;
 if(d>=r.doubleInner)bed="double";
 else if(d>=r.tripleInner&&d<=r.tripleOuter)bed="triple";
 else if(compatibility)bed="single";
 else bed=d<r.tripleInner?"inner":"outer";
 return {number,bed};
}
export function sampleGolfBotShot({level,target,compatibility=false,random=Math.random}){
 const profile=BOT_PROFILES[level-1],canonical=normalizeGolfShot(target,compatibility);if(!profile||!canonical||canonical.bed==="miss")throw new RangeError("Invalid golf bot target");
 const p=targetPoint(canonical),distance=Math.sqrt(-2*Math.log(unit(random())))*profile.sigma,a=unit(random())*2*Math.PI;
 return classifyGolfBotPoint(p.x+distance*Math.cos(a),p.y+distance*Math.sin(a),compatibility);
}
// A stratified approximation of the *existing* Gaussian throw distribution.
// Cache at most 11 levels × 2 board models; live dart randomness is untouched.
const STRATA=384,PHI=(Math.sqrt(5)-1)/2;
const probabilityTables=new Map(),positionCache=new WeakMap();
const miss={number:0,bed:"miss"},shotKey=s=>s.number+":"+s.bed,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function probabilityTable(level,compatibility){
 const key=level+":"+Number(compatibility);if(probabilityTables.has(key))return probabilityTables.get(key);
 const sigma=BOT_PROFILES[level-1].sigma,table=golfShotOptions(compatibility).map(target=>{
  const p=targetPoint(target),counts=new Map();
  for(let i=0;i<STRATA;i++){
   const d=Math.sqrt(-2*Math.log((i+.5)/STRATA))*sigma,a=((i+.5)*PHI%1)*2*Math.PI;
   const hit=shotKey(classifyGolfBotPoint(p.x+d*Math.cos(a),p.y+d*Math.sin(a),compatibility));counts.set(hit,(counts.get(hit)??0)+1);
  }
  return {target,probabilities:[...counts].map(([hit,n])=>[hit,n/STRATA])};
 });probabilityTables.set(key,table);return table;
}
function simulateOutcomes(course,pos,options){return new Map([...golfShotOptions(options.compatibility),miss].map(shot=>[shotKey(shot),simulateGolfShot(course,pos,shot,options)]));}
function shotOutcomes(course,pos,options){
 const optionsKey=[options.difficulty,options.compatibility].join(":"),key=[pos.x,pos.y,optionsKey].join(":");const cached=positionCache.get(course);if(cached?.key===key)return cached;
 // A real landing can be the exact child already evaluated by the previous
 // decision. Reuse its unchanged physics only for identical course/options.
 const outcomes=(cached?.optionsKey===optionsKey?cached.treeOutcomes?.get(pointKey(pos)):null)??simulateOutcomes(course,pos,options);
 const entry={key,optionsKey,outcomes};positionCache.set(course,entry);return entry;
}
function escapingWaypoint(course,pos,options,outcomes){
 const before=dist(pos,course.hole);if([...outcomes.values()].some(r=>r.holed||!r.out&&dist(r.end,course.hole)<before-15))return null;
 const route=recommendGolfShot(course,pos,options);return route&&!route.out&&dist(route.end,pos)>7?route.end:null;
}
// A direct continuation through an obstacle should cost more than an equally
// close open approach. The actual shot still comes from the authoritative physics.
function blocksApproach(from,to,box){
 let lo=0,hi=1;for(const [v,d,min,max] of [[from.x,to.x-from.x,box.x-GOLF_BALL_RADIUS,box.x+box.w+GOLF_BALL_RADIUS],[from.y,to.y-from.y,box.y-GOLF_BALL_RADIUS,box.y+box.h+GOLF_BALL_RADIUS]]){
  if(Math.abs(d)<1e-8){if(v<min||v>max){return false;}continue;}
  const a=(min-v)/d,b=(max-v)/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return false;
 }return true;
}
function expectedCost(r,course,remaining,waypoint){
 const hole=course.hole;
 if(r.holed)return 0;
 const distance=dist(r.end,hole),hazard=r.out||r.events.some(e=>e.type==="water");
 // Last stroke: maximize probability of holing; distance is only a tie-break.
 if(remaining===1)return 1+(hazard ? .0001 : 0)+distance/1e7;
 // A bounded continuation estimate, not a claim of exact optimal play. Reward
 // shorter safe positions and penalize insufficient remaining stroke capacity.
 const obstacle=[...(course.walls??[]),...(course.water??[])].some(box=>blocksApproach(r.end,hole,box));
 const wallContact=r.events.some(e=>e.type==="wall"),rest=1+distance/210+(obstacle ? .3 : 0),capacity=remaining-1;
 const routeCost=waypoint?dist(r.end,waypoint)/160:0;
 return Math.min(rest,capacity)+.55*Math.max(0,rest-capacity)+(hazard ? .32 : 0)+(wallContact ? .12 : 0)+routeCost;
}
function rankTargets(table,outcomes,costs){
 return table.map(row=>{let cost=0,holed=0,hazard=0;for(const [key,p] of row.probabilities){const r=outcomes.get(key);cost+=p*costs.get(key);if(r.holed){holed+=p;}if(r.out)hazard+=p;}return {...row,cost,holed,hazard};}).sort((a,b)=>Math.abs(a.cost-b.cost)>1e-8?a.cost-b.cost:b.holed-a.holed||a.hazard-b.hazard);
}
function prepareBot(state){
 const course=state.courses[state.holeIndex],score=state.scores[state.activePlayerIndex],options={difficulty:state.difficulty,compatibility:state.compatibility,trace:false},level=state.players?.[state.activePlayerIndex]?.botLevel;
 if(!Number.isInteger(level)||!BOT_PROFILES[level-1])return {fallback:recommendGolfShot(course,score.position,options)?.shot??{number:6,bed:options.compatibility?"single":"inner"}};
 const cached=shotOutcomes(course,score.position,options),{outcomes}=cached,remaining=Math.max(1,MINI_GOLF_MAX_STROKES-(score.strokes??0));
 if(remaining>1&&!Object.hasOwn(cached,"waypoint"))cached.waypoint=escapingWaypoint(course,score.position,options,outcomes);
 const waypoint=remaining>1?cached.waypoint:null,table=probabilityTable(level,options.compatibility),costs=new Map([...outcomes].map(([key,r])=>[key,expectedCost(r,course,remaining,waypoint)]));
 return {course,options,cached,outcomes,remaining,waypoint,table,costs,ranked:rankTargets(table,outcomes,costs)};
}
// Preserved R4 policy for reproducible comparisons and conservative tree fallback.
export function golfBotTargetR4(state){const bot=prepareBot(state);return bot.fallback??normalizeGolfShot(bot.ranked[0].target,bot.options.compatibility);}
// Bounded stochastic two-dart expectimax. Retain the proven R4 action unless
// the sampled tree demonstrates a robust improvement even under conservative
// treatment of unexpanded probability mass. No actual random draw is read.
const TREE_ROOTS=4,TREE_NODES=6,TREE_MARGIN=.025,NEXT_DISCOUNT=.8;
const pointKey=p=>p.x+":"+p.y;
function lookahead(bot){
 const {course,options,cached,outcomes,remaining,table,ranked}=bot,base=ranked[0];
 const origin=outcomes.get(shotKey(miss)).end;
 if(remaining===1||bot.waypoint||base.holed>=.95||dist(origin,course.hole)>460)return base;
 // Only expand plausibly equivalent roots; never trade a bigger immediate
 // physical-out/water chance for a speculative future advantage.
 const shortlist=ranked.filter(r=>r.cost<=base.cost+.35&&r.hazard<=base.hazard+1e-8).slice(0,TREE_ROOTS);
 if(shortlist.length<2)return base;
 const points=new Map();for(const root of shortlist){for(const [key,p] of root.probabilities){const result=outcomes.get(key);if(result.holed){continue;}const k=pointKey(result.end);if(!points.has(k)){points.set(k,{key:k,pos:result.end,mass:0});}points.get(k).mass+=p;}}
 // Long curved rails need more collision work. Limit their fanout rather than
 // using a machine-dependent time cutoff (which could alter seeded decisions).
 const maxNodes=course.boundary?.length>20?2:TREE_NODES;
 const nodes=[...points.values()].sort((a,b)=>b.mass-a.mass).slice(0,maxNodes);
 if(!nodes.length)return base;
 // Before running expensive child physics, bound the *difference* between
 // candidate lower and baseline upper using the selected node probabilities.
 // Each unknown child hole probability is in [0,1]. Its coefficient in the
 // difference is (candidate mass - baseline mass), so only positive ones
 // can improve the optimistic bound. Unselected baseline mass stays unknown.
 const selected=new Set(nodes.map(n=>n.key));
 function masses(root){const mass=new Map();let unknown=0;for(const [key,p] of root.probabilities){const r=outcomes.get(key);if(r.holed){continue;}const k=pointKey(r.end);if(selected.has(k))mass.set(k,(mass.get(k)??0)+p);else unknown+=p;}return {mass,unknown};}
 const baseMass=masses(base);
 const possible=shortlist.some(root=>{if(root===base){return false;}const {mass}=masses(root);let bound=root.holed-base.holed-NEXT_DISCOUNT*baseMass.unknown;for(const n of nodes){bound+=NEXT_DISCOUNT*Math.max(0,(mass.get(n.key)??0)-(baseMass.mass.get(n.key)??0));}return bound>TREE_MARGIN-1e-8;});
 if(!possible)return base;
 const expanded=new Map();cached.treeOutcomes??=new Map();
 for(const node of nodes){
  const key=node.key;let next=key===pointKey(origin)?outcomes:cached.treeOutcomes.get(key);
  if(!next){next=simulateOutcomes(course,node.pos,options);if(cached.treeOutcomes.size>=TREE_NODES){cached.treeOutcomes.delete(cached.treeOutcomes.keys().next().value);}cached.treeOutcomes.set(key,next);}
  // At the second dart maximize the true one-dart hole probability, not simply
  // the accuracy of hitting the intended narrow segment.
  const leafCosts=new Map([...next].map(([shot,r])=>[shot,expectedCost(r,course,1,null)])),best=rankTargets(table,next,leafCosts)[0];
  expanded.set(key,best.holed);
 }
 // Completion now is worth 1, on second dart .8. Unexpanded nodes contribute
 // [0,.8] per unit of probability. Compare lower bound vs baseline upper bound.
 function bounds(root){let lower=root.holed,unknown=0;for(const [key,p] of root.probabilities){const r=outcomes.get(key),v=expanded.get(pointKey(r.end));if(r.holed){continue;}if(v===undefined)unknown+=p;else lower+=NEXT_DISCOUNT*p*v;}return {root,lower,upper:lower+NEXT_DISCOUNT*unknown};}
 const baseline=bounds(base);
 return shortlist.map(bounds).filter(r=>r.lower>baseline.upper+TREE_MARGIN).sort((a,b)=>b.lower-a.lower)[0]?.root??base;
}
export function golfBotTarget(state){const bot=prepareBot(state);return bot.fallback??normalizeGolfShot(lookahead(bot).target,bot.options.compatibility);}
export function golfSeededRandom(seed){let n=seed>>>0;return ()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
