import test from "node:test";
import assert from "node:assert/strict";
import {createGolfMotion,sampleGolfMotion} from "../../src/features/mini-golf/animation.js";
import {simulateGolfShot,golfDirection} from "../../src/domain/mini-golf-physics.js";
import {createGolfCourses} from "../../src/domain/mini-golf-courses.js";

const course=createGolfCourses(5,"hard",0)[0],start=course.start;
const shot=(number,bed,reduced=false)=>{
 const movement=simulateGolfShot(course,start,{number,bed},{difficulty:"hard"});
 return createGolfMotion(movement,course,reduced);
};
test("presentation timeline keeps authoritative ball stationary through windup and contact",()=>{
 const m=shot(6,"double");
 for(const t of [0,m.wind-1,m.wind,m.wind+m.strike-1]){
  const frame=sampleGolfMotion(m,t);assert.deepEqual(frame.position,m.origin);assert.equal(frame.swing.impact,0);
 }
 const contact=sampleGolfMotion(m,m.wind+m.strike);
 assert.equal(contact.swing.phase,"strike");assert.equal(contact.swing.progress,1);assert.equal(contact.swing.impact,1);assert.deepEqual(contact.position,m.origin);const launch=sampleGolfMotion(m,m.wind+m.strike+m.hold);assert.equal(launch.swing.phase,"roll");assert.deepEqual(launch.position,m.origin);
 const finish=sampleGolfMotion(m,m.duration);assert.equal(finish.swing.phase,"finish");assert.deepEqual(finish.position,m.movement.end);assert.ok(finish.done);
});
test("every physical bed has unique strength/timing except compatibility single, and aim is exact",()=>{
 const shots=[[25,"db"],[25,"sb"],[6,"inner"],[6,"triple"],[6,"outer"],[6,"double"]].map(([n,b])=>shot(n,b));
 assert.deepEqual([...shots].sort((a,b)=>a.power-b.power),shots);
 assert.ok(shots.every((m,i)=>!i||m.wind>shots[i-1].wind));
 for(const n of [20,6,3,11]){
  const m=shot(n,"double"),expected=golfDirection(n);
  assert.ok(Math.abs(m.direction.x-expected.x)<1e-10);assert.ok(Math.abs(m.direction.y-expected.y)<1e-10);
 }
 for(const m of shots.slice(0,2)){const d={x:course.hole.x-start.x,y:course.hole.y-start.y};assert.ok(Math.abs(m.direction.x-d.x/Math.hypot(d.x,d.y))<1e-10);}
});
test("miss and reduced-motion snap without a swing or impact",()=>{
 for(const m of [shot(0,"miss"),shot(6,"double",true)]){for(const t of [0,50,150]){const frame=sampleGolfMotion(m,t);assert.equal(frame.swing,null);assert.deepEqual(frame.position,m.movement.end);}assert.ok(sampleGolfMotion(m,150).done);}
});
