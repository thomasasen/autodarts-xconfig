/* global document, window, ConfigUX, process, localStorage */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import path from "node:path";
const games=[
  ["cannon-clash","Cannon Clash","[data-xc-cc-demo-tile]",".xc-cannon-clash-root"],
  ["vault-cracker","Vault Cracker","[data-xc-vc-local-tile]",".vc-shell"],
  ["retro-combat","Retro Combat","[data-xc-rc-local-tile]",".rc-shell"],
  ["mini-golf","Mini Golf","[data-xc-mg-local-tile]",".mg-shell"]
];
const site="https://play.autodarts.com/fixture",base="https://experiences.autodarts.com/public/";
const launch=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const dir=path.resolve(process.env.ARCADE_CONFIG_RESULTS_DIR||"test-results/arcade-configuration-ux");
async function inViewport(locator,w,h,label,{minHeight=0,minWidth=0}={}){
  const box=await locator.boundingBox();
  assert.ok(box&&box.width>=minWidth&&box.height>=minHeight&&box.x>=-1&&box.y>=-1&&box.x+box.width<=w+1&&box.y+box.height<=h+1,label+" "+JSON.stringify(box));
  const hittable=await locator.evaluate(node=>{const r=node.getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return node.contains(at);});
  assert.equal(hittable,true,label+" is covered/clipped");
  return box;
}
test("four production arcade lobbies: visible common entry, valid saved Board address, touch and all-bot guard",{timeout:100000},async()=>{
  mkdirSync(dir,{recursive:true});const metrics=[];
  const bundle=await build({stdin:{contents:`export {mountCannonClash} from "./src/features/cannon-clash/index.js"; export {mountVaultCracker} from "./src/features/vault-cracker/index.js"; export {mountRetroCombat} from "./src/features/retro-combat/index.js"; export {mountMiniGolf} from "./src/features/mini-golf/index.js"; export {createDomGuards} from "./src/core/dom-guards.js";`,resolveDir:process.cwd()},bundle:true,format:"iife",globalName:"ConfigUX",platform:"browser",write:false});
  const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(launch?{executablePath:launch}:{})});
  try{for(const [w,h] of [[1920,1080],[1024,600]]){
    const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:w===1024,reducedMotion:"reduce"}); const errors=[],network=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",r=>{const u=r.request().url();if(u===site)return r.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main style="display:grid;grid-template-columns:repeat(4, minmax(0,1fr));gap:10px;padding:12px">${games.map(([key,title])=>`<div><button style="width:100%;aspect-ratio:16/9"><img alt="${title}" src="${base}${key}/fixture/media/cover.jpg" style="width:100%;height:100%"></button></div>`).join("")}</main></body></html>`});if(u.startsWith(base))return r.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="220" height="124"/>'});network.push(u);return r.abort();});
    await page.goto(site);
    await page.evaluate(()=>localStorage.setItem("autodarts-xconfig.cannon-clash.board-ip","192.168.1.50"));
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    await page.evaluate(()=>{window.mockBoardRequests=[];const ctx={documentRef:document,windowRef:window,domGuards:ConfigUX.createDomGuards({documentRef:document}),config:{getFeatureConfig:()=>({enabled:true})},gmRequest(o){window.mockBoardRequests.push(o);return{abort(){}};}};window.unmounts=[ConfigUX.mountCannonClash(ctx),ConfigUX.mountVaultCracker(ctx),ConfigUX.mountRetroCombat(ctx),ConfigUX.mountMiniGolf(ctx)];});
    for(const [key,,tile,root] of games){
      const button=page.locator(tile),shell=page.locator(root);await button.waitFor({state:"visible"});
      const t0=Date.now();if(w===1024)await button.tap();else await button.press("Enter");await shell.waitFor({state:"visible"});
      const names=shell.locator(".xc-party-player-name"),kinds=shell.locator(".xc-party-player-kind");assert.equal(await names.count(),2,key+" default roster");assert.equal(await kinds.count(),2);await inViewport(names.first(),w,h,key+" first name",{minHeight:44});await inViewport(kinds.first(),w,h,key+" first kind",{minHeight:44});await inViewport(names.last(),w,h,key+" second name",{minHeight:44});await inViewport(kinds.last(),w,h,key+" second kind",{minHeight:44});
      const board=shell.locator('[data-xc-arcade-start="board"]'),sim=shell.locator('[data-xc-arcade-start="simulation"]');assert.match(await board.innerText(),/Am Dartboard starten/i);assert.match(await sim.innerText(),/Ohne Board ausprobieren/i);
      await inViewport(board,w,h,key+" Board start",{minHeight:44,minWidth:100});await inViewport(sim,w,h,key+" simulation start",{minHeight:44,minWidth:100});assert.equal(await board.isEnabled(),true);await inViewport(shell.locator("[data-arcade-practice]"),w,h,key+" practice",{minHeight:44,minWidth:100});
      metrics.push({game:key,viewport:`${w}x${h}`,automatedTileToVisibleMs:Date.now()-t0});
      await page.screenshot({path:path.join(dir,`${key}-${w}x${h}-default.png`)});
      await names.first().fill("Thomas");
      const levelInfo=shell.locator(".xc-party-player-info").first();
      for(let level=1;level<=11;level++){
        await kinds.first().selectOption(String(level));assert.equal(await kinds.first().inputValue(),String(level));
        assert.match(await levelInfo.innerText(),new RegExp(`Level ${level}.*${(level+1)*10}\\+ PPR.*T20`));
        const infoBox=await levelInfo.boundingBox();assert.ok(infoBox&&infoBox.x>=-1&&infoBox.y>=-1&&infoBox.x+infoBox.width<=w+1&&infoBox.y+infoBox.height<=h+1);
        assert.equal(await names.first().inputValue(),"Thomas");
      }
      await inViewport(sim,w,h,key+" start after Level 11",{minHeight:44,minWidth:100});
      await kinds.first().selectOption("5");assert.equal(await shell.locator(".xc-party-player-speed").first().isVisible(),true);
      await kinds.last().selectOption("5");assert.equal(await board.isDisabled(),true,key+" all-bot physical start disabled");assert.equal(await sim.isEnabled(),true,key+" simulation remains available");assert.match(await shell.innerText(),/mindestens ein(?:en)? Mensch|nur Bots|Bot.*Board/i);
      const baseline=await page.evaluate(()=>window.mockBoardRequests.length);await board.evaluate(el=>el.click());assert.equal(await page.evaluate(()=>window.mockBoardRequests.length),baseline);await page.screenshot({path:path.join(dir,`${key}-${w}x${h}-all-bot.png`)});
      await kinds.first().selectOption("human");assert.equal(await names.first().inputValue(),"Thomas");assert.equal(await board.isEnabled(),true);await inViewport(shell.locator("[data-arcade-practice]"),w,h,key+" practice",{minHeight:44,minWidth:100});
      // Close the actual local overlay, without entering/altering an external Board session.
      const close=key==="cannon-clash"?shell.getByRole("button",{name:/^(Main menu|Hauptmenü|Zum Menü|Schließen)$/i}).last():shell.getByRole("button",{name:"Schließen",exact:true});await close.click();await shell.waitFor({state:"hidden"});assert.equal(await button.isVisible(),true);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(network,[]);assert.equal(await page.evaluate(()=>window.mockBoardRequests.length),0);
    await page.evaluate(()=>window.unmounts.forEach(fn=>fn()));await page.close();
  }}finally{await browser.close();}
  writeFileSync(path.join(dir,"automated-entry-metrics.json"),JSON.stringify(metrics,null,2)+"\n");
});
