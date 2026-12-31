// A ball-relative pinhole ground camera. The inverse ready calibration is shared
// with golfDirection; action pitch/pan never changes an accepted world shot.
import {GOLF_AIM_PITCH} from "../../domain/mini-golf-physics.js";
export const AIM_PITCH=GOLF_AIM_PITCH,ACTION_PITCH=.7,ROSE_RADIUS=220;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function bounds(course){const b=course.bounds??{x:28,y:28,w:944,h:544};return course.boundary??[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}];}
function nearest(p,a,b){const x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);return{x:a.x+t*x,y:a.y+t*y};}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function pinholeProjection(course,focus,pitch=AIM_PITCH){
 const angle=-(course.orientation??0)*Math.PI/10,cos=Math.cos(angle),sin=Math.sin(angle),depth=Math.sqrt(1-pitch*pitch);
 const relative=p=>{const x=p.x-focus.x,y=p.y-focus.y;return{u:cos*x-sin*y,v:sin*x+cos*y};};
 // Keep every authored ground vertex and vertical fixture in front of near plane.
 const depths=bounds(course).map(p=>depth*relative(p).v),near=Math.max(0,...depths),far=Math.max(0,...depths.map(v=>-v));const distance=Math.max(700,near*1.48+65,near>far*1.2?near*2.35:0);
 return{cos,sin,pitch,depth,distance,focus,raw(p,z=0){const {u,v}=relative(p),d=Math.max(.15,1-(depth*v+pitch*z)/distance);return{x:u/d,y:(pitch*v-depth*z)/d,s:1/d};}};
}
function railPoints(course,pos,close){const edge=bounds(course),points=[];
 const rail=v=>points.push(v,{...v,z:12});
 for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];if(!close||dist(a,pos)<150||dist(a,course.hole)<150){rail(a);}if(close){for(const v of [pos,course.hole]){const n=nearest(v,a,b);if(dist(n,v)<160){rail(n);}}}}
 return points;
}
function localPoints(course,pos,rec,close){const points=railPoints(course,pos,close);
 for(const [items,height] of [[course.walls,28],[course.water,0],[course.ramps,0],[course.bumpers,10],[course.spinners,0],[course.slingshots,9],[course.tunnels,0]])for(const o of items??[]){
  if(close&&dist(o,pos)>=480&&dist(o,course.hole)>=260)continue;
  const corners=o.r?Array.from({length:8},(_,i)=>({x:o.x+o.r*Math.cos(i*Math.PI/4),y:o.y+o.r*Math.sin(i*Math.PI/4)})):[o,{x:o.x+o.w,y:o.y},{x:o.x+o.w,y:o.y+o.h},{x:o.x,y:o.y+o.h}];for(const v of corners){points.push(v,{...v,z:height});}if(o.exit){points.push(o.exit);}
 }
 return [...points,...(rec?.path??[]),pos,course.hole];
}
function screenFit(raw,ball,hole,scale,rose){
 // Reserve real HUD panels and footline; rose is screen-space and centered ON ball.
 const left=245,right=1315,top=118,bottom=792,r=rose?ROSE_RADIUS+23:20;
 let xmin=left-ball.x*scale+r,xmax=right-ball.x*scale-r,ymin=top-ball.y*scale+r,ymax=bottom-ball.y*scale-r;
 for(const p of raw){xmin=Math.max(xmin,left-p.x*scale);xmax=Math.min(xmax,right-p.x*scale);ymin=Math.max(ymin,top-p.y*scale);ymax=Math.min(ymax,bottom-p.y*scale);}
 if(xmin>xmax||ymin>ymax)return null;
 return{x:clamp(800-scale*(ball.x+hole.x)*.5,xmin,xmax),y:clamp(475-scale*(ball.y+hole.y)*.5,ymin,ymax)};
}
function cameraTransition(phase,progress,action){if(phase==="backswing"){return smooth(Math.min(1,progress*1.35));}if(phase==="settle"){return 1-smooth(progress);}return action?1:0;}
function actionZoom(phase,progress){if(phase==="roll"){return 1+.28*smooth(progress/.2);}return phase==="finish"||phase==="settle"?1.28:1;}
export function navigationCamera(course,pos,rec,{reduced=false,swing}={}){
 const phase=swing?.phase,progress=swing?.progress??0,settle=phase==="settle";
 const action=phase&&!settle,transition=cameraTransition(phase,progress,action);
 const t=reduced?0:transition,pitch=lerp(AIM_PITCH,ACTION_PITCH,t),focus=action&&phase!=="roll"&&phase!=="finish"?swing.origin??pos:pos;
 const projection=pinholeProjection(course,focus,pitch),raw=p=>projection.raw(p),ball=raw(pos),hole=raw(course.hole),flag=projection.raw(course.hole,104);
 const ratio=smooth(1-Math.max(0,dist(pos,course.hole)-105)/260),close=!reduced&&!action&&ratio>.45;
 const maxZoom=reduced?1:lerp(1+3.5*ratio,actionZoom(phase,progress),t),all=bounds(course).map(raw),minX=Math.min(...all.map(p=>p.x)),maxX=Math.max(...all.map(p=>p.x)),minY=Math.min(...all.map(p=>p.y)),maxY=Math.max(...all.map(p=>p.y));
 const base=Math.min(1.38,1040/(maxX-minX||1),610/(maxY-minY||1));
 const points=localPoints(course,pos,rec,close).map(p=>projection.raw(p,p.z??0));points.push(flag,{...flag,x:flag.x+55*flag.s,y:flag.y+38*flag.s});
 if(action){points.push(projection.raw(swing.origin??pos,158));for(const p of swing.lookahead??[]){if(Number.isFinite(p.x)&&Number.isFinite(p.y)){points.push(raw(p));}}}
 let z=maxZoom,fit;while(z>=.1){fit=screenFit(points,ball,hole,base*z,!action);if(fit){break;}z-=.025;}
 if(!fit){z=.1;fit=screenFit(points,ball,hole,base*z,!action)??{x:800-ball.x*base*z,y:450-ball.y*base*z};}
 const scale=base*z;return frame(course,focus,pitch,z,scale,fit);
}
function frame(course,focus,pitch,z,scale,{x,y}){const projection=pinholeProjection(course,focus,pitch);return{x,y,z,scale,pitch,focus,angle:-(course.orientation??0)*18,project(p,h=0){const q=projection.raw(p,h);return{x:x+q.x*scale,y:y+q.y*scale,s:scale*q.s};}};}
export function blendGolfCamera(course,from,to,progress){const t=smooth(progress);if(!from||t===1){return to;}if(t===0){return from;}const focus={x:lerp(from.focus.x,to.focus.x,t),y:lerp(from.focus.y,to.focus.y,t)};return frame(course,focus,lerp(from.pitch,to.pitch,t),lerp(from.z,to.z,t),lerp(from.scale,to.scale,t),{x:lerp(from.x,to.x,t),y:lerp(from.y,to.y,t)});}