/* global document, window, ArcadeCreditsFixture, process */
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import path from "node:path";
const cases=[
 {name:"Cannon Clash",slug:"cannon-clash",key:"cannon",tile:"[data-xc-cc-demo-tile]",root:".xc-cannon-clash-root",mount:"mountCannonClash",start:"Demo starten (simuliert)",titles:["Quirky Platformer","The Battle Begins","High Seas Adventures","The Key to the Kingdom","Move It Out","Tower Defense","Fantasy Forest Battle","Triumphant success","mokasza"]},
 {name:"Vault Cracker",slug:"vault-cracker",key:"vault",tile:"[data-xc-vc-local-tile]",root:".vc-shell",mount:"mountVaultCracker",start:"Simulation starten",titles:["Nighttime Escape","Endless Cyber Runner 2","Desert Heist","Starting Line","Friendly Machines","The Triumph of Technology","Network","Corporate Espionage","High-Tech City","Loop Percussion Music","CorentinGazon"]},
 {name:"Retro Combat",slug:"retro-combat",key:"retro",tile:"[data-xc-rc-local-tile]",root:".rc-shell",mount:"mountRetroCombat",start:"Simulation starten (ohne Board)",titles:["Pixel City Cruising","Street Chaos","Ninja Game Intro"]},
];
const fixture="https://play.autodarts.com/fixture";
test("real local Arcade menus and active simulated games expose accessible source credits without board access",{timeout:45000},async()=>{
 const bundle=await build({stdin:{contents:`export {mountCannonClash} from "./src/features/cannon-clash/index.js"; export {mountVaultCracker} from "./src/features/vault-cracker/index.js"; export {mountRetroCombat} from "./src/features/retro-combat/index.js"; export {createDomGuards} from "./src/core/dom-guards.js";`,resolveDir:process.cwd()},bundle:true,format:"iife",globalName:"ArcadeCreditsFixture",platform:"browser",write:false});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]});const dir=path.resolve(process.env.AD_CREDITS_SCREENSHOTS||"test-results/arcade-audio-credits");mkdirSync(dir,{recursive:true});
 try{
  for(const game of cases){const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"reduce"});const errors=[],unexpected=[];page.on("pageerror",e=>errors.push(e.message));const image=`https://experiences.autodarts.com/public/${game.slug}/fixture/media/cover.jpg`;
   await page.route("**/*",route=>{const url=route.request().url();if(url===fixture)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main id="host"><button><img src="${image}" alt="${game.name}"></button></main></body></html>`});if(url===image)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="220" height="124"/>'});unexpected.push(url);return route.abort();});
   await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(mount=>{const ctx={documentRef:document,windowRef:window,domGuards:ArcadeCreditsFixture.createDomGuards({documentRef:document}),config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("No physical board requests in this test");}};window.unmount=ArcadeCreditsFixture[mount](ctx);},game.mount);
   await page.locator(game.tile).click();const root=page.locator(game.root),button=root.locator(".xc-party-credits-button:visible").first(),dialog=root.locator(`[data-xc-party-credits="${game.key}"]`);assert.equal(await button.isVisible(),true);assert.equal(await dialog.isVisible(),false);
   await button.click();assert.equal(await dialog.isVisible(),true);assert.equal(await dialog.evaluate(el=>el.matches(":modal")),true);assert.ok((await dialog.getAttribute("aria-label")).includes(game.name));for(const title of game.titles)assert.ok((await dialog.textContent()).includes(title),`Missing credit ${title}`);
   assert.equal(await dialog.locator('a[href="https://soundimage.org/"]').count(),1);assert.equal(await dialog.locator('a[href="https://soundimage.org/sample-page/"]').count(),1);for(const a of await dialog.locator("a").all()){assert.equal(await a.getAttribute("target"),"_blank");assert.equal(await a.getAttribute("rel"),"noopener noreferrer");}
   for(const [w,h] of [[1024,600],[1920,1080]]){await page.setViewportSize({width:w,height:h});const b=await dialog.boundingBox();assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=w+1&&b.y+b.height<=h+1);assert.ok(await dialog.evaluate(n=>n.scrollWidth<=n.clientWidth+1));assert.equal(await dialog.getByRole("button",{name:"Schließen",exact:true}).isVisible(),true);await page.screenshot({path:path.join(dir,`${game.key}-credits-${w}x${h}.png`)});}
   await page.keyboard.press("Escape");assert.equal(await dialog.isVisible(),false);assert.equal(await button.evaluate(n=>document.activeElement===n),true);
   // Stay entirely offline: enable no new music and use only the demo path.
   const music=root.getByRole("button",{name:"Musik an",exact:true}).first();if(await music.isVisible())await music.click();
   const start=game.key==="vault"?root.locator("[data-vc=start]"):game.key==="retro"?root.locator("[data-rc=start]"):root.getByRole("button",{name:game.start,exact:true});await start.click();const active=root.locator(".xc-party-credits-button:visible").first();assert.equal(await active.isVisible(),true);await active.click();assert.equal(await dialog.isVisible(),true);assert.ok((await dialog.textContent()).includes(game.titles[0]));await dialog.getByRole("button",{name:"Schließen",exact:true}).click();assert.equal(await dialog.isVisible(),false);await active.click();await page.evaluate(()=>window.unmount());assert.equal(await page.locator("dialog[open]").count(),0);assert.equal(await page.locator("#host").isVisible(),true);assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);await page.close();
  }
 }finally{await browser.close();}
});