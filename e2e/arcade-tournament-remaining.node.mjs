/* global document, window, TournamentEndFixture, process */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {existsSync,mkdirSync} from "node:fs";
import path from "node:path";
const url="https://play.autodarts.com/fixture",base="https://experiences.autodarts.com/public/";
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
test("Arcade-Abend actual Vault Battle and Mini Golf terminal ties share the top rank",{timeout:100000},async()=>{
 const bundle=await build({stdin:{contents:'export {mountVaultCracker} from "./src/features/vault-cracker/index.js"; export {mountMiniGolf} from "./src/features/mini-golf/index.js"; export {createDomGuards} from "./src/core/dom-guards.js";',resolveDir:process.cwd()},bundle:true,format:"iife",globalName:"TournamentEndFixture",platform:"browser",write:false});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:"reduce"});
 const dir=path.resolve("test-results/arcade-tournament");mkdirSync(dir,{recursive:true});const errors=[],unexpected=[];page.on("pageerror",error=>errors.push(error.message));
 const panel=page.locator("[data-xc-arcade-tournament]"),tile=page.locator("[data-xc-arcade-tournament-tile]"),vc=page.locator(".vc-shell"),mg=page.locator(".mg-shell");
 const back=root=>root.getByRole("button",{name:"Zum Turnierstand",exact:true});
 try{
  await page.route("**/*",route=>{const u=route.request().url();if(u===url)return route.fulfill({contentType:"text/html",body:`<html><body><main><button><img alt="Vault Cracker" src="${base}vault-cracker/fixture/media/cover.jpg"></button><button><img alt="Mini Golf" src="${base}mini-golf/fixture/media/cover.jpg"></button></main></body></html>`});if(u.startsWith(base))return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="220" height="124"/>'});unexpected.push(u);return route.abort();});
  await page.goto(url);await page.clock.install();await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{const api=TournamentEndFixture,ctx={documentRef:document,windowRef:window,domGuards:api.createDomGuards({documentRef:document}),config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("No physical board requests");}};window.unmounts=[api.mountVaultCracker(ctx),api.mountMiniGolf(ctx)];});
  await tile.click();await panel.getByLabel("Turnier-Spielmodus").selectOption("demo");await panel.getByRole("button",{name:"Arcade-Abend starten",exact:true}).click();await panel.getByRole("button",{name:"Weiter: Vault Cracker",exact:true}).click();
  assert.equal(await vc.locator("[data-vc=mode]").inputValue(),"battle");assert.equal(await vc.locator(".xc-party-player-name").first().isDisabled(),true);await vc.getByRole("button",{name:"Musik an",exact:true}).click();await vc.locator("[data-vc=start]").click();
  // Virtual monotonic time only; the actual mounted game still decides timeout,
  // waits for a confirmed takeout, and reports its own winner group.
  for(let turn=0;turn<2;turn++){await page.clock.fastForward(310000);const takeout=vc.locator("[data-vc=takeout]");if(await back(vc).isVisible())break;assert.equal(await takeout.isVisible(),true);assert.equal(await takeout.isDisabled(),false,await vc.locator("[data-vc=message]").textContent());await takeout.click();}
  await back(vc).waitFor({timeout:5000});await back(vc).click();assert.match(await panel.textContent(),/1 von 2 Spielen abgeschlossen/);assert.deepEqual(await panel.locator(".xc-at-row strong").allTextContents(),["0,5 Rangpunkte","0,5 Rangpunkte"]);
  await panel.getByRole("button",{name:"Weiter: Mini Golf",exact:true}).click();assert.equal(await mg.locator(".xc-party-player-name").first().isDisabled(),true);assert.equal(await mg.locator("[data-mg=board-start]").isVisible(),false);await mg.locator("[data-mg=length]").selectOption("5");await mg.locator("[data-mg=advanced]>summary").click();await mg.locator("[data-mg=music-lobby]").selectOption("off");await mg.locator("[data-mg=sound-lobby]").selectOption("off");await mg.locator("[data-mg=start]").click();await mg.locator("[data-mg=bed]").selectOption("miss");
  // 90 genuine UI MISS darts. No reducer injection; every takeout uses the same
  // exposed simulation control an ordinary player would use.
  const counts=await page.evaluate(()=>{let darts=0,takeouts=0;const fire=document.querySelector("[data-mg=fire]"),clear=document.querySelector("[data-mg=takeout]");for(let i=0;i<120;i++){if(!fire.disabled){fire.click();darts++;}else if(!clear.disabled){clear.click();takeouts++;}else break;}return{darts,takeouts};});assert.equal(counts.darts,90);assert.equal(counts.takeouts,30);
  await page.clock.runFor(16000);await back(mg).waitFor({timeout:15000});await back(mg).click();assert.match(await panel.textContent(),/2 von 2 Spielen abgeschlossen/);assert.deepEqual(await panel.locator(".xc-at-row strong").allTextContents(),["1 Rangpunkt","1 Rangpunkt"]);assert.equal(await panel.locator(".xc-at-row span").allTextContents().then(values=>values.every(value=>value.startsWith("1."))),true);
  await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen();});await page.waitForFunction(()=>!document.fullscreenElement);for(const [width,height]of [[1920,1080],[1024,600]]){await page.setViewportSize({width,height});await page.screenshot({path:path.join(dir,`04-shared-first-place-${width}x${height}.png`)});}
  await page.evaluate(()=>window.unmounts.forEach(fn=>fn()));assert.equal(await tile.count(),0);assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
 }finally{await browser.close();}
});
