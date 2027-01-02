/* global document, window, ArcadeControlsFixture, VaultFixture */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {existsSync} from "node:fs";
import path from "node:path";
const dependencies=process.env.AD_NODE_MODULES?createRequire(path.join(path.dirname(path.resolve(process.env.AD_NODE_MODULES)),"package.json")):createRequire(import.meta.url);
const {build}=dependencies("esbuild"),{chromium}=dependencies("playwright");
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const fixtureUrl="https://play.autodarts.com/fixture";
async function withPage(contents,globalName,body,fn){
 const bundle=await build({stdin:{contents,resolveDir:process.cwd(),sourcefile:globalName+".js"},bundle:true,write:false,format:"iife",globalName,platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];page.on("pageerror",error=>errors.push(String(error)));
  await page.route("**/*",route=>route.request().url()===fixtureUrl?route.fulfill({contentType:"text/html",body}):route.abort());
  await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});
  await fn(page);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
test("actual keyboard controls respect focus and modal, Q requires confirmation, H restores focus, removes handler", {timeout:30000}, async()=>{
 await withPage('export {installArcadeKeys} from "./src/shared/party-games/arcade-keys.js"',"ArcadeControlsFixture",
 '<html><body><main id="root"><div id="header"></div><button id="pause">Pause</button><button id="resume" hidden>Fortsetzen</button><button id="correct">Korrektur</button><button id="quit">Beenden</button><input id="number"></main><button id="foreign">Native</button></body></html>',async page=>{
 await page.evaluate(()=>{const root=document.querySelector("#root");window.calls=[];window.active=true;
  const $=key=>root.querySelector("#"+key);for(const id of ["pause","resume","correct","quit"])$(id).onclick=()=>{window.calls.push(id);if(id==="pause"||id==="resume"){$("pause").hidden=id==="pause";$("resume").hidden=id==="resume";}};window.keys=ArcadeControlsFixture.installArcadeKeys({documentRef:document,root,actions:{pause:()=>$("pause"),resume:()=>$("resume"),correct:()=>$("correct"),quit:()=>$("quit")},isActive:()=>window.active,helpHost:$("header")});});
 const root=page.locator("#root"),read=()=>page.evaluate(()=>window.calls);
 await page.locator("#number").focus();await page.keyboard.press("p");assert.deepEqual(await read(),[]);
 await page.locator("#foreign").focus();await page.keyboard.press("c");assert.deepEqual(await read(),[]);
 await root.locator("#pause").focus();await page.keyboard.press("p");assert.deepEqual(await read(),["pause"]);
 await page.keyboard.press("p");assert.deepEqual(await read(),["pause","resume"]);
 await root.locator("#correct").focus();await page.keyboard.press("h");const info=root.getByRole("dialog",{name:"Arcade-Tastenhilfe"});await info.waitFor();
 await page.keyboard.press("c");assert.deepEqual(await read(),["pause","resume"]);
 await page.keyboard.press("h");assert.equal(await info.isVisible(),false);assert.equal(await page.evaluate(()=>document.activeElement.id),"correct");
 await page.keyboard.press("h");await info.waitFor();
 await page.keyboard.press("Escape");assert.equal(await info.isVisible(),false);assert.equal(await page.evaluate(()=>document.activeElement.id),"correct");
 await page.keyboard.press("q");const quit=root.getByRole("dialog",{name:"Partie verlassen bestätigen"});await quit.waitFor();assert.deepEqual(await read(),["pause","resume"]);await page.keyboard.press("h");assert.equal(await quit.isVisible(),true);
 await quit.getByRole("button",{name:"Weiterspielen"}).click();await page.keyboard.press("q");await quit.getByRole("button",{name:"Partie verlassen"}).click();assert.deepEqual(await read(),["pause","resume","quit"]);
 await root.locator("#correct").focus();await page.keyboard.press("c");assert.deepEqual(await read(),["pause","resume","quit","correct"]);
 await page.evaluate(()=>window.keys.dispose());await page.keyboard.press("c");assert.deepEqual(await read(),["pause","resume","quit","correct"]);assert.equal(await root.getByRole("button",{name:"Arcade-Tastenhilfe öffnen"}).count(),0);
 });
});
test("Vault actual local simulation can pause and resume without new darts; no navigation/quit without confirmation", {timeout:30000},async()=>{
 await withPage('export {mountVaultCrackerDemo} from "./src/features/vault-cracker/index.js"',"VaultFixture",'<html><body><div id="game"></div></body></html>',async page=>{
 await page.evaluate(()=>{window.vault=VaultFixture.mountVaultCrackerDemo(document.querySelector("#game"),{windowRef:window,now:()=>Number(window.testNow??0),reviewCodes:()=>[21,22,23,24,25]});});const root=page.locator("#game"),field=k=>root.locator('[data-vc="'+k+'"]');
 await field("start").click();await field("pause").focus();await page.keyboard.press("p");assert.equal(await page.evaluate(()=>window.vault.getState().status),"paused");assert.equal(await field("pause").textContent(),"Fortsetzen");
 await page.evaluate(()=>{window.testNow=5000});await page.keyboard.press("p");assert.equal(await page.evaluate(()=>window.vault.getState().status),"playing");await field("quit").focus();
 await page.keyboard.press("q");const modal=root.getByRole("dialog",{name:"Partie verlassen bestätigen"});await modal.waitFor();assert.equal(await page.evaluate(()=>window.vault.getState().status),"playing");await modal.getByRole("button",{name:"Partie verlassen"}).click();assert.equal(await page.evaluate(()=>window.vault.getState().status),"quit");await page.evaluate(()=>window.vault.dispose());
 });
});