import {GOLF_BEDS,golfDirection} from "../../domain/mini-golf-physics.js";

// Presentation only: authoritative shot, points and path remain in the reducer.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function createGolfMotion(movement,course,reduced=false){
 const shot=movement.shot,origin=movement.path[0],distance=GOLF_BEDS[shot.bed]??0,power=distance/GOLF_BEDS.double;
 const vector=shot.number===25?{x:course.hole.x-origin.x,y:course.hole.y-origin.y}:golfDirection(shot.number,course.orientation??0);
 const len=Math.hypot(vector?.x??0,vector?.y??0);
 const direction=len?{x:vector.x/len,y:vector.y/len}:{x:0,y:-1};
 const miss=shot.bed==="miss",quiet=reduced||!distance&&!miss;
 if(miss&&!quiet)return {movement,shot,origin,direction:golfDirection(20,course.orientation??0),power:0,quiet:false,wind:0,strike:180,hold:0,roll:0,finish:160,duration:340};
 const wind=quiet?0:Math.round(100+power*220),strike=quiet?0:Math.round(95+power*65);
 const hold=quiet?0:Math.round(35+power*20),roll=quiet?150:Math.max(500,Math.min(2200,movement.steps*1000/120)),finish=quiet?0:Math.round(65+power*65);
 let finalHold=finish;
 if(!quiet&&movement.out){finalHold=230;}
 return {movement,shot,origin,direction,power,quiet,wind,strike,hold,roll,finish:finalHold,duration:wind+strike+hold+roll+finalHold};
}
function latestGolfEvent(events,step){
 for(let i=events.length-1;i>=0;i--){if(events[i].step<=step){return events[i];}}
 return undefined;
}
function previousPathBreak(breaks,lo){
 for(let i=breaks.length-1;i>=0;i--){if(breaks[i]<=lo){return breaks[i];}}
 return 0;
}
export function sampleGolfMotion(m,time){
 const t=clamp(time,0,m.duration),path=m.movement.path;
 if(m.quiet){return {position:path.at(-1),swing:null,done:t>=m.duration};}
 if(m.shot.bed==="miss"){const phase=t<m.strike?"strike":"finish",progress=phase==="strike"?t/m.strike:(t-m.strike)/m.finish;return {position:path[0],swing:{phase,progress,shot:m.shot,origin:m.origin,position:path[0],direction:m.direction,power:0,impact:0,time:t},done:t>=m.duration};}
 const contact=t-m.wind-m.strike,r=contact-m.hold,q=clamp(r/m.roll,0,1),i=q*(path.length-1),steps=m.movement.pathSteps,target=q*m.movement.steps;
 let lo=Math.floor(i),hi=Math.min(path.length-1,lo+1),f=i-lo;
 if(steps?.length===path.length){lo=0;while(lo+1<steps.length&&steps[lo+1]<=target){lo++;}hi=Math.min(path.length-1,lo+1);f=hi===lo?0:clamp((target-steps[lo])/(steps[hi]-steps[lo]||1),0,1);}
 // Discontinuous physical transitions (water reset, tunnel) are not traversable
 // straight paths. Keep the final point until the next authoritative sample.
 const blend=m.movement.pathBreaks?.includes(hi)&&hi!==lo?0:f;
 let position={x:path[lo].x+(path[hi].x-path[lo].x)*blend,y:path[lo].y+(path[hi].y-path[lo].y)*blend};
 const reset=m.movement.pathBreaks?.at(-1);
 if(m.movement.out&&reset===path.length-1&&q===1&&r<m.roll+155){position={...path[reset-1]};}
 let phase="finish",progress=clamp((r-m.roll)/m.finish,0,1);
 if(t<m.wind){phase="backswing";progress=t/m.wind;}else if(r<0){phase="strike";progress=clamp((t-m.wind)/m.strike,0,1);}else if(r<m.roll){phase="roll";progress=q;}
 const event=r>=0?latestGolfEvent(m.movement.events,q*m.movement.steps):undefined;
 const eventAge=event?Math.max(0,r-event.step/m.movement.steps*m.roll):Infinity;
  const breaks=m.movement.pathBreaks??[],next=breaks.find(index=>index>lo)??path.length;
 const past=previousPathBreak(breaks,lo);
 const trail=phase==="roll"?[...path.slice(Math.max(past,lo-22),lo+1),position]:undefined;
 const lookahead=phase==="roll"?path.slice(lo+1,Math.min(next,lo+13)):undefined;
 return {position,swing:{phase,progress,shot:m.shot,origin:m.origin,position,direction:m.direction,power:m.power,impact:contact>=0?Math.max(0,1-contact/180):0,event,eventAge,time:t,trail,lookahead},done:t>=m.duration};
}
