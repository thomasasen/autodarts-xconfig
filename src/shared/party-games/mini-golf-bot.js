import { BOT_PROFILES } from "./bot-engine.js";
import {RING_RATIOS,SEGMENT_ORDER,polar} from "../dartboard-geometry.js";
import {normalizeGolfShot,recommendGolfShot} from "../../domain/mini-golf-physics.js";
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
export function golfBotTarget(state){const c=state.courses[state.holeIndex],score=state.scores[state.activePlayerIndex];return recommendGolfShot(c,score.position,{difficulty:state.difficulty,compatibility:state.compatibility,trace:false})?.shot??{number:6,bed:state.compatibility?"single":"inner"};}
export function golfSeededRandom(seed){let n=seed>>>0;return ()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
