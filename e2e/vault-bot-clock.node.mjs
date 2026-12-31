/* global document, window, VaultClockFixture */
import test from "node:test";
import assert from "node:assert/strict";
import process from "node:process";
import {build} from "esbuild";
import {chromium} from "playwright";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import {join,resolve} from "node:path";
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
test("Vault mounted local simulation: public sequence strategy, mixed fallback and equal virtual time in both speeds",{timeout:30000},async()=>{
 const bundle=await build({stdin:{contents:'export {mountVaultCrackerDemo} from "./src/features/vault-cracker/index.js"; export {chooseVaultCrackerBotTargetForState} from "./src/shared/party-games/vault-cracker-bot.js";',resolveDir:process.cwd()},bundle:true,write:false,format:"iife",globalName:"VaultClockFixture",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});const dir=resolve("test-results/vault-bot-clock-r5");mkdirSync(dir,{recursive:true});
 try{
  const evidence=[];
  async function run(mode,speed){const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"reduce"});page.setDefaultTimeout(5000);const errors=[];page.on("pageerror",e=>errors.push(e.message));
   try{
    await page.route("**/*",route=>route.abort());await page.setContent('<html><body style="margin:0"><div id="root"></div></body></html>');await page.addScriptTag({content:bundle.outputFiles[0].text});
    await page.evaluate(speed=>{let clock=0,serial=0,seed=77,tick=()=>{};const jobs=new Map();const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
      window.vault=VaultClockFixture.mountVaultCrackerDemo(document.querySelector("#root"),{windowRef:window,now:()=>clock,reviewCodes:()=>[21,22,24,25,26],random,initialPlayers:[{id:"a",name:"Mensch",kind:"human"},{id:"b",name:"Bot",kind:"bot",botLevel:11,speed}],schedule(fn,delay){jobs.set(++serial,{fn,at:clock+delay});return serial;},unschedule(id){jobs.delete(id);},tickSchedule(fn){tick=fn;return 0;},tickUnschedule(){}});
      window.advance=ms=>{clock+=ms;tick();};window.finishBot=()=>{let count=0;const scores=[];while(window.vault.getState().activePlayerId==="b"&&jobs.size&&count++<2000){const[id,job]=[...jobs].sort((a,b)=>a[1].at-b[1].at)[0];jobs.delete(id);clock=Math.max(clock,job.at);tick();const before=window.vault.getState();job.fn();const after=window.vault.getState();if(after.activePlayerId==="b"&&after.visit.id===before.visit.id&&after.visit.darts.length>before.visit.darts.length)scores.push(after.visit.darts.at(-1).score);}return {clock,count,scores,state:window.vault.getState()};};
    },speed);
    const field=k=>page.locator(`[data-vc="${k}"]`);if(mode==="battle")await page.locator('[data-mode="battle"]').click();
    assert.match(await field("mode-info").textContent(),/8 s pro Wurf, 6 s fürs Abziehen/);
    for(const choice of await page.locator("[data-mode] small").all()){assert.match(await choice.textContent(),/5 Min. Wertungszeit/);const box=await choice.boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=1025&&box.y+box.height<=601);}
if(mode==="collab"&&speed==="fast")await page.screenshot({path:join(dir,"lobby-1024.png")});
    await field("start").click();await page.evaluate(()=>window.advance(1750));await field("score").fill("0");await field("fire").click();await field("takeout").click();
    assert.equal(await page.evaluate(()=>window.vault.getState().activePlayerId),"b");const before=await page.evaluate(()=>{const s=window.vault.getState();return {human:s.vaults.a?.elapsedMs??s.vaults.shared.elapsedMs,bot:s.vaults.b?.elapsedMs??s.vaults.shared.elapsedMs,aim:VaultClockFixture.chooseVaultCrackerBotTargetForState(s)};});
    assert.equal(before.human,1750);assert.equal(before.aim,mode==="battle"?"T7":"S3");assert.match(await field("turn-banner-detail").textContent(),/8 s\/Wurf \+ 6 s Abziehen/);const visible=await field("turn-banner-detail").boundingBox();assert.ok(visible&&visible.x>=0&&visible.y>=0&&visible.x+visible.width<=1025&&visible.y+visible.height<=601,JSON.stringify(visible));
    if(speed==="fast")await page.screenshot({path:join(dir,`${mode}-bot-1024.png`)});
    const end=await page.evaluate(()=>window.finishBot());assert.equal(end.state.activePlayerId,"a");const v=mode==="collab"?end.state.vaults.shared:end.state.vaults.b;const scored=v.elapsedMs-before.bot;assert.ok([14000,22000,30000].includes(scored));if(mode==="battle")assert.equal(end.state.vaults.a.elapsedMs,1750);
    await page.evaluate(()=>window.advance(250));const after=await page.evaluate(()=>{const s=window.vault.getState();return s.mode==="collab"?s.vaults.shared.elapsedMs:s.vaults.a.elapsedMs;});assert.equal(after,mode==="collab"?v.elapsedMs+250:2000);
    assert.deepEqual(errors,[]);await page.evaluate(()=>window.vault.dispose());const result={mode,speed,wall:end.clock,aim:before.aim,scores:end.scores,scored,codes:v.codeIndex,elapsed:v.elapsedMs,after};evidence.push(result);return result;
   }finally{await page.close();}}
  for(const mode of ["collab","battle"]){const fast=await run(mode,"fast"),real=await run(mode,"realistic");assert.ok(real.wall>fast.wall);for(const field of ["scored","codes","elapsed","after"])assert.equal(fast[field],real[field],field);assert.deepEqual(fast.scores,real.scores);assert.equal(fast.aim,real.aim);}
  writeFileSync(join(dir,"evidence.json"),JSON.stringify(evidence,null,2));
 }finally{await browser.close();}
});
