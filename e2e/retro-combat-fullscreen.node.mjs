/* global document, window, Element, RetroProduction, history, innerWidth, innerHeight */
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";
import { PARTY_MUSIC_STREAMS } from "../src/shared/party-games/licensed-audio.js";
const url="https://play.autodarts.com/fixture";
const image="https://experiences.autodarts.com/public/retro-combat/fixture/media/cover.jpg";
test("Retro actual production starts true fullscreen only on valid Start and owns its exit",{timeout:40_000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]});const errors=[];
 try {
  for(const mode of ["supported","already","denied","unsupported","board-stop","route"]){
   const viewport=mode==="route"?{width:1024,height:600}:{width:1280,height:720};const page=await browser.newPage({viewport,screen:viewport,reducedMotion:"reduce"});page.on("pageerror",error=>errors.push(error.message));
   await page.route("**/*",route=>{const target=route.request().url();if(target===url)return route.fulfill({contentType:"text/html",body:`<html><body><main><button id="native"><img src="${image}" alt="Retro Combat"></button><button id="external">Fullscreen</button></main></body></html>`});if(target===image)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});if(PARTY_MUSIC_STREAMS.retro.some(t=>t.url===target))return route.abort();return route.abort();});
   await page.goto(url);await page.addScriptTag({content:bundle.outputFiles[0].text});
   await page.evaluate(mode=>{
    window.originalFullscreen=Element.prototype.requestFullscreen;window.fullscreenCalls=0;window.requests=[];
    document.querySelector("#external").addEventListener("click",()=>document.documentElement.requestFullscreen());
    if(mode==="denied")Element.prototype.requestFullscreen=function(){window.fullscreenCalls++;return Promise.reject(new Error("permission denied"));};
    else if(mode==="unsupported")Element.prototype.requestFullscreen=undefined;
    else Element.prototype.requestFullscreen=function(){window.fullscreenCalls++;return window.originalFullscreen.call(this);};
    window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(r){window.requests.push(r);return{abort(){}};}});
   },mode);
   if(mode==="already"){await page.locator("#external").click();await page.waitForFunction(()=>document.fullscreenElement===document.documentElement);}
   await page.locator("[data-xc-rc-local-tile]").click();const shell=page.locator(".rc-shell"),el=k=>shell.locator(`[data-rc="${k}"]`);
   assert.equal(await page.evaluate(()=>window.fullscreenCalls),mode==="already"?1:0,"lobby must not request fullscreen");
   if(mode==="board-stop"){
    await el("board-ip").fill("invalid");await el("board-start").click();assert.equal(await page.evaluate(()=>window.fullscreenCalls),0);assert.equal(await page.evaluate(()=>window.requests.length),0);
    await el("board-ip").fill("192.168.1.50");await el("board-start").click();await page.waitForFunction(()=>document.fullscreenElement?.classList.contains("rc-shell"));
    await page.waitForFunction(()=>window.requests.length===1);await page.evaluate(()=>{const r=window.requests[0];r.onload({status:200,responseText:JSON.stringify({connected:true,running:false,status:"stopped",event:"stopped",throws:[]}),finalUrl:r.url});});
    await page.waitForFunction(()=>!document.fullscreenElement);assert.equal(await shell.isVisible(),true);assert.equal(await el("stage").isVisible(),true);assert.equal(await page.evaluate(()=>window.fullscreenCalls),1);
   }else{
    await el("start").click();assert.equal(await el("stage").isVisible(),true);
    if(["supported","route"].includes(mode)){await page.waitForFunction(()=>document.fullscreenElement?.classList.contains("rc-shell"));assert.equal(await page.evaluate(()=>{const b=document.fullscreenElement.getBoundingClientRect();return b.x===0&&b.y===0&&Math.abs(b.width-innerWidth)<2&&Math.abs(b.height-innerHeight)<2;}),true);}
    else assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),mode==="already");
    if(mode==="supported"){
     await page.evaluate(()=>document.exitFullscreen());await page.waitForFunction(()=>!document.fullscreenElement);await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>window.fullscreenCalls),1);
     await el("quit").click();assert.equal(await el("lobby").isVisible(),true);await el("start").click();await page.waitForFunction(()=>document.fullscreenElement?.classList.contains("rc-shell"));await el("quit").click();await page.waitForFunction(()=>!document.fullscreenElement);
    }
    if(mode==="route"){await page.evaluate(()=>history.pushState({},"","/matches/fixture"));await page.waitForFunction(()=>!document.fullscreenElement);assert.equal(await shell.isVisible(),false);}
   }
   await page.evaluate(()=>window.unmount());assert.equal(await shell.count(),0);assert.equal(await page.evaluate(()=>document.fullscreenElement===document.documentElement),mode==="already");
   if(mode!=="already")assert.equal(await page.evaluate(()=>document.fullscreenElement),null);
   await page.close();
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
