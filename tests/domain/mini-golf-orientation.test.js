import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {SEGMENT_ORDER} from "../../src/shared/dartboard-geometry.js";
import {createGolfCourses,golfCourseVariant,GOLF_NORMAL_COURSES,GOLF_FINAL_COURSES,GOLF_SCENIC_COURSES,GOLF_DOGLEG_PROTOTYPE,GOLF_EXTRA_NORMAL_COURSES,GOLF_EXTRA_FINAL_COURSES} from "../../src/domain/mini-golf-courses.js";
import {GOLF_AIM_PITCH,golfDirection,golfShotOptions,recommendGolfShot,simulateGolfShot} from "../../src/domain/mini-golf-physics.js";
import {GOLF_AIM_CATALOG,GOLF_AIM_CATALOG_ROWS,GOLF_AIM_CATALOG_PHYSICS_SHA,GOLF_AIM_CATALOG_GEOMETRY_SHA,GOLF_AIM_CATALOG_PITCH,GOLF_AIM_CATALOG_VERSION} from "../../src/domain/mini-golf-aim-catalog.js";
import {shiftGolfCourse} from "../../src/domain/mini-golf-varied.js";
import {createMiniGolfState,reduceMiniGolf} from "../../src/domain/mini-golf-rules.js";
import {golfBotTarget} from "../../src/shared/party-games/mini-golf-bot.js";
const levels=["easy","medium","hard"],models=[false,true],lengths=[5,10,15,20];
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-8;

test("fixed upright physical board projects all 20 exact launch rays at every camera bearing and both bed models",()=>{
 let observations=0;for(let orientation=0;orientation<20;orientation++){
  const t=-orientation*Math.PI/10,cos=Math.cos(t),sin=Math.sin(t),c={...golfCourseVariant(GOLF_SCENIC_COURSES[orientation%5],"easy"),orientation};
  for(const [i,n] of SEGMENT_ORDER.entries()){const d=golfDirection(n,orientation),u=cos*d.x-sin*d.y,v=sin*d.x+cos*d.y,a=i*Math.PI/10,b={x:Math.sin(a),y:-Math.cos(a)},len=Math.hypot(u,GOLF_AIM_PITCH*v);assert.ok(near({x:u/len,y:GOLF_AIM_PITCH*v/len},b));assert.ok(Math.abs(Math.hypot(d.x,d.y)-1)<1e-10);
   for(const compatibility of models)for(const {bed} of golfShotOptions(compatibility).filter(s=>s.number===n)){const r=simulateGolfShot(c,c.start,{number:n,bed},{difficulty:"easy",compatibility});const q=r.path[1],delta={x:q.x-c.start.x,y:q.y-c.start.y},len=Math.hypot(delta.x,delta.y);assert.ok(len>0);assert.ok(near({x:delta.x/len,y:delta.y/len},d));observations++;}
  }
  assert.deepEqual(golfShotOptions(false).map(s=>s.number).slice(0,8),[20,20,20,20,1,1,1,1]);
 }
 assert.equal(observations,2800);
});
test("S5 direct centerline wins the actual equal-success tie against S12 and S20 without changing capture physics",()=>{
 const c={...golfCourseVariant(GOLF_DOGLEG_PROTOTYPE,"easy"),orientation:5},p={x:766.2392096288046,y:172.04631060885916},opts={difficulty:"easy"};const a=simulateGolfShot(c,p,{number:5,bed:"inner"},opts),b=simulateGolfShot(c,p,{number:12,bed:"inner"},opts),other=simulateGolfShot(c,p,{number:20,bed:"inner"},opts);assert.ok(a.holed&&b.holed&&other.holed);assert.deepEqual(a.end,b.end);assert.deepEqual(a.events.map(e=>e.type),["cup"]);assert.deepEqual(b.events.map(e=>e.type),["cup"]);assert.deepEqual(recommendGolfShot(c,p,opts),a);assert.ok(simulateGolfShot(c,p,{number:9,bed:"double"},opts).events.some(e=>e.type==="wall"));
});
test("prequalified catalog is exact current source version and all bounded authored geometry",async()=>{
 const digest=x=>createHash("sha256").update(x).digest("hex"),all=[...GOLF_NORMAL_COURSES,...GOLF_FINAL_COURSES,...GOLF_SCENIC_COURSES,...GOLF_EXTRA_NORMAL_COURSES,...GOLF_EXTRA_FINAL_COURSES],geometry=[];
 for(const base of all)for(const shift of [0,-1,1]){const v=shift?shiftGolfCourse(base,shift):{course:base};if(!v)continue;const key=base.id+(shift?String(shift):"");assert.match(GOLF_AIM_CATALOG[key],/^[0-9a-z]{12}$/);for(let i=0;i<12;i+=2)assert.match(GOLF_AIM_CATALOG_ROWS[parseInt(GOLF_AIM_CATALOG[key].slice(i,i+2),36)],/^[0-9a-j-]{20}$/);for(const d of levels)geometry.push([key,d,golfCourseVariant(v.course,d)]);}
 assert.equal(Object.keys(GOLF_AIM_CATALOG).length,50);assert.equal(GOLF_AIM_CATALOG_VERSION,1);assert.equal(GOLF_AIM_CATALOG_PITCH,GOLF_AIM_PITCH);assert.equal(digest((await readFile(new URL("../../src/domain/mini-golf-physics.js",import.meta.url),"utf8")).replace(/\r\n/g,"\n")),GOLF_AIM_CATALOG_PHYSICS_SHA);assert.equal(digest(JSON.stringify(geometry)),GOLF_AIM_CATALOG_GEOMETRY_SHA);
});
test("actual tee recommendations cover distinct physical sectors in every mode/difficulty/bed and all round lengths",{timeout:180000},()=>{
 let observations=0;for(const firstLayout of ["standard","varied","scenic","dogleg"])for(const length of lengths)for(const difficulty of levels)for(const compatibility of models){const seed=42+levels.indexOf(difficulty)*7+Number(compatibility),courses=createGolfCourses(length,difficulty,seed,{firstLayout,compatibility}),seen=new Set();for(const c of courses){assert.ok(Number.isInteger(c.orientation)&&c.orientation>=0&&c.orientation<20);const actual=recommendGolfShot(c,c.start,{difficulty,compatibility,trace:false}).shot.number;assert.ok(SEGMENT_ORDER.includes(actual));seen.add(actual);observations++;}assert.equal(seen.size,length,JSON.stringify({firstLayout,length,difficulty,compatibility,seed,targets:[...seen]}));}
 assert.equal(observations,1200);
 const hits=new Map();for(let seed=0;seed<20;seed++){const c=createGolfCourses(5,"easy",seed,{firstLayout:"varied"}),numbers=c.map(course=>recommendGolfShot(course,course.start,{difficulty:"easy",trace:false}).shot.number);assert.equal(new Set(numbers).size,5);for(const n of numbers)hits.set(n,(hits.get(n)??0)+1);}assert.equal(hits.size,20);assert.ok([...hits.values()].every(n=>n>=2&&n<=8),JSON.stringify([...hits]));
});
test("fixed camera map shared by humans/bots and persists through correction, pause, takeout and owner change",()=>{
 const players=[{id:"a",name:"A",kind:"human"},{id:"b",name:"B",kind:"bot",botLevel:2}],opts={players,length:5,difficulty:"medium",compatibility:true,seed:1234,firstLayout:"varied"};let s=createMiniGolfState(opts);const cards=JSON.stringify(s.courses);assert.deepEqual(s.courses,createMiniGolfState({...opts,players:players.slice().reverse()}).courses);let n=0;
 const send=(type,extra={})=>{const p=s.players[s.activePlayerIndex];s=reduceMiniGolf(s,{type,id:String(++n),generation:s.generation,visitId:s.visit?.id,playerId:p.id,source:p.kind,dartIndex:s.visit?.darts.length,...extra}).state;assert.equal(JSON.stringify(s.courses),cards);};
 send("begin",{empty:true});const first=golfBotTarget(s);assert.equal(first.number,recommendGolfShot(s.courses[0],s.courses[0].start,{difficulty:opts.difficulty,compatibility:true}).shot.number);send("dart",{shot:{number:0,bed:"miss"}});send("correct",{confirmed:true,shots:[{number:0,bed:"miss"}]});send("pause");send("resume",{confirmed:true});send("dart",{shot:{number:0,bed:"miss"}});send("dart",{shot:{number:0,bed:"miss"}});send("takeout",{empty:true,confirmed:true});assert.equal(s.status,"active-visit");assert.equal(s.activePlayerIndex,1);const botTarget=golfBotTarget(s);assert.ok(golfShotOptions(true).some(shot=>shot.number===botTarget.number&&shot.bed===botTarget.bed));assert.deepEqual(golfBotTarget({...s,aimHelp:"off"}),botTarget);
});
