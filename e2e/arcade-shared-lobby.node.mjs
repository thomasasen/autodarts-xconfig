/* global document, window, ArcadeFixture, process */
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import path from "node:path";
const games=[['cannon-clash','Cannon Clash','[data-xc-cc-demo-tile]','.xc-cannon-clash-root'],['vault-cracker','Vault Cracker','[data-xc-vc-local-tile]','.vc-shell'],['retro-combat','Retro Combat','[data-xc-rc-local-tile]','.rc-shell']];
const url="https://play.autodarts.com/fixture";
test("all local arcade production tiles share player controls and only one overlay may open",{timeout:45000},async()=>{
 const bundle=await build({stdin:{contents:`export {mountCannonClash} from "./src/features/cannon-clash/index.js"; export {mountVaultCracker} from "./src/features/vault-cracker/index.js"; export {mountRetroCombat} from "./src/features/retro-combat/index.js"; export {createDomGuards} from "./src/core/dom-guards.js";`,resolveDir:process.cwd()},bundle:true,format:"iife",globalName:"ArcadeFixture",platform:"browser",write:false});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]});const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:"reduce"});await page.context().route("http://192.168.1.50:3180/",route=>route.fulfill({contentType:"text/html",body:"<html><title>Fixture Board Manager</title><body>Start control fixture</body></html>"}));const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));
 const dir=path.resolve("test-results/arcade-shared-lobby");mkdirSync(dir,{recursive:true});
 try{
  const imageBase="https://experiences.autodarts.com/public/";
  await page.route("**/*",route=>{const u=route.request().url();if(u===url)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main id="host" style="display:grid;grid-template-columns:repeat(3,240px);gap:8px">${games.map(([slug,name])=>`<div><button id="native-${slug}" style="width:220px"><img alt="${name}" src="${imageBase}${slug}/fixture/media/cover.jpg"></button></div>`).join("")}</main><div id="native-board" role="img" aria-label="Dartboard" style="position:fixed;right:0;top:50px;width:120px;height:120px;z-index:2147483647;background:#f00;border-radius:100%"></div></body></html>`});if(u.startsWith(imageBase))return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="220" height="124"/>'});requests.push(u);return route.abort();});
  await page.goto(url);await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(()=>{window.mockBoardRequests=[];const ctx={documentRef:document,windowRef:window,domGuards:ArcadeFixture.createDomGuards({documentRef:document}),config:{getFeatureConfig:()=>({enabled:true})},gmRequest(o){window.mockBoardRequests.push(o);return{abort(){}};}};window.unmounts=[ArcadeFixture.mountCannonClash(ctx),ArcadeFixture.mountVaultCracker(ctx),ArcadeFixture.mountRetroCombat(ctx)];});
  for(const [slug,,tile,root] of games){assert.equal(await page.locator(tile).count(),1);assert.equal(await page.locator('#native-'+slug).isVisible(),true);assert.equal(await page.locator(root).isVisible(),false);}
  // Programmatic overlapping open attempts represent a race or SPA launcher;
  // only the first game is allowed to claim the document.
  for(const [slug,,tile,root] of games){const baseline=await page.evaluate(()=>window.mockBoardRequests.length);await page.locator(tile).click();const shell=page.locator(root);assert.equal(await shell.isVisible(),true);const others=games.filter(g=>g[0]!==slug);for(const [, ,otherTile,otherRoot]of others){await page.locator(otherTile).evaluate(e=>e.click());assert.equal(await page.locator(otherRoot).isVisible(),false);}
   const names=shell.locator(".xc-party-player-name"),kinds=shell.locator(".xc-party-player-kind"),speeds=shell.locator(".xc-party-player-speed");assert.equal(await names.count(),2);assert.equal(await kinds.count(),2);const options=await kinds.first().locator("option").allTextContents();assert.deepEqual(options,["Mensch",...Array.from({length:11},(_,i)=>`Bot Stufe ${i+1} · ${(i+2)*10}+ PPR`)]);
   await names.first().fill("Alex");await kinds.first().selectOption("6");assert.equal(await names.first().inputValue(),"Alex");assert.equal(await speeds.first().isVisible(),true);await speeds.first().selectOption("fast");assert.equal(await speeds.first().inputValue(),"fast");if(slug==="retro-combat"){const fighter=shell.getByRole("combobox",{name:"Fighter Spieler 1"});await fighter.selectOption("volt");await kinds.first().selectOption("human");assert.equal(await fighter.inputValue(),"volt");await kinds.first().selectOption("6");assert.equal(await fighter.inputValue(),"volt");}
   // This integration is explicitly offline; use the actual lobby audio preference, not network allowlisting.
   const musicOn=shell.getByRole("button",{name:"Musik an",exact:true}).first();if(await musicOn.isVisible())await musicOn.click();
   assert.equal(await shell.getByRole("button",{name:"Musik aus",exact:true}).first().isVisible(),true);
   await page.screenshot({path:path.join(dir,slug+"-lobby.png")});await kinds.last().selectOption("5");
   // All-bot local Board start must not issue a request (and cannot silently simulate).
   if(slug==="cannon-clash")assert.equal(await shell.getByRole("button",{name:"Am Dartboard starten"}).isDisabled(),true);else{const prefix=slug==="vault-cracker"?"vc":"rc";const boardIp=shell.locator(`[data-${prefix}=board-ip]`);if(prefix==="vc"&&!(await boardIp.isVisible()))await shell.locator(".vc-board-settings summary").click();await boardIp.fill("192.168.1.50");const boardStart=shell.locator(`[data-${prefix}=board-start]`);if(await boardStart.isEnabled())await boardStart.click();else assert.equal(await boardStart.isDisabled(),true);assert.equal(await shell.locator(`[data-${prefix}=game]`).isVisible(),false);assert.match(await shell.textContent(),/mindestens einen Menschen/i);}
   assert.equal(await page.evaluate(()=>window.mockBoardRequests.length),baseline);
   await kinds.first().selectOption("human");assert.equal(await speeds.first().isVisible(),false);assert.equal(await names.first().inputValue(),"Alex");
   const startButton=slug==="cannon-clash"?shell.getByRole("button",{name:"Am Dartboard starten"}):shell.locator(`[data-${slug==="vault-cracker"?"vc":"rc"}=board-start]`);const input=slug==="cannon-clash"?shell.getByRole("textbox",{name:"Private IPv4-Adresse des Board Managers"}):shell.locator(`[data-${slug==="vault-cracker"?"vc":"rc"}=board-ip]`);
   if(!(await input.isVisible())&&slug==="vault-cracker")await shell.locator(".vc-board-settings summary").click();await input.fill("192.168.1.50");await startButton.click();await page.waitForFunction(n=>window.mockBoardRequests.length===n,baseline+1);
   const respond=raw=>page.evaluate(raw=>{const r=window.mockBoardRequests.at(-1);r.onload({status:200,finalUrl:r.url,responseText:JSON.stringify(raw)});},raw);
   await respond({connected:false,running:false,status:"stopped"});assert.equal(await shell.locator("[data-xc-board-activation]:visible").count(),0);
   if(slug!=="cannon-clash")await shell.getByRole("button",{name:"Zur Lobby",exact:true}).click();
   await startButton.click();await page.waitForFunction(n=>window.mockBoardRequests.length===n,baseline+2);await respond({connected:true,running:false,status:"stopped",event:"stopped"});
   const link=shell.locator("[data-xc-board-activation]:visible");assert.equal(await link.count(),1);assert.equal(await link.getAttribute("href"),"http://192.168.1.50:3180/");assert.equal(await link.getAttribute("target"),"_blank");assert.equal(await link.getAttribute("rel"),"noopener noreferrer");
   const popupPromise=page.waitForEvent("popup");await link.click();const popup=await popupPromise;await popup.waitForLoadState();assert.equal(await popup.title(),"Fixture Board Manager");assert.equal(await popup.evaluate(()=>window.opener),null);await popup.close();assert.equal(await shell.isVisible(),true);assert.equal(await page.evaluate(()=>window.mockBoardRequests.length),baseline+2);
      await page.screenshot({path:path.join(dir,slug+"-activation-link.png")});
   if(slug!=="cannon-clash")await shell.getByRole("button",{name:"Zur Lobby",exact:true}).click();
   assert.equal(await shell.locator("[data-xc-board-activation]:visible").count(),1,"last stopped evidence is visible in setup");
   await startButton.click();assert.equal(await shell.locator("[data-xc-board-activation]:visible").count(),0);await page.waitForFunction(n=>window.mockBoardRequests.length===n,baseline+3);
   await respond({connected:true,running:true,status:"throw",event:"started",throws:[]});await page.waitForFunction(n=>window.mockBoardRequests.length===n,baseline+4);assert.equal(await shell.locator("[data-xc-board-activation]:visible").count(),0);
   await respond({connected:true,running:false,status:"stopped",event:"stopped",throws:[]});assert.equal(await shell.locator("[data-xc-board-activation]:visible").count(),1);
   // The trusted board-start action can enter fullscreen; explicitly leave before testing window sizes.
   await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen();});
   await page.waitForFunction(()=>document.fullscreenElement===null);
   for(const [width,height] of [[1280,720],[1024,600],[1920,600]]){await page.setViewportSize({width,height});const box=await shell.locator("[data-xc-board-activation]:visible").boundingBox();assert.ok(box&&box.width>=220&&box.height>=44&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,`${slug} ${width}×${height}: activation button visible ${JSON.stringify(box)}`);await page.screenshot({path:path.join(dir,`${slug}-paused-activation-${width}x${height}.png`)});}
   await page.setViewportSize({width:1280,height:720});if(slug==="cannon-clash"){await shell.getByRole("button",{name:"Beenden",exact:true}).click();await shell.getByRole("button",{name:"Ja, beenden",exact:true}).click();}else await shell.getByRole("button",{name:"Zur Lobby",exact:true}).click();assert.equal(await shell.locator("[data-xc-board-activation]:visible").count(),1);
   if(slug==="cannon-clash")await shell.getByRole("button",{name:"Hauptmenü",exact:true}).click();else await shell.getByRole("button",{name:"Schließen",exact:true}).click();assert.equal(await shell.isVisible(),false);assert.equal(await page.locator("#native-board").isVisible(),true);for(const [g] of games)assert.equal(await page.locator('#native-'+g).isVisible(),true);
  }
  // A failure in Retro's mount must keep the native page visible and release
  // the overlay owner; inject the failure on this fixture element only.
  await page.evaluate(()=>{const shell=document.querySelector(".rc-shell");Object.defineProperty(shell,"innerHTML",{configurable:true,set(){throw Error("fixture mount failure");}});document.querySelector("[data-xc-rc-local-tile]").click();delete shell.innerHTML;});
  assert.equal(await page.locator(".rc-shell").isVisible(),false);assert.equal(await page.locator("#host").isVisible(),true);await page.locator("[data-xc-vc-local-tile]").click();assert.equal(await page.locator(".vc-shell").isVisible(),true);await page.locator(".vc-shell").getByRole("button",{name:"Schließen",exact:true}).click();
  await page.evaluate(()=>window.unmounts.forEach(fn=>fn()));for(const [slug,,tile,root] of games){assert.equal(await page.locator(tile).count(),0);assert.equal(await page.locator(root).count(),0);assert.equal(await page.locator('#native-'+slug).isVisible(),true);}assert.equal(await page.locator("#native-board").isVisible(),true);assert.deepEqual(requests,[]);assert.ok(errors.every(e=>e.includes("fixture mount failure")),JSON.stringify(errors));
 }finally{await browser.close();}
});
