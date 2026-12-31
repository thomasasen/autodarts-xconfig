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
  const m=shot(n,"double"),expected=golfDirection(n,course.orientation);
  assert.ok(Math.abs(m.direction.x-expected.x)<1e-10);assert.ok(Math.abs(m.direction.y-expected.y)<1e-10);
 }
 for(const m of shots.slice(0,2)){const d={x:course.hole.x-start.x,y:course.hole.y-start.y};assert.ok(Math.abs(m.direction.x-d.x/Math.hypot(d.x,d.y))<1e-10);}
});
test("real MISS whiff is stationary with no contact, trail or fake motion; reduced motion snaps",()=>{
 const m=shot(0,"miss");for(const t of [0,100,180,339,340]){const frame=sampleGolfMotion(m,t);assert.deepEqual(frame.position,m.movement.end);assert.equal(frame.swing.impact,0);assert.equal(frame.swing.power,0);assert.equal(frame.swing.trail,undefined);assert.ok(["strike","finish"].includes(frame.swing.phase));}assert.equal(sampleGolfMotion(m,340).done,true);
 for(const reduced of [shot(0,"miss",true),shot(6,"double",true)]){for(const t of [0,50,150]){const frame=sampleGolfMotion(reduced,t);assert.equal(frame.swing,null);assert.deepEqual(frame.position,reduced.movement.end);}assert.ok(sampleGolfMotion(reduced,150).done);}
});

test("roll trail and lookahead are bounded authoritative segments, never crossing a path break",()=>{
 const synthetic={shot:{number:6,bed:"double"},path:[{x:0,y:0},{x:5,y:0},{x:10,y:0},{x:80,y:50},{x:85,y:50},{x:90,y:50}],pathSteps:[0,1,2,2,3,4],pathBreaks:[3],steps:4,events:[{type:"tunnel",step:2}]};
 const m=createGolfMotion(synthetic,course),begin=m.wind+m.strike+m.hold;
 assert.equal(sampleGolfMotion(m,m.wind).swing.trail,undefined);
 const pre=sampleGolfMotion(m,begin+m.roll*.4).swing;assert.ok(pre.trail.every(p=>p.x<=10));assert.ok(pre.lookahead.every(p=>p.x<=10));
 const post=sampleGolfMotion(m,begin+m.roll*.6).swing;assert.ok(post.trail.every(p=>p.x>=80));assert.ok(post.lookahead.every(p=>p.x>=80));assert.ok(post.trail.length<=24);assert.equal(sampleGolfMotion(m,m.duration).swing.trail,undefined);
 const quiet=createGolfMotion(synthetic,course,true);assert.equal(sampleGolfMotion(quiet,50).swing,null);
});
