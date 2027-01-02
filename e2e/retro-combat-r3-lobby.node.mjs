/* global window, document, RetroLobby, innerWidth, innerHeight, process */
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

test("R3 production Retro configuration: both fighters, compact basic defaults and opt-ins, board error, simulation, reopen", {timeout:90000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroLobby",platform:"browser"});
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
 const name=i=>shell.getByRole("textbox",{name:"Name Spieler "+i});
 const kind=i=>shell.getByRole("combobox",{name:"Teilnehmertyp Spieler "+i});
 const fighter=i=>shell.getByRole("combobox",{name:"Fighter Spieler "+i});
 const screenshot=async label=>{if(destination)await page.screenshot({path:path.join(destination,"retro-r3-"+label+".png")});};
 const reachable=async locator=>locator.evaluate(element=>{const b=element.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return b.width>0&&b.height>=43.5&&b.top>=0&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth+1&&element.contains(hit);});
 async function musicOff(){const music=shell.getByRole("button",{name:"Musik an",exact:true});if(await music.count())await music.click();}
 const noRequests=()=>page.evaluate(()=>window.requests.length);
 try{
   await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});
   await page.evaluate(()=>{window.requests=[];window.unmount=RetroLobby.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(request){window.requests.push(request);return{abort(){}};}});});
   await page.locator("[data-xc-rc-local-tile]").click();await musicOff();
   assert.equal(await el("difficulty").inputValue(),"easy");assert.equal(await el("best-of").inputValue(),"1");
   assert.equal(await el("round-mode").inputValue(),"classic");assert.equal(await el("balance-mode").inputValue(),"classic");
   assert.equal(await el("advanced").evaluate(node=>node.open),false);
   assert.equal(await el("traits").isChecked(),false);assert.equal(await el("pace").isChecked(),false);
   assert.match(await el("setup-summary").textContent(),/Leicht.*Einzelrunde.*Classic.*10 HP Perfect-Bonus/);
   assert.match(await shell.locator(".rc-scroll-hint").textContent(),/PPR = Referenzpunkte pro 3 Darts/);
   assert.match(await el("board-status").textContent(),/Dartboard einrichten/);
   await screenshot("standard-1024");
   for(const [label,control] of [["name1",name(1)],["kind1",kind(1)],["fighter1",fighter(1)],["name2",name(2)],["kind2",kind(2)],["fighter2",fighter(2)],["difficulty",el("difficulty")],["rounds",el("best-of")],["board",el("board-start")],["simulation",el("start")],["practice",shell.getByRole("button",{name:/Probeturnus/})]]){
     assert.ok(await reachable(control),`1024 default control clipped: ${label}`);
   }
   await page.setViewportSize({width:1920,height:1080});
   for(const control of [name(1),kind(1),fighter(1),name(2),kind(2),fighter(2),el("difficulty"),el("best-of"),el("board-start"),el("start")])assert.ok(await reachable(control));
   await screenshot("standard-1920");
   await page.setViewportSize({width:1024,height:600});
   // The board address remains editable even if the setup body is compact.
   await el("board-edit").click();assert.equal(await el("board-ip").evaluate(node=>node===document.activeElement),true);
   await el("board-ip").fill("127.0.0.1");await el("board-start").click();
   assert.equal(await noRequests(),0);
   assert.equal(await el("board-ip").getAttribute("aria-invalid"),"true");
   assert.equal(await el("board-ip").evaluate(node=>node===document.activeElement),true);
   assert.match(await el("notice").textContent(),/private IPv4/);
   await el("board-ip").fill("192.168.1.50");assert.match(await el("board-status").textContent(),/eingetragen; Verbindung wird beim Start geprüft/);assert.equal(await el("board-ip").getAttribute("aria-invalid"),null);assert.doesNotMatch(await el("notice").textContent(),/gültige private IPv4/);
   assert.equal(await noRequests(),0);
   await kind(1).selectOption("3");await kind(2).selectOption("5");
   assert.equal(await el("board-start").isDisabled(),true);assert.equal(await el("start").isEnabled(),true);
   assert.match(await el("board-status").textContent(),/mindestens einen Menschen/);
   await screenshot("all-bots-1024");
   await kind(2).selectOption("human");assert.equal(await el("board-start").isEnabled(),true);
   const originalName=await name(2).inputValue();await name(2).fill("");assert.equal(await name(2).getAttribute("aria-invalid"),"true");assert.match(await shell.getByText(/Name darf nicht leer sein/).textContent(),/bisheriger Name bleibt/);await fighter(2).focus();assert.equal(await name(2).inputValue(),originalName);
   await name(2).fill("Alex");await fighter(1).selectOption("quake");await fighter(2).selectOption("volt");
   assert.equal(await shell.locator(".rc-fighter-choice-preview").count(),2);
   await el("advanced").locator("summary").focus();await page.keyboard.press("Space");
   assert.equal(await el("advanced").evaluate(node=>node.open),true);
   await el("round-mode").selectOption("exchange");assert.equal(await el("pace").isDisabled(),true);
   assert.match(await el("rule-dependencies").textContent(),/nur mit Fair und Schwer/);
   await el("difficulty").selectOption("hard");await el("balance-mode").selectOption("tactical");
   await el("traits").check();await el("pace").check();
   assert.match(await el("setup-summary").textContent(),/Schwer.*Fair.*12 HP.*Fähigkeiten.*Kampfdruck/);
   await shell.locator(".rc-setup-body").evaluate(node=>node.scrollTop=0);
   await screenshot("advanced-1024");await page.setViewportSize({width:1920,height:1080});await screenshot("advanced-1920");
   await el("start").click();await page.waitForFunction(()=>!document.querySelector("[data-rc=game]")?.hidden);
   assert.equal(await el("fighter-name-0").textContent(),"Quake");assert.equal(await el("fighter-name-1").textContent(),"Volt");
   assert.equal(await el("name-1").textContent(),"Alex");assert.match(await el("exchange-info").textContent(),/GEGENRUNDE/);
   assert.equal(await noRequests(),0);
   const targetNumbers=[...new Set((await el("attack").locator(".rc-number").allTextContents()).concat(await el("recovery").locator(".rc-number").allTextContents()))];
   const expectedShortcuts=targetNumbers.flatMap(number=>["S","D","T"].map(ring=>ring+number)).concat("S25","D25","MISS");
   assert.deepEqual(await el("quick").locator("button").allTextContents(),expectedShortcuts);
   assert.match(await el("sim").textContent(),/S = Single.*D = Double.*T = Triple.*MISS = Fehlwurf/s);
   await page.setViewportSize({width:1024,height:600});
   for(const button of await el("quick").locator("button").all())assert.ok(await reachable(button),"simulation shortcut clipped");
   await page.setViewportSize({width:1920,height:1080});
   await el("quit").click();assert.equal(await el("lobby").isVisible(),true);
   assert.equal(await fighter(1).inputValue(),"quake");assert.equal(await name(2).inputValue(),"Alex");
   assert.equal(await el("traits").isChecked(),true);assert.equal(await el("pace").isChecked(),true);
   await el("close").click();await page.locator("[data-xc-rc-local-tile]").click();await musicOff();
   assert.equal(await el("round-mode").inputValue(),"classic");assert.equal(await el("advanced").evaluate(node=>node.open),false);
   assert.notEqual(await name(2).inputValue(),"Alex");assert.equal(await el("board-ip").inputValue(),"");
   // Real-board path uses the existing read-only validated endpoint only when the user starts.
   await el("board-edit").click();await el("board-ip").fill("192.168.1.50");await el("board-start").click();
   await page.waitForFunction(()=>window.requests.length>=1);
   assert.deepEqual(await page.evaluate(()=>({url:window.requests[0].url,method:window.requests[0].method,anonymous:window.requests[0].anonymous})),{url:"http://192.168.1.50:3180/api/state",method:"GET",anonymous:true});
   assert.equal(await el("sim").isVisible(),false);assert.equal(await el("quick").locator("button").count(),0);assert.match(await el("prompt-title").textContent(),/LEERES BOARD/);
   await el("quit").click();assert.match(await el("board-status").textContent(),/Adresse gespeichert; Verbindung wird beim Start geprüft/);
   await el("close").click();await page.locator("[data-xc-rc-local-tile]").click();assert.equal(await el("board-ip").inputValue(),"192.168.1.50");assert.match(await el("board-status").textContent(),/Adresse gespeichert; Verbindung wird beim Start geprüft/);
   assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});