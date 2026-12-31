/* global document, window, HighlightsFixture, GolfHighlightFixture */
import test from "node:test";
import process from "node:process";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const output=process.env.AD_HIGHLIGHT_SCREENSHOTS;

const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
test("Vault actual local game: opt-in real last-code card, long names at 1024x600 and new game cleanup",{timeout:30000},async()=>{
 const bundle=await build({stdin:{contents:'export {mountVaultCrackerDemo} from "./src/features/vault-cracker/index.js"',resolveDir:process.cwd()},bundle:true,write:false,format:"iife",globalName:"HighlightsFixture",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"reduce"});page.setDefaultTimeout(5000);const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>route.abort());await page.setContent('<html><body style="margin:0"><div id="root"></div></body></html>');
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(()=>{window.vault=HighlightsFixture.mountVaultCrackerDemo(document.querySelector("#root"),{windowRef:window,now:()=>0,reviewCodes:()=>[40,42,45,48,50],initialPlayers:[{id:"a",name:"Alice",kind:"human"},{id:"b",name:"ThomasMitSehrLangemSpielernamenOhneLeerzeichen",kind:"human"}]});});
  const field=k=>page.locator(`[data-vc="${k}"]`),card=page.locator("[data-xc-arcade-highlights]");
  await field("start").click();assert.equal(await card.count(),0);
  async function fire(score){await field("score").fill(String(score));await field("fire").click();}
  for(const score of [40,42,45])await fire(score);await field("takeout").click();for(const score of [48,50])await fire(score);
  if(await page.evaluate(()=>window.vault.getState().status)!=="finished")await field("takeout").click();
  await card.waitFor();assert.equal(await card.evaluate(node=>node.open),false);assert.match(await card.textContent(),/Letzter Code/);assert.match(await card.textContent(),/ThomasMitSehrLangemSpielernamenOhneLeerzeichen/);assert.doesNotMatch(await card.textContent(),/Alice/);
  assert.equal(await card.evaluate(node=>window.getComputedStyle(node).pointerEvents),"auto");
  const summaryBox=await card.locator("summary").boundingBox();assert.ok(summaryBox.y>=0&&summaryBox.y+summaryBox.height<=600,JSON.stringify(summaryBox));
  await card.locator("summary").click();assert.equal(await card.evaluate(node=>node.open),true);
  const cardBox=await card.boundingBox();const layout=await card.evaluate(node=>({client:node.clientWidth,scroll:node.scrollWidth,viewport:window.innerWidth,doc:document.documentElement.scrollWidth}));
  assert.ok(cardBox.width<=1024&&layout.scroll<=layout.client+2&&layout.doc<=layout.viewport+2,JSON.stringify({cardBox,layout}));
  if(output){mkdirSync(output,{recursive:true});await page.screenshot({path:join(output,"vault-highlight-1024.png")});await page.setViewportSize({width:1920,height:1080});await page.screenshot({path:join(output,"vault-highlight-fullhd.png")});}
  await field("replay").click();assert.equal(await card.count(),0);assert.deepEqual(errors,[]);await page.evaluate(()=>window.vault.dispose());
 }finally{await browser.close();}
});


// A QA-only short hole fixture; no mocked scoring. The actual golf reducer
// produces the terminal scorecard and the actual production View renders it.
test("Golf actual View with reducer-confirmed hole-in-one is readable at 1024 and FullHD",{timeout:20000},async()=>{
 const bundle=await build({stdin:{contents:'export {createMiniGolfView} from "./src/features/mini-golf/view.js"; export {createMiniGolfState,reduceMiniGolf} from "./src/domain/mini-golf-rules.js";',resolveDir:process.cwd()},bundle:true,write:false,format:"iife",globalName:"GolfHighlightFixture",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"reduce"});page.setDefaultTimeout(5000);const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>route.abort());await page.setContent('<html><body style="margin:0;background:#10202a"><div id="root"></div></body></html>');await page.addScriptTag({content:bundle.outputFiles[0].text});
  const terminal=await page.evaluate(()=>{
   const {createMiniGolfView,createMiniGolfState,reduceMiniGolf}=GolfHighlightFixture;
   const players=[{id:"a",name:"ThomasMitSehrLangemSpielernamenOhneLeerzeichen",kind:"human"},{id:"b",name:"Kathrin",kind:"human"}];let state=createMiniGolfState({players,length:5,seed:2}),seq=0;
   const act=(type,extra={})=>{const player=state.players[state.activePlayerIndex];state=reduceMiniGolf(state,{type,id:String(++seq),generation:state.generation,visitId:state.visit?.id,playerId:player.id,source:player.kind,dartIndex:state.visit?.darts.length,...extra}).state;};
   act("begin",{empty:true});const c=state.courses[0];state={...state,courses:[{...c,hole:{...c.hole,x:c.start.x+40,y:c.start.y,r:30},obstacles:[],walls:[],hazards:[]}]};
   for(let guard=0;guard<40&&state.status!=="series-over";guard++){if(state.status==="active-visit")act("dart",{shot:state.players[state.activePlayerIndex].id==="a"?{number:25,bed:"db"}:{number:0,bed:"miss"}});if(state.status==="waiting-takeout")act("takeout",{empty:true,confirmed:true});}
   window.golfView=createMiniGolfView({container:document.querySelector("#root"),documentRef:document,windowRef:window});window.golfView.render(state);return {status:state.status,history:state.scores[0].history};
  });
  assert.equal(terminal.status,"series-over");assert.equal(terminal.history[0].holed,true);assert.equal(terminal.history[0].strokes,1);
  const card=page.locator("[data-xc-arcade-highlights]"),summary=card.locator("summary");await card.waitFor();assert.equal(await card.evaluate(node=>node.open),false);await summary.click();assert.equal(await card.evaluate(node=>node.open),true);assert.match(await card.textContent(),/Hole-in-One/);assert.doesNotMatch(await card.textContent(),/Kathrin/);
  const layout=await card.evaluate(node=>({client:node.clientWidth,scroll:node.scrollWidth,rect:node.getBoundingClientRect().toJSON()}));assert.ok(layout.scroll<=layout.client+2&&layout.rect.x>=0&&layout.rect.right<=1025,JSON.stringify(layout));
  if(output){mkdirSync(output,{recursive:true});await page.screenshot({path:join(output,"golf-highlight-1024-fixture.png")});await page.setViewportSize({width:1920,height:1080});await page.screenshot({path:join(output,"golf-highlight-fullhd-fixture.png")});}
  assert.deepEqual(errors,[]);await page.evaluate(()=>window.golfView.dispose());
 }finally{await browser.close();}
});
