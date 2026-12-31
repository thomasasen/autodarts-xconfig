import test from "node:test";
import assert from "node:assert/strict";
import {GOLF_BALL_RADIUS,golfDirection,golfBoundaryClearance,simulateGolfShot,golfShotOptions,recommendGolfShot} from "../../src/domain/mini-golf-physics.js";
import {GOLF_SCENIC_COURSES,GOLF_NORMAL_COURSES,GOLF_FINAL_COURSES,GOLF_EXTRA_NORMAL_COURSES,GOLF_EXTRA_FINAL_COURSES} from "../../src/domain/mini-golf-courses.js";
import {golfRailOutline,projectGolf,projectGolfDisc,golfBallGeometry,golfCamera,golfCompassLayout} from "../../src/features/mini-golf/scene.js";
import {blendGolfCamera} from "../../src/features/mini-golf/navigation.js";
import {createGolfMotion,sampleGolfMotion} from "../../src/features/mini-golf/animation.js";
const near=(a,b)=>Math.abs(a-b)<1e-8;
const boundary=c=>c.boundary??[{x:28,y:28},{x:972,y:28},{x:972,y:572},{x:28,y:572}];
test("all physical courses: rails have no footprint inside playable field",()=>{
 for(const c of [...GOLF_SCENIC_COURSES,...GOLF_NORMAL_COURSES,...GOLF_FINAL_COURSES,...GOLF_EXTRA_NORMAL_COURSES,...GOLF_EXTRA_FINAL_COURSES]){
  const inner=boundary(c),outer=golfRailOutline(inner);
  assert.equal(outer.length,inner.length,c.id);
  for(let i=0;i<inner.length;i++){
   const j=(i+1)%inner.length;for(const t of [0,.25,.5,.75,1]){
    const q={x:outer[i].x+(outer[j].x-outer[i].x)*t,y:outer[i].y+(outer[j].y-outer[i].y)*t};
    assert.equal(golfBoundaryClearance(q,inner,0),false,c.id+":"+i);
   }
  }
 }
});
test("ball diameter is the exact authoritative 14 units at each perspective depth; projected circle is the physical outline",()=>{
 for(const pos of [{x:100,y:50},{x:500,y:300},{x:850,y:550}]){
  const g=golfBallGeometry(pos),world=projectGolf(pos),center=projectGolf(pos,GOLF_BALL_RADIUS);
  assert.deepEqual(g.ground,world);assert.deepEqual(g.center,center);assert.ok(near(g.center.y+g.r,g.ground.y));
  assert.ok(near(g.r/world.s,GOLF_BALL_RADIUS));assert.equal(g.footprint.length,36);
  for(const [i,p] of g.footprint.entries()){const a=i*Math.PI/18;assert.deepEqual(p,projectGolf({x:pos.x+Math.cos(a)*GOLF_BALL_RADIUS,y:pos.y+Math.sin(a)*GOLF_BALL_RADIUS}));}
  for(const r of [14,22,32]){const e=projectGolfDisc(pos,r,10);assert.ok(near(e[0].x,projectGolf({x:pos.x+r,y:pos.y},10).x));}
 }
});
test("reset and teleport discontinuities never animate across unplayable world space",()=>{
 const course=GOLF_SCENIC_COURSES[0],movement={shot:{number:6,bed:"double"},path:[{x:100,y:100},{x:150,y:100},{x:800,y:400},{x:820,y:400}],pathBreaks:[2],events:[],steps:120,end:{x:820,y:400}};
 const m=createGolfMotion(movement,course);for(let t=.34;t<.66;t+=.01){const f=sampleGolfMotion(m,m.wind+m.strike+m.hold+t*m.roll);assert.deepEqual(f.position,movement.path[1]);}
 assert.deepEqual(sampleGolfMotion(m,m.wind+m.strike+m.hold+m.roll).position,movement.end);
});

test("same-step water reset holds the exact contact visually, then snaps without invented motion",()=>{
 const course=GOLF_SCENIC_COURSES[0],movement={shot:{number:6,bed:"double"},path:[{x:100,y:100},{x:150,y:100},{x:100,y:100}],pathSteps:[0,45,45],pathBreaks:[2],events:[{type:"water",step:45,x:157,y:100}],steps:45,end:{x:100,y:100},out:true};
 const m=createGolfMotion(movement,course),stop=m.wind+m.strike+m.hold+m.roll;
 assert.deepEqual(sampleGolfMotion(m,stop).position,movement.path[1]);
 assert.equal(sampleGolfMotion(m,stop).swing.event.type,"water");
 assert.deepEqual(sampleGolfMotion(m,stop+125).position,movement.path[1]);
 assert.deepEqual(sampleGolfMotion(m,stop+160).position,movement.end);
 assert.deepEqual(sampleGolfMotion(m,m.duration).position,movement.end);
});


test("all course families project exact authoritative contact edges at the three requested screen widths",()=>{
 let contacts=0;const covered=new Set();
 for(const c of [...GOLF_SCENIC_COURSES,...GOLF_NORMAL_COURSES,...GOLF_FINAL_COURSES,...GOLF_EXTRA_NORMAL_COURSES,...GOLF_EXTRA_FINAL_COURSES]){
  const course={...c,hole:{...c.hole,r:23}},shots=golfShotOptions(false);
  for(const shot of shots){const result=simulateGolfShot(course,course.start,shot);for(const e of result.events){if(!["wall","bumper","slingshot","water"].includes(e.type)||!Number.isFinite(e.x)||!Number.isFinite(e.y))continue;
   const point=result.path.filter((v,i)=>result.pathSteps[i]===e.step).sort((a,b)=>Math.abs(Math.hypot(a.x-e.x,a.y-e.y)-7)-Math.abs(Math.hypot(b.x-e.x,b.y-e.y)-7))[0];if(!point)continue;
   const distance=Math.hypot(point.x-e.x,point.y-e.y);if(distance<1e-8)continue;assert.ok(Math.abs(distance-GOLF_BALL_RADIUS)<.021,c.id+":"+distance);
   const camera=golfCamera({...course,orientation:contacts%20},point,null);const contact=projectGolf(e,0,camera),radial=projectGolf({x:point.x+(e.x-point.x)*GOLF_BALL_RADIUS/distance,y:point.y+(e.y-point.y)*GOLF_BALL_RADIUS/distance},0,camera);
   for(const width of [1920,1366,1024])assert.ok(Math.hypot(contact.x-radial.x,contact.y-radial.y)*width/1600<.04,c.id);
   covered.add(c.id);contacts++;
  }}
 }
 assert.equal(covered.size,32);assert.ok(contacts>100);
});

test("upright physical compass rays agree exactly with ball-relative projective camera",()=>{
 for(const c of [...GOLF_SCENIC_COURSES,...GOLF_NORMAL_COURSES,...GOLF_FINAL_COURSES,...GOLF_EXTRA_NORMAL_COURSES,...GOLF_EXTRA_FINAL_COURSES])for(const pos of [c.start,{x:c.hole.x+15,y:c.hole.y+12}])for(let orientation=0;orientation<20;orientation++){
  const course={...c,orientation},camera=golfCamera(course,pos,null);assert.ok(camera.z>=.1&&camera.z<=4.5);assert.equal(camera.pitch,.42);assert.equal(golfCamera(course,pos,null,true).pitch,.42);
  for(const p of [pos,c.hole]){const v=camera.project(p);assert.ok(v.x>=0&&v.x<=1600&&v.y>=0&&v.y<=900,`${c.id}/${orientation}`);}
  const {center,labels}=golfCompassLayout(pos,orientation,camera,course);assert.equal(new Set(labels.map(x=>x.number)).size,20);assert.deepEqual(center,camera.project(pos));
  for(const v of labels){const d=golfDirection(v.number,orientation),q=camera.project({x:pos.x+d.x*105,y:pos.y+d.y*105}),o=camera.project(pos),cross=(v.x-center.x)*(q.y-o.y)-(v.y-center.y)*(q.x-o.x);
   assert.ok(Math.abs(cross)<1e-7,`${c.id}/${orientation}/${v.number}: ${cross}`);assert.ok((v.x-center.x)*(q.x-o.x)+(v.y-center.y)*(q.y-o.y)>0);assert.ok(Math.hypot(v.x-center.x,v.y-center.y)>=168-1e-7&&Math.hypot(v.x-center.x,v.y-center.y)<=360+1e-7);assert.ok(v.x>=220&&v.x<=1340&&v.y>=100&&v.y<=820);}
 }
});
test("same state and recommendation frame identically; precision zoom remains bounded, reduced motion static",()=>{
 const course={...GOLF_SCENIC_COURSES[0],orientation:5};const pos={x:766.237,y:172.05},rec=recommendGolfShot(course,pos,{difficulty:"easy"});const first=golfCamera(course,pos,rec),second=golfCamera(course,pos,rec);
 assert.equal(first.z,second.z);assert.equal(first.pitch,second.pitch);assert.deepEqual(first.project(pos),second.project(pos));assert.ok(first.z>3&&first.z<=4.5);
 const reduced=golfCamera(course,pos,rec,true);assert.ok(reduced.z<=1);assert.equal(reduced.pitch,.42);
});
test("projective pullback, roll lookahead arrays and settling remain finite and return exact ready camera",()=>{
 const course={...GOLF_SCENIC_COURSES[0],orientation:5},pos=course.start,rec=recommendGolfShot(course,pos,{difficulty:"easy"}),motion=createGolfMotion(rec,course),ready=golfCamera(course,pos,rec),target=golfCamera(course,pos,null,false,{phase:"backswing",progress:1,origin:pos});
 for(let t=0;t<=1;t+=.05){const view=blendGolfCamera(course,ready,target,t);for(const v of [view.project(pos),view.project(course.hole,104)])assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.s));}
 for(let t=0;t<=1;t+=.025){const f=sampleGolfMotion(motion,motion.wind+motion.strike+motion.hold+t*motion.roll),view=golfCamera(course,f.position,null,false,f.swing);const p=view.project(f.position);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1600&&p.y>=0&&p.y<=900);}
 assert.deepEqual(blendGolfCamera(course,target,ready,1).project(pos),ready.project(pos));
});