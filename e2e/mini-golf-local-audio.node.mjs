/* global document, window, MiniGolf */
import test from "node:test";
import assert from "node:assert/strict";
import process from "node:process";
import {Buffer} from "node:buffer";
import {URL} from "node:url";
import {readFile} from "node:fs/promises";
import {build} from "esbuild";
import {chromium} from "playwright";
import {userscriptScopedPlugins} from "../scripts/userscript-build-config.mjs";
const site="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/mini-golf/fixture/media/cover.jpg",art=await readFile(new URL("../docs/party-games/media/mini-golf-art-v1.json",import.meta.url),"utf8");
test("public real Mini Golf has original Foley only, rejects invalid local media, no audio GM resource",{timeout:30000},async()=>{
 const bundle=await build({entryPoints:["src/features/mini-golf/index.js"],bundle:true,format:"iife",platform:"browser",write:false,globalName:"MiniGolf",plugins:userscriptScopedPlugins()});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]});try{
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"}),errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",r=>r.request().url()===site?r.fulfill({contentType:"text/html",body:'<main><button><img src="'+cover+'" alt="Mini Golf"></button></main>'}):r.request().url()===cover?r.fulfill({contentType:"image/svg+xml",body:"<svg/>"}):(requests.push(r.request().url()),r.abort()));await page.goto(site);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(art=>{window.resourceNames=[];MiniGolf.mountMiniGolf({documentRef:document,windowRef:window,getResourceText:name=>{window.resourceNames.push(name);return name==="mini-golf-art-v1"?art:null;},config:{getFeatureConfig:()=>({enabled:true})}});},art);
 await page.locator("[data-xc-mg-local-tile]").click();await page.locator('[data-mg="advanced"]>summary').click();const el=k=>page.locator('[data-mg="'+k+'"]');await page.locator(".mg-local-audio summary").click();assert.match(await el("local-audio-status").textContent(),/Originaleffekte, keine Musik/);
 await el("local-audio-file").setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from("{}")});await page.waitForFunction(()=>document.querySelector('[data-mg="local-audio-status"]')?.textContent.includes("nicht gültig"));
 assert.equal(await el("start").isEnabled(),true);await el("start").click();await page.waitForFunction(()=>document.querySelector('[data-mg="music"]')?.textContent==="Musik: offline");assert.equal(await el("music").isDisabled(),true);assert.match(await el("sound").textContent(),/Ton: AN/);await el("quit").click();
 if(process.env.MINI_GOLF_PRIVATE_AUDIO_PACK){await el("local-audio-file").setInputFiles(process.env.MINI_GOLF_PRIVATE_AUDIO_PACK);await page.waitForFunction(()=>document.querySelector('[data-mg="local-audio-status"]')?.textContent.includes("Lokales Audiopaket geprüft"));await el("start").click();await page.waitForFunction(()=>document.querySelector('[data-mg="music-track"]')?.options.length===6);assert.equal(await el("music").isEnabled(),true);await el("quit").click();await el("local-audio-clear").click();assert.match(await el("local-audio-status").textContent(),/Standard/);await el("start").click();await page.waitForFunction(()=>document.querySelector('[data-mg="music"]')?.textContent==="Musik: offline");}
 assert.ok((await page.evaluate(()=>window.resourceNames)).every(n=>n==="mini-golf-art-v1"));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.close();
 }finally{await browser.close();}
});
