/* global document, window, MiniGolf, Element, getComputedStyle */
import test from "node:test";
import process from "node:process";
import assert from "node:assert/strict";
import {mkdir,readFile} from "node:fs/promises";
import {build} from "esbuild";
import {chromium} from "playwright";
import {createGolfCourses} from "../src/domain/mini-golf-courses.js";
import {solveGolfCourse} from "../src/domain/mini-golf-physics.js";

const site="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/mini-golf/fixture/media/cover.jpg",out="test-results/mini-golf-presentation-r1";
const art=await readFile("docs/party-games/media/mini-golf-art-v1.json","utf8");
const bundle=await build({entryPoints:["src/features/mini-golf/index.js"],bundle:true,format:"iife",write:false,globalName:"MiniGolf",platform:"browser"});
await mkdir(out,{recursive:true});
async function open(page) {
 const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",route=>route.request().url()===site?route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"><main><button><img src="'+cover+'" alt="Mini Golf"></button></main></body></html>'}):route.request().url()===cover?route.fulfill({contentType:"image/svg+xml",body:"<svg/>"}):(requests.push(route.request().url()),route.abort()));
 await page.goto(site);await page.addScriptTag({content:bundle.outputFiles[0].text});
 await page.evaluate(art=>{
  const native=Element.prototype.animate;window.cues=[];window.holdCue=null;
  Element.prototype.animate=function(frames,timing){const animation=native.call(this,frames,timing);if(this.matches(".mg-accent-cue")){const cue=["target","hole","result"].find(key=>this.matches(`.mg-${key}-cue`));window.cues.push({cue,animation,visibleText:this.parentElement.textContent,aria:this.getAttribute("aria-hidden")});if(window.holdCue===cue){animation.pause();animation.currentTime=timing.duration*.3;}}return animation;};
  Math.random=()=>0;window.stop=MiniGolf.mountMiniGolf({documentRef:document,windowRef:window,getResourceText:key=>key==="mini-golf-art-v1"?art:null,config:{getFeatureConfig:()=>({enabled:true})}});
 },art);
 await page.locator("[data-xc-mg-local-tile]").click();await page.getByRole("button",{name:"Spieler 2 entfernen"}).click();await page.locator('[data-mg="advanced"]>summary').click();
 const el=k=>page.locator(`[data-mg="${k}"]`);await el("layout").selectOption("standard");await el("sound-lobby").selectOption("off");await el("music-lobby").selectOption("off");await el("start").click();
 await page.waitForFunction(()=>document.querySelector(".mg-game")?.getAttribute("data-art")==="verified",null,{timeout:30000});
 return {el,errors,requests};
}
const count=(page,cue)=>page.evaluate(cue=>window.cues.filter(x=>x.cue===cue).length,cue);
const hold=(page,cue)=>page.evaluate(cue=>{window.holdCue=cue;},cue);
const shot=async(el,number,bed)=>{await el("number").fill(String(number));await el("bed").selectOption(bed);await el("fire").click();};
const ready=page=>page.waitForFunction(()=>document.querySelector(".mg-game canvas[role=img]")?.dataset.mgPhase==="ready"&&document.querySelector(".mg-aim")?.dataset.targetKind!=="actual");
async function readable(page){const result=await page.locator(".mg-target-number").evaluate(el=>({opacity:getComputedStyle(el).opacity,animations:el.getAnimations().length,card:el.parentElement.getBoundingClientRect().width,number:el.getBoundingClientRect().width,visibleText:el.textContent}));assert.equal(result.opacity,"1");assert.equal(result.animations,0);assert.ok(result.card>=result.number);assert.match(result.visibleText,/^[SDT]\d+|SB|DB$/);}

test("mounted Mini Golf decorative cues do not gate status, scorecard, correction or replay",{timeout:100000},async()=>{
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]});try{
  for(const config of [{width:1024,height:600,motion:"no-preference"},{width:1920,height:1080,motion:"reduce"},{width:1920,height:1080,motion:"no-preference",smoke:true}].filter(config=>!process.env.GOLF_PRESENTATION_WIDTH||String(config.width)===process.env.GOLF_PRESENTATION_WIDTH)){
   const reduced=config.motion==="reduce",page=await browser.newPage({viewport:{width:config.width,height:config.height},reducedMotion:config.motion});try{
    const {el,errors,requests}=await open(page);await readable(page);if(!reduced){assert.equal(await count(page,"target"),1);await hold(page,"target");await shot(el,2,"double");await page.waitForFunction(()=>window.cues.filter(x=>x.cue==="target").length===2);await readable(page);assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 1\/9/);await page.screenshot({path:`${out}/${config.width}${config.smoke?"-normal":""}-target.png`});await hold(page,null);await el("pause").click();assert.match(await page.locator(".mg-status-message").textContent(),/PAUSE/);assert.equal(await page.evaluate(()=>window.cues.filter(x=>x.cue==="target")[1].animation.playState),"idle");await el("pause").click();await el("undo").click();assert.match(await page.locator(".mg-strokes").textContent(),/BAHN 0\/9/);await readable(page);}
    else{assert.equal(await count(page,"target"),0);assert.equal(await page.locator(".mg-target-cue").evaluate(el=>getComputedStyle(el).display),"none");await page.screenshot({path:`${out}/${config.width}${config.smoke?"-normal":""}-target.png`});}
    if(config.smoke){await hold(page,"target");await shot(el,2,"double");await page.waitForFunction(()=>window.cues.at(-1)?.animation.playState==="paused");await el("close").click();assert.equal(await page.evaluate(()=>window.cues.at(-1).animation.playState),"idle");assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.evaluate(()=>window.stop());continue;}
    const courses=createGolfCourses(5,"easy",0),strokes=[];
    for(const [index,c] of courses.entries()){
     const route=solveGolfCourse(c,{difficulty:"easy"});assert.ok(route&&route.length<=9);strokes.push(route.length);const beforeHoles=await count(page,"hole");
     for(const [i,s] of route.entries()){
      if(!reduced&&i===route.length-1)await hold(page,"hole");
      await shot(el,s.number,s.bed);await ready(page);
      if(i===route.length-1){await page.waitForFunction(()=>/^(LOCH GESCHAFFT|HOLE IN ONE)/.test(document.querySelector(".mg-status-message")?.textContent??""));assert.equal(await count(page,"hole"),beforeHoles+(reduced?0:1));if(!reduced)assert.ok(await page.locator(".mg-status-message").evaluate(el=>el.querySelector(".mg-hole-cue").getBoundingClientRect().top>=el.querySelector("small").getBoundingClientRect().bottom),"decorative accent must not overlap takeout hint");if(!reduced&&index===0)await page.screenshot({path:`${out}/${config.width}-hole.png`});await hold(page,index===4?"result":null);}
      if((i+1)%3===0||i===route.length-1)await el("takeout").click();
     }
     if(index<4)await page.waitForFunction(n=>document.querySelector(".mg-tag")?.textContent?.includes(`LOCH ${n}/5`),index+2);
    }
    await page.locator(".mg-results").waitFor();assert.equal(await count(page,"result"),reduced?0:1);assert.equal(await page.locator('.mg-result-row[data-winner="true"]').count(),1);assert.match(await page.locator(".mg-result-row").textContent(),new RegExp(strokes.reduce((a,b)=>a+b,0)+" Schläge · 5 eingelocht"));assert.equal(await page.locator(".mg-status-message").textContent(),"TURNIER BEENDET");assert.equal(await page.locator(".mg-results > strong").evaluate(el=>getComputedStyle(el).opacity),"1");await page.screenshot({path:`${out}/${config.width}-result.png`});
    await page.locator(".mg-scorecard summary").click();assert.deepEqual(await page.locator(".mg-scorecard tbody td").allTextContents(),[...strokes,strokes.reduce((a,b)=>a+b,0)].map(String));assert.equal(await count(page,"result"),reduced?0:1);await page.screenshot({path:`${out}/${config.width}-scorecard.png`});
    const beforeLobby=await count(page,"target");await el("quit").click();if(!reduced)assert.equal(await page.evaluate(()=>window.cues.find(x=>x.cue==="result").animation.playState),"idle");await hold(page,"target");await el("start").click();await ready(page);assert.equal(await count(page,"target"),beforeLobby+(reduced?0:1));await readable(page);await el("close").click();if(!reduced)assert.equal(await page.evaluate(()=>window.cues.at(-1).animation.playState),"idle");assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.evaluate(()=>window.stop());
   }finally{await page.close();}
  }
 }finally{await browser.close();}
});