/* global document, window, VaultFixture, getComputedStyle, process, console, innerWidth, Event */
// Focused offline rendering regression for the local Vault overlay, no real board/account/network.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
const dependencies=process.env.AD_NODE_MODULES?createRequire(path.join(path.dirname(path.resolve(process.env.AD_NODE_MODULES)),"package.json")):createRequire(import.meta.url);
const {build}=dependencies("esbuild"),{chromium}=dependencies("playwright");
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const fixtureUrl="https://play.autodarts.com/fixture",imageUrl="https://experiences.autodarts.com/public/vault-cracker/fixture/media/cover.jpg";
test("Vault local menu, viewport-sized game and host board isolation/restore", {timeout:45_000},async()=>{
 const bundle=await build({entryPoints:[path.resolve("src/features/vault-cracker/index.js")],bundle:true,write:false,format:"iife",globalName:"VaultFixture",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 const dir=path.resolve("test-results/vault-fullscreen");mkdirSync(dir,{recursive:true});
 try {
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const requests=[];
  await page.route("**/*",route=>{const u=route.request().url();if(u===fixtureUrl)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main id="host" style="width:340px"><button id="native-tile" style="width:340px" type="button"><img alt="Vault Cracker" src="${imageUrl}"></button></main><div id="native-board" style="position:fixed;right:0;top:50px;width:180px;height:180px;z-index:2147483647;background:#f00;border-radius:100%" aria-label="Native dartboard"></div></body></html>`});if(u===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180"/></svg>'});requests.push(u);return route.abort();});
  await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(()=>{Math.random=()=>0;window.mockRequests=[];window.unmount=VaultFixture.mountVaultCracker({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(o){window.mockRequests.push(o);return{abort(){}};}});});
  const tile=page.locator('[data-xc-vc-local-tile="true"]'),shell=page.locator(".vc-shell"),board=page.locator("#native-board"),field=k=>shell.locator(`[data-vc="${k}"]`);
  assert.equal(await tile.count(),1);assert.equal(await page.locator("#native-tile").isVisible(),true);assert.equal(await board.isVisible(),true);
  await tile.screenshot({path:path.join(dir,"menu.png")});
  await tile.click();
  const startVisible=async()=>{const p=await field("board-start").boundingBox(),v=page.viewportSize();assert.ok(p&&p.y>=0&&p.y+p.height<=v.height+1&&p.height>=48,JSON.stringify({p,v}));};
  for(const [width,height] of [[1280,720],[1920,1080],[390,844]]){await page.setViewportSize({width,height});await startVisible();await page.screenshot({path:path.join(dir,`lobby-${width}x${height}.png`)});}
  await page.setViewportSize({width:1280,height:720});
  const remove=()=>shell.getByRole("button",{name:/Spieler \d+ entfernen/});
  await remove().last().click();assert.equal(await field("roster-count").textContent(),"Solo");await startVisible();
  await field("add").click();await shell.getByRole("button",{name:/Gegeneinander/}).click();await shell.getByRole("button",{name:/Mittel/}).click();
  assert.match(await field("mode-info").textContent(),/nur im eigenen Zug/);
  const kinds=shell.getByRole("combobox",{name:/Teilnehmerart Spieler/});await kinds.last().selectOption("5");
  assert.equal(await shell.getByRole("textbox",{name:"Name Spieler 2"}).inputValue(),"Bot 5");assert.match(await shell.locator(".vc-bot-info").textContent(),/60\+ Punkte pro 3 Darts/);await startVisible();
  await page.screenshot({path:path.join(dir,"lobby-bot-battle-1280x720.png")});
  for(let i=2;i<8;i++)await field("add").click();assert.equal(await kinds.count(),8);assert.ok(await field("add").isDisabled());await startVisible();await page.screenshot({path:path.join(dir,"lobby-8-players-1280x720.png")});
  for(let i=8;i>2;i--)await remove().last().click();await kinds.last().selectOption("human");await shell.getByRole("button",{name:/Gemeinsam/}).click();await shell.getByRole("button",{name:/Leicht/}).click();
  assert.equal(await field("roster-count").textContent(),"2 Spieler");assert.equal(await shell.getByRole("textbox",{name:"Name Spieler 2"}).inputValue(),"Spieler 2");
  await field("board-ip").fill("192.168.1.50");await field("board-start").click();
  await page.waitForFunction(()=>window.mockRequests.length>0);
  await page.evaluate(()=>{const r=window.mockRequests[0];r.onload({status:200,finalUrl:r.url,responseText:JSON.stringify({connected:true,running:true,event:"Takeout finished",status:"Throw",numThrows:0,throws:[]})});});
  await page.waitForFunction(()=>document.querySelector(".vc-shell")?.dataset.boardStatus==="playing");
  assert.equal(await page.evaluate(()=>document.querySelector(".vc-approved-stage").contains(document.getElementById("vc-v-steel"))),true);
  assert.equal(await page.evaluate(()=>{const ids=[...document.querySelectorAll("svg [id]")].map(e=>e.id);return new Set(ids).size===ids.length;}),true);
  const snapshots=[];
  for(const [width,height] of [[1280,720],[1920,1080],[390,844]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(100);
   const p=await page.evaluate(()=>{const shell=document.querySelector(".vc-shell"),stage=document.querySelector(".vc-approved-stage"),control=document.querySelector(".vc-control-tray"),b=document.querySelector("#native-board");const r=x=>{const a=x.getBoundingClientRect();return{x:a.x,y:a.y,w:a.width,h:a.height,b:a.bottom}};return{shell:r(shell),stage:r(stage),control:r(control),scrollW:shell.scrollWidth,clientW:shell.clientWidth,scrollH:shell.scrollHeight,clientH:shell.clientHeight,boardVisible:!!b.getClientRects().length,topRight:shell.contains(document.elementFromPoint(innerWidth-4,70)),hostDisplay:getComputedStyle(document.querySelector("#host")).display};});
   snapshots.push({width,height,...p});
   await page.screenshot({path:path.join(dir,`game-${width}x${height}.png`)});
  }
  console.log("Vault viewport",JSON.stringify(snapshots));
  for(const p of snapshots){assert.equal(p.shell.x,0);assert.equal(p.shell.y,0);assert.equal(p.shell.w,p.width);assert.equal(p.shell.h,p.height);assert.equal(p.boardVisible,false);assert.equal(p.hostDisplay,"none");assert.ok(p.topRight);assert.ok(p.scrollW<=p.clientW+1);if(p.width>=850){assert.ok(p.stage.w>=p.width-4);assert.ok(p.stage.h>=p.height*.70);assert.ok(p.control.b<=p.height+1);assert.ok(p.scrollH<=p.clientH+1);}}
  await shell.getByRole("button",{name:"Schließen",exact:true}).click();
  assert.equal(await shell.isVisible(),false);assert.equal(await board.isVisible(),true);assert.equal(await page.locator("#native-tile").isVisible(),true);
  await page.setViewportSize({width:1280,height:720});await tile.click();await field("start").click();
  assert.equal(await field("target").textContent(),"21");
  await field("quick").locator('[data-score="20"]').click();assert.equal(await field("need").textContent(),"1");
  await field("takeout").click();assert.equal(await field("target").textContent(),"21");assert.equal(await field("need").textContent(),"21");
  await field("quick").locator('[data-score="60"]').click();assert.equal(await field("need").textContent(),"ZU VIEL");
  assert.ok(await field("fire").isDisabled());assert.ok(await field("quick").locator('[data-score="20"]').isDisabled());assert.ok(await field("takeout").isEnabled());
  await field("scoreform").evaluate(el=>el.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  assert.equal(await field("darts").locator(".vc-dart.is-scored").count(),1);assert.equal(await field("darts").locator(".vc-dart.is-ignored").count(),0);
  const bannerTextFits=await field("turn-banner").evaluate(b=>{const box=b.getBoundingClientRect();return [...b.children].every(c=>{const r=c.getBoundingClientRect();return r.top>=box.top&&r.bottom<=box.bottom;});});assert.ok(bannerTextFits,"persistent bust instruction must not be clipped");
  await page.screenshot({path:path.join(dir,"game-simulation-bust-1280x720.png")});
  await field("takeout").click();assert.equal(await field("need").textContent(),"21");assert.equal(await field("player").textContent(),"Spieler 1");
  await shell.getByRole("button",{name:"Schließen",exact:true}).click();
  await page.evaluate(()=>window.unmount());assert.equal(await shell.count(),0);assert.equal(await board.isVisible(),true);assert.equal(requests.length,0);
  // The actual import UI uses an explicitly supplied read-only fixture; no
  // native account, OAuth, or remote request is needed to validate selection.
  await page.evaluate(()=>{window.history.pushState(null,"","/lobby/11111111-2222-3333-4444-555555555555");const mount=document.createElement("section");mount.id="import-fixture";document.body.append(mount);window.importedIds=[];window.importFixture=VaultFixture.mountVaultCrackerDemo(mount,{production:true,windowRef:window,fetchLobby(id){window.importedIds.push(id);return Promise.resolve({players:[{name:"Alex"},{name:"Sam",cpuPPR:60}]});}});});
  const importFixture=page.locator("#import-fixture");await importFixture.getByRole("button",{name:"Autodarts-Spieler übernehmen"}).click();
  const candidates=importFixture.locator('[data-vc="native-preview"] select');await candidates.nth(0).selectOption("human");await candidates.nth(1).selectOption("5");
  await importFixture.getByRole("button",{name:"Spieler-Auswahl bestätigen"}).click();
  assert.equal(await importFixture.getByRole("textbox",{name:"Name Spieler 1"}).inputValue(),"Alex");assert.equal(await importFixture.getByRole("textbox",{name:"Name Spieler 2"}).inputValue(),"Sam");assert.equal(await importFixture.getByRole("combobox",{name:"Teilnehmerart Spieler 2"}).inputValue(),"5");
  assert.equal(await page.evaluate(()=>window.importedIds.length),1);assert.equal(requests.length,0);await page.evaluate(()=>window.importFixture.dispose());
 }finally{await browser.close();}
});
