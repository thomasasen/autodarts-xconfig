/* global document, window, CannonFixture, process */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import path from "node:path";
const deps=process.env.AD_NODE_MODULES?createRequire(path.join(path.dirname(path.resolve(process.env.AD_NODE_MODULES)),"package.json")):createRequire(import.meta.url);
const {build}=deps("esbuild"),{chromium}=deps("playwright");
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const fixture="https://play.autodarts.com/fixture",image="https://experiences.autodarts.com/public/cannon-clash/fixture/media/cover.jpg";
test("Cannon local fair and tactic: actual gameplay, pause, tie and readable HUD",{timeout:90000},async()=>{
 const bundle=await build({stdin:{contents:'export {mountCannonClash} from "./src/features/cannon-clash/index.js"; export {createDomGuards} from "./src/core/dom-guards.js";',resolveDir:process.cwd()},bundle:true,format:"iife",globalName:"CannonFixture",platform:"browser",write:false});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 const dir=path.resolve("test-results/cannon-clash-optimization");mkdirSync(dir,{recursive:true});
 const context=await browser.newContext({viewport:{width:1920,height:1080}, ...(process.env.CANNON_RECORD_VIDEO==="1"?{recordVideo:{dir,size:{width:1280,height:720}}}:{})});
 const page=await context.newPage(),errors=[],snapshots=[];page.on("pageerror",e=>errors.push(e.message));const started=Date.now();
 const screenshot=async(name)=>{snapshots.push({name,seconds:(Date.now()-started)/1000});await page.screenshot({path:path.join(dir,name+".png")});};
 try{
  await page.route("**/*",route=>{const url=route.request().url();if(url===fixture)return route.fulfill({contentType:"text/html",body:'<html><body><main><button style="width:220px"><img alt="Cannon Clash" src="'+image+'"></button></main></body></html>'});if(url===image)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="220" height="124"/>'});return route.abort();});
  await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(()=>{window.unmount=CannonFixture.mountCannonClash({documentRef:document,windowRef:window,domGuards:CannonFixture.createDomGuards({documentRef:document}),config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("Only simulated demo");}});});
  await page.locator("[data-xc-cc-demo-tile]").click();const root=page.locator(".xc-cannon-clash-root"),select=label=>root.locator(`select[aria-label="${label}"]`);
  assert.equal(await select("Spielabschluss").inputValue(),"classic");assert.equal(await select("Spielzeit").inputValue(),"normal");
  await screenshot("01-classic-lobby");
  const music=root.getByRole("button",{name:"Musik an",exact:true}).first();if(await music.isVisible())await music.click();
  await select("Punktewertung").selectOption("tactics");assert.equal(await select("Spielabschluss").inputValue(),"fair");
  await select("Spielzeit").selectOption("expert");const xp=root.getByLabel("Eigene Start-XP (Zahl)");await xp.fill("20");await xp.press("Enter");
  await screenshot("02-tactic-lobby");
  if(process.env.CANNON_LOBBY_ONLY==="1"){
    await page.setViewportSize({width:1024,height:600});
    const checkLobby=async name=>{
      for(const field of [select("Punktewertung"),select("Spielabschluss"),select("Spielzeit")]){
        await field.scrollIntoViewIfNeeded();const box=await field.boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=1025&&box.y+box.height<=601,JSON.stringify(box));
      }
      await screenshot(name);
    };
    await checkLobby("02-tactic-lobby-1024x600");
    await select("Punktewertung").selectOption("classic");await select("Spielabschluss").selectOption("classic");await select("Spielzeit").selectOption("normal");
    await checkLobby("01-classic-lobby-1024x600");assert.deepEqual(errors,[]);await page.evaluate(()=>window.unmount());return;
  }
  await page.evaluate(()=>{Math.random=()=>0.999;});
  await root.getByRole("button",{name:"Ohne Board ausprobieren",exact:true}).click();
  const next=()=>root.getByRole("button",{name:"Spiel starten",exact:true});if(await next().isEnabled())await next().click();
  const slots=root.locator(".xc-cc-hud-slot"),hud=root.locator(".xc-cc-tactic-hud");
  await hud.waitFor({state:"visible"});assert.match(await hud.textContent(),/BONUSZIEL/);
  const target=(await hud.textContent()).match(/BONUSZIEL (BULL|\d+)/)[1];const number=target==="BULL"?25:Number(target);
  await page.evaluate(n=>{const index=n===25?2:3+(n-1)*3+2;Math.random=()=>((index+0.5)/63);},number);
  await slots.nth(0).click();await page.waitForTimeout(1450);await slots.nth(1).click();await page.waitForTimeout(1450);await slots.nth(2).click();await page.waitForTimeout(1550);
  assert.match(await hud.textContent(),/Vorl.*0 XP/);assert.match(await hud.textContent(),/BONUS VOLL 30\/30/);await screenshot("03-fair-provisional");
  for(const [w,h] of [[1024,600],[1920,1080]]){await page.setViewportSize({width:w,height:h});for(const element of [hud,slots.nth(0),root.getByRole("button",{name:"Pfeile abgezogen",exact:true})]){const box=await element.boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=w+1&&box.y+box.height<=h+1,JSON.stringify({w,h,box}));}await screenshot(`04-hud-${w}x${h}`);}
  await root.getByRole("button",{name:"Pfeile abgezogen",exact:true}).click();assert.match(await hud.textContent(),/Vorl.*0 XP/);
  for(let i=0;i<3;i++){await slots.nth(i).click();await page.waitForTimeout(1450);}await root.getByRole("button",{name:"Pfeile abgezogen",exact:true}).click();
  assert.match(await hud.textContent(),/STECHEN 1\/3/);await screenshot("05-equalization-tiebreak");
  await root.getByRole("button",{name:"Pause",exact:true}).click();assert.equal(await slots.nth(0).isDisabled(),true);await screenshot("06-paused");await root.getByRole("button",{name:"Fortsetzen",exact:true}).click();
  await page.evaluate(()=>{Math.random=()=>0.999;});for(let i=0;i<3;i++){await slots.nth(i).click();await page.waitForTimeout(1200);}await root.getByRole("button",{name:"Pfeile abgezogen",exact:true}).click();
  await page.evaluate(()=>{Math.random=()=>0;});for(let i=0;i<3;i++){await slots.nth(i).click();await page.waitForTimeout(1200);}await root.getByRole("button",{name:"Pfeile abgezogen",exact:true}).click();await page.waitForTimeout(2600);await screenshot("07-final-winner");assert.match(await hud.textContent(),/STECHEN ERGEBNIS.*Blau 180.*Rot 0|STECHEN ERGEBNIS.*Blau 0.*Rot 180/);assert.deepEqual(errors,[]);
  await page.evaluate(()=>window.unmount());assert.equal(await root.count(),0);
 }finally{await context.close();await browser.close();writeFileSync(path.join(dir,process.env.CANNON_LOBBY_ONLY==="1"?"lobby-timeline.json":"timeline.json"),JSON.stringify({snapshots,errors},null,2));}
});
