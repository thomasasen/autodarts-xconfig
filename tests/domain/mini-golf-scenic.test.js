import test from "node:test";
import assert from "node:assert/strict";
import {GOLF_SCENIC_COURSES,createGolfCourses,golfCourseVariant} from "../../src/domain/mini-golf-courses.js";
import {GOLF_BALL_RADIUS,golfBoxClearance,golfBoundaryClearance,simulateGolfShot,solveGolfCourse,recommendGolfShot,golfShotOptions} from "../../src/domain/mini-golf-physics.js";
import {createMiniGolfState} from "../../src/domain/mini-golf-rules.js";
const worlds=["alpine","tropical","canyon","clockwork","neon"],levels=["easy","medium","hard"];
function checkPath(r,c){
 const boundary=c.boundary;assert.equal(r.pathSteps.length,r.path.length);assert.equal(r.pathSteps.at(-1),r.steps);
 assert.ok(!r.out);for(let i=0;i<r.path.length;i++){if(i&&r.pathBreaks.includes(i))continue;const p=r.path[i],a=r.path[i-1]??p,n=Math.max(1,Math.ceil(Math.hypot(p.x-a.x,p.y-a.y)/.5));for(let j=1;j<=n;j++){const t=j/n;const q={x:a.x+(p.x-a.x)*t,y:a.y+(p.y-a.y)*t};assert.ok(golfBoundaryClearance(q,boundary),JSON.stringify({p,a,t,shot:r.shot}));assert.ok([...c.walls,...c.water,...c.slingshots].every(o=>golfBoxClearance(q,o)));assert.ok(c.bumpers.every(o=>Math.hypot(q.x-o.x,q.y-o.y)>=o.r+GOLF_BALL_RADIUS-1e-6));}}
}
test("scenic layout is opt-in, preserves standard layouts and all round lengths",()=>{
 assert.equal(GOLF_SCENIC_COURSES.length,5);assert.deepEqual(GOLF_SCENIC_COURSES.map(c=>c.theme),worlds);assert.equal(new Set(GOLF_SCENIC_COURSES.map(c=>c.id)).size,5);
 for(const length of [5,10,15,20])for(const seed of [0,1,2]){const a=createGolfCourses(length,"hard",seed),b=createGolfCourses(length,"hard",seed,{firstLayout:"scenic"});assert.equal(b.length,length);assert.deepEqual(b.slice(0,4).map(c=>c.id),GOLF_SCENIC_COURSES.slice(0,4).map(c=>c.id));assert.equal(b.at(-1).id,GOLF_SCENIC_COURSES.at(-1).id);assert.deepEqual(b.slice(4,-1).map(({orientation,...geometry})=>geometry),a.slice(4,-1).map(({orientation,...geometry})=>geometry));assert.equal(a[0].id,"emerald-straight");}
 assert.equal(createMiniGolfState({players:[{id:"p",name:"P",kind:"human"}],firstLayout:"scenic"}).courses[1].id,GOLF_SCENIC_COURSES[1].id);
});
test("all five true boundaries are simple and contain every actual obstacle at all levels",()=>{
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 for(const base of GOLF_SCENIC_COURSES){const b=base.boundary;assert.equal(b.length,52);assert.ok(Object.isFrozen(b)&&b.every(Object.isFrozen));for(let i=0;i<b.length;i++){const a=b[i],c=b[(i+1)%b.length];assert.ok(a.x>=0&&a.x<=1000&&a.y>=0&&a.y<=600&&Math.hypot(a.x-c.x,a.y-c.y)>0);for(let j=i+2;j<b.length;j++){if(i===0&&j===b.length-1)continue;const d=b[j],e=b[(j+1)%b.length];assert.ok(!(cross(a,c,d)*cross(a,c,e)<0&&cross(d,e,a)*cross(d,e,c)<0),base.id);}}
  for(const level of levels){const c=golfCourseVariant(base,level);assert.ok(golfBoundaryClearance(c.start,b)&&golfBoundaryClearance(c.hole,b));for(const q of [...c.water,...c.walls,...c.ramps,...c.slingshots])for(const x of [q.x,q.x+q.w])for(const y of [q.y,q.y+q.h])assert.ok(golfBoundaryClearance({x,y},b,0),JSON.stringify({level,base:base.id,q,x,y}));for(const q of [...c.bumpers,...c.spinners])assert.ok(golfBoundaryClearance(q,b,q.r));}
 }
});
test("30 scenic model/level combinations solve fairly, replay deterministically and stay radius-safe through every displayed segment",{timeout:60000},()=>{
 for(const base of GOLF_SCENIC_COURSES)for(const difficulty of levels)for(const compatibility of [false,true]){const c=golfCourseVariant(base,difficulty),opts={difficulty,compatibility},route=solveGolfCourse(c,opts);assert.ok(route&&route.length>=2&&route.length<=9,JSON.stringify({base:base.id,difficulty,compatibility,route}));let p=c.start,r;for(const s of route){assert.ok(!["triple","sb","db"].includes(s.bed));r=simulateGolfShot(c,p,s,opts);checkPath(r,c);assert.deepEqual(r,simulateGolfShot(c,p,s,opts));p=r.end;}assert.ok(r.holed);const rec=recommendGolfShot(c,c.start,opts);assert.deepEqual(rec,simulateGolfShot(c,c.start,rec.shot,opts));checkPath(rec,c);}
});
test("scenic obstacles have actual reachable physics, not decorative geometry",()=>{
 const courses=GOLF_SCENIC_COURSES.map(x=>golfCourseVariant(x,"easy")),opts={difficulty:"easy"},shots=golfShotOptions(false);
 function evidence(course,type,predicate=()=>true){
  const positions=[course.start];let p=course.start;for(const s of solveGolfCourse(course,opts)){const r=simulateGolfShot(course,p,s,opts);p=r.end;if(!r.holed)positions.push(p);}
  const find=points=>{for(const pos of points)for(const shot of shots){const r=simulateGolfShot(course,pos,shot,opts);if(r.events.some(e=>e.type===type)&&predicate(r,pos,shot))return {r,pos,shot};}return null;};
  const direct=find(positions);if(direct)return direct;
  // Probe reachable one-dart alternatives when the optimal route avoids an obstacle.
  for(const s of shots){const r=simulateGolfShot(course,course.start,s,opts);if(!r.out&&!r.holed){const found=find([r.end]);if(found)return found;}}
  return null;
 }
 const water=evidence(courses[1],"water");assert.ok(water?.r.out);assert.deepEqual(water.r.end,water.pos);
 const wall=evidence(courses[2],"wall",(r,p,s)=>{const without=simulateGolfShot({...courses[2],walls:[]},p,s,opts);return Math.hypot(r.end.x-without.end.x,r.end.y-without.end.y)>1;});assert.ok(wall);
 for(const [i,type] of [[3,"ramp"],[4,"bumper"],[4,"slingshot"],[4,"spinner"]])assert.ok(evidence(courses[i],type),type);
});