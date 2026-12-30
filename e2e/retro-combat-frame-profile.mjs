import { build } from "esbuild";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const url="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/retro-combat/fixture/media/cover.jpg";
const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});
const browser=await chromium.launch({headless:true,args:["--mute-audio"]});const results=[];
try{for(const viewport of [{width:1024,height:600},{width:1920,height:1080}]){
 const page=await browser.newPage({viewport,reducedMotion:"no-preference"});const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",route=>{const u=route.request().url();if(u===url)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main><button><img src="${cover}" alt="Retro Combat"></button></main></body></html>`});if(u===cover)return route.fulfill({contentType:"image/svg+xml",body:"<svg/>"});return route.abort();});
 await page.goto(url);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{Math.random=()=>7/0x100000000;window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("No physical board");}});});
 await page.locator("[data-xc-rc-local-tile]").click();await page.locator('[data-rc="start"]').click();await page.waitForFunction(()=>document.querySelector('[data-rc="impact"]').hidden);
 const CDP=await page.context().newCDPSession(page);await CDP.send("Performance.enable");const before=await CDP.send("Performance.getMetrics");
 await page.evaluate(()=>{const counts={src:0,style:0,pose:0},stamps=[];let observationStart=performance.now(),done=false;const observer=new MutationObserver(records=>{for(const r of records){if(r.attributeName==="src")counts.src++;if(r.attributeName==="style")counts.style++;if(r.attributeName==="data-pose")counts.pose++;}});for(const n of document.querySelectorAll('.rc-fighter'))observer.observe(n,{attributes:true,attributeFilter:["src","style","data-pose"]});function tick(t){stamps.push(t);if(!done)requestAnimationFrame(tick);}requestAnimationFrame(tick);window.endProfile=()=>{done=true;observer.disconnect();return {counts,stamps,duration:performance.now()-observationStart};};});
 const targets=(await page.locator('[data-rc="attack"] .rc-number').allTextContents()).map(Number);
 for(let i=0;i<3;i++){await page.locator('[data-rc="segment"]').fill(["D","T","S"][i]+targets[i]);await page.locator('[data-rc="fire"]').click();}
 await page.waitForTimeout(8000);const profile=await page.evaluate(()=>window.endProfile());const after=await CDP.send("Performance.getMetrics");
 const delta={};for(const key of ["TaskDuration","ScriptDuration","LayoutDuration","RecalcStyleDuration","LayoutCount","RecalcStyleCount"]){delta[key]=after.metrics.find(x=>x.name===key).value-before.metrics.find(x=>x.name===key).value;}
 const intervals=profile.stamps.slice(1).map((t,i)=>t-profile.stamps[i]).sort((a,b)=>a-b);const q=p=>intervals[Math.floor((intervals.length-1)*p)];
 const hp=await page.locator('[data-rc="health-1"]').textContent();assert.equal(hp,"38");assert.deepEqual(errors,[]);
 results.push({viewport,windowMs:profile.duration,frames:profile.stamps.length,frameP50:q(.5),frameP95:q(.95),frameMax:q(1),mutations:profile.counts,metrics:delta,health:hp});await page.evaluate(()=>window.unmount());await page.close();
 }}finally{await browser.close();}
const result={description:"Actual production native menu, seed7, D/T/S attack burst, 8-second observation; muted browser; real board disabled",results};console.log(JSON.stringify(result,null,2));if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2));
