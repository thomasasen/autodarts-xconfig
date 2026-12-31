import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {existsSync,mkdirSync} from "node:fs";
import path from "node:path";

const fixture="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/retro-combat/fixture/media/cover.jpg";
const field=key=>'[data-rc="'+key+'"]';
const destination=process.env.AD_RC_SCREENSHOTS;
const record=process.env.AD_RC_RECORD;
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);

test("Production arcade tile: classic defaults, fair reply, perfect recovery, no stale targets at result", {timeout:150000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 if(destination)mkdirSync(destination,{recursive:true});
 const context=await browser.newContext({viewport:{width:1920,height:1080},reducedMotion:record?"no-preference":"reduce",...(record?{recordVideo:{dir:record,size:{width:1920,height:1080}}}:{})});
 const page=await context.newPage(),errors=[],unexpected=[];
 page.on("pageerror",error=>errors.push(error.message));
 await page.route("**/*",route=>{
  const u=route.request().url();
  if(u===fixture)return route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"><main><button><img src="'+cover+'" alt="Retro Combat"></button></main></body></html>'});
  if(u===cover)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
  unexpected.push(u);return route.abort();
 });
 const shell=page.locator(".rc-shell"),el=key=>shell.locator(field(key));
 const screenshot=async name=>{if(destination)await page.screenshot({path:path.join(destination,"retro-optimization-"+name+".png")});};
 const getTargets=async key=>(await el(key).locator(".rc-number").allTextContents()).map(Number);
 const fire=async segment=>{await el("segment").fill(segment);await el("fire").click();};
 const perfect=async key=>{const numbers=await getTargets(key);assert.equal(numbers.length,3);for(let n of numbers)await fire("T"+n);};
 const clear=async()=>{await el("takeout").click();};
 try{
  await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(()=>{window.requests=[];window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(request){window.requests.push(request);return{abort(){}};}});});
  await page.locator("[data-xc-rc-local-tile]").click();
  assert.equal(await el("round-mode").inputValue(),"classic");
  assert.equal(await el("balance-mode").inputValue(),"classic");
  await screenshot("classic-lobby");
  const music=shell.getByRole("button",{name:"Musik an",exact:true});
  if(await music.count())await music.click();
  assert.equal(await shell.getByRole("button",{name:"Musik aus",exact:true}).isVisible(),true);
  await el("advanced").locator("summary").click();await el("round-mode").selectOption("exchange");await el("balance-mode").selectOption("tactical");
  assert.equal(await el("lobby-bonus").textContent(),"12");
  await el("difficulty").selectOption("hard");await el("best-of").selectOption("9");assert.match(await el("duration-note").textContent(),/Lange Partie/);await el("difficulty").selectOption("easy");await el("best-of").selectOption("1");await screenshot("fair-lobby");
  await el("start").click();
  await page.waitForFunction(()=>document.querySelector("[data-rc=fighter-0]")?.naturalWidth>0);
  await page.waitForFunction(()=>document.querySelector("[data-rc=prompt]")?.hidden);
  assert.match(await el("exchange-info").textContent(),/ERÖFFNUNG/);
  const a=await getTargets("attack"),h=await getTargets("recovery"),first=await el("active").textContent();
  assert.equal(new Set([...a,...h]).size,6);
  await screenshot("fair-opening");
  await perfect("attack");
  assert.match(await el("perfect").textContent(),/3\/3/);
  await page.waitForFunction(()=>document.querySelector("[data-rc=perfect]")?.textContent.includes("✓"));assert.match(await el("impact-detail").textContent(),new RegExp(first));await screenshot("perfect-combo");
  await clear();
  assert.match(await el("exchange-info").textContent(),/ANTWORT/);
  assert.deepEqual(await getTargets("attack"),a);
  assert.deepEqual(await getTargets("recovery"),h);
  const second=await el("active").textContent();assert.notEqual(first,second);
  assert.match(await el("full").textContent(),/BASIS 100 HP/);
  assert.match(await el("exchange-info").textContent(),/HP VORLÄUFIG/);
  assert.match(await el("wins-0").textContent(),/PAARSTART 100 HP/);
  assert.match(await el("wins-1").textContent(),/PAARSTART 100 HP/);
  await screenshot("fair-reply");
  if(!record){if(await page.evaluate(()=>!!document.fullscreenElement)) await page.evaluate(()=>document.exitFullscreen());await page.setViewportSize({width:1024,height:600});await screenshot("fair-reply-1024");assert.ok(await page.evaluate(()=>{const root=document.querySelector(".rc-shell"),footer=document.querySelector(".rc-footer"),tray=document.querySelector(".rc-control-tray"),full=document.querySelector("[data-rc=full]");return root.scrollWidth<=root.clientWidth+1&&footer.getBoundingClientRect().bottom<=innerHeight+1&&tray.getBoundingClientRect().bottom<=innerHeight+1&&full.getBoundingClientRect().height>0;}));await page.setViewportSize({width:1920,height:1080});}
  for(let i=0;i<3;i++)await fire("MISS");await clear();
  assert.equal(await el("active").textContent(),second);
  await perfect("recovery");
  assert.match(await el("perfect-heal").textContent(),/3\/3/);
  await page.waitForFunction(()=>document.querySelector("[data-rc=perfect-heal]")?.textContent.includes("✓"));assert.match(await el("impact-detail").textContent(),new RegExp(second));await screenshot("perfect-heal");await clear();
  assert.equal(await el("active").textContent(),first);
  await perfect("attack");await clear();
  // Further complete pairs until a real KO; no injected HP or state.
  for(let v=0;v<8&&!(await el("match-result").isVisible());v++){
    if(await el("replay").isVisible())break;
    if(await el("fire").isEnabled()){if(await el("active").textContent()===first){const numbers=await getTargets("attack");for(let n of numbers){if(await el("fire").isEnabled())await fire("T"+n);}}else for(let i=0;i<3&&await el("fire").isEnabled();i++)await fire("MISS");}
    if(await el("takeout").isEnabled())await clear();
    if(!(await el("fire").isEnabled())&&!(await el("takeout").isEnabled()))break;
  }
  await el("match-result").waitFor({state:"visible",timeout:90000});await screenshot("final");
  assert.equal(await el("sim").isVisible(),false);assert.equal(await shell.locator(".rc-box:visible").count(),0);assert.equal(await shell.locator(".rc-hp.is-active").count(),0);
  assert.match(await el("result-score").textContent(),/(1:0|0:1)/);
  assert.equal(await el("replay").isVisible(),true);
  if(record)await page.waitForTimeout(3000);
  await page.keyboard.press("h");await screenshot("key-help");await page.keyboard.press("Escape");
  assert.deepEqual(await page.evaluate(()=>window.requests),[]);assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
 }finally{const video=record?page.video():null;await context.close();if(video)console.log("Recorded normal-speed gameplay: "+await video.path());await browser.close();}
});