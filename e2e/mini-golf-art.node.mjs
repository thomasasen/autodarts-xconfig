import {createRequire} from "node:module";
/* global document, window */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {readFile} from "node:fs/promises";
import {existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {USERSCRIPT_ASSET_LOADERS,USERSCRIPT_BROWSER_TARGETS,USERSCRIPT_MINIFY_WHITESPACE,buildUserscriptBanner,userscriptScopedPlugins} from "../scripts/userscript-build-config.mjs";
const fixture="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/mini-golf/fixture/media/cover.jpg";
const executablePath=["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const resource=await readFile(new URL("../docs/party-games/media/mini-golf-art-v1.json",import.meta.url),"utf8");
test("canonical loader caches verified original art offline, rejects corrupted/missing media and plays actual curved course",{timeout:90000},async()=>{
 const bundle=await build({entryPoints:["loader/autodarts-xconfig.user.js"],bundle:true,format:"iife",platform:"browser",target:USERSCRIPT_BROWSER_TARGETS,write:false,charset:"utf8",legalComments:"none",minifyWhitespace:USERSCRIPT_MINIFY_WHITESPACE,loader:USERSCRIPT_ASSET_LOADERS,plugins:userscriptScopedPlugins(),banner:{js:buildUserscriptBanner(createRequire(import.meta.url)("../package.json").version)}});
 assert.ok(bundle.outputFiles[0].contents.length<=26214400);
 const browser=await chromium.launch({executablePath,headless:true,args:["--mute-audio"]});
 const hashes=[];
 try{for(const scenario of ["verified","corrupt","missing"]){
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"}),errors=[],requests=[];
  page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>route.request().url()===fixture?route.fulfill({contentType:"text/html",body:'<html><body><main><button><img src="'+cover+'" alt="Mini Golf"></button></main></body></html>'}):route.request().url()===cover?route.fulfill({contentType:"image/svg+xml",body:"<svg/>"}):(requests.push(route.request().url()),route.abort()));
  await page.goto(fixture);
  await page.evaluate(({scenario,resource})=>{Math.random=()=>0;window.resourceReads=[];if(scenario!=="missing")window.GM_getResourceText=name=>{window.resourceReads.push(name);return name==="mini-golf-art-v1"?(scenario==="corrupt"?resource.slice(0,-2)+"x}":resource):null;};},{scenario,resource});
  await page.addScriptTag({content:bundle.outputFiles[0].text});await page.waitForFunction(()=>typeof window.__adXConfig?.setFeatureEnabled==="function");
  await page.evaluate(()=>window.__adXConfig.setFeatureEnabled("mini-golf",true));await page.locator("[data-xc-mg-local-tile]").click();
  const el=k=>page.locator('[data-mg="'+k+'"]');await page.getByRole("button",{name:"Spieler 2 entfernen"}).click();await el("layout").selectOption("dogleg");await el("start").click();
  const expected=scenario==="verified"?"verified":"fallback";await page.waitForFunction(expected=>document.querySelector(".mg-game")?.getAttribute("data-art")===expected,expected);
  await page.waitForTimeout(300);assert.match(await page.locator(".mg-course-name").textContent(),/Bergkurve/);assert.equal(await page.locator("[data-mg-field-guide]").getAttribute("data-mg-field-guide"),"D13 · DOUBLE");
  const bytes=await page.locator(".mg-course canvas").screenshot({animations:"disabled"});hashes.push(createHash("sha256").update(bytes).digest("hex"));
  if(process.env.AD_MG_SCREENSHOTS)await page.screenshot({path:process.env.AD_MG_SCREENSHOTS+"/dogleg-resource-"+scenario+".png"});
  const reads=await page.evaluate(()=>window.resourceReads.filter(x=>x==="mini-golf-art-v1").length);assert.equal(reads,scenario==="missing"?0:1);
  if(scenario==="verified"){for(const n of [13,13,1]){await el("number").fill(String(n));await el("bed").selectOption("double");await el("fire").click();await page.waitForTimeout(220);}
   assert.match(await page.locator(".mg-player-sub").textContent(),/Eingelocht/);assert.match(await page.locator(".mg-turn").textContent(),/SCHLAG 3\/9/);await el("takeout").click();await page.waitForFunction(()=>!document.querySelector(".mg-course-name")?.textContent.includes("Bergkurve"));
  }else{await el("number").fill("13");await el("bed").selectOption("double");await el("fire").click();assert.match(await page.locator(".mg-turn").textContent(),/SCHLAG 1\/9/);}
  await page.evaluate(()=>window.__adXConfig.setFeatureEnabled("mini-golf",false));await page.waitForFunction(()=>!document.querySelector(".mg-shell"));
  assert.deepEqual(errors,[]);assert.ok(requests.every(url=>/^https:\/\/(?:raw\.githubusercontent\.com\/thomasasen\/autodarts-xconfig\/main\/dist|github\.com\/thomasasen\/autodarts-xconfig\/releases\/latest\/download)\/autodarts-xconfig\.meta\.js\?_adxconfig_ts=\d+$/.test(url)),JSON.stringify(requests));await page.close();
 }}finally{await browser.close();}
 assert.notEqual(hashes[0],hashes[1]);assert.equal(hashes[1],hashes[2]);
});

test("Scenic five-world actual production route, verified original resource and visible guide",{timeout:90000},async()=>{
 const [{createGolfCourses},{solveGolfCourse}]=await Promise.all([import("../src/domain/mini-golf-courses.js"),import("../src/domain/mini-golf-physics.js")]);
 const b=await build({entryPoints:["src/features/mini-golf/index.js"],bundle:true,format:"iife",write:false,platform:"browser",globalName:"MiniGolf",plugins:userscriptScopedPlugins()});
 const browser=await chromium.launch({executablePath,headless:true,args:["--mute-audio"]}),page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:"reduce"}),errors=[],requests=[];
 try{
  page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>route.request().url()===fixture?route.fulfill({contentType:"text/html",body:'<main><button><img src="'+cover+'" alt="Mini Golf"></button></main>'}):route.request().url()===cover?route.fulfill({contentType:"image/svg+xml",body:"<svg/>"}):(requests.push(route.request().url()),route.abort()));await page.goto(fixture);await page.addScriptTag({content:b.outputFiles[0].text});
  await page.evaluate(resource=>{Math.random=()=>0;MiniGolf.mountMiniGolf({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},getResourceText:name=>name==="mini-golf-art-v1"?resource:null});},resource);
  await page.locator("[data-xc-mg-local-tile]").click();const el=k=>page.locator('[data-mg="'+k+'"]');await page.getByRole("button",{name:"Spieler 2 entfernen"}).click();await el("layout").selectOption("scenic");await el("sound-lobby").selectOption("off");await el("music-lobby").selectOption("off");await el("start").click();
  await page.waitForFunction(()=>document.querySelector(".mg-game")?.getAttribute("data-art")==="verified");
  let total=0;const courses=createGolfCourses(5,"easy",0,{firstLayout:"scenic"});
  assert.deepEqual(courses.map(c=>c.theme),["alpine","tropical","canyon","clockwork","neon"]);
  for(const course of courses){
   await page.waitForFunction(name=>document.querySelector(".mg-course-name")?.textContent===name,course.name);await page.waitForTimeout(200);
   assert.ok(await page.locator("[data-mg-field-guide]").getAttribute("data-mg-field-guide"));
   if(process.env.AD_MG_SCREENSHOTS)await page.screenshot({path:process.env.AD_MG_SCREENSHOTS+"/scenic-"+course.theme+".png"});
   const route=solveGolfCourse(course,{difficulty:"easy"});assert.ok(route&&route.length<=9);let visit=0;
   for(const [i,s] of route.entries()){await el("number").fill(String(s.number));await el("bed").selectOption(s.bed);await el("fire").click();total++;visit++;await page.waitForFunction(()=>!["BALL ROLLT","AUSHOLEN","SCHLAG","BALL GESTOPPT"].includes(document.querySelector(".mg-status-message")?.textContent));if(visit===3&&i!==route.length-1){await el("takeout").click();visit=0;}}
   assert.match(await page.locator(".mg-player-sub").textContent(),/Eingelocht/);await el("takeout").click();
  }
  await page.locator(".mg-results").waitFor();assert.match(await page.locator(".mg-results").textContent(),new RegExp(total+" Schl"));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  if(process.env.AD_MG_SCREENSHOTS)await page.screenshot({path:process.env.AD_MG_SCREENSHOTS+"/scenic-result.png"});
 }finally{await browser.close();}
});
