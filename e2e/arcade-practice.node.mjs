/* global document, window, ArcadePracticeFixture, process, getComputedStyle */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {mkdirSync,existsSync} from "node:fs";
import path from "node:path";
const fixture="https://play.autodarts.com/fixture",imageBase="https://experiences.autodarts.com/public/";
const games=[
 {id:"cannon-clash",name:"Cannon Clash",tile:"[data-xc-cc-demo-tile]",root:".xc-cannon-clash-root",start:"Ohne Board ausprobieren",close:"Hauptmenü"},
 {id:"vault-cracker",name:"Vault Cracker",tile:"[data-xc-vc-local-tile]",root:".vc-shell",prefix:"vc",close:"Schließen"},
 {id:"retro-combat",name:"Retro Combat",tile:"[data-xc-rc-local-tile]",root:".rc-shell",prefix:"rc",close:"Schließen"},
 {id:"mini-golf",name:"Mini Golf",tile:"[data-xc-mg-local-tile]",root:".mg-shell",prefix:"mg",close:"Schließen"}
];
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const bundle=await build({stdin:{contents:'export {mountCannonClash} from "./src/features/cannon-clash/index.js"; export {mountVaultCracker} from "./src/features/vault-cracker/index.js"; export {mountRetroCombat} from "./src/features/retro-combat/index.js"; export {mountMiniGolf} from "./src/features/mini-golf/index.js"; export {createDomGuards} from "./src/core/dom-guards.js";',resolveDir:process.cwd()},bundle:true,format:"iife",write:false,globalName:"ArcadePracticeFixture",platform:"browser"});
async function setup(page){
 const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",route=>{const url=route.request().url();if(url===fixture)return route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"><main style="display:grid;grid-template-columns:repeat(4,240px)">'+games.map(g=>'<div><button style="width:220px"><img alt="'+g.name+'" src="'+imageBase+g.id+'/fixture/media/cover.jpg"></button></div>').join("")+"</main></body></html>"});if(url.startsWith(imageBase))return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="220" height="124"/>'});requests.push(url);return route.abort();});
 await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});
 await page.evaluate(()=>{window.polls=[];const ctx={documentRef:document,windowRef:window,domGuards:ArcadePracticeFixture.createDomGuards({documentRef:document}),config:{getFeatureConfig:()=>({enabled:true})},gmRequest(o){const item={o,aborted:false};window.polls.push(item);return {abort(){item.aborted=true;}};}};window.unmounts=[ArcadePracticeFixture.mountCannonClash(ctx),ArcadePracticeFixture.mountVaultCracker(ctx),ArcadePracticeFixture.mountRetroCombat(ctx),ArcadePracticeFixture.mountMiniGolf(ctx)];});
 return {errors,requests};
}
const field=(d,k)=>d.locator('[data-practice="'+k+'"]');
const startOf=(g,r)=>g.prefix?r.locator('[data-'+g.prefix+'="start"]'):r.getByRole("button",{name:g.start,exact:true});
async function open(page,g){await page.locator(g.tile).click();const r=page.locator(g.root);await r.locator('[data-arcade-practice="'+g.id+'"]').click();const d=r.locator("dialog.xc-practice-dialog");await d.waitFor();return {r,d};}
async function practiceShot(d,value){await field(d,"throw").selectOption(value);await field(d,"submit").click();}
async function correct(d,i,value){await field(d,"index").selectOption({value:String(i)});await field(d,"replacement").selectOption(value);await field(d,"correct").click();}
async function closeGame(g,r){await r.getByRole("button",{name:g.close,exact:true}).click();}
const snapshot=(phase,throws=[])=>({connected:true,running:true,status:phase==="cleared"?"throw":throws.length===3?"takeout":"throw",event:phase==="cleared"?"takeoutFinished":"throwDetected",throws,numThrows:throws.length});
const raw=(segment,number,multiplier,x)=>({segmentName:segment,segmentNumber:number,multiplier,points:number*multiplier,coordsX:x,coordsY:x+1});
const respond=async(page,raw)=>{await page.evaluate(raw=>{const poll=window.polls.at(-1);poll.o.onload({status:200,finalUrl:poll.o.url,responseText:JSON.stringify(raw)});},raw);};
const next=async(page,n)=>{await page.waitForFunction(n=>window.polls.length>n,n);return page.evaluate(()=>window.polls.length);};
const dir=path.resolve("test-results/arcade-practice");mkdirSync(dir,{recursive:true});
test("actual production tiles: four isolated practice modes, 3 darts, first and last correction, takeout, untouched lobby", {timeout:60000},async()=>{
 const b=await chromium.launch({headless:true,args:["--mute-audio","--window-size=1280,720"],...(executablePath?{executablePath}:{})});try{
 const page=await b.newPage({viewport:{width:1280,height:720},screen:{width:1280,height:720},reducedMotion:"reduce"}),{errors,requests}=await setup(page);
 for(const g of games){
  const {r,d}=await open(page,g);const names=r.locator(".xc-party-player-name"),before=await names.evaluateAll(nodes=>nodes.map(n=>n.value));
  assert.equal(await field(d,"count").textContent(),"0 / 3");assert.match(await d.textContent(),/ZÄHLT NICHT/);
  await page.setViewportSize({width:1024,height:600});await page.screenshot({path:path.join(dir,g.id+"-start-1024x600.png")});const initialHeader=await field(d,"heading").boundingBox();assert.ok(initialHeader&&initialHeader.width>20&&initialHeader.height>10);await page.setViewportSize({width:1280,height:720});
  await field(d,"simulation").click();await practiceShot(d,g.id==="mini-golf"?"SI20":"S20");await practiceShot(d,"T20");await practiceShot(d,"MISS");
  assert.equal(await field(d,"count").textContent(),"3 / 3");assert.match(await field(d,"status").textContent(),/PFEILE ENTNEHMEN/);assert.equal(await field(d,"submit").isVisible(),false);
  await correct(d,0,"D6");await correct(d,2,"DB");assert.match(await field(d,"darts").locator("li").nth(0).textContent(),/^D6 ·/);assert.match(await field(d,"darts").locator("li").nth(1).textContent(),/^T20 ·/);assert.match(await field(d,"darts").locator("li").nth(2).textContent(),/^DB ·/);
  for(const [w,h] of [[1920,1080],[1024,600]]){
   await page.setViewportSize({width:w,height:h});
   const box=await field(d,"status").boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=w+1&&box.y+box.height<=h+1);
   await page.screenshot({path:path.join(dir,g.id+"-takeout-"+w+"x"+h+".png")});
   const dialogBox=await d.boundingBox();for(const key of ["heading","correct","takeout","close"]){const item=await field(d,key).boundingBox();assert.ok(item&&item.y>=dialogBox.y&&item.y+item.height<=dialogBox.y+dialogBox.height-1&&item.x>=dialogBox.x&&item.x+item.width<=dialogBox.x+dialogBox.width-1,JSON.stringify({game:g.id,w,h,key,item,dialogBox}));}
   assert.equal(await field(d,"heading").evaluate(n=>getComputedStyle(n).color),"rgb(255, 255, 255)");
  }
  await page.setViewportSize({width:1280,height:720});
  await field(d,"takeout").click();assert.match(await field(d,"status").textContent(),/ÜBUNG FERTIG/);
  await page.screenshot({path:path.join(dir,g.id+"-complete.png")});
  await field(d,"close").click();assert.ok(!(await d.isVisible()));assert.deepEqual(await names.evaluateAll(nodes=>nodes.map(n=>n.value)),before);
  assert.equal(await page.evaluate(()=>window.polls.length),0);assert.ok(await startOf(g,r).isVisible());
  if(g.id==="mini-golf"){await r.locator('[data-mg="advanced"]>summary').click();await r.locator('[data-mg="music-lobby"]').selectOption("off");await r.locator('[data-mg="sound-lobby"]').selectOption("off");}else{const music=r.getByRole("button",{name:"Musik an",exact:true}).first();if(await music.isVisible())await music.click();}
  await startOf(g,r).click();
  if(g.id==="cannon-clash"){assert.equal(await r.locator(".xc-cc-hud-slot--total-value").textContent(),"0");assert.equal(await r.locator(".xc-cc-hud-slot--filled").count(),0);await r.getByRole("button",{name:"Beenden",exact:true}).click();await r.getByRole("button",{name:"Ja, beenden",exact:true}).click();}
  if(g.id==="vault-cracker"){assert.equal(await r.locator('[data-vc="opened"]').textContent(),"0 / 5");assert.equal(await r.locator(".vc-dart.is-scored").count(),0);}
  if(g.id==="retro-combat"){assert.equal(await r.locator('[data-rc="health-0"]').textContent(),"100");assert.equal(await r.locator('[data-rc="health-1"]').textContent(),"100");}
  if(g.id==="mini-golf"){assert.equal(await r.locator(".mg-darts").textContent(),"PFEILE 0/3");assert.match(await r.locator(".mg-strokes").textContent(),/BAHN 0\/9/);}
  await closeGame(g,r);
 }
 await page.evaluate(()=>window.unmounts.forEach(fn=>fn()));assert.equal(await page.locator(".xc-practice-dialog").count(),0);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await b.close();}
});
test("real board adapter: explicit detected MISS, correction only fresh snapshot, three darts until verified clear, fault and cross-lobby barrier", {timeout:60000},async()=>{
 const b=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});try{
 const page=await b.newPage({viewport:{width:1280,height:720},reducedMotion:"reduce"}),{errors,requests}=await setup(page);const g=games[2],r=page.locator(g.root);await page.locator(g.tile).click();await r.locator('[data-rc="board-ip"]').fill("192.168.1.50");await r.locator('[data-arcade-practice]').click();const d=r.locator(".xc-practice-dialog");
 await field(d,"physical").click();let n=await next(page,0);const a=raw("S20",20,1,1),miss=raw("MISS",0,0,2),c=raw("T5",5,3,3);
 await respond(page,snapshot("ready",[a]));n=await next(page,n);assert.match(await field(d,"status").textContent(),/BOARD LEER/);
 await respond(page,snapshot("ready"));n=await next(page,n);await respond(page,snapshot("ready",[a]));assert.equal(await field(d,"count").textContent(),"1 / 3");
 await correct(d,0,"D20");assert.match(await field(d,"effect").textContent(),/frischen/);n=await next(page,n);await respond(page,snapshot("ready",[a]));assert.match(await field(d,"darts").locator("li").nth(0).textContent(),/^D20 ·/);
 n=await next(page,n);await respond(page,snapshot("ready",[a,miss,c]));assert.equal(await field(d,"count").textContent(),"3 / 3");assert.match(await field(d,"darts").textContent(),/MISS/);
 await correct(d,2,"S5");n=await next(page,n);await respond(page,snapshot("ready",[a,miss,c]));assert.match(await field(d,"darts").locator("li").nth(2).textContent(),/^S5 ·/);assert.equal(await field(d,"takeout").isVisible(),false);
 await field(d,"close").click();assert.ok(await d.isVisible());assert.match(await field(d,"effect").textContent(),/Pfeile entnehmen/);
 // Direct/programmatic start attempts cannot sneak through the modal.
 await startOf(g,r).evaluate(el=>el.click());assert.equal(await r.locator('[data-rc="game"]').isVisible(),false);
 n=await next(page,n);await respond(page,snapshot("cleared"));assert.match(await field(d,"status").textContent(),/ÜBUNG FERTIG/);await field(d,"close").click();assert.ok(!(await d.isVisible()));
 await r.locator('[data-arcade-practice]').click();await field(d,"physical").click();n=await next(page,n);await respond(page,snapshot("ready"));n=await next(page,n);await respond(page,snapshot("ready",[a]));n=await next(page,n);await respond(page,snapshot("cleared"));assert.match(await field(d,"effect").textContent(),/zu früh/);await field(d,"close").click();assert.ok(!(await d.isVisible()));
 await r.locator('[data-arcade-practice]').click();await field(d,"physical").click();n=await next(page,n);await respond(page,snapshot("ready"));n=await next(page,n);await respond(page,snapshot("ready",[a]));n=await next(page,n);await page.evaluate(()=>window.polls.at(-1).o.onerror());assert.match(await field(d,"status").textContent(),/GESTOPPT/);
 // Simulate external route disposal, then a different game's lobby. The document barrier survives.
 await page.evaluate(()=>window.unmounts[2]());const h=games[1],vr=page.locator(h.root);await page.locator(h.tile).click();await startOf(h,vr).evaluate(el=>el.click());const recovery=vr.locator(".xc-practice-dialog");await recovery.waitFor();assert.match(await field(recovery,"status").textContent(),/BOARD-FREIGABE FEHLT/);
 await field(recovery,"again").click();n=await next(page,n);await respond(page,snapshot("ready",[a]));await next(page,n);assert.match(await field(recovery,"status").textContent(),/BOARD LEER/);await respond(page,snapshot("ready"));assert.match(await field(recovery,"status").textContent(),/BOARD LEER · Start wieder möglich/);await field(recovery,"close").click();assert.ok(!(await recovery.isVisible()));
 assert.equal(await vr.locator('[data-vc="game"]').isVisible(),false);
 await page.evaluate(()=>window.unmounts.filter((_,i)=>i!==2).forEach(fn=>fn()));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await b.close();}
});

test("Golf actual strict board practice preserves inner/outer single beds and refuses unknown zone", {timeout:30000},async()=>{
 const b=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});try{
 const page=await b.newPage({viewport:{width:1280,height:720},reducedMotion:"reduce"}),{errors,requests}=await setup(page);const g=games[3],r=page.locator(g.root);await page.locator(g.tile).click();await r.locator('[data-mg="advanced"]>summary').click();await r.locator('[data-mg="compat"]').selectOption("strict");await r.locator('[data-mg="board-ip"]').fill("192.168.1.50");await r.locator("[data-arcade-practice]").click();const d=r.locator(".xc-practice-dialog");
 await field(d,"physical").click();let n=await next(page,0);await respond(page,snapshot("ready"));n=await next(page,n);const a={...raw("S20",20,1,1),bed:"SingleInner"},b2={...raw("S20",20,1,2),bed:"SingleOuter"};
 await respond(page,snapshot("ready",[a,b2]));assert.match(await field(d,"darts").textContent(),/S20 innen.*kurzes Rollen.*S20 außen.*kräftiges Rollen/s);
 n=await next(page,n);await respond(page,snapshot("ready",[a,b2,raw("S20",20,1,3)]));assert.equal(await field(d,"count").textContent(),"2 / 3");assert.match(await field(d,"status").textContent(),/GESTOPPT/);
 await field(d,"again").click();await next(page,n);await respond(page,snapshot("ready"));assert.match(await field(d,"status").textContent(),/BOARD LEER · Start wieder möglich/);await field(d,"close").click();
 await page.evaluate(()=>window.unmounts.forEach(fn=>fn()));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 }finally{await b.close();}
});
