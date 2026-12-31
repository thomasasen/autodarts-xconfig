/* global window, document, RetroBots, process */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {existsSync} from "node:fs";
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
test("R4 actual production Retro entry schedules calibrated bots in simulation without board access or human injection",{timeout:45000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroBots",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 const context=await browser.newContext({viewport:{width:1024,height:600},reducedMotion:"reduce"});
 const page=await context.newPage(),errors=[],unexpected=[];const fixture="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/retro-combat/fixture/media/cover.jpg";
 page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>{const u=route.request().url();if(u===fixture)return route.fulfill({contentType:"text/html",body:'<html><body><main><button><img src="'+cover+'" alt="Retro Combat"></button></main></body></html>'});if(u===cover)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});unexpected.push(u);return route.abort();});
 try{
  await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{window.requests=[];let n=0x9ed3c1;Math.random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};window.unmount=RetroBots.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(request){window.requests.push(request);return{abort(){}};}});});
  await page.locator("[data-xc-rc-local-tile]").click();const shell=page.locator(".rc-shell"),el=k=>shell.locator('[data-rc="'+k+'"]');const music=shell.getByRole("button",{name:"Musik an",exact:true});if(await music.count())await music.click();
  for(const i of [1,2]){await shell.getByRole("combobox",{name:"Teilnehmertyp Spieler "+i}).selectOption("11");await shell.getByRole("combobox",{name:"Bot-Tempo Spieler "+i}).selectOption("fast");await shell.getByRole("textbox",{name:"Name Spieler "+i}).fill("Bot "+i);}
  await el("advanced").locator("summary").click();await el("round-mode").selectOption("exchange");await el("balance-mode").selectOption("tactical");await el("traits").check();assert.equal(await el("board-start").isDisabled(),true);
  await el("start").click();await page.waitForFunction(()=>!document.querySelector("[data-rc=game]")?.hidden);assert.equal(await el("fire").isDisabled(),true);
  // Advance real production timers rather than injecting score events.
  await page.waitForFunction(()=>[...document.querySelectorAll("[data-rc=darts] span")].some(n=>/^(?:[SDT](?:[1-9]|1\d|20|25)|MISS)$/.test(n.textContent)),{},{timeout:12000});
  await page.waitForFunction(()=>Number(document.querySelector("[data-rc=health-0]")?.textContent)<100||Number(document.querySelector("[data-rc=health-1]")?.textContent)<100,{},{timeout:18000});
  assert.deepEqual(await page.evaluate(()=>window.requests),[]);assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);assert.equal(await el("fire").isDisabled(),true);
  await el("quit").click();assert.equal(await el("lobby").isVisible(),true);
 }finally{await context.close();await browser.close();}
});
