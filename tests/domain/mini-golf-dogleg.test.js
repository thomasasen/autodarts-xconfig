import test from "node:test";
import assert from "node:assert/strict";
import {GOLF_DOGLEG_PROTOTYPE,GOLF_NORMAL_COURSES,GOLF_FINAL_COURSES,createGolfCourses,golfCourseVariant} from "../../src/domain/mini-golf-courses.js";
import {GOLF_BALL_RADIUS,golfBoundaryClearance,golfShotOptions,recommendGolfShot,simulateGolfShot,solveGolfCourse} from "../../src/domain/mini-golf-physics.js";
import {createMiniGolfState,reduceMiniGolf} from "../../src/domain/mini-golf-rules.js";

const base=GOLF_DOGLEG_PROTOTYPE,legs=base.boundary,levels=["easy","medium","hard"];
function verifyPath(result,vertices){
 assert.equal(result.out,false);
 const path=result.path;
 for(let i=0;i<path.length;i++){
  const p=path[i];assert.ok(golfBoundaryClearance(p,vertices),JSON.stringify({p,shot:result.shot}));
  if(!i)continue;
  const a=path[i-1],len=Math.hypot(p.x-a.x,p.y-a.y),n=Math.ceil(len/2);
  for(let k=1;k<n;k++){const t=k/n,q={x:a.x+(p.x-a.x)*t,y:a.y+(p.y-a.y)*t};assert.ok(golfBoundaryClearance(q,vertices),JSON.stringify({q,shot:result.shot,a,p}));}
 }
}
test("optional dogleg is a simple immutable ordered rail polygon; all default layouts are unchanged",()=>{
 assert.equal([...GOLF_NORMAL_COURSES,...GOLF_FINAL_COURSES].length,22);assert.equal(legs.length,52);
 assert.ok(Object.isFrozen(legs)&&legs.every(Object.isFrozen));assert.ok(legs.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1000&&p.y>=0&&p.y<=600));
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 for(let i=0;i<legs.length;i++){
  const a=legs[i],b=legs[(i+1)%legs.length];assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>0);
  for(let j=i+2;j<legs.length;j++){if(i===0&&j===legs.length-1)continue;const c=legs[j],d=legs[(j+1)%legs.length];assert.ok(!(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0),JSON.stringify({i,j}));}
 }
 for(const length of [5,10,15,20]){
  const standard=createGolfCourses(length,"hard",0),custom=createGolfCourses(length,"hard",0,{firstLayout:"dogleg"});
  assert.equal(standard[0].id,"emerald-straight");assert.equal(custom[0].id,base.id);assert.deepEqual(custom.slice(1).map(({orientation,...geometry})=>geometry),standard.slice(1).map(({orientation,...geometry})=>geometry));assert.equal(custom.length,length);
 }
 assert.throws(()=>createGolfCourses(5,"hard",0,{firstLayout:"unknown"}));
 assert.ok(golfBoundaryClearance(base.start,legs)&&golfBoundaryClearance(base.hole,legs));
});
test("all six dogleg level/model combinations solve within 9 with no Triple/Bull, and previews are executed paths",{timeout:30000},()=>{
 for(const difficulty of levels)for(const compatibility of [false,true]){
  const c=golfCourseVariant(base,difficulty),route=solveGolfCourse(c,{difficulty,compatibility});
  assert.ok(route&&route.length>=2&&route.length<=9,JSON.stringify({difficulty,compatibility,route}));
  let p=c.start,r;for(const shot of route){assert.ok(!["triple","sb","db"].includes(shot.bed));r=simulateGolfShot(c,p,shot,{difficulty,compatibility});verifyPath(r,legs);assert.deepEqual(r,simulateGolfShot(c,p,shot,{difficulty,compatibility}));p=r.end;}assert.ok(r.holed);
  const rec=recommendGolfShot(c,c.start,{difficulty,compatibility});assert.deepEqual(rec,simulateGolfShot(c,c.start,rec.shot,{difficulty,compatibility}));verifyPath(rec,legs);
 }
});
test("all physical ring/direction choices at tee and near rail stay within ball-radius clearance, including visual interpolation",{timeout:30000},()=>{
 const c=golfCourseVariant(base,"hard"),edge={x:67,y:440};assert.ok(golfBoundaryClearance(edge,legs,GOLF_BALL_RADIUS));
 for(const compatibility of [false,true])for(const start of [c.start,edge,{x:471.63,y:335.50},{x:793.26,y:230.99}]){
  assert.ok(golfBoundaryClearance(start,legs));
  for(const shot of golfShotOptions(compatibility)){const r=simulateGolfShot(c,start,shot,{difficulty:"hard",compatibility});verifyPath(r,legs);}
 }
 const shot={number:6,bed:"double"},curved=simulateGolfShot(c,c.start,shot,{difficulty:"hard"}),rect=simulateGolfShot({...c,boundary:null},c.start,shot,{difficulty:"hard"});
 assert.ok(curved.events.some(e=>e.type==="wall"));assert.ok(!rect.events.some(e=>e.type==="wall"));assert.notDeepEqual(curved.end,rect.end);verifyPath(curved,legs);
});
test("explicit dogleg through real reducer keeps the same stroke/takeout rules and moves to unchanged next course",()=>{
 const players=[{id:"p",name:"P",kind:"human"}];let state=createMiniGolfState({players,difficulty:"hard",seed:0,firstLayout:"dogleg"});
 assert.equal(state.courses[0].id,base.id);assert.throws(()=>createMiniGolfState({players,firstLayout:"unknown"}));let id=0;
 const send=(type,extra={})=>{state=reduceMiniGolf(state,{type,id:String(++id),generation:state.generation,visitId:state.visit?.id,playerId:"p",source:"human",dartIndex:state.visit?.darts.length,...extra}).state;};
 send("begin",{empty:true});
 const route=solveGolfCourse(state.courses[0],{difficulty:"hard"});for(const shot of route)send("dart",{shot});
 assert.equal(state.status,"waiting-takeout");assert.equal(state.scores[0].strokes,route.length);assert.equal(state.scores[0].holed,true);
 send("takeout",{empty:true,confirmed:true});assert.equal(state.holeIndex,1);assert.equal(state.courses[1].id,"emerald-corner");assert.equal(state.scores[0].total,route.length);
});
