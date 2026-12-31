/* global GolfView */
/* global document, window, MiniGolf, getComputedStyle */
import test from "node:test";
import assert from "node:assert/strict";
import process from "node:process";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {URL} from "node:url";
import {join} from "node:path";
import {build} from "esbuild";
import {chromium} from "playwright";
import {createGolfCourses,GOLF_EXTRA_NORMAL_COURSES} from "../src/domain/mini-golf-courses.js";
import {simulateGolfShot,golfShotOptions,solveGolfCourse} from "../src/domain/mini-golf-physics.js";
const site="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/mini-golf/fixture/media/cover.jpg";
const art=await readFile(new URL("../docs/party-games/media/mini-golf-art-v1.json",import.meta.url),"utf8");
const out=process.env.AD_MG_OPTIMIZATION_EVIDENCE;
const bundle=await build({entryPoints:["src/features/mini-golf/index.js"],bundle:true,format:"iife",write:false,globalName:"MiniGolf",platform:"browser"});
if(out)await mkdir(out,{recursive:true});
async function open(page,seed=0){
 const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",route=>route.request().url()===site?route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"><main><button><img src="'+cover+'" alt="Mini Golf"></button></main></body></html>'}):route.request().url()===cover?route.fulfill({contentType:"image/svg+xml",body:"<svg/>"}):(requests.push(route.request().url()),route.abort()));
 await page.goto(site);await page.addScriptTag({content:bundle.outputFiles[0].text});
 await page.evaluate(({art,seed})=>{Math.random=()=>seed/0x100000000;window.stop=MiniGolf.mountMiniGolf({documentRef:document,windowRef:window,getResourceText:key=>key==="mini-golf-art-v1"?art:null,config:{getFeatureConfig:()=>({enabled:true})}});},{art,seed});
 await page.locator("[data-xc-mg-local-tile]").click();await page.locator('[data-mg="advanced"]>summary').click();
 const el=k=>page.locator('[data-mg="'+k+'"]');await el("sound-lobby").selectOption("off");await el("music-lobby").selectOption("off");
 return {el,errors,requests};
}
const aim=page=>page.locator(".mg-aim");
const ready=(page,kind)=>page.waitForFunction(kind=>document.querySelector(".mg-aim")?.dataset.targetKind===kind,kind);
async function shot(el,number,bed){await el("number").fill(String(number));await el("bed").selectOption(bed);await el("fire").click();}
async function picture(page,name){if(out)await page.screenshot({path:join(out,name+".png")});}
test("actual native lobby 3×3 physical difficulty and help combinations plus optional exact line: no answer leak", {timeout:80000},async()=>{
 const b=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await b.newPage({viewport:{width:1920,height:1080},reducedMotion:"reduce"});try{
 const {el,errors,requests}=await open(page);
 assert.equal(await el("aim-help").inputValue(),"full");assert.ok(await el("aim-path").isChecked());
 for(const difficulty of ["easy","medium","hard"])for(const help of ["full","direction","off"]){
  await el("layout").selectOption("standard");await el("difficulty").selectOption(difficulty);await el("aim-help").selectOption(help);
  const full=help==="full";
  if(full)await el("aim-path").setChecked(true);else assert.ok(await el("aim-path").isDisabled());
  await el("start").click();await ready(page,full?"recommendation":help);
  const segment=await aim(page).getAttribute("data-target-segment"),fieldGuide=await page.locator("[data-mg-field-guide]").count();
  if(full){assert.match(segment,/^(?:[SDT]\d+|SB|DB)$/);assert.equal(fieldGuide,1);}
  else{assert.equal(segment,"");assert.equal(fieldGuide,0);assert.equal(await aim(page).locator(".mg-target-number").count(),0);assert.ok(!(await aim(page).textContent()).includes("EMPFOHLENER DART"));}
  if(help==="direction")assert.match(await aim(page).textContent(),/RICHTUNG ZUM LOCH.*Hindernisse beachten/s);
  if(help==="off")assert.match(await aim(page).textContent(),/ZIELHILFE AUS.*Frei zielen/s);
  assert.match(await page.locator(".mg-sr-only").first().textContent(),/20 oben, 6 rechts, 3 unten, 11 links/);
  if(difficulty==="hard")await picture(page,"golf-hard-"+help);
  await shot(el,0,"miss");await ready(page,full?"recommendation":help);
  assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 1\/9/);
  await el("undo").click();assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 0\/9/);
  await el("pause").click();assert.equal(await aim(page).getAttribute("data-target-segment"),"");assert.equal(await page.locator("[data-mg-field-guide]").count(),0);
  await el("pause").click();await ready(page,full?"recommendation":help);
  await el("quit").click();
 }
 await el("aim-help").selectOption("full");await el("aim-path").uncheck();await el("start").click();await ready(page,"recommendation");
 assert.match(await aim(page).getAttribute("data-target-segment"),/^[SDT]\d+$/);assert.equal(await page.locator("[data-mg-field-guide]").count(),0);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.evaluate(()=>window.stop());
 }finally{await b.close();}
});
test("real full five-hole scorecard shows completed holes, best hole and one final status", {timeout:90000},async()=>{
 const b=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await b.newPage({viewport:{width:1920,height:1080},reducedMotion:"reduce"});try{
  const {el,errors,requests}=await open(page);await page.getByRole("button",{name:"Spieler 2 entfernen"}).click();
  await el("layout").selectOption("standard");await el("aim-help").selectOption("off");await el("start").click();await ready(page,"off");
  const courses=createGolfCourses(5,"easy",0),strokes=[];
  for(const [index,c] of courses.entries()){
   const route=solveGolfCourse(c,{difficulty:"easy"});assert.ok(route&&route.length<=9);strokes.push(route.length);
   for(const [i,s] of route.entries()){
    await shot(el,s.number,s.bed);
    if((i+1)%3===0||i===route.length-1){await el("takeout").click();if(i===route.length-1&&index===4)break;await page.waitForFunction(()=>document.querySelector(".mg-aim")?.dataset.targetKind==="off");}
   }
   if(index<4)await page.waitForFunction(n=>document.querySelector(".mg-tag")?.textContent?.includes("LOCH "+n+"/5"),index+2);
  }
  await page.locator(".mg-results").waitFor();assert.equal(await page.locator(".mg-result-row").count(),1);
  assert.match(await page.locator(".mg-result-row").textContent(),new RegExp(strokes.reduce((a,b)=>a+b,0)+" Schläge · 5 eingelocht"));
  assert.equal(await page.locator(".mg-status-message").textContent(),"TURNIER BEENDET");
  assert.equal(await page.locator(".mg-aim").textContent(),"");
  assert.ok(await el("controls").isHidden());assert.ok(await page.locator(".mg-darts").isHidden());assert.equal(await el("quit").textContent(),"Neues Spiel / Zur Lobby");
  await picture(page,"golf-result");await page.locator(".mg-scorecard summary").click();
  const cells=await page.locator(".mg-scorecard tbody td").allTextContents();assert.deepEqual(cells,[...strokes,strokes.reduce((a,b)=>a+b,0)].map(String));
  const color=await page.locator(".mg-scorecard tbody td").first().evaluate(n=>getComputedStyle(n).color);
  assert.equal(color,"rgb(245, 251, 255)");
  await picture(page,"golf-scorecard");assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.evaluate(()=>window.stop());
 }finally{await b.close();}
});
test("new authored varied course with real Double, Triple, MISS and takeout, optional unretimed video",{timeout:60000},async()=>{
 const extraIds=new Set(GOLF_EXTRA_NORMAL_COURSES.map(c=>c.id)),seed=Array.from({length:20},(_,i)=>i).find(i=>extraIds.has(createGolfCourses(5,"easy",i,{firstLayout:"varied"})[0].id));
 assert.notEqual(seed,undefined);
 const b=await chromium.launch({headless:true,args:["--mute-audio"]}),context=await b.newContext({viewport:{width:1920,height:1080},reducedMotion:"no-preference",...(process.env.AD_MG_RECORD_VIDEO&&out?{recordVideo:{dir:out,size:{width:1920,height:1080}}}:{})}),page=await context.newPage(),video=page.video();
 try{
  const {el,errors,requests}=await open(page,seed);const course=createGolfCourses(5,"easy",seed,{firstLayout:"varied"})[0];await el("start").click();
  await page.waitForFunction(()=>document.querySelector(".mg-game")?.dataset.art==="verified");await ready(page,"recommendation");
  assert.equal(await page.locator(".mg-course-name").textContent(),course.name);await picture(page,"golf-new-course");
  const trace=[],begin=Date.now();let pos=course.start;
  const choose=bed=>golfShotOptions(false).filter(s=>s.bed===bed).map(shot=>simulateGolfShot(course,pos,shot,{difficulty:"easy"})).filter(v=>!v.holed&&!v.out&&Math.hypot(v.end.x-pos.x,v.end.y-pos.y)>40).sort((a,b)=>Math.hypot(a.end.x-course.hole.x,a.end.y-course.hole.y)-Math.hypot(b.end.x-course.hole.x,b.end.y-course.hole.y))[0];
  for(const [bed,trail] of [["double","wind"],["triple","fire"]]){
   const movement=choose(bed);assert.ok(movement);trace.push({t:Date.now()-begin,number:movement.shot.number,bed});await shot(el,movement.shot.number,bed);
   await page.waitForFunction(trail=>document.querySelector(".mg-course canvas")?.dataset.mgTrail===trail,trail);
   await picture(page,"golf-"+trail);await ready(page,"recommendation");pos=movement.end;
  }
  trace.push({t:Date.now()-begin,number:0,bed:"miss"});await shot(el,0,"miss");
  await page.waitForFunction(()=>document.querySelector(".mg-aim")?.dataset.targetSegment==="MISS");
  await picture(page,"golf-miss");await page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent?.includes("PFEILE ENTNEHMEN"));
  await page.waitForFunction(()=>document.querySelector(".mg-status-message")?.firstChild?.textContent==="PFEILE ENTNEHMEN");await page.waitForTimeout(300);assert.equal(await page.locator(".mg-status-message").evaluate(n=>n.firstChild.textContent),"PFEILE ENTNEHMEN");await picture(page,"golf-takeout");
  await el("takeout").click();await ready(page,"recommendation");assert.match(await page.locator(".mg-turn-name").textContent(),/\d\. Spieler/);
  trace.push({t:Date.now()-begin,type:"takeout"});await picture(page,"golf-handoff");
  if(out){await writeFile(join(out,"golf-demo-trace.json"),JSON.stringify({seed,course:course.id,trace,recordedUnretimed:Boolean(video)},null,2));}
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.evaluate(()=>window.stop());
 }finally{await context.close();if(video&&out)await video.saveAs(join(out,"golf-raw-demo.webm"));await b.close();}
});

test("actual 960×540 rendered 8-player 20-hole final stress fixture has contrasting cells and sticky names", {timeout:30000},async()=>{
 const viewBundle=await build({entryPoints:["src/features/mini-golf/view.js"],bundle:true,format:"iife",write:false,globalName:"GolfView",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:960,height:540},reducedMotion:"reduce"});try{
 const courses=createGolfCourses(20,"hard",42),players=Array.from({length:8},(_,index)=>({id:String(index),name:"Langer Spielername Nummer "+(index+1)+" zur Bildschirmprüfung",kind:"human"}));
 const scores=players.map((_,index)=>({position:courses.at(-1).hole,history:courses.map((c,i)=>({courseId:c.id,strokes:2+(i+index)%3,holed:true})),strokes:3,total:60+index,holesHoled:20,holeInOnes:0,holed:true,done:true}));
 const standings=players.map((p,index)=>({index,name:p.name,place:index+1,total:scores[index].total,holesHoled:20,holeInOnes:0,best:2}));
 await page.setContent('<html><body style="margin:0;height:100vh"><div id="view" style="height:100vh"></div></body></html>');await page.addScriptTag({content:viewBundle.outputFiles[0].text});
 await page.evaluate(({courses,players,scores,standings})=>{const view=GolfView.createMiniGolfView({container:document.querySelector("#view")});view.render({courses,players,scores,standings,holeIndex:19,activePlayerIndex:0,status:"series-over",difficulty:"hard",aimHelp:"off"});},{courses,players,scores,standings});
 await page.locator(".mg-scorecard summary").click();
 const data=await page.locator(".mg-scorecard-scroll").evaluate(el=>{
  const first=el.querySelector("tbody th"),value=el.querySelector("tbody td"),before=first.getBoundingClientRect().left;
  el.scrollLeft=el.scrollWidth-el.clientWidth;
  return {scroll:el.scrollLeft,clientWidth:el.clientWidth,scrollWidth:el.scrollWidth,firstBefore:before,firstAfter:first.getBoundingClientRect().left,position:getComputedStyle(first).position,color:getComputedStyle(value).color,tableRows:el.querySelectorAll("tbody tr").length,columns:el.querySelectorAll("thead th").length};
 });
 assert.ok(data.scroll>0,JSON.stringify(data));assert.equal(data.position,"sticky");assert.ok(Math.abs(data.firstBefore-data.firstAfter)<=2,JSON.stringify(data));assert.equal(data.color,"rgb(245, 251, 255)");assert.equal(data.tableRows,8);assert.equal(data.columns,22);
 await picture(page,"golf-scorecard-stress-fixture");
 }finally{await browser.close();}
});
