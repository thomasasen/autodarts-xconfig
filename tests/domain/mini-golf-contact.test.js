import test from "node:test";
import assert from "node:assert/strict";
import {GOLF_BALL_RADIUS,golfBoundaryClearance,golfBoxClearance,simulateGolfShot} from "../../src/domain/mini-golf-physics.js";
const r=GOLF_BALL_RADIUS,field={bounds:{x:0,y:0,w:1000,h:600},hole:{x:900,y:520}},box={x:410,y:220,w:4,h:160},shot=(number,bed="double")=>({number,bed});
function samples(result,fn){for(let i=0;i<result.path.length;i++){if(result.pathBreaks?.includes(i))continue;const b=result.path[i],a=result.path[i-1]??b,n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.2));for(let j=1;j<=n;j++){const t=j/n;fn({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}}}
const near=(a,b,tol=.03)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
test("rendered radius is seven world units; near misses and both mirrored rounded rectangle corners are physically exact",()=>{
 assert.equal(r,7);assert.ok(golfBoxClearance({x:403.1,y:213.1},box));
 const nearMiss=simulateGolfShot({...field,walls:[box]},{x:300,y:212.9},shot(6));assert.ok(!nearMiss.events.some(e=>e.type==="wall"));
 const hits=[];for(const mx of [false,true])for(const my of [false,true]){const flip=p=>({x:mx?1000-p.x:p.x,y:my?600-p.y:p.y}),start=flip({x:300,y:213.5}),wall={...box,x:mx?1000-box.x-box.w:box.x,y:my?600-box.y-box.h:box.y};const hit=simulateGolfShot({...field,hole:flip(field.hole),walls:[wall]},start,shot(mx?11:6));const e=hit.events.find(e=>e.type==="wall");assert.ok(e);const corner=flip({x:410,y:220});near(e.x,corner.x);near(e.y,corner.y);samples(hit,p=>assert.ok(golfBoxClearance(p,wall),JSON.stringify(p)));hits.push(flip(hit.end));}for(const h of hits){near(h.x,hits[0].x);near(h.y,hits[0].y);}
});
test("thin solids and circular obstacles cannot tunnel at strongest shot; event surface coordinates are exact",()=>{
 const wall={x:410,y:220,w:.2,h:160},start={x:300,y:300},hit=simulateGolfShot({...field,walls:[wall]},start,shot(6));const e=hit.events.find(e=>e.type==="wall");assert.ok(e);near(e.x,wall.x);near(e.y,start.y);assert.ok(hit.end.x<wall.x-r);samples(hit,p=>assert.ok(golfBoxClearance(p,wall)));
 const bumper={x:410,y:300,r:1,boost:28},b=simulateGolfShot({...field,bumpers:[bumper]},start,shot(6));const be=b.events.find(e=>e.type==="bumper");assert.ok(be);near(Math.hypot(be.x-bumper.x,be.y-bumper.y),bumper.r);samples(b,p=>assert.ok(Math.hypot(p.x-bumper.x,p.y-bumper.y)>=r+bumper.r-1e-6));
 const sling=simulateGolfShot({...field,slingshots:[{...wall,vx:-42,vy:0}]},start,shot(6));assert.ok(sling.events.some(e=>e.type==="slingshot"));samples(sling,p=>assert.ok(golfBoxClearance(p,wall)));
});
test("rectangular and polygon rail inner surfaces touch ball edge exactly; open rail and water reset with discontinuity",()=>{
 const boundary=[{x:0,y:0},{x:1000,y:0},{x:1000,y:600},{x:0,y:600}];for(const course of [field,{...field,boundary}])for(const [start,number,edge] of [[{x:30,y:300},11,{x:0,y:300}],[{x:970,y:300},6,{x:1000,y:300}],[{x:500,y:30},20,{x:500,y:0}],[{x:500,y:570},3,{x:500,y:600}]]){const hit=simulateGolfShot(course,start,shot(number,"inner")),e=hit.events.find(e=>e.type==="wall");assert.ok(e);near(e.x,edge.x);near(e.y,edge.y);samples(hit,p=>assert.ok(golfBoundaryClearance(p,boundary)));const out=simulateGolfShot({...course,openEdges:true},start,shot(number,"inner"));assert.ok(out.out);assert.deepEqual(out.end,start);assert.equal(out.pathBreaks.length,1);near(out.events[0].x,edge.x);near(out.events[0].y,edge.y);}
 const start={x:300,y:213.5},water=simulateGolfShot({...field,water:[box]},start,shot(6)),e=water.events.find(e=>e.type==="water");assert.ok(water.out&&e);near(e.x,box.x);near(e.y,box.y);assert.deepEqual(water.end,start);assert.equal(water.pathBreaks[0],water.path.length-1);const contact=water.path.at(-2);near(Math.hypot(contact.x-e.x,contact.y-e.y),r);samples(water,p=>assert.ok(golfBoxClearance(p,box)));
});
test("tunnel center-entry is a deliberate teleport, never a false straight path through walls",()=>{
 const start={x:300,y:300},exit={x:750,y:450},tunnel={x:370,y:300,r:16,exit},hit=simulateGolfShot({...field,tunnels:[tunnel]},start,shot(6));assert.ok(hit.events.some(e=>e.type==="tunnel"));assert.equal(hit.pathBreaks.length,1);assert.deepEqual(hit.path[hit.pathBreaks[0]],exit);assert.ok(Math.hypot(hit.path[hit.pathBreaks[0]-1].x-tunnel.x,hit.path[hit.pathBreaks[0]-1].y-tunnel.y)<tunnel.r);
});
