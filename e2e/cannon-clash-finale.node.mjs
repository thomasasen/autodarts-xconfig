/* global document, window, CannonFixture, process, getComputedStyle */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import path from "node:path";
const deps=process.env.AD_NODE_MODULES?createRequire(path.join(path.dirname(path.resolve(process.env.AD_NODE_MODULES)),"package.json")):createRequire(import.meta.url);
const {build}=deps("esbuild"),{chromium}=deps("playwright");
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const fixture="https://play.autodarts.com/fixture",image="https://experiences.autodarts.com/public/cannon-clash/fixture/media/cover.jpg";
test("Cannon finale: visible synchronized CSS victory pop, reset and reduced motion",{timeout:45000},async()=>{
 const bundle=await build({stdin:{contents:'export {mountCannonClash} from "./src/features/cannon-clash/index.js"; export {createDomGuards} from "./src/core/dom-guards.js";',resolveDir:process.cwd()},bundle:true,format:"iife",globalName:"CannonFixture",platform:"browser",write:false});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 const dir=path.resolve("test-results/cannon-clash-finale");mkdirSync(dir,{recursive:true});
 const rows=[];const compact=process.env.CANNON_FINALE_COMPACT==="1";
 try{
  for(const [variant,reducedMotion] of (compact?[["candidate","no-preference"]]:[["baseline","no-preference"],["candidate","no-preference"],["reduced","reduce"]])){
   const context=await browser.newContext({viewport:compact?{width:1024,height:600}:{width:1920,height:1080},reducedMotion}),page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
   try{
    await page.route("**/*",route=>{const url=route.request().url();if(url===fixture)return route.fulfill({contentType:"text/html",body:'<html><body><main><button style="width:220px"><img alt="Cannon Clash" src="'+image+'"></button></main></body></html>'});if(url===image)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="220" height="124"/>'});return route.abort();});
    await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});
    await page.evaluate(()=>{window.unmount=CannonFixture.mountCannonClash({documentRef:document,windowRef:window,domGuards:CannonFixture.createDomGuards({documentRef:document}),config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("Only simulated demo");}});});
    // Baseline restores the actual pre-change cascade: the generic nonempty
    // banner selector beat the winner selector, and had no delay.
    if(variant==="baseline")await page.addStyleTag({content:".xc-cannon-clash-root .xc-cc-banner.xc-cc-banner--win{animation:xc-cc-banner-in 320ms cubic-bezier(.16,1.4,.36,1) both}.xc-cannon-clash-root.xc-cc-win-delayed .xc-cc-banner--win{animation-delay:0ms}"});
    await page.locator("[data-xc-cc-demo-tile]").click();const root=page.locator(".xc-cannon-clash-root"),select=label=>root.locator(`select[aria-label="${label}"]`);
    const music=root.getByRole("button",{name:"Musik an",exact:true}).first();if(await music.isVisible())await music.click();
    await select("Spielabschluss").selectOption("classic");await select("Spielzeit").selectOption("expert");const xp=root.getByLabel("Eigene Start-XP (Zahl)");await xp.fill("20");await xp.press("Enter");
    await page.evaluate(()=>{Math.random=()=>.999;});await root.getByRole("button",{name:"Ohne Board ausprobieren",exact:true}).click();
    const next=root.getByRole("button",{name:"Spiel starten",exact:true});if(await next.isEnabled())await next.click();await root.locator(".xc-cc-hud-slot").first().click();
    await page.waitForFunction(()=>document.querySelector(".xc-cc-banner")?.textContent.includes("GEWINNT"));
    const cue=await page.evaluate(()=>{const root=document.querySelector(".xc-cannon-clash-root"),banner=root.querySelector(".xc-cc-banner"),layer=root.querySelector(".xc-cc-banner-layer"),pop=banner.getAnimations().find(a=>["xc-cc-banner-win","xc-cc-banner-in"].includes(a.animationName)),reveal=layer.getAnimations().find(a=>a.animationName==="xc-cc-victory-reveal");return {delay:pop?.effect.getTiming().delay??null,delayed:root.classList.contains("xc-cc-win-delayed"),fragmentCount:root.querySelectorAll(".xc-cc-collapse-fragment").length,confetti:root.querySelectorAll(".xc-cc-confetti-piece").length,hasReveal:Boolean(reveal),winner:banner.textContent,bannerClass:banner.getAttribute("class"),cssAnimation:getComputedStyle(banner).animationName,layerCss:getComputedStyle(layer).animationName,rootClass:root.className,display:getComputedStyle(banner).display,animations:banner.getAnimations().map(a=>a.animationName)};});
    rows.push({variant,cue});
    if(variant==="reduced"){assert.equal(cue.delay,null);assert.equal(cue.delayed,false);assert.equal(cue.fragmentCount,0);assert.equal(cue.confetti,0);}
    else{
     assert.equal(cue.cssAnimation,variant==="candidate"?"xc-cc-banner-win":"xc-cc-banner-in");assert.equal(cue.delay,variant==="candidate"?900:0);assert.equal(cue.delayed,true);assert.equal(cue.fragmentCount,5);assert.equal(cue.confetti,28);assert.equal(cue.hasReveal,true);
     // Exact timeline sample: 1.15s after collapse begins, parent has just
     // finished fading. Seek *only* already running CSS animations, not game state.
     cue.mid=await page.evaluate(()=>{const root=document.querySelector(".xc-cannon-clash-root"),banner=root.querySelector(".xc-cc-banner"),layer=root.querySelector(".xc-cc-banner-layer");for(const a of root.getAnimations({subtree:true})){if(["xc-cc-banner-win","xc-cc-banner-in","xc-cc-victory-reveal","xc-cc-confetti-fall","xc-cc-collapse-sequence","xc-cc-collapse-fragment","xc-cc-collapse-dust"].includes(a.animationName)){a.pause();a.currentTime=1150;}}const b=getComputedStyle(banner),l=getComputedStyle(layer);return {transform:b.transform,opacity:Number(b.opacity),layerOpacity:Number(l.opacity)};});
     assert.equal(cue.mid.layerOpacity,1);const scale=Number(cue.mid.transform.match(/^matrix\(([^,]+)/)?.[1]??1);if(variant==="candidate")assert.ok(scale>1.05,JSON.stringify(cue.mid));else assert.equal(scale,1);
    }
    if(compact){
     const bounds=await root.locator(".xc-cc-banner").boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=1024&&bounds.y+bounds.height<=600,JSON.stringify(bounds));
     const finishButton=await root.getByRole("button",{name:"Beenden",exact:true}).boundingBox();assert.ok(finishButton&&finishButton.x>=0&&finishButton.y>=0&&finishButton.x+finishButton.width<=1024&&finishButton.y+finishButton.height<=600);
     cue.bounds=bounds;
    }
    await page.screenshot({path:path.join(dir,variant+(compact?"-1024":"")+"-winner.png")});
    await root.getByRole("button",{name:"Beenden",exact:true}).click();await root.getByRole("button",{name:"Ja, beenden",exact:true}).click();
    const reset=await page.evaluate(()=>{const root=document.querySelector(".xc-cannon-clash-root");return {delayed:root.classList.contains("xc-cc-win-delayed"),winner:root.querySelector(".xc-cc-banner")?.textContent,confetti:root.querySelectorAll(".xc-cc-confetti-piece").length,fragments:root.querySelectorAll(".xc-cc-collapse-fragment").length};});
    assert.equal(reset.delayed,false);assert.equal(reset.confetti,0);assert.equal(reset.fragments,0);assert.doesNotMatch(reset.winner,/GEWINNT/);rows.at(-1).reset=reset;assert.deepEqual(errors,[]);
    await page.evaluate(()=>window.unmount());assert.equal(await root.count(),0);
   }finally{await context.close();}
  }
 }finally{await browser.close();writeFileSync(path.join(dir,compact?"evidence-1024.json":"evidence.json"),JSON.stringify(rows,null,2));}
});
