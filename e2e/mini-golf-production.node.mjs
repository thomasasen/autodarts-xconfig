import {createRequire} from "node:module";
/* global window, document, MiniGolf, process, MutationObserver */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {userscriptScopedPlugins,USERSCRIPT_ASSET_LOADERS,USERSCRIPT_BROWSER_TARGETS,USERSCRIPT_MINIFY_WHITESPACE,buildUserscriptBanner} from "../scripts/userscript-build-config.mjs";
import {chromium} from "playwright";
import {createGolfCourses} from "../src/domain/mini-golf-courses.js";
import {solveGolfCourse,golfDirection,recommendGolfShot} from "../src/domain/mini-golf-physics.js";
const fixture="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/mini-golf/fixture/media/cover.jpg";
async function open(page,layout="standard"){
 const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>route.request().url()===fixture?route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"><main><button><img src="'+cover+'" alt="Mini Golf"></button></main></body></html>'}):route.request().url()===cover?route.fulfill({contentType:"image/svg+xml",body:"<svg/>"}):(requests.push(route.request().url()),route.abort()));
 const bundle=await build({entryPoints:["src/features/mini-golf/index.js"], plugins:userscriptScopedPlugins(),bundle:true,write:false,format:"iife",globalName:"MiniGolf",platform:"browser"});await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});
 await page.evaluate(()=>{Math.random=()=>0;window.stop=MiniGolf.mountMiniGolf({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("No board in simulation");}});});await page.locator("[data-xc-mg-local-tile]").click();await page.locator('[data-mg="advanced"]>summary').click();const el=k=>page.locator('[data-mg="'+k+'"]');if(layout){await el("layout").selectOption(layout);}return {el,errors,requests};
}
test("actual Mini Golf tile, solo five hole completion and deterministic pinball, correction and confirmed takeout",{timeout:60000},async()=>{
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});try{
 const {el,errors,requests}=await open(page);await page.getByRole("button",{name:"Spieler 2 entfernen"}).click();await el("difficulty").selectOption("hard");await el("start").click();assert.equal(await el("sim").isVisible(),true);assert.equal(await page.locator(".mg-player").count(),1);
 const fire=async(number,bed)=>{await el("number").fill(String(number));await el("bed").selectOption(bed);await el("fire").click();};
 const idle=()=>page.waitForFunction(()=>!["AUSHOLEN","SCHLAG","BALL ROLLT","BALL GESTOPPT","FEHLWURF"].includes(document.querySelector(".mg-status-message")?.textContent));
 await fire(6,"inner");await el("undo").click();assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 0\/9/);
 let total=0;const courses=createGolfCourses(5,"hard",0);for(let h=0;h<courses.length;h++){const c=courses[h],route=solveGolfCourse(c,{difficulty:"hard"});assert.ok(route);await page.waitForFunction(name=>document.querySelector(".mg-course-name")?.textContent===name,c.name);let count=0;for(const shot of route){await fire(shot.number,shot.bed);count++;total++;if(count===3&&count<route.length){await el("takeout").click();count=0;}}await idle();assert.match(await page.locator(".mg-player-sub").textContent(),/Eingelocht/);await el("takeout").click();}
 await page.locator(".mg-results").waitFor();assert.match(await page.locator(".mg-results").textContent(),new RegExp(total+" Schl"));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.evaluate(()=>window.stop());assert.equal(await page.locator(".mg-shell").count(),0);assert.equal(await page.locator("main button").count(),1);
 }finally{await browser.close();}
});
test("actual Mini Golf eight players and no clipped panels on two landscape sizes",{timeout:40000},async()=>{
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]});try{for(const width of [1920,1024]){const page=await browser.newPage({viewport:{width,height:width===1920?1080:600},reducedMotion:"reduce"}),{el,errors}=await open(page);for(let i=0;i<6;i++)await el("add").click();await el("start").click();assert.equal(await page.locator(".mg-player").count(),8);const fit=await page.locator(".mg-game,.mg-players,.mg-aim,.mg-course").evaluateAll(nodes=>nodes.map(n=>({client:n.clientWidth,scroll:n.scrollWidth,height:n.clientHeight,scrollY:n.scrollHeight})));assert.ok(fit.every(x=>x.scroll<=x.client+2&&x.scrollY<=x.height+2),JSON.stringify({width,fit}));assert.deepEqual(errors,[]);if(process.env.AD_MG_SCREENSHOTS)await page.screenshot({path:process.env.AD_MG_SCREENSHOTS+"/mini-golf-eight-"+width+".png"});await page.evaluate(()=>window.stop());await page.close();}}finally{await browser.close();}
});
test("visible cup trajectory survives committed score; prominent result remains with takeout", {timeout:30000}, async()=>{
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"no-preference"});try{
 const {el,errors}=await open(page);await page.getByRole("button",{name:"Spieler 2 entfernen"}).click();await el("difficulty").selectOption("hard");await el("start").click();const c=createGolfCourses(5,"hard",0)[0],route=solveGolfCourse(c,{difficulty:"hard"});assert.equal(route.length,2);for(const shot of route){await el("number").fill(String(shot.number));await el("bed").selectOption(shot.bed);await el("fire").click();if(shot!==route.at(-1))await page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent.includes("DEIN WURF"));}
 await page.waitForFunction(()=>document.querySelector(".mg-player-sub")?.textContent.includes("Eingelocht")&&document.querySelector(".mg-status-message")?.textContent==="BALL ROLLT");
 assert.equal(await page.locator("[data-mg-active-ball]").count(),1);await page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent.includes("LOCH GESCHAFFT"));
 assert.equal(await page.locator("[data-mg-active-ball]").count(),0);assert.match(await page.locator(".mg-status-message").textContent(),/LOCH GESCHAFFT.*PFEILE ENTNEHMEN/);await page.waitForTimeout(1400);assert.match(await page.locator(".mg-status-message").textContent(),/LOCH GESCHAFFT/);
 assert.equal(await el("takeout").isEnabled(),true);assert.deepEqual(errors,[]);await page.evaluate(()=>window.stop());
 }finally{await browser.close();}
});

test("actual Mini Golf swing differentiates rings, preserves exact score and owner through correction and rapid takeout",{timeout:40000},async()=>{
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"no-preference"});try{
 const {el,errors,requests}=await open(page);await el("difficulty").selectOption("hard");await el("start").click();
 const golfer=page.locator("[data-mg-golfer]"),phase=()=>golfer.getAttribute("data-phase"),owner=()=>golfer.getAttribute("data-player"),color=()=>golfer.getAttribute("data-color"),ball=()=>page.locator("[data-mg-active-ball]").evaluate(n=>[+n.getAttribute("data-x"),+n.getAttribute("data-y")]);
 // Capture DOM phase changes inside the page before a short backswing can elapse.
 // The real fire button still accepts the exact shot; no state or clock injection.
 await page.evaluate(()=>{window.swingTrace=[];window.captureSwing=()=>{const q=s=>document.querySelector(s),g=q("[data-mg-golfer]"),b=q("[data-mg-active-ball]");if(!g||!b)return;const phase=g.dataset.phase;if(window.swingTrace.at(-1)?.phase===phase)return;window.swingTrace.push({phase,ball:[+b.dataset.x,+b.dataset.y],angle:+g.dataset.direction,target:q(".mg-target-number")?.textContent,label:q(".mg-aim .mg-label")?.textContent,bed:q(".mg-aim")?.dataset.bed,impact:q("[data-mg-impact]")!==null,power:+q("[data-mg-impact]")?.dataset.power,stroke:q(".mg-strokes")?.textContent});};new MutationObserver(window.captureSwing).observe(document.body,{subtree:true,childList:true,attributes:true});});
 const waitPhase=async p=>{await page.waitForFunction(p=>window.swingTrace.some(x=>x.phase===p),p);return page.evaluate(p=>window.swingTrace.find(x=>x.phase===p),p);};
 const fire=async(number,bed)=>{await el("number").fill(String(number));await el("bed").selectOption(bed);await page.evaluate(()=>{window.swingTrace=[];document.querySelector('[data-mg="fire"]').click();window.captureSwing();});};
 const first=await owner(),firstColor=await color(),initial=await ball(),course=createGolfCourses(5,"hard",0)[0],n=recommendGolfShot(course,course.start,{difficulty:"hard"}).shot.number,dist=p=>Math.hypot(p[0]-initial[0],p[1]-initial[1]);
 assert.equal(first,"player-1");assert.equal(firstColor,await page.locator('.mg-player[data-active="true"] .mg-player-mark').evaluate(n=>n.style.background.startsWith("#")?n.style.background:n.getAttribute("style").split(":")[1]));
 await fire(n,"inner");const weakBack=await waitPhase("backswing");assert.deepEqual(weakBack.ball,initial);assert.equal(weakBack.label,"TREFFER");assert.equal(weakBack.bed,"inner-single");assert.equal(weakBack.target,"S"+n);assert.match(weakBack.stroke,/BAHN 1\/9/);
 const weakStrike=await waitPhase("strike");assert.deepEqual(weakStrike.ball,initial);const weakRoll=await waitPhase("roll"),weakPower=weakRoll.power;await waitPhase("aim");const weak=await ball();
 assert.ok(dist(weak)>0);assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 1\/9/);
 await el("undo").click();assert.deepEqual(await ball(),initial);assert.equal(await phase(),"aim");
 await fire(n,"double");const strongBack=await waitPhase("backswing");assert.deepEqual(strongBack.ball,initial);assert.equal(strongBack.label,"TREFFER");assert.equal(strongBack.bed,"double");assert.equal(strongBack.target,"D"+n);assert.deepEqual((await waitPhase("strike")).ball,initial);const strongPower=(await waitPhase("roll")).power;assert.ok(strongPower>weakPower*2);await waitPhase("aim");const strong=await ball();assert.ok(dist(strong)>2*dist(weak));
 await el("undo").click();for(const number of [20,6,3,11]){const v=golfDirection(number,course.orientation),angle=Math.atan2(v.y,v.x)*180/Math.PI;await fire(number,"double");const frame=await waitPhase("backswing"),direction=String(frame.angle),actual=frame.angle;assert.ok(Number.isFinite(actual));assert.ok(Math.abs(Math.cos(actual*Math.PI/180)-Math.cos(angle*Math.PI/180))<1e-8&&Math.abs(Math.sin(actual*Math.PI/180)-Math.sin(angle*Math.PI/180))<1e-8,direction);await el("undo").click();assert.equal(await phase(),"aim");assert.deepEqual(await ball(),initial);}await fire(6,"double");await waitPhase("backswing");await el("pause").click();assert.equal(await phase(),"aim");assert.match(await page.locator(".mg-status-message").textContent(),/PAUSE/);await el("pause").click();assert.equal(await phase(),"aim");assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 1\/9/);
 await el("undo").click();await fire(0,"miss");const missFrame=await waitPhase("strike");assert.match(missFrame.target,/MISS/);assert.equal(missFrame.impact,false);assert.deepEqual(missFrame.ball,initial);assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 1\/9/);await el("undo").click();await fire(6,"inner");await fire(6,"inner");await fire(0,"miss");assert.equal(await el("game-notice").textContent(),"PFEILE ENTNEHMEN");assert.equal(await el("game-notice").isVisible(),true);await el("takeout").click();
 await page.waitForFunction(()=>document.querySelector("[data-mg-golfer]")?.getAttribute("data-player")==="player-2");await waitPhase("aim");
 assert.notEqual(await color(),firstColor);assert.equal(await page.locator(".mg-status-message").textContent(),"DEIN WURF");assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 0\/9/);assert.equal(await page.locator('.mg-player').first().locator('.mg-player-number').textContent(),"3");
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.evaluate(()=>window.stop());
 }finally{await browser.close();}
});
test("actual Mini Golf reduced motion keeps golfer at address and no hit effects",{timeout:15000},async()=>{
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"reduce"});try{
 const {el,errors}=await open(page);await el("difficulty").selectOption("hard");await el("start").click();await el("number").fill("6");await el("bed").selectOption("double");await el("fire").click();
 assert.equal(await page.locator("[data-mg-golfer]").getAttribute("data-phase"),"aim");assert.equal(await page.locator("[data-mg-impact]").count(),0);await page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent.includes("DEIN WURF"));assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 1\/9/);assert.deepEqual(errors,[]);
 await page.evaluate(()=>window.stop());
 }finally{await browser.close();}
});

test("actual Mini Golf all eight golfers retain their own visible roster color at 1024 landscape",{timeout:20000},async()=>{
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"reduce"});try{
 const {el,errors}=await open(page);for(let i=0;i<6;i++)await el("add").click();await el("difficulty").selectOption("hard");await el("start").click();const colors=new Set();
 for(let i=1;i<=8;i++){
  await page.waitForFunction(id=>document.querySelector("[data-mg-golfer]")?.getAttribute("data-player")===id,"player-"+i);
  const c=await page.locator("[data-mg-golfer]").getAttribute("data-color");assert.equal(c,await page.locator('.mg-player[data-active="true"] .mg-player-mark').getAttribute("style").then(s=>s.split(":")[1]));colors.add(c);
  assert.equal(await page.locator("[data-mg-golfer]").getAttribute("data-phase"),"aim");await el("bed").selectOption("miss");for(let dart=0;dart<3;dart++)await el("fire").click();assert.match(await page.locator(".mg-darts").textContent(),/PFEILE 3\/3/);await el("takeout").click();
 }
 assert.equal(colors.size,8);assert.deepEqual(errors,[]);await page.evaluate(()=>window.stop());
 }finally{await browser.close();}
});

test("canonical full userscript enables the real Mini Golf tile, launches and removes it via config API",{timeout:45000},async()=>{
 const bundle=await build({entryPoints:["loader/autodarts-xconfig.user.js"],bundle:true,format:"iife",platform:"browser",target:USERSCRIPT_BROWSER_TARGETS,write:false,charset:"utf8",legalComments:"none",minifyWhitespace:USERSCRIPT_MINIFY_WHITESPACE,loader:USERSCRIPT_ASSET_LOADERS,plugins:userscriptScopedPlugins(),banner:{js:buildUserscriptBanner(createRequire(import.meta.url)("../package.json").version)}});
 assert.ok(bundle.outputFiles[0].contents.length<=26214400);
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});try{
 const errors=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>route.request().url()===fixture?route.fulfill({contentType:"text/html",body:'<html><body><main><button><img src="'+cover+'" alt="Mini Golf"></button></main></body></html>'}):route.request().url()===cover?route.fulfill({contentType:"image/svg+xml",body:"<svg/>"}):route.abort());await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});
 await page.waitForFunction(()=>typeof window.__adXConfig?.setFeatureEnabled==="function");assert.equal(await page.locator("[data-xc-mg-local-tile]").count(),0);
 await page.evaluate(()=>window.__adXConfig.setFeatureEnabled("mini-golf",true));await page.locator("[data-xc-mg-local-tile]").click();await page.locator('[data-mg="advanced"]>summary').click();
 await page.locator('[data-mg="difficulty"]').selectOption("hard");await page.locator('[data-mg="start"]').click();await page.locator("[data-mg-golfer]").waitFor({state:"attached"});
 await page.locator('[data-mg="fire"]').click();assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 1\/9/);
 await page.evaluate(()=>window.__adXConfig.setFeatureEnabled("mini-golf",false));await page.waitForFunction(()=>!document.querySelector(".mg-shell")&&!document.querySelector("[data-xc-mg-local-tile]"));assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

test("actual Mini Golf optional Foley follows visible contact and cancels on pause, mute and exit",{timeout:30000},async()=>{
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"no-preference"});try{
 await page.addInitScript(()=>{
  window.audioLog=[];class FakeAudioContext{
   constructor(){this.sampleRate=8000;this.state="running";this.destination={};window.audioLog.push("open");}
   createGain(){return {gain:{value:0},connect(){}};}createDynamicsCompressor(){return {threshold:{},ratio:{},attack:{},release:{},connect(){}};}
   createBuffer(channels,length){const data=new Float32Array(length);return {getChannelData:()=>data,length};}
   createBufferSource(){return {buffer:null,connect(){},disconnect(){},start(){window.audioLog.push("play");},stop(){window.audioLog.push("stop");}};}
   resume(){this.state="running";return Promise.resolve();}close(){this.state="closed";window.audioLog.push("close");return Promise.resolve();}
  }window.AudioContext=FakeAudioContext;
 });
 const {el,errors,requests}=await open(page);await el("difficulty").selectOption("hard");await el("start").click();
 const plays=()=>page.evaluate(()=>window.audioLog.filter(x=>x==="play").length);
 await page.waitForFunction(()=>window.audioLog.includes("play"));let base=await plays();assert.equal(base,1);
 await el("sound").click();assert.equal(await el("sound").getAttribute("aria-pressed"),"false");
 await el("number").fill("6");await el("bed").selectOption("double");await el("fire").click();await page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent==="DEIN WURF");assert.equal(await plays(),base);
 await el("undo").click();await el("sound").click();assert.equal(await el("sound").getAttribute("aria-pressed"),"true");
 await el("fire").click();assert.equal(await plays(),base,"sound must not play during backswing");
 await page.waitForFunction(n=>window.audioLog.filter(x=>x==="play").length>n,base);assert.ok(["strike","roll"].includes(await page.locator("[data-mg-golfer]").getAttribute("data-phase")));
 await el("pause").click();base=await plays();await page.waitForTimeout(300);assert.equal(await plays(),base);assert.ok(await page.evaluate(()=>window.audioLog.includes("stop")));
 await el("pause").click();await el("undo").click();await page.evaluate(()=>window.stop());assert.ok(await page.evaluate(()=>window.audioLog.includes("close")));
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await browser.close();}
});

// Compatibility single and both real bull beds are intentionally absent from
// the existing all-level eight-player target-HUD fixture.
test("actual compatibility target HUD labels single, triple and both bull rings without inventing field guidance",{timeout:25000},async()=>{
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"reduce"});try{
  const {el,errors,requests}=await open(page);await el("difficulty").selectOption("hard");await el("compat").selectOption("compat");await el("start").click();const aim=page.locator(".mg-aim"),initial=await aim.getAttribute("data-target-segment");assert.ok(initial);assert.equal(await aim.getAttribute("data-target-kind"),"recommendation");assert.equal(await page.locator("[data-mg-field-guide]").count(),1);
  for(const [number,bed,text,ring] of [[6,"single","S6","Single"],[20,"triple","T20","Triple"],[25,"sb","SB","Äußerer Bull · kurz"],[25,"db","DB","Bullseye · sehr kurz"]]){
   await el("number").fill(String(number));await el("bed").selectOption(bed);
   // Click the real form control and read the synchronous rendered target before
   // the short reduced-motion presentation settles to the next recommendation.
   const exact=await page.evaluate(()=>{document.querySelector('[data-mg="fire"]').click();const a=document.querySelector(".mg-aim");return {kind:a.dataset.targetKind,text:a.dataset.targetSegment,ring:a.querySelector(".mg-target-zone").textContent,guide:document.querySelectorAll("[data-mg-field-guide]").length};});
   assert.deepEqual(exact,{kind:"actual",text,ring,guide:0});await el("undo").click();await page.waitForFunction(text=>document.querySelector(".mg-aim")?.dataset.targetKind==="recommendation"&&document.querySelector(".mg-aim")?.dataset.targetSegment===text,initial);assert.equal(await page.locator("[data-mg-field-guide]").count(),1);
  }assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.evaluate(()=>window.stop());
 }finally{await browser.close();}
});