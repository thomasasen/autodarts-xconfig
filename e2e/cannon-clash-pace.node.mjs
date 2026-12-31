/* global document, window, CannonPaceFixture */
import test from "node:test";
import assert from "node:assert/strict";
import process from "node:process";
import {build} from "esbuild";
import {chromium} from "playwright";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import {join,resolve} from "node:path";
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const fixture="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/cannon-clash/fixture/media/cover.jpg";
test("Cannon actual local lobby pace default and selected estimate at 1024 and FullHD",{timeout:20000},async()=>{
 const bundle=await build({stdin:{contents:'export {mountCannonClash} from "./src/features/cannon-clash/index.js"; export {createDomGuards} from "./src/core/dom-guards.js";',resolveDir:process.cwd()},bundle:true,format:"iife",globalName:"CannonPaceFixture",platform:"browser",write:false});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"reduce"});page.setDefaultTimeout(5000);const errors=[],samples=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>{const url=route.request().url();if(url===fixture)return route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"><main><button><img alt="Cannon Clash" src="'+cover+'"></button></main></body></html>'});if(url===cover)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});return route.abort();});
  await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(()=>{window.unmount=CannonPaceFixture.mountCannonClash({documentRef:document,windowRef:window,domGuards:CannonPaceFixture.createDomGuards({documentRef:document}),config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("Only simulation fixture");}});});
  await page.locator("[data-xc-cc-demo-tile]").click();const root=page.locator(".xc-cannon-clash-root"),pace=root.getByLabel("Aufnahme inkl. Abziehen"),info=root.locator(".xc-cc-duration-info");
  assert.equal(await pace.inputValue(),"35");await root.locator(".xc-cc-advanced summary").click();assert.equal(await root.getByLabel("Spielzeit").inputValue(),"normal");
  const dir=resolve("test-results/cannon-pace-round2");mkdirSync(dir,{recursive:true});
  async function check(width,height,value){await page.setViewportSize({width,height});await pace.selectOption(value);await info.scrollIntoViewIfNeeded();const message=await info.textContent();const paceBox=await pace.boundingBox(),infoBox=await info.boundingBox();const visible=box=>box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1;
   assert.ok(visible(paceBox)&&visible(infoBox),JSON.stringify({width,height,value,paceBox,infoBox}));assert.match(await root.locator(".xc-cc-advanced-info").textContent(),new RegExp("Aufnahme inkl\\. Abziehen "+value+" s"));
   const xp=Number(message.match(/^(\d+) XP/)[1]);const mins=Number(message.match(/geschätzt (\d+) Min/)[1]);assert.ok(xp>0&&mins>=20&&mins<=30);samples.push({width,height,value,xp,mins,message,paceBox,infoBox});await page.screenshot({path:join(dir,`pace-${value}s-${width}x${height}.png`)});return xp;}
  for(const [w,h] of [[1024,600],[1920,1080]]){const defaultXp=await check(w,h,"35"),slowXp=await check(w,h,"65");assert.ok(slowXp<defaultXp,JSON.stringify({defaultXp,slowXp}));}
  writeFileSync(join(dir,"evidence.json"),JSON.stringify(samples,null,2));assert.deepEqual(errors,[]);await page.evaluate(()=>window.unmount());
 }finally{await browser.close();}
});
