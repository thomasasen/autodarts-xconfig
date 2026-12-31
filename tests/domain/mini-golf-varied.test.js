import test from "node:test";
import assert from "node:assert/strict";
import {createGolfCourses,golfCourseVariant,GOLF_NORMAL_COURSES,GOLF_FINAL_COURSES,GOLF_SCENIC_COURSES,GOLF_EXTRA_NORMAL_COURSES,GOLF_EXTRA_FINAL_COURSES} from "../../src/domain/mini-golf-courses.js";
import {mirrorGolfCourse,shiftGolfCourse,golfVariationClear,createVariedGolfCourses} from "../../src/domain/mini-golf-varied.js";
import {GOLF_BALL_RADIUS,golfBoundaryClearance,golfBoxClearance,simulateGolfShot,solveGolfCourse} from "../../src/domain/mini-golf-physics.js";
import {createMiniGolfState,reduceMiniGolf} from "../../src/domain/mini-golf-rules.js";
const all=[...GOLF_NORMAL_COURSES,...GOLF_FINAL_COURSES,...GOLF_SCENIC_COURSES,...GOLF_EXTRA_NORMAL_COURSES,...GOLF_EXTRA_FINAL_COURSES],levels=["easy","medium","hard"],models=[false,true],themeSet=["alpine","canyon","clockwork","tropical"];
function routeProof(c,options){
 const route=solveGolfCourse(c,options);assert.ok(route&&route.length<=9,JSON.stringify({id:c.id,variation:c.variation,...options}));let p=c.start,r;
 const rail=c.boundary??[{x:28,y:28},{x:972,y:28},{x:972,y:572},{x:28,y:572}];
 for(const shot of route){assert.ok(!["triple","db","sb"].includes(shot.bed));r=simulateGolfShot(c,p,shot,options);assert.ok(!r.out);for(let i=1;i<r.path.length;i++){if(r.pathBreaks.includes(i))continue;const a=r.path[i-1],b=r.path[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)));for(let j=1;j<=n;j++){const f=j/n,q={x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};assert.ok(golfBoundaryClearance(q,rail));assert.ok([...c.walls,...c.water,...c.slingshots].every(o=>golfBoxClearance(q,o)));assert.ok(c.bumpers.every(o=>Math.hypot(q.x-o.x,q.y-o.y)>=o.r+GOLF_BALL_RADIUS-1e-6));}}p=r.end;}assert.ok(r.holed);
}
test("varied rounds are seeded, theme-balanced, unique, and preserve standard/dogleg/scenic options",{timeout:120000},()=>{
 const original=JSON.stringify(all),signatures=new Set(),variants=new Set();let shifted=0,mirrored=0;
 for(let seed=0;seed<24;seed++)for(const length of [5,10,15,20]){const difficulty=levels[seed%3],compatibility=Boolean(seed%2),opts={firstLayout:"varied",compatibility},c=createGolfCourses(length,difficulty,seed,opts);assert.equal(c.length,length);assert.equal(new Set(c.map(x=>x.id)).size,length);assert.equal(c.at(-1).theme,"neon");assert.deepEqual([...new Set(c.slice(0,4).map(x=>x.theme))].sort(),themeSet);signatures.add(c.map(x=>x.id).join(","));for(const x of c){assert.ok(x.variation.mirror>=0&&x.variation.mirror<=3&&[-1,0,1].includes(x.variation.shift));if(x.variation.mirror)mirrored++;if(x.variation.shift)shifted++;variants.add(x.id+":"+x.variation.mirror+":"+x.variation.shift);}if(seed<3)assert.deepEqual(c,createGolfCourses(length,difficulty,seed,opts));}
 assert.ok(signatures.size>90&&variants.size>65&&shifted>20&&mirrored>500);assert.equal(JSON.stringify(all),original);assert.equal(createGolfCourses(5,"easy",0)[0].id,"emerald-straight");assert.equal(createGolfCourses(5,"easy",0,{firstLayout:"dogleg"})[0].id,"emerald-dogleg");assert.deepEqual(createGolfCourses(5,"easy",0,{firstLayout:"scenic"}).map(c=>c.id),GOLF_SCENIC_COURSES.map(c=>c.id));assert.throws(()=>createGolfCourses(5,"easy",0,{firstLayout:"varied",compatibility:"yes"}));
});
test("all authored mirrored layouts in both models and all difficulties retain a solver-proven clear route",{timeout:180000},()=>{
 for(const base of all)for(const bits of [0,1,2,3])for(const difficulty of levels)for(const compatibility of models){const c=golfCourseVariant(mirrorGolfCourse(base,bits),difficulty);routeProof(c,{difficulty,compatibility});}
});
test("bounded shifted fixtures have actual safe geometry and route or are rejected to baseline",{timeout:180000},()=>{
 let approved=0,rejected=0;const actual=new Set();for(const base of all){assert.equal(shiftGolfCourse(base,2),null);for(const direction of [-1,1]){const shift=shiftGolfCourse(base,direction);if(!shift)continue;for(const bits of [0,1,2,3])for(const difficulty of levels)for(const compatibility of models){const c=golfCourseVariant(mirrorGolfCourse(shift.course,bits),difficulty);if(!golfVariationClear(c,shift.field,shift.index)){rejected++;continue;}const opts={difficulty,compatibility};if(!solveGolfCourse(c,opts)){rejected++;continue;}routeProof(c,opts);approved++;actual.add(base.id);}}}assert.ok(approved>50&&rejected>0&&actual.size>=6,JSON.stringify({approved,rejected,actual:[...actual]}));
});
test("varied courses are shared and never rerolled by gameplay, corrections, pause or next owner",()=>{
 const players=[{id:"a",name:"A",kind:"human"},{id:"b",name:"B",kind:"bot",botLevel:2}],opts={players,length:5,difficulty:"medium",compatibility:true,seed:1234,firstLayout:"varied"};let s=createMiniGolfState(opts);const cards=JSON.stringify(s.courses);assert.deepEqual(s.courses,createMiniGolfState({...opts,players:players.slice().reverse()}).courses);let n=0;
 const send=(type,extra={})=>{const p=s.players[s.activePlayerIndex];s=reduceMiniGolf(s,{type,id:String(++n),generation:s.generation,visitId:s.visit?.id,playerId:p.id,source:p.kind,dartIndex:s.visit?.darts.length,...extra}).state;assert.equal(JSON.stringify(s.courses),cards);};
 send("begin",{empty:true});send("dart",{shot:{number:0,bed:"miss"}});send("correct",{confirmed:true,shots:[{number:6,bed:"single"}]});send("pause");send("resume",{confirmed:true});send("dart",{shot:{number:0,bed:"miss"}});send("dart",{shot:{number:0,bed:"miss"}});send("takeout",{empty:true,confirmed:true});assert.equal(s.status,"active-visit");assert.equal(s.activePlayerIndex,1);assert.equal(JSON.stringify(s.courses),cards);
});

test("a depleted varied catalogue fails promptly rather than looping forever",()=>{
 assert.throws(()=>createVariedGolfCourses(5,"easy",0,false,{normal:[],finals:[],scenic:[],variant:golfCourseVariant}),/Insufficient varied golf courses/);
});

test("five new distinct authored courses participate only in varied rounds, not legacy choices", {timeout:30000},()=>{
 const extras=[...GOLF_EXTRA_NORMAL_COURSES,...GOLF_EXTRA_FINAL_COURSES],ids=new Set(extras.map(c=>c.id)),seen=new Set();
 assert.equal(ids.size,5);assert.equal(new Set(extras.map(c=>JSON.stringify([c.start,c.hole,c.walls,c.water,c.bumpers,c.ramps,c.tunnels,c.spinners,c.slingshots]))).size,5);
 for(let seed=0;seed<12;seed++){const c=createGolfCourses(20,levels[seed%3],seed,{firstLayout:"varied",compatibility:Boolean(seed%2)});for(const q of c)if(ids.has(q.id))seen.add(q.id);assert.equal(c.at(-1).theme,"neon");}
 assert.deepEqual(seen,ids);
 for(const firstLayout of ["standard","dogleg","scenic"]){const c=createGolfCourses(20,"hard",0,{firstLayout});assert.ok(c.every(q=>!ids.has(q.id)));}
});
