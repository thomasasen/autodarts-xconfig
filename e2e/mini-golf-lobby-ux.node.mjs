/* global document, window, MiniGolf, process, localStorage */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import path from "node:path";
const url="https://play.autodarts.com/fixture",cover="https://experiences.autodarts.com/public/mini-golf/fixture/media/cover.jpg";
const bundle=await build({entryPoints:["src/features/mini-golf/index.js"],bundle:true,format:"iife",write:false,globalName:"MiniGolf",platform:"browser"});
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const dir=path.resolve("test-results/arcade-configuration-golf");mkdirSync(dir,{recursive:true});
const metrics=[];
async function setup(browser,w,h){
 const page=await browser.newPage({viewport:{width:w,height:h},screen:{width:w,height:h},reducedMotion:"reduce",hasTouch:true}),errors=[],network=[];
 page.on("pageerror",error=>errors.push(error.message));await page.route("**/*",route=>{const u=route.request().url();if(u===url)return route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"><main><button><img alt="Mini Golf" src="'+cover+'"></button></main></body></html>'});if(u===cover)return route.fulfill({contentType:"image/svg+xml",body:"<svg/>"});network.push(u);return route.abort();});
 await page.goto(url);await page.addScriptTag({content:bundle.outputFiles[0].text});
 await page.evaluate(()=>{window.polls=[];localStorage.setItem("autodarts-xconfig.cannon-clash.board-ip","192.168.1.50");window.stop=MiniGolf.mountMiniGolf({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(o){const p={o,aborted:false};window.polls.push(p);return {abort(){p.aborted=true;}};}});});const r=page.locator(".mg-shell"),el=k=>r.locator('[data-mg="'+k+'"]');const tile=page.locator("[data-xc-mg-local-tile]");return{page,r,el,tile,errors,network};
}
async function checkDock(h,w,height){
 const {r,el}=h,box=await r.locator(".mg-lobby-dock").boundingBox(),content=await r.locator(".mg-config-grid").boundingBox();
 assert.ok(box&&content&&content.y+content.height<=box.y+1&&box.y+box.height<=height+1,JSON.stringify({box,content,w,height}));
 for(const k of ["board-start","start","board-ip","add"]){const b=await el(k).boundingBox();assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=w+1&&b.y+b.height<=height+1&&b.height>=44,JSON.stringify({k,b,w,height}));}
 const tall=await r.locator(".xc-party-player-name").first().boundingBox();assert.ok(tall.height>=44);
 const practice=await r.locator("[data-arcade-practice]").boundingBox();assert.ok(practice&&practice.height>=44&&practice.y+practice.height<=height+1);
}
test("Mini Golf real production lobby: default setup and quick keyboard simulation, 1–8 slots, advanced settings, explicit board readiness and no all-bot fallback", {timeout:90000},async()=>{
 const b=await chromium.launch({headless:true,args:["--mute-audio","--window-size=1920,1080"],...(executablePath?{executablePath}:{})});try{
 for(const [w,h] of [[1920,1080],[1024,600]]){
  const f=await setup(b,w,h),{page,r,el,tile,errors,network}=f;await tile.click();await r.waitFor();
  assert.equal(await el("advanced").evaluate(n=>n.open),false);
  assert.equal(await el("length").inputValue(),"5");assert.equal(await el("difficulty").inputValue(),"easy");assert.equal(await el("aim-help").inputValue(),"full");
  assert.match(await el("board-status").textContent(),/Adresse gespeichert; Verbindung wird beim Start geprüft/);assert.equal(await page.evaluate(()=>window.polls.length),0);
  assert.deepEqual(await r.locator(".xc-party-player-slot").allTextContents(),["#1","#2"]);
  await checkDock(f,w,h);assert.match(await el("advanced-summary").textContent(),/Musik an \(falls verfügbar\).*Grafik Detailreich/);assert.equal(await el("graphics").inputValue(),"quality");assert.doesNotMatch(await el("player-count").textContent(),/Liste scrollen/);
  const dock=await r.locator(".mg-lobby-dock").boundingBox(),rosterBox=await el("roster").boundingBox();
  for(let i=0;i<2;i++)for(const cls of [".xc-party-player-name",".xc-party-player-kind",".xc-party-player-remove"]){const box=await r.locator(cls).nth(i).boundingBox();assert.ok(box&&box.height>=44&&box.y>=rosterBox.y&&box.y+box.height<=Math.min(dock.y,rosterBox.y+rosterBox.height)+1&&box.x>=rosterBox.x&&box.x+box.width<=rosterBox.x+rosterBox.width+1,JSON.stringify({w,h,i,cls,box,rosterBox,dock}));}
  await r.locator(".xc-party-player-name").first().focus();await page.keyboard.press("Tab");assert.ok(await r.locator(".xc-party-player-kind").first().evaluate(n=>document.activeElement===n));
  await page.screenshot({path:path.join(dir,"golf-default-"+w+"x"+h+".png")});
  // Empty input cannot silently publish a nameless player.
  const first=r.locator(".xc-party-player-name").first();await first.fill(" ");assert.equal(await first.getAttribute("aria-invalid"),"true");assert.match(await r.locator(".xc-party-player-error:visible").textContent(),/bisheriger Name bleibt/);await first.blur();assert.equal(await first.inputValue(),"Spieler 1");
  await first.fill("Thomas");await first.blur();
  await el("length").focus();await page.keyboard.press("ArrowDown");assert.equal(await el("length").inputValue(),"10");
  await el("difficulty").selectOption("hard");assert.match(await el("difficulty-help").textContent(),/kleinere Fangzone/);
  await el("advanced").locator("summary").first().click();await el("aim-path").uncheck();await el("aim-help").selectOption("direction");assert.ok(await el("aim-path").isDisabled());assert.match(await el("path-help").textContent(),/Einstellung bleibt erhalten/);
  await el("aim-help").selectOption("full");assert.ok(!(await el("aim-path").isChecked()));assert.ok(await el("aim-path").isEnabled());await el("aim-path").check();
  await el("layout").selectOption("dogleg");await el("compat").selectOption("compat");await el("graphics").evaluate(n=>{n.value="invalid";n.dispatchEvent(new window.Event("change",{bubbles:true}));});assert.equal(await el("graphics").inputValue(),"quality");await el("graphics").selectOption("performance");assert.match(await el("advanced-summary").textContent(),/Grafik Leistungsmodus/);assert.match(await r.locator("#mg-graphics-help").textContent(),/Ball, Zielanzeige, Regeln und Physik bleiben gleich/);await el("graphics").scrollIntoViewIfNeeded();const graphicsBox=await el("graphics").boundingBox();assert.ok(graphicsBox&&graphicsBox.height>=44&&graphicsBox.y>=0&&graphicsBox.y+graphicsBox.height<=h);await checkDock(f,w,h);await page.screenshot({path:path.join(dir,"golf-graphics-"+w+"x"+h+".png")});await el("sound-lobby").selectOption("off");await el("music-lobby").selectOption("off");
  assert.match(await el("config-summary").textContent(),/10 Löcher.*Schwer.*Zielhilfe Voll.*3 Kraftzonen/s);
  await el("advanced").locator("summary").first().scrollIntoViewIfNeeded();await checkDock(f,w,h);await page.screenshot({path:path.join(dir,"golf-advanced-"+w+"x"+h+".png")});
  await el("advanced").locator("summary").first().click();
  // Endpoints are not guessed and no simulated request is made on invalid IP.
  await el("board-ip").fill("127.0.0.1");assert.equal(await el("board-ip").getAttribute("aria-invalid"),"true");await el("board-start").click();assert.match(await el("notice").textContent(),/gültige private Board-Adresse/);assert.equal(await page.evaluate(()=>window.polls.length),0);assert.equal(await el("view").isVisible(),false);
  await el("board-ip").fill("192.168.1.51");assert.match(await el("board-status").textContent(),/Adresse eingetragen; Verbindung wird beim Start geprüft/);
  await r.locator(".xc-party-player-kind").first().selectOption("11");await r.locator(".xc-party-player-kind").last().selectOption("5");assert.ok(await el("board-start").isDisabled());assert.ok(await el("start").isEnabled());assert.match(await el("board-status").textContent(),/mindestens einen Menschen/);assert.equal(await page.evaluate(()=>window.polls.length),0);
  await r.locator(".xc-party-player-kind").first().selectOption("human");assert.ok(await el("board-start").isEnabled());await r.locator(".xc-party-player-speed").last().selectOption("fast");assert.match(await r.locator(".xc-party-player-info:visible").last().textContent(),/Punkte pro 3 Darts bei T20/);
  for(let i=0;i<6;i++)await el("add").tap();assert.equal(await r.locator(".xc-party-player-name").count(),8);assert.ok(await el("add").isDisabled());
  await r.locator(".xc-party-player-name").last().fill("Sehr langer Name für TV und Touch 1234567890123456789012345");await r.locator(".xc-party-player-name").last().blur();assert.equal(await r.locator(".xc-party-player-slot").last().textContent(),"#8");assert.match(await el("player-count").textContent(),/8\/8/);assert.equal((await el("player-count").textContent()).includes("Liste scrollen"),await el("roster").evaluate(n=>n.scrollHeight>n.clientHeight+1));await checkDock(f,w,h);await page.screenshot({path:path.join(dir,"golf-eight-players-"+w+"x"+h+".png")});
  for(let i=8;i>=2;i--){await r.getByRole("button",{name:"Spieler "+i+" entfernen",exact:true}).tap();}
  assert.equal(await r.locator(".xc-party-player-name").count(),1);assert.ok(await r.getByRole("button",{name:"Spieler 1 entfernen",exact:true}).isDisabled());await checkDock(f,w,h);
  // Start actual physical match only from explicit start, and receive fresh empty snapshot.
  await el("board-start").click();await page.waitForFunction(()=>window.polls.length===1);assert.equal(await page.evaluate(()=>window.polls[0].o.method),"GET");await page.evaluate(()=>{const p=window.polls[0];p.o.onload({status:200,finalUrl:p.o.url,responseText:JSON.stringify({connected:true,running:true,event:"started",status:"throw",throws:[],numThrows:0})});});
  await page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent.includes("DEIN WURF"));assert.ok(!(await el("sim").isVisible()));assert.equal(await r.locator(".mg-game").getAttribute("data-mg-graphics"),"performance");await el("quit").click();assert.equal(await el("length").inputValue(),"10");assert.equal(await el("compat").inputValue(),"compat");assert.equal(await el("graphics").inputValue(),"performance");assert.equal(await first.inputValue(),"Thomas");assert.match(await el("board-status").textContent(),/Adresse gespeichert/);
  // The same lobby can opt back into full quality. Both explicit physical
  // modes must wait for a fresh empty mock-board read, with no simulation UI.
  await el("advanced").locator("summary").first().click();await el("graphics").selectOption("quality");await el("advanced").locator("summary").first().click();
  const beforeQualityBoard=await page.evaluate(()=>window.polls.length);await el("board-start").click();await page.waitForFunction(n=>window.polls.length>n,beforeQualityBoard);await page.evaluate(()=>{const p=window.polls.at(-1);p.o.onload({status:200,finalUrl:p.o.url,responseText:JSON.stringify({connected:true,running:true,event:"started",status:"throw",throws:[],numThrows:0})});});
  await page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent.includes("DEIN WURF"));assert.equal(await r.locator(".mg-game").getAttribute("data-mg-graphics"),"quality");assert.ok(!(await el("sim").isVisible()));await el("quit").click();assert.equal(await el("graphics").inputValue(),"quality");
  await el("advanced").locator("summary").first().click();await el("graphics").selectOption("performance");await el("advanced").locator("summary").first().click();assert.match(await el("advanced-summary").textContent(),/Grafik Leistungsmodus/);
  // Closing a lobby doesn't persist names or rules. Board address remains browser-local.
  await el("close").click();await tile.click();assert.equal(await el("length").inputValue(),"5");assert.equal(await el("difficulty").inputValue(),"easy");assert.equal(await first.inputValue(),"Spieler 1");assert.equal(await el("board-ip").inputValue(),"192.168.1.51");assert.equal(await el("advanced").evaluate(n=>n.open),false);assert.equal(await el("graphics").inputValue(),"quality");
  await el("advanced").locator("summary").first().click();await el("sound-lobby").selectOption("off");await el("music-lobby").selectOption("off");await el("advanced").locator("summary").first().click();await el("close").click();
  // Time the default simulated entry, not a human task time. No rule changes or audio requests.
  const beforeQuick=await page.evaluate(()=>window.polls.length),begin=Date.now();await tile.click();await el("start").focus();await page.keyboard.press("Enter");await page.waitForFunction(()=>document.querySelector(".mg-darts")?.textContent==="PFEILE 0/3");const elapsed=Date.now()-begin;assert.ok(elapsed<30000,{elapsed});metrics.push({w,h,defaultQuickStartMs:elapsed,mode:"automated tile + keyboard Enter (not human test)"});assert.ok(await el("sim").isVisible());assert.equal(await r.locator(".mg-game").getAttribute("data-mg-graphics"),"quality");assert.equal(await page.evaluate(()=>window.polls.length),beforeQuick);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);await page.evaluate(()=>window.stop());await page.close();
 }
 }finally{await b.close();writeFileSync(path.join(dir,"quick-start.json"),JSON.stringify(metrics,null,2));}
});
