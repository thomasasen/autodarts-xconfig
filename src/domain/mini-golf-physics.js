import { SEGMENT_ORDER } from "../shared/dartboard-geometry.js";

// One authoritative simulation. Logical coordinates, fixed steps, no frame-rate or RNG input.
export const GOLF_WIDTH=1000,GOLF_HEIGHT=600,GOLF_BALL_RADIUS=7,GOLF_AIM_PITCH=.42;
export const GOLF_BEDS=Object.freeze({inner:90,triple:160,outer:235,double:340,db:35,sb:55,miss:0,single:90});
export const GOLF_DIFFICULTIES=Object.freeze({easy:{cup:23,catchSpeed:135},medium:{cup:19,catchSpeed:113},hard:{cup:16,catchSpeed:98}});
const PHYSICS=Object.freeze({dt:1/120,drag:280,restitution:.73,maxSpeed:560,maxSteps:720});
const EPS=1e-8, clamp=(n,min,max)=>Math.max(min,Math.min(max,n)), distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const own=(o,k)=>Object.hasOwn(o,k);

export function normalizeGolfShot(input,compatibility=false){
 const number=input?.number,bed=input?.bed;
 if(!Number.isInteger(number)||!own(GOLF_BEDS,bed))return null;
 if(bed==="miss")return number===0?{number:0,bed,segment:"MISS"}:null;
 if(bed==="db"||bed==="sb")return number===25?{number,bed,segment:bed==="db"?"D25":"S25"}:null;
 if(number<1||number>20||compatibility&&["inner","outer"].includes(bed)||!compatibility&&bed==="single")return null;
 const singleOrTriple=bed==="triple"?"T":"S";
 return {number,bed,segment:(bed==="double"?"D":singleOrTriple)+number};
}
export function golfDirection(number,orientation=0){
 const i=SEGMENT_ORDER.indexOf(number);if(i<0)return null;
 const a=i*Math.PI/10,t=orientation*Math.PI/10,u=Math.sin(a),v=-Math.cos(a)/GOLF_AIM_PITCH,c=Math.cos(t),n=Math.sin(t),x=c*u-n*v,y=n*u+c*v,mag=Math.hypot(x,y);return {x:x/mag,y:y/mag};
}
export function golfShotOptions(compatibility=false,{bull=true,triple=true}={}){
 const beds=compatibility?["single",...(triple?["triple"]:[]),"double"]:["inner",...(triple?["triple"]:[]),"outer","double"];
 return [...SEGMENT_ORDER.flatMap(number=>beds.map(bed=>({number,bed}))),...(bull?[{number:25,bed:"db"},{number:25,bed:"sb"}]:[])];
}
// The rendered rail inner face is the ordered polygon, never a hidden rectangle.
function boundaryInfo(p,vertices){
 let inside=false,best=Infinity,x=0,y=0;
 for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
  const a=vertices[j],b=vertices[i],dx=b.x-a.x,dy=b.y-a.y,dd=dx*dx+dy*dy;
  if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  const t=dd>EPS?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/dd,0,1):0,qx=a.x+t*dx,qy=a.y+t*dy,d2=(p.x-qx)**2+(p.y-qy)**2;
  if(d2<best){best=d2;x=qx;y=qy;}
 }
 return {inside,d2:best,x,y};
}
export function golfBoundaryClearance(p,vertices,r=GOLF_BALL_RADIUS){
 const q=boundaryInfo(p,vertices);return q.inside&&q.d2>=r*r-EPS;
}
function withinRect(p,b){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;}
export function golfBoxClearance(p,b,r=GOLF_BALL_RADIUS){const x=clamp(p.x,b.x,b.x+b.w),y=clamp(p.y,b.y,b.y+b.h);return !withinRect(p,b)&&(p.x-x)**2+(p.y-y)**2>=r*r-EPS;}
function earlier(a,b){if(!a)return b;
 if(!b)return a;
 return a.t<=b.t?a:b;}
// Exact entry by a swept point against a circle. Tangent contacts count for
// hazards; solid contact only reflects when velocity is directed inward.
function sweepCircle(from,to,c,r){
 const x=from.x-c.x,y=from.y-c.y,dx=to.x-from.x,dy=to.y-from.y,A=dx*dx+dy*dy,B=x*dx+y*dy,C=x*x+y*y-r*r;
 if(A<=EPS)return null;
 if(C<=EPS){if(B>=0)return null;
  const n=Math.hypot(x,y);return n>EPS?{t:0,nx:x/n,ny:y/n}:null;}
 if(B>=0)return null;
 const D=B*B-A*C;if(D<0)return null;
 const t=(-B-Math.sqrt(D))/A;if(t<0||t>1)return null;
 const nx=x+dx*t,ny=y+dy*t,n=Math.hypot(nx,ny);return n>EPS?{t,nx:nx/n,ny:ny/n}:null;
}
// Sweep against a capsule: the straight inner face and two round corners.
function sweepSegment(from,to,a,b,r){
 if(Math.max(from.x,to.x)<Math.min(a.x,b.x)-r||Math.min(from.x,to.x)>Math.max(a.x,b.x)+r||Math.max(from.y,to.y)<Math.min(a.y,b.y)-r||Math.min(from.y,to.y)>Math.max(a.y,b.y)+r)return null;
 const ex=b.x-a.x,ey=b.y-a.y,len=Math.hypot(ex,ey),dx=to.x-from.x,dy=to.y-from.y;
 if(len<=EPS)return sweepCircle(from,to,a,r);
 const tx=ex/len,ty=ey/len,nx=-ty,ny=tx,across=(from.x-a.x)*nx+(from.y-a.y)*ny,delta=dx*nx+dy*ny;
 let hit=earlier(sweepCircle(from,to,a,r),sweepCircle(from,to,b,r));
 for(const sign of [-1,1])if(delta*sign< -EPS){const t=(sign*r-across)/delta;if(t>=-EPS&&t<=1){const along=(from.x-a.x+dx*t)*tx+(from.y-a.y+dy*t)*ty;if(along>=0&&along<=len)hit=earlier(hit,{t:Math.max(0,t),nx:nx*sign,ny:ny*sign});}}
 return hit;
}
function sweepBox(from,to,b,r){
 if(Math.max(from.x,to.x)<b.x-r||Math.min(from.x,to.x)>b.x+b.w+r||Math.max(from.y,to.y)<b.y-r||Math.min(from.y,to.y)>b.y+b.h+r)return null;
 const a={x:b.x,y:b.y},c={x:b.x+b.w,y:b.y+b.h},d={x:c.x,y:a.y},e={x:a.x,y:c.y};
 return earlier(earlier(sweepSegment(from,to,a,d,r),sweepSegment(from,to,d,c,r)),earlier(sweepSegment(from,to,c,e,r),sweepSegment(from,to,e,a,r)));
}
function sweepRail(from,to,boundary,r){
 const q=boundaryInfo(from,boundary),travel=distance(from,to);
 if(q.inside&&q.d2>(r+travel)**2)return null;
 let hit=null;for(let i=0;i<boundary.length;i++)hit=earlier(hit,sweepSegment(from,to,boundary[i],boundary[(i+1)%boundary.length],r));
 return hit;
}
function contactPosition(from,to,hit,p,offset=0){p.x=from.x+(to.x-from.x)*hit.t+hit.nx*offset;p.y=from.y+(to.y-from.y)*hit.t+hit.ny*offset;}
function reflect(v,hit,restitution,boost=0){const dot=v.x*hit.nx+v.y*hit.ny;if(dot>=0)return;
 v.x-=(1+restitution)*dot*hit.nx;v.y-=(1+restitution)*dot*hit.ny;v.x+=hit.nx*boost;v.y+=hit.ny*boost;}
function limitSpeed(v){const speed=Math.hypot(v.x,v.y);if(speed>PHYSICS.maxSpeed){v.x*=PHYSICS.maxSpeed/speed;v.y*=PHYSICS.maxSpeed/speed;}}
function golfShotDirection(shot,course,p){
 if(shot.number!==25)return golfDirection(shot.number,course.orientation??0);
 const delta={x:course.hole.x-p.x,y:course.hole.y-p.y},len=Math.hypot(delta.x,delta.y);
 return len>EPS?{x:delta.x/len,y:delta.y/len}:{x:0,y:-1};
}
function shotGeometry(course){
 const max=course.bounds??{x:28,y:28,w:944,h:544},boundary=course.boundary?.length>=3?course.boundary:null;
 return {rail:boundary??[{x:max.x,y:max.y},{x:max.x+max.w,y:max.y},{x:max.x+max.w,y:max.y+max.h},{x:max.x,y:max.y+max.h}],walls:course.walls??[],water:course.water??[],bumpers:course.bumpers??[],ramps:course.ramps??[],tunnels:course.tunnels??[],spinners:course.spinners??[],slingshots:course.slingshots??[],openEdges:course.openEdges};
}
function firstContact(previous,next,g,r){
 let first=null;
 const offer=(hit,type,key,obstacle)=>{if(hit&&(!first||hit.t<first.t))first={...hit,type,key,obstacle};};
 offer(sweepRail(previous,next,g.rail,r),g.openEdges?"out":"wall","boundary");
 for(const b of g.walls)offer(sweepBox(previous,next,b,r),"wall",b,b);
 for(const b of g.bumpers)offer(sweepCircle(previous,next,b,b.r+r),"bumper",b,b);
 for(const b of g.slingshots)offer(sweepBox(previous,next,b,r),"slingshot",b,b);
 for(const b of g.water){if(!golfBoxClearance(previous,b,r))offer({t:0,nx:0,ny:0},"water",b,b);else offer(sweepBox(previous,next,b,r),"water",b,b);}
 return first;
}
function applyContact(first,previous,next,{p,v,r,cooled,event,trace,sample}){
 const hazard=first.type==="water"||first.type==="out";
 contactPosition(previous,next,first,p,hazard?0:.01);
 const detail={x:p.x-first.nx*(r+(hazard?0:.01)),y:p.y-first.ny*(r+(hazard?0:.01))};
 if(hazard){event(first.type,detail);return true;}
 const b=first.obstacle;reflect(v,first,b?.restitution??(first.type==="bumper"?.84:PHYSICS.restitution),first.type==="bumper"?clamp(b.boost??0,0,80):0);
 if(cooled(first.key)){event(first.type,detail);if(first.type==="slingshot"){v.x+=b.vx??0;v.y+=b.vy??0;}}
 // Exact collision sample, even if a repeated contact is sound-debounced.
 if(trace)sample();
 return false;
}
function applyRamps({p,v,g,cooled,event}){
 for(const ramp of g.ramps)if(withinRect(p,ramp)){v.x+=(ramp.ax??0)*PHYSICS.dt;v.y+=(ramp.ay??0)*PHYSICS.dt;if(cooled("ramp"+g.ramps.indexOf(ramp)))event("ramp");}
}
function applyZones({p,v,g,cooled,event,trace,sample,path,pathBreaks}){
 // Spinner and tunnel are explicit flat center-entry zones, not solid rails.
 for(const b of g.spinners)if(distance(p,b)<b.r&&cooled(b)){const a=b.angle??.3,c=Math.cos(a),s=Math.sin(a),x=v.x;v.x=c*x-s*v.y;v.y=s*x+c*v.y;event("spinner");}
 for(const b of g.tunnels)if(distance(p,b)<b.r&&cooled(b)){
  if(trace){sample();pathBreaks.push(path.length);}
  p.x=b.exit.x;p.y=b.exit.y;
  if(trace)sample();
  event("tunnel");
 }
}
function advanceGolfStep(ctx,step){
 const {p,v,g,r,course,rules,captureRadius,trace,events,event,sample}=ctx;
 let speed=Math.hypot(v.x,v.y);if(speed<.75)return "stopped";
 const drag=Math.max(0,speed-PHYSICS.drag*PHYSICS.dt);
 v.x*=drag/speed;v.y*=drag/speed;
 applyRamps(ctx);limitSpeed(v);
 // Earliest swept-disc contact in this step. Round corner/circle normals are exact.
 const previous={...p},next={x:p.x+v.x*PHYSICS.dt,y:p.y+v.y*PHYSICS.dt},first=firstContact(previous,next,g,r);
 if(first){if(applyContact(first,previous,next,ctx))return "out";}
 else{p.x=next.x;p.y=next.y;}
 applyZones(ctx);limitSpeed(v);
 speed=Math.hypot(v.x,v.y);
 if(distance(p,course.hole)<=captureRadius&&speed<=rules.catchSpeed){p.x=course.hole.x;p.y=course.hole.y;event("cup");return "holed";}
 if(trace&&!first&&(step%4===0||events.at(-1)?.step===step))sample();
 return "moving";
}
export function simulateGolfShot(course,start,input,{difficulty="easy",compatibility=false,trace=true}={}){
 const shot=normalizeGolfShot(input,compatibility),rules=GOLF_DIFFICULTIES[difficulty];if(!shot||!rules||!finite(start)||!finite(course?.hole))throw new TypeError("Invalid golf shot");
 const p={x:start.x,y:start.y},safe={...p},path=[{...p}],pathSteps=[0],pathBreaks=[],events=[],r=GOLF_BALL_RADIUS;
 if(shot.bed==="miss")return {shot,start:safe,end:safe,path,pathSteps,pathBreaks,events:[{type:"miss",step:0}],holed:false,out:false,steps:0};
 const dir=golfShotDirection(shot,course,p),initial=Math.sqrt(2*PHYSICS.drag*GOLF_BEDS[shot.bed]),v={x:dir.x*initial,y:dir.y*initial};
 let step=0,outcome="moving";const interactions=new Map(),event=(type,detail={})=>{if(events.length<80)events.push({type,step,...detail});};
 const sample=()=>{path.push({...p});pathSteps.push(Math.min(step,PHYSICS.maxSteps));};
 const g=shotGeometry(course),cup=course.hole.r??rules.cup,captureRadius=Math.min(cup,rules.cup);
 function cooled(key){const previous=interactions.get(key)??-100;if(step-previous<12)return false;
  interactions.set(key,step);return true;}
 const ctx={p,v,g,r,course,rules,captureRadius,trace,events,event,sample,cooled,path,pathBreaks};
 for(step=1;step<=PHYSICS.maxSteps;step++){outcome=advanceGolfStep(ctx,step);if(outcome!=="moving")break;}
 let holed=outcome==="holed",out=outcome==="out";
 if(out||step>PHYSICS.maxSteps){if(!out){event("timeout");out=true;}if(trace){sample();pathBreaks.push(path.length);}p.x=safe.x;p.y=safe.y;}
 if(trace||path.length===1)sample();
 if(outcome==="stopped"&&!holed&&distance(p,course.hole)<=captureRadius){holed=true;p.x=course.hole.x;p.y=course.hole.y;event("cup");path[path.length-1]={...p};}
 return {shot,start:safe,end:{...p},path,pathSteps,pathBreaks,events,holed,out,steps:Math.min(step,PHYSICS.maxSteps)};
}
function evaluate(course,start,shot,options){const r=simulateGolfShot(course,start,shot,{...options,trace:false});const outPenalty=r.out?250:0,waterPenalty=r.events.some(e=>e.type==="water")?100:0;return {...r,rank:r.holed?-1000:distance(r.end,course.hole)+outPenalty+waterPenalty};}
// A successful direct putt must not win merely by enumeration order. The
// snapped cup endpoint is identical for every success; use the actual initial
// line's perpendicular distance to the cup before considering power.
function compareGolfTrials(a,b,course,start){
 if(a.rank!==b.rank)return a.rank-b.rank;
 if(a.holed&&b.holed){const contacts=r=>r.events.filter(e=>e.type!=="cup").length,ca=contacts(a),cb=contacts(b);if(ca!==cb)return ca-cb;
  if(!ca){const delta={x:course.hole.x-start.x,y:course.hole.y-start.y},miss=r=>{const d=golfShotDirection(r.shot,course,start);return Math.abs(delta.x*d.y-delta.y*d.x);};const difference=miss(a)-miss(b);if(Math.abs(difference)>EPS)return difference;}}
 return GOLF_BEDS[a.shot.bed]-GOLF_BEDS[b.shot.bed];
}
export function recommendGolfShot(course,start,options={}){
 const trials=golfShotOptions(options.compatibility).map(shot=>evaluate(course,start,shot,options)).sort((a,b)=>compareGolfTrials(a,b,course,start));
 const best=trials[0];if(!best)return null;
 const route=!best.holed&&best.rank>=distance(start,course.hole)-15?solveGolfCourse({...course,start},{difficulty:options.difficulty,compatibility:options.compatibility,maxShots:7,width:12}):null;return simulateGolfShot(course,start,route?.[0]??best.shot,options);
}
export function solveGolfCourse(course,{difficulty="hard",compatibility=false,maxShots=9,width=16}={}){
 const options={difficulty,compatibility,trace:false},shots=golfShotOptions(compatibility,{bull:false,triple:false});
 let frontier=[{pos:course.start,route:[],rank:distance(course.start,course.hole)}];const seen=new Set();
 for(let depth=1;depth<=maxShots;depth++){
  const candidates=[];
  for(const item of frontier)for(const shot of shots){const result=evaluate(course,item.pos,shot,options);if(result.holed)return [...item.route,shot];
   if(result.out)continue;
   const key=Math.round(result.end.x/12)+":"+Math.round(result.end.y/12);if(seen.has(key))continue;
   seen.add(key);candidates.push({pos:result.end,route:[...item.route,shot],rank:result.rank});}
  candidates.sort((a,b)=>a.rank-b.rank);frontier=candidates.slice(0,width);if(!frontier.length)return null;
 }
 return null;
}
