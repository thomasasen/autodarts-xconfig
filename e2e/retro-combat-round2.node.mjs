/* global window, document, RetroRound2, innerWidth, innerHeight, process */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {existsSync,mkdirSync} from "node:fs";
import path from "node:path";

const fixture="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/retro-combat/fixture/media/cover.jpg";
const field=key=>'[data-rc="'+key+'"]';
const destination=process.env.AD_RC_SCREENSHOTS;
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);

test("Round 2 production Retro: explicit Fair-Hard pressure, accepted darts/cap, trait and reachable endscreen at 1024", {timeout:120000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroRound2",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 if(destination)mkdirSync(destination,{recursive:true});
 const context=await browser.newContext({viewport:{width:1024,height:600},reducedMotion:"reduce"});
 const page=await context.newPage(),errors=[],unexpected=[];
 page.on("pageerror",error=>errors.push(error.message));
 await page.route("**/*",route=>{
  const u=route.request().url();
  if(u===fixture)return route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"><main><button><img src="'+cover+'" alt="Retro Combat"></button></main></body></html>'});
  if(u===cover)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
  unexpected.push(u);return route.abort();
 });
 const shell=page.locator(".rc-shell"),el=key=>shell.locator(field(key));
 const screenshot=async name=>{if(destination)await page.screenshot({path:path.join(destination,"retro-round2-"+name+".png")});};
 const getTargets=async key=>(await el(key).locator(".rc-number").allTextContents()).map(Number);
 const fire=async segment=>{if(segment==="MISS"){await shell.locator('[data-segment="MISS"]').click();return;}await el("segment").fill(segment);await el("fire").click();};
 const clear=async()=>await el("takeout").click();
 const waitIdle=async()=>page.waitForFunction(()=>document.querySelector("[data-rc=backlog]")?.hidden&&document.querySelector("[data-rc=impact]")?.hidden);
 const visibleBounds=async()=>page.evaluate(()=>{
  const root=document.querySelector(".rc-shell"),footer=document.querySelector(".rc-footer"),action=document.querySelector("[data-rc=action-detail]");
  const a=action.getBoundingClientRect(),f=footer.getBoundingClientRect();
  return root.scrollWidth<=root.clientWidth+1&&a.left>=f.left-1&&a.right<=f.right+1&&a.bottom<=innerHeight+1&&action.scrollWidth<=action.clientWidth+1;
 });
 try{
   await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});
   await page.evaluate(()=>{window.requests=[];window.unmount=RetroRound2.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(request){window.requests.push(request);return{abort(){}};}});});
   await page.locator("[data-xc-rc-local-tile]").click();
   assert.equal(await el("pace").isDisabled(),true);assert.equal(await el("pace").isChecked(),false);
   const music=shell.getByRole("button",{name:"Musik an",exact:true});if(await music.count())await music.click();
   assert.equal(await shell.getByRole("button",{name:"Musik aus",exact:true}).isVisible(),true);
   await el("advanced").locator("summary").click();await el("round-mode").selectOption("exchange");assert.equal(await el("pace").isDisabled(),true);
   await el("difficulty").selectOption("hard");assert.equal(await el("pace").isEnabled(),true);
   await el("pace").check();await el("traits").check();await el("balance-mode").selectOption("tactical");
   await shell.getByRole("combobox",{name:"Fighter Spieler 1"}).selectOption("quake");
   await shell.getByRole("combobox",{name:"Fighter Spieler 2"}).selectOption("quake");
   await el("pace").scrollIntoViewIfNeeded();assert.match(await el("mode-note").textContent(),/ab Paar 7/);
   await screenshot("lobby-1024");
   // Re-select Classic, proving neither optional setting survives switching.
   await el("round-mode").selectOption("classic");assert.equal(await el("pace").isChecked(),false);assert.equal(await el("traits").isChecked(),false);
   await el("round-mode").selectOption("exchange");await el("pace").check();await el("traits").check();
   await el("start").click();
   await page.waitForFunction(()=>document.querySelector("[data-rc=fighter-0]")?.naturalWidth>0);
   assert.match(await el("action-detail").textContent(),/Kampfdruck ab Paar 7/);
   // Both fighters get identical actual S targets in pair one, reducing them
   // below full health without injecting state. Each visit uses three darts.
   for(let visit=0;visit<12;visit++){
     if(visit<2){const [n]=await getTargets("attack");await fire("S"+n);}else await fire("MISS");
     await fire("MISS");await fire("MISS");await clear();
   }
   assert.match(await el("action-detail").textContent(),/KAMPFDRUCK \+7 HP je Angriff/);
   await waitIdle();assert.equal(await el("pace-hud").isVisible(),true);assert.equal(await el("pace-hud").textContent(),"DRUCK +7");await screenshot("pressure-1024");assert.ok(await visibleBounds());
   const [first,second,third]=await getTargets("attack");
   await fire("D"+first);
   await page.waitForFunction(()=>document.querySelector("[data-rc=impact-detail]")?.textContent.includes("Erdbeben")&&document.querySelector("[data-rc=impact-detail]")?.textContent.includes("Kampfdruck"));
   await screenshot("trait-1024");assert.ok(await visibleBounds());
   await fire("T"+second);await fire("T"+third);
   assert.match(await el("perfect").textContent(),/3\/3/);
   await clear();
   for(let i=0;i<3;i++)await fire("MISS");await clear();
   for(let i=0;i<3;i++)await fire("MISS");await clear();
   const [n]=await getTargets("attack");await fire("T"+n);
   // The next actual response wins definitively; any restdart is merely cosmetic.
   if(await el("takeout").isEnabled())await clear();
   await el("match-result").waitFor({state:"visible",timeout:60000});
   assert.equal(await el("sim").isVisible(),false);
   await screenshot("result-1024");
   const summary=shell.locator("[data-xc-arcade-highlights] summary");
   const fullyReachable=async locator=>locator.evaluate(element=>{const b=element.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return b.width>0&&b.height>0&&b.top>=0&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth+1&&element.contains(hit);});
   assert.equal(await summary.isVisible(),true,"confirmed Perfect Combo must expose highlight");
   assert.ok(await fullyReachable(summary),"closed highlight summary must not be clipped");
   assert.ok(await fullyReachable(el("replay")),"Rematch must remain directly reachable");
   await summary.click();
   const details=shell.locator("[data-xc-arcade-highlights]");
   assert.equal(await details.evaluate(node=>node.open),true);
   assert.ok(await details.locator("ul li").count()>0);assert.match(await details.locator("ul").textContent(),/Perfect Combo/i);
   assert.ok(await fullyReachable(summary));assert.ok(await fullyReachable(el("replay")));
   if(destination){
    const high=path.join(path.dirname(destination),"arcade-highlights");mkdirSync(high,{recursive:true});
    await page.screenshot({path:path.join(high,"retro-highlight-1024.png")});
   }
   await el("replay").click();
   await page.waitForFunction(()=>document.querySelector("[data-rc=match-result]")?.hidden);
   assert.equal(await details.count(),0,"new round must not keep old highlights");
   assert.deepEqual(await page.evaluate(()=>window.requests),[]);assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});