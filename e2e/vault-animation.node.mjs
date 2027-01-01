/* global window, document, Element, VaultAnimationFixture */
import process from "node:process";
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, join, relative, dirname } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright";
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const prior="408fe0c";
const compared=new Set(["index.js","stage-art.js","style.js"]);
async function bundle(baseline){return (await build({stdin:{contents:'export {mountVaultCrackerDemo} from "./src/features/vault-cracker/index.js";',resolveDir:process.cwd()},bundle:true,write:false,format:"iife",globalName:"VaultAnimationFixture",platform:"browser",plugins:baseline?[{name:"exact-vault-baseline",setup(build){build.onLoad({filter:/vault-cracker[\\/](index|stage-art|style)\.js$/},args=>{const rel=relative(process.cwd(),args.path).replaceAll("\\","/");if(!compared.has(rel.split("/").at(-1)))return;return{contents:execFileSync("git",["show",`${prior}:${rel}`],{encoding:"utf8"}),loader:"js",resolveDir:dirname(args.path)};});}}]:[]})).outputFiles[0].text;}
test("mounted Vault animation: exact scoring parity, no forced restart reads, reduced motion and pause/quit",{timeout:60000},async()=>{
 const dir=resolve("test-results/arcade-animation-vault");mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});const results=[];
 try{for(const variant of ["before","after","reduced"]){const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:variant==="reduced"?"reduce":"no-preference"});const errors=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>route.abort());await page.setContent('<html><body style="margin:0"><div id="root"></div></body></html>');await page.addScriptTag({content:await bundle(variant==="before")});
  await page.evaluate(()=>{let clock=0;window.vault=VaultAnimationFixture.mountVaultCrackerDemo(document.querySelector("#root"),{windowRef:window,now:()=>clock,reviewCodes:()=>[21,22,24,25,26],random:()=>0,tickSchedule:()=>0,tickUnschedule(){}});window.advance=()=>clock+=100;window.reads=[];const read=Element.prototype.getBoundingClientRect;Element.prototype.getBoundingClientRect=function(){if(this.matches(".vc-vault,.vc-impact-tag,.vc-segments"))window.reads.push(this.getAttribute("class"));return read.call(this);};});
  const field=k=>page.locator(`[data-vc="${k}"]`);await field("start").click();const states=[];const scores=async n=>{await page.evaluate(()=>window.advance());await field("score").fill(String(n));await field("fire").click();states.push(await page.evaluate(()=>window.vault.getState()));};const capture=async name=>{await page.waitForTimeout(100);await page.screenshot({path:join(dir,`${variant}-${name}.png`)});};
  await scores(20);assert.equal(await field("need").textContent(),"1");await capture("hit");await scores(1);assert.equal(await field("target").textContent(),"22");await capture("unlock");await scores(60);assert.equal(await field("need").textContent(),"ZU VIEL");await capture("bust");await field("pause").click();assert.equal(await field("impact").isVisible(),false);assert.equal(await page.locator(".vc-impact-tag").evaluate(el=>el.getAnimations().length),0);await field("pause").click();await field("takeout").click();await scores(0);assert.equal(await field("need").textContent(),"22");await capture("miss");if(variant==="reduced")assert.equal(await page.locator(".vc-impact-tag").evaluate(el=>el.getAnimations().length),0);await field("takeout").click();
  for(const n of [22,24,25])await scores(n);await field("takeout").click();await scores(26);assert.equal(await field("result").isVisible(),true);await page.waitForTimeout(1300);await page.screenshot({path:join(dir,`${variant}-final.png`)});if(variant!=="reduced"){await page.setViewportSize({width:1920,height:1080});await page.screenshot({path:join(dir,`${variant}-final-1920.png`)});}
  const reads=await page.evaluate(()=>window.reads);if(variant!=="before")assert.equal(reads.length,0);else assert.ok(reads.length>=10);
  await field("replay").click();assert.equal(await field("need").textContent(),"21");assert.equal(await field("impact").isVisible(),false);await field("quit").click();assert.equal(await field("lobby").isVisible(),true);await page.evaluate(()=>window.vault.dispose());assert.equal(await page.locator(".vc-vault").count(),0);assert.deepEqual(errors,[]);
  results.push({variant,reads,states});await page.close();}
  assert.deepEqual(results[1].states,results[0].states);assert.deepEqual(results[2].states,results[0].states);writeFileSync(join(dir,"evidence.json"),JSON.stringify(results,null,2));
 }finally{await browser.close();}
});
