/* global document, window, MiniGolf, getComputedStyle */
import test from "node:test";
import process from "node:process";
import {URL} from "node:url";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {readFile} from "node:fs/promises";
import {userscriptScopedPlugins} from "../scripts/userscript-build-config.mjs";
import {createGolfCourses} from "../src/domain/mini-golf-courses.js";
import {recommendGolfShot,simulateGolfShot} from "../src/domain/mini-golf-physics.js";
import {targetDisplay} from "../src/features/mini-golf/view.js";
const site="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/mini-golf/fixture/media/cover.jpg",art=await readFile(new URL("../docs/party-games/media/mini-golf-art-v1.json",import.meta.url),"utf8");
test("exact distance-readable recommendation through real lobby, all levels, long names, shots and correction",{timeout:60000},async()=>{
 const bundle=await build({entryPoints:["src/features/mini-golf/index.js"],bundle:true,format:"iife",platform:"browser",write:false,globalName:"MiniGolf",plugins:userscriptScopedPlugins()});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]});try{
 for(const [width,height,difficulty] of [[1920,1080,"easy"],[1366,768,"medium"],[1024,600,"hard"],[960,540,"easy"],[1024,600,"medium"]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",r=>r.request().url()===site?r.fulfill({contentType:"text/html",body:'<main><button><img src="'+cover+'" alt="Mini Golf"></button></main>'}):r.request().url()===cover?r.fulfill({contentType:"image/svg+xml",body:"<svg/>"}):(requests.push(r.request().url()),r.abort()));await page.goto(site);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(art=>{Math.random=()=>0;MiniGolf.mountMiniGolf({documentRef:document,windowRef:window,getResourceText:name=>name==="mini-golf-art-v1"?art:null,config:{getFeatureConfig:()=>({enabled:true})}});},art);
  await page.locator("[data-xc-mg-local-tile]").click();await page.locator('[data-mg="advanced"]>summary').click();const el=k=>page.locator('[data-mg="'+k+'"]'),name="Alex – sehr langer Spielername für die Fernsehansicht, 64 Zeichen";
  for(let i=0;i<6;i++)await el("add").click();for(let i=1;i<=8;i++)await page.getByRole("textbox",{name:"Name Spieler "+i}).fill(name+" "+i);
  await el("difficulty").selectOption(difficulty);await el("layout").selectOption("scenic");await el("sound-lobby").selectOption("off");await el("music-lobby").selectOption("off");await el("start").click();await page.waitForFunction(()=>document.querySelector(".mg-game")?.dataset.art==="verified");
  const course=createGolfCourses(5,difficulty,0,{firstLayout:"scenic"})[0],expected=pos=>targetDisplay(recommendGolfShot(course,pos,{difficulty}).shot),aim=page.locator(".mg-aim");
  const target=async(pos)=>{const e=expected(pos);await page.waitForFunction(text=>document.querySelector(".mg-aim")?.dataset.targetSegment===text&&document.querySelector(".mg-aim")?.dataset.targetKind==="recommendation",e.text);assert.equal(await page.locator(".mg-target-number").textContent(),e.text);assert.equal(await page.locator(".mg-target-zone").textContent(),e.ring);assert.equal(await page.locator("[data-mg-field-guide]").count(),1);};
  await target(course.start);assert.equal(await page.locator(".mg-player").count(),8);assert.ok((await page.locator(".mg-player[data-active=true] .mg-player-name").getAttribute("title")).includes("Alex"));assert.match(await page.locator(".mg-player[data-active=true] .mg-player-name").textContent(),/1\./);
  const bounds=await page.evaluate(()=>{const q=s=>document.querySelector(s),r=s=>{const el=q(s),b=el.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom,sw:el.scrollWidth,cw:el.clientWidth,sh:el.scrollHeight,ch:el.clientHeight};};return{aim:r(".mg-aim"),card:r(".mg-target-card"),number:r(".mg-target-number"),ring:r(".mg-target-zone"),players:r(".mg-players"),status:r(".mg-status"),head:r(".mg-head"),turn:r(".mg-turn"),font:parseFloat(getComputedStyle(q(".mg-target-number")).fontSize),detailsOpen:q(".mg-coach-details").open};});
  assert.ok(bounds.card.right<=width&&bounds.card.bottom<bounds.status.y&&bounds.aim.bottom<bounds.status.y&&bounds.card.x>bounds.players.right,JSON.stringify(bounds));assert.ok(bounds.number.right<=bounds.card.right+1&&bounds.number.x>=bounds.card.x-1);assert.ok(bounds.ring.bottom<=bounds.card.bottom+1);assert.ok(bounds.players.bottom<=bounds.status.y+1,JSON.stringify({width,height,difficulty,...bounds}));assert.ok(bounds.font>=width*.055);assert.ok(bounds.players.sh<=bounds.players.ch+2,JSON.stringify(bounds.players));assert.equal(bounds.detailsOpen,false);
  if(process.env.AD_MG_SCREENSHOTS)await page.screenshot({path:process.env.AD_MG_SCREENSHOTS+`/target-${width}-${difficulty}.png`});
  const fire=async(number,bed)=>{await el("number").fill(String(number));await el("bed").selectOption(bed);await el("fire").click();};
  const shot={number:6,bed:"inner"};await fire(6,"inner");await target(simulateGolfShot(course,course.start,shot,{difficulty}).end);
  await el("correct").click();await el("correction-index").selectOption("0");await el("correction-number").fill("20");await el("correction-bed").selectOption("inner");await page.locator('[data-mg="correction"] button[type="submit"]').click();const corrected=simulateGolfShot(course,course.start,{number:20,bed:"inner"},{difficulty}).end;await target(corrected);
  await el("pause").click();assert.equal(await aim.getAttribute("data-target-kind"),"waiting");assert.equal(await aim.getAttribute("data-target-segment"),"");await el("pause").click();await target(corrected);
  await el("undo").click();await target(course.start);const moved=simulateGolfShot(course,course.start,{number:20,bed:"inner"},{difficulty}).end;await fire(20,"inner");await target(moved);const next=simulateGolfShot(course,moved,{number:6,bed:"inner"},{difficulty}).end;await fire(6,"inner");await target(next);await fire(0,"miss");await page.waitForFunction(()=>document.querySelector(".mg-aim")?.dataset.targetKind==="waiting");assert.equal(await aim.getAttribute("data-target-segment"),"");await el("takeout").click();await target(course.start);assert.match(await page.locator(".mg-player[data-active=true] .mg-player-name").textContent(),/2\./);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.close();
 }
 }finally{await browser.close();}
});
