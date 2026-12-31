import test from "node:test";
import assert from "node:assert/strict";
import {GOLF_BALL_RADIUS,GOLF_AIM_PITCH,golfBoundaryClearance,golfBoxClearance,GOLF_BEDS,golfDirection,normalizeGolfShot,simulateGolfShot,recommendGolfShot,solveGolfCourse,golfShotOptions} from "../../src/domain/mini-golf-physics.js";
import {createGolfCourses,golfCourseVariant,GOLF_NORMAL_COURSES,GOLF_FINAL_COURSES,GOLF_ROUND_LENGTHS} from "../../src/domain/mini-golf-courses.js";
import {createMiniGolfState,reduceMiniGolf} from "../../src/domain/mini-golf-rules.js";
import {sampleGolfBotShot,golfSeededRandom,classifyGolfBotPoint} from "../../src/shared/party-games/mini-golf-bot.js";
import {SEGMENT_ORDER} from "../../src/shared/dartboard-geometry.js";
const players=[{id:"a",name:"A",kind:"human"},{id:"b",name:"B",kind:"human"}];
let id=0;
function event(s,type,extra={}){return {type,id:String(++id),generation:s.generation,visitId:s.visit?.id,playerId:s.players[s.activePlayerIndex].id,source:s.players[s.activePlayerIndex].kind,dartIndex:s.visit?.darts.length,...extra};}
function go(s,type,extra={}){return reduceMiniGolf(s,event(s,type,extra)).state;}
function start(opts={}){return go(createMiniGolfState({players,...opts}),"begin",{empty:true});}
const dart=(s,number,bed)=>go(s,"dart",{shot:{number,bed}}),take=s=>go(s,"takeout",{empty:true,confirmed:true});
const field={start:{x:500,y:300},hole:{x:950,y:550,r:16},bounds:{x:0,y:0,w:1000,h:600}};
function checkSolidPath(c,m){
 const rail=c.boundary??[{x:28,y:28},{x:972,y:28},{x:972,y:572},{x:28,y:572}];assert.equal(m.pathSteps.length,m.path.length);assert.equal(m.pathSteps[0],0);assert.equal(m.pathSteps.at(-1),m.steps);
 for(let i=1;i<m.path.length;i++){assert.ok(m.pathSteps[i]>=m.pathSteps[i-1]);if(m.pathBreaks.includes(i))continue;const a=m.path[i-1],b=m.path[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.5));for(let j=1;j<=n;j++){const t=j/n,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};assert.ok(golfBoundaryClearance(p,rail));assert.ok([...c.walls,...c.slingshots,...c.water].every(q=>golfBoxClearance(p,q)));assert.ok(c.bumpers.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=q.r+GOLF_BALL_RADIUS-1e-6));}}
}
test("all 20 numbers, four exact beds, legal bull and miss, explicit compatibility only",()=>{
 for(let i=0;i<20;i++){const n=SEGMENT_ORDER[i],d=golfDirection(n),a=i*Math.PI/10;const y=GOLF_AIM_PITCH*d.y,len=Math.hypot(d.x,y);assert.ok(Math.abs(d.x/len-Math.sin(a))<1e-10&&Math.abs(y/len+Math.cos(a))<1e-10);for(const bed of ["inner","triple","outer","double"])assert.ok(normalizeGolfShot({number:n,bed}));}
 assert.deepEqual(golfDirection(20),{x:0,y:-1});assert.ok(Math.abs(golfDirection(6).x-1)<1e-10);assert.ok(Math.abs(golfDirection(3).y-1)<1e-10);assert.ok(Math.abs(golfDirection(11).x+1)<1e-10);
 assert.equal(normalizeGolfShot({number:6,bed:"single"}),null);assert.ok(normalizeGolfShot({number:6,bed:"single"},true));assert.equal(normalizeGolfShot({number:6,bed:"inner"},true),null);assert.equal(normalizeGolfShot({number:25,bed:"double"}),null);
 assert.ok(normalizeGolfShot({number:25,bed:"db"}));assert.ok(normalizeGolfShot({number:25,bed:"sb"}));assert.ok(normalizeGolfShot({number:0,bed:"miss"}));assert.equal(golfShotOptions().length,82);
});
test("calibrated free roll, same preview and executed paths, all trial angles stable",()=>{
 const start={x:300,y:300};
 for(const bed of ["inner","triple","outer","double"]){const shot={number:6,bed};const a=simulateGolfShot(field,start,shot);assert.ok(!a.out);assert.ok(Math.abs(a.end.x-start.x-GOLF_BEDS[bed])<3);assert.deepEqual(a,simulateGolfShot(field,start,shot));}
 const preview=recommendGolfShot(field,start,{difficulty:"hard"});assert.deepEqual(preview,simulateGolfShot(field,start,preview.shot,{difficulty:"hard"}));const bull=simulateGolfShot(field,start,{number:25,bed:"db"});assert.ok(bull.end.x>start.x&&bull.end.y>start.y);assert.deepEqual(simulateGolfShot(field,start,{number:0,bed:"miss"}).end,start);
});
test("wall collision, water reset, tunnel transfer, cup capture and excessive speed overshoot",()=>{
 const start={x:300,y:300},shot={number:6,bed:"double"};
 const blocked=simulateGolfShot({...field,walls:[{x:410,y:220,w:4,h:160}]},start,shot);assert.ok(blocked.events.some(e=>e.type==="wall"));assert.ok(blocked.end.x<410);
 const out=simulateGolfShot({...field,water:[{x:390,y:220,w:50,h:160}]},start,shot);assert.equal(out.out,true);assert.deepEqual(out.end,start);
 const tunnel=simulateGolfShot({...field,tunnels:[{x:370,y:300,r:16,exit:{x:600,y:300}}]},start,shot);assert.ok(tunnel.events.some(e=>e.type==="tunnel"));
 const near={...field,hole:{x:390,y:300,r:19}};assert.equal(simulateGolfShot(near,start,{number:6,bed:"inner"},{difficulty:"hard"}).holed,true);assert.equal(simulateGolfShot(near,start,shot,{difficulty:"hard"}).holed,false);
});
test("prototype and all V1 layouts route without Triple or Bull in both bed models and all difficulties",{timeout:120000},()=>{
 const all=[...GOLF_NORMAL_COURSES,...GOLF_FINAL_COURSES];assert.equal(all.length,22);assert.equal(new Set(all.map(c=>c.id)).size,22);
 for(const difficulty of ["easy","medium","hard"])for(const compatibility of [false,true])for(const base of all){const c=golfCourseVariant(base,difficulty),route=solveGolfCourse(c,{difficulty,compatibility});assert.ok(route&&route.length<=9,JSON.stringify({course:c.id,difficulty,compatibility,route}));if(c.theme==="neon")assert.ok(route.length>=2);let p=c.start,r;for(const shot of route){assert.ok(!["db","sb","triple"].includes(shot.bed));r=simulateGolfShot(c,p,shot,{difficulty,compatibility});checkSolidPath(c,r);p=r.end;}assert.ok(r.holed);}
 for(const n of GOLF_ROUND_LENGTHS){const c=createGolfCourses(n,"hard",2);assert.equal(c.length,n);assert.equal(c.at(-1).theme,"neon");assert.equal(new Set(c.map(x=>x.id)).size,n);}
});
test("early hole and confirmed takeout, duplicate/stale events, undo rebuild, equal hole starts",()=>{
 let s=start();const route=solveGolfCourse(s.courses[0],{difficulty:"easy"});assert.ok(route.length>=2&&route.length<=3);const first=event(s,"dart",{shot:route[0]});s=reduceMiniGolf(s,first).state;assert.equal(s.scores[0].strokes,1);assert.equal(reduceMiniGolf(s,first).state,s);for(const shot of route.slice(1))s=dart(s,shot.number,shot.bed);assert.equal(s.scores[0].holed,true);assert.equal(s.status,"waiting-takeout");assert.equal(dart(s,3,"double"),s);
 const original=s;assert.equal(go(s,"takeout",{empty:false,confirmed:true}),s);s=go(s,"correct",{shots:[{number:route[0].number,bed:"inner"}],confirmed:true});assert.equal(s.scores[0].holed,false);assert.equal(s.scores[0].strokes,1);assert.ok(s.generation>original.generation);
 assert.equal(reduceMiniGolf(s,event(original,"dart",{shot:{number:6,bed:"double"}})).state,s);
 assert.equal(take(s),s);s=dart(s,0,"miss");assert.equal(take(s),s);s=dart(s,0,"miss");s=take(s);assert.equal(s.activePlayerIndex,1);assert.deepEqual(s.scores[1].position,s.courses[0].start);assert.equal(s.scores[0].strokes,3);
});
test("one player, 9 limit, ranking/ties, holes all completed",()=>{
 let s=start({players:[players[0]]});for(let h=0;h<5;h++){for(let i=0;i<9;i++){s=dart(s,0,"miss");if((i+1)%3===0){assert.equal(s.status,"waiting-takeout");s=take(s);}}}
 assert.equal(s.status,"series-over");assert.equal(s.standings[0].total,45);assert.equal(s.standings[0].holesHoled,0);assert.equal(s.scores[0].history.length,5);
 let t=start();for(let h=0;h<5;h++)for(let turn=0;turn<6;turn++){for(let i=0;i<3;i++)t=dart(t,0,"miss");t=take(t);}
 assert.deepEqual(t.standings.map(x=>[x.place,x.total]),[[1,45],[1,45]]);
});
test("all eleven bot levels use authentic legal beds with seeded dispersion",()=>{
 const target={number:6,bed:"inner"};for(let level=1;level<=11;level++){const a=golfSeededRandom(321),b=golfSeededRandom(321);for(let i=0;i<40;i++){const x=sampleGolfBotShot({level,target,random:a});assert.ok(normalizeGolfShot(x));assert.deepEqual(x,sampleGolfBotShot({level,target,random:b}));}}
 assert.equal(classifyGolfBotPoint(.3,0).bed,"inner");assert.equal(classifyGolfBotPoint(.6,0).bed,"outer");assert.equal(classifyGolfBotPoint(.6,0,true).bed,"single");
});

 test("aim assist escapes blocked shortest paths instead of repeatedly recommending a stuck putt",()=>{const c=golfCourseVariant(GOLF_NORMAL_COURSES.find(x=>x.id==="bay-lighthouse"),"easy");for(const compatibility of [false,true]){let pos=c.start,holed=false;for(let i=0;i<9;i++){const r=recommendGolfShot(c,pos,{difficulty:"easy",compatibility});pos=r.end;if(r.holed){holed=true;break;}}assert.equal(holed,true);}});

test("exactly three accepted darts per Aufnahme: MISS one stationary stroke, SB/DB distinct physical putts, no early handoff",()=>{
 let s=start(),course=s.courses[0],origin={...s.scores[0].position};const miss=event(s,"dart",{shot:{number:0,bed:"miss"}});s=reduceMiniGolf(s,miss).state;assert.deepEqual(s.scores[0].position,origin);assert.equal(s.scores[0].strokes,1);assert.equal(s.visit.darts.length,1);assert.equal(reduceMiniGolf(s,miss).state,s);assert.equal(take(s),s);
 const outer=simulateGolfShot(course,origin,{number:25,bed:"sb"},{difficulty:s.difficulty});assert.equal(outer.holed,false);assert.ok(Math.hypot(outer.end.x-origin.x,outer.end.y-origin.y)>50&&Math.hypot(outer.end.x-origin.x,outer.end.y-origin.y)<55);s=dart(s,25,"sb");assert.deepEqual(s.scores[0].position,outer.end);assert.equal(s.scores[0].strokes,2);assert.equal(take(s),s);
 const inner=simulateGolfShot(course,outer.end,{number:25,bed:"db"},{difficulty:s.difficulty});assert.equal(inner.holed,false);assert.ok(Math.hypot(inner.end.x-outer.end.x,inner.end.y-outer.end.y)>30&&Math.hypot(inner.end.x-outer.end.x,inner.end.y-outer.end.y)<35);s=dart(s,25,"db");assert.deepEqual(s.scores[0].position,inner.end);assert.equal(s.scores[0].strokes,3);assert.equal(s.status,"waiting-takeout");assert.deepEqual(s.visit.darts.map(d=>d.bed),["miss","sb","db"]);assert.equal(dart(s,6,"inner"),s);assert.equal(go(s,"takeout",{empty:false,confirmed:true}),s);s=take(s);assert.equal(s.activePlayerIndex,1);assert.equal(s.scores[1].strokes,0);assert.deepEqual(s.scores[1].position,origin);
});

test("aim-help default and all nine combinations do not alter authored geometry, bot choice or accepted shots",()=>{
 for(const difficulty of ["easy","medium","hard"]){
  const opts={difficulty,players,seed:42},base=createMiniGolfState(opts);
  assert.equal(base.aimHelp,"full");
  for(const aimHelp of ["full","direction","off"]){
   let s=createMiniGolfState({...opts,aimHelp}),b=createMiniGolfState(opts);
   assert.deepEqual(s.courses,b.courses);
   s=go(s,"begin",{empty:true});b=go(b,"begin",{empty:true});
   const shot={number:6,bed:"double"};
   s=dart(s,shot.number,shot.bed);b=dart(b,shot.number,shot.bed);
   assert.deepEqual(s.scores,b.scores);assert.deepEqual(s.visit.darts,b.visit.darts);
   assert.equal(s.aimHelp,aimHelp);
  }
 }
 assert.throws(()=>createMiniGolfState({players,aimHelp:"exactness"}),/Invalid golf settings/);
});
test("difficulty changes rendered authoritative obstacle footprint and physical collision, not board ring direction",()=>{
 const base={...field,start:{x:300,y:300},hole:{x:900,y:500},walls:[{x:390,y:306,w:50,h:70}],water:[],bumpers:[]};
 const easy=golfCourseVariant(base,"easy"),medium=golfCourseVariant(base,"medium"),hard=golfCourseVariant(base,"hard");
 assert.ok(easy.walls[0].w<medium.walls[0].w&&medium.walls[0].w<hard.walls[0].w);
 assert.ok(easy.hole.r>medium.hole.r&&medium.hole.r>hard.hole.r);
 const shot={number:6,bed:"double"},a=simulateGolfShot(easy,base.start,shot,{difficulty:"easy"}),b=simulateGolfShot(hard,base.start,shot,{difficulty:"hard"});
 assert.equal(a.events.some(e=>e.type==="wall"),false);assert.equal(b.events.some(e=>e.type==="wall"),true);
 assert.notDeepEqual(a.end,b.end);
});
