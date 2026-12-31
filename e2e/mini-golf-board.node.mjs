/* global document, window, MiniGolfProduction, Event, history */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {userscriptScopedPlugins} from "../scripts/userscript-build-config.mjs";
import {chromium} from "playwright";
import {existsSync} from "node:fs";
import {createGolfCourses} from "../src/domain/mini-golf-courses.js";
import {recommendGolfShot,simulateGolfShot} from "../src/domain/mini-golf-physics.js";
import {targetDisplay} from "../src/features/mini-golf/view.js";

const fixtureUrl = "https://play.autodarts.com/fixture";
const imageUrl = "https://experiences.autodarts.com/public/mini-golf/fixture/media/cover.jpg";
const field = key=>"[data-mg='"+key+"']";
const legacy=(throws=[],event="Throw detected",status="Throw")=>({connected:true,running:true,event,status,numThrows:throws.length,throws});
const modern=(throws=[],event="throwDetected",status="throw")=>({connected:true,running:true,event,status,throws});
const oldD=(number,bed,prefix="S",x=.1)=>({segment:{bed,multiplier:{S:1,D:2,T:3}[prefix],name:prefix+number,number},coords:{x,y:.5}});
const flatD=(number,bed,prefix="S",x=.1)=>({bed,segmentName:prefix+number,segmentNumber:number,multiplier:{S:1,D:2,T:3}[prefix],points:number*{S:1,D:2,T:3}[prefix],coordsX:x,coordsY:.5,cheated:false,failed:false});
const executablePath=["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
let bundle;
async function harness(reducedMotion="reduce",viewport={width:1366,height:768},graphicsMode="quality"){
  bundle??=await build({entryPoints:["src/features/mini-golf/index.js"], plugins:userscriptScopedPlugins(),bundle:true,write:false,format:"iife",globalName:"MiniGolfProduction",platform:"browser"});
  const browser=await chromium.launch({headless:true,executablePath,args:["--mute-audio"]});
  const page=await browser.newPage({viewport,reducedMotion});
  const errors=[],unexpected=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>{
    const url=route.request().url();
    if(url===fixtureUrl)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main><button id="native"><img src="${imageUrl}" alt="Mini Golf"/></button></main></body></html>`});
    if(url===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
    unexpected.push(url);return route.abort();
  });
  await page.goto(fixtureUrl);
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.evaluate(()=>{
    Math.random=()=>0;
    window.requests=[];window.aborts=0;
    const context={documentRef:document,windowRef:window,gmRequest(request){window.requests.push(request);return{abort(){window.aborts++;}};}};
    MiniGolfProduction.mountMiniGolf({...context,config:{getFeatureConfig:()=>({enabled:false})}});
    window.disabledTiles=document.querySelectorAll("[data-xc-mg-local-tile]").length;
    window.unmount=MiniGolfProduction.mountMiniGolf({...context,config:{getFeatureConfig:()=>({enabled:true})}});
  });
  assert.equal(await page.evaluate(()=>window.disabledTiles),0);
  const tile=page.locator("[data-xc-mg-local-tile]");
  assert.equal(await tile.count(),1);
  const shell=page.locator(".mg-shell");
  await tile.click();assert.equal(await shell.isVisible(),true);await shell.locator('[data-mg="advanced"]>summary').click();await shell.locator(field("layout")).selectOption("standard");if(graphicsMode!=="quality")await shell.locator(field("graphics")).selectOption(graphicsMode);
  const requests=()=>page.evaluate(()=>window.requests.length);
  const waitReq=n=>page.waitForFunction(count=>window.requests.length>=count,n);
  const respond=raw=>page.evaluate(raw=>{const r=window.requests.at(-1);r.onload({status:200,responseText:JSON.stringify(raw),finalUrl:r.url});},raw);
  const cycle=async raw=>{const n=await requests();await respond(raw);await waitReq(n+1);};
  const turn=()=>shell.locator(".mg-turn").innerText();
  const status=()=>shell.locator(".mg-status-message").innerText();
  const players=()=>shell.locator(".mg-player-number").allTextContents();
  async function start(){
    assert.equal(await requests(),0);
    await shell.locator(field("board-ip")).fill("192.168.1.50");await shell.locator(field("board-start")).click();await waitReq(1);
    assert.deepEqual(await page.evaluate(()=>{const r=window.requests[0];return{url:r.url,method:r.method,anonymous:r.anonymous,redirect:r.redirect};}),{url:"http://192.168.1.50:3180/api/state",method:"GET",anonymous:true,redirect:"error"});
    assert.equal(await shell.locator(field("sim")).isVisible(),false);
  }
  async function close(){
    try{assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);assert.equal(await page.evaluate(()=>window.requests.every(r=>r.method==="GET"&&r.anonymous&&r.redirect==="error")),true);}
    finally{await page.evaluate(()=>window.unmount());await browser.close();}
  }
  return{page,shell,requests,waitReq,respond,cycle,turn,status,players,start,close};
}
for(const graphicsMode of ["quality","performance"])test("mount entry: waits for clearance, legacy/flat bed correction uses fresh read, early hole ignores tail and changes owner only on clear"+(graphicsMode==="performance"?" [performance]":""),{timeout:30000},async()=>{
  const h=await harness(undefined,undefined,graphicsMode);
  try{
    await h.start();
    assert.equal(await h.shell.locator(".mg-game").getAttribute("data-mg-graphics"),graphicsMode);
    await h.cycle(legacy([oldD(6,"SingleInner")]));
    assert.match(await h.status(),/WARTE AUF LEERES BOARD/);
    assert.deepEqual(await h.players(),["0","0"]);
    await h.cycle(legacy([],"Takeout finished"));
    assert.match(await h.turn(),/Spieler 1[\s\S]*0\/9/);
    const course=createGolfCourses(5,"easy",0)[0],first=recommendGolfShot(course,course.start,{difficulty:"easy"}).shot,second=recommendGolfShot(course,simulateGolfShot(course,course.start,first).end,{difficulty:"easy"}).shot;assert.equal(first.bed,"double");assert.equal(second.bed,"double");const a=oldD(first.number,"Double","D",.2), modernA=flatD(first.number,"double","D",.2), b=flatD(second.number,"double","D",.3), tail=flatD(1,"singleOuter","S",.4);
    await h.cycle(legacy([a]));
    assert.deepEqual(await h.players(),["1","0"]);
    await h.cycle(modern([modernA]));
    assert.deepEqual(await h.players(),["1","0"]);
    await h.shell.locator(field("correct")).click();
    assert.equal(await h.shell.locator(field("correction-bed")).inputValue(),"double");
    await h.shell.locator(field("correction-bed")).selectOption("outer");
    await h.shell.locator(field("correction")).locator('button[type="submit"]').click();
    assert.match(await h.shell.locator(field("game-notice")).innerText(),/frischen Board-Snapshot/);
    await h.cycle(modern([modernA])); // in-flight snapshot before correction
    await h.cycle(modern([modernA])); // fresh new request
    await h.shell.locator(field("correct")).click();
    assert.equal(await h.shell.locator(field("correction-bed")).inputValue(),"outer");
    await h.shell.locator(field("correction-bed")).selectOption("double");
    await h.shell.locator(field("correction")).locator('button[type="submit"]').click();
    await h.cycle(modern([modernA]));await h.cycle(modern([modernA]));
    await h.cycle(modern([modernA,b]));
    await h.page.waitForFunction(()=>document.querySelector('.mg-player[data-active="true"]')?.getAttribute("data-done")==="true");
    assert.deepEqual(await h.players(),["2","0"]);
    await h.cycle(modern([modernA,b,tail],"throwDetected","takeout"));
    assert.deepEqual(await h.players(),["2","0"]);assert.match(await h.turn(),/Spieler 1/);
    await h.cycle(modern([modernA,b,tail],"takeoutStarted","takeoutInProgress"));
    assert.deepEqual(await h.players(),["2","0"]);assert.match(await h.turn(),/Spieler 1/);
    await h.cycle(modern([],"takeoutFinished"));
    assert.match(await h.turn(),/Spieler 2/);assert.deepEqual(await h.players(),["2","0"]);
  }finally{await h.close();}
});
test("mount entry: strict missing bed stops polling without phantom stroke",{timeout:15000},async()=>{
  const h=await harness();
  try{
    await h.start();await h.cycle(modern());
    const before=await h.requests();await h.respond(modern([flatD(20,undefined)]));
    await h.page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent.includes("VERBINDUNG UNTERBROCHEN"));
    assert.deepEqual(await h.players(),["0","0"]);
    await h.page.waitForTimeout(700);assert.equal(await h.requests(),before);
    assert.equal(await h.shell.locator(field("pause")).isDisabled(),true);
  }finally{await h.close();}
});
test("mount entry: human-to-bot requires clear, physical darts during bot are rejected",{timeout:15000},async()=>{
  const h=await harness();
  try{
    await h.shell.locator(".xc-party-player-kind").last().selectOption("6");
    await h.shell.locator(".xc-party-player-speed").last().selectOption("fast");
    await h.start();await h.cycle(modern());
    const a=flatD(6,"singleInner"),b=flatD(8,"singleInner","S",.2),c=flatD(11,"singleInner","S",.3);
    await h.cycle(modern([a,b,c]));
    assert.match(await h.turn(),/Spieler 1/);
    await h.cycle(modern([a,b,c],"takeoutStarted","takeoutInProgress"));
    assert.match(await h.turn(),/Spieler 1/);
    await h.cycle(modern([],"takeoutFinished"));
    assert.match(await h.turn(),/Bot 6/);
    await h.respond(modern([flatD(6,"singleOuter","S",.6)]));
    await h.page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent.includes("VERBINDUNG UNTERBROCHEN"));
    assert.match(await h.shell.locator(field("game-notice")).innerText(),/Unerwarteter physischer Dart/);
  }finally{await h.close();}
});


// A taking/empty snapshot is not throw-ready even though it contains no darts.
// A queued virtual bot throw must fail closed, not count after this snapshot.
test("mount entry: unexpected empty taking snapshot stops a pending bot throw",{timeout:15000},async()=>{
  const h=await harness("reduce",{width:1024,height:600});
  try{
    await h.shell.locator(".xc-party-player-kind").last().selectOption("6");
    await h.shell.locator(".xc-party-player-speed").last().selectOption("realistic");
    await h.start();await h.cycle(modern());
    await h.cycle(modern([flatD(6,"singleInner"),flatD(8,"singleInner","S",.2),flatD(11,"singleInner","S",.3)]));
    await h.cycle(modern([],"takeoutFinished"));
    assert.match(await h.turn(),/Bot 6/);
    const strokes=h.shell.locator(".mg-strokes");assert.match(await strokes.innerText(),/0\/9/);
    await h.respond(modern([],"takeoutStarted","takeoutInProgress"));
    await h.page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent.includes("VERBINDUNG UNTERBROCHEN"));
    assert.match(await h.shell.locator(field("game-notice")).innerText(),/Unerwartete physische Board-Entnahme/);
    await h.page.waitForTimeout(1200);
    assert.match(await strokes.innerText(),/0\/9/);assert.match(await h.turn(),/Bot 6/);
  }finally{await h.close();}
});
test("mount entry: bot completion waits for a new empty read before handing back to human",{timeout:15000},async()=>{
  const h=await harness("reduce",{width:1024,height:600});
  try{
    await h.shell.locator(".xc-party-player-kind").last().selectOption("11");
    await h.shell.locator(".xc-party-player-speed").last().selectOption("fast");
    await h.start();await h.cycle(modern());
    await h.cycle(modern([flatD(6,"singleInner"),flatD(8,"singleInner","S",.2),flatD(11,"singleInner","S",.3)]));
    await h.cycle(modern([],"takeoutFinished"));
    assert.match(await h.turn(),/Bot 11/);
    // Deliberately hold the in-flight response issued after clear: it is not
    // fresh evidence after the bot completes. The fast bot finishes within
    // the transport watchdog window. Never expose a human throw prompt yet.
    await h.page.waitForTimeout(1500);
    const beforeFresh=await h.status();
    assert.doesNotMatch(beforeFresh,/DEIN WURF/,"human throw prompt opened before post-bot empty snapshot");
    // Process a read issued after completion. No physical dart needed.
    await h.cycle(modern([]));await h.cycle(modern([]));
    await h.page.waitForFunction(()=>document.querySelector(".mg-turn")?.textContent.includes("Spieler 1"));
  }finally{await h.close();}
});


test("lifecycle: stale correction dialog cannot cross human visit ownership",{timeout:20000},async()=>{
  const h=await harness();
  try{
    await h.start();await h.cycle(modern());
    await h.cycle(modern([flatD(6,"singleInner","S",.2),flatD(8,"singleInner","S",.3),flatD(11,"singleInner","S",.4)]));
    await h.shell.locator(field("correct")).click();
    await h.shell.locator(field("correction-bed")).selectOption("double");
    const modal=h.shell.locator(field("correction"));assert.equal(await modal.isVisible(),true);
    await h.cycle(modern([],"takeoutFinished"));
    assert.equal(await modal.isVisible(),false);assert.match(await h.turn(),/Spieler 2/);
    await h.cycle(modern([flatD(11,"singleOuter","S",.5)]));
    const totals=await h.players();assert.deepEqual(totals,["3","1"]);
    // A queued stale submission must not target the next player's dart.
    await modal.locator("form").evaluate(form=>form.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
    await h.cycle(modern([flatD(11,"singleOuter","S",.5)]));
    await h.cycle(modern([flatD(11,"singleOuter","S",.5)]));
    assert.deepEqual(await h.players(),totals);
    await h.shell.locator(field("correct")).click();
    assert.equal(await h.shell.locator(field("correction-number")).inputValue(),"11");
    assert.equal(await h.shell.locator(field("correction-bed")).inputValue(),"outer");
  }finally{await h.close();}
});
test("lifecycle: explicit pause remains paused after identical snapshot reconnect",{timeout:20000},async()=>{
  const h=await harness();
  try{
    await h.start();await h.cycle(modern());
    const pause=h.shell.locator(field("pause"));await pause.click();
    assert.match(await h.status(),/PAUSE/);
    let before=await h.requests();
    await h.page.evaluate(()=>window.requests.at(-1).onerror());
    await h.waitReq(before+1);
    assert.match(await h.status(),/VERBINDUNG UNTERBROCHEN/);
    await h.cycle(modern());
    assert.match(await h.status(),/PAUSE/);assert.equal(await pause.innerText(),"Fortsetzen");
    assert.equal(await pause.isEnabled(),true);
    await pause.click();assert.match(await h.status(),/DEIN WURF/);
    await h.cycle(modern([flatD(6,"singleInner")]));
    assert.deepEqual(await h.players(),["1","0"]);
  }finally{await h.close();}
});
test("lifecycle: native route blocks launch and synchronous pushState tears down active board",{timeout:20000},async()=>{
  const h=await harness();
  try{
    await h.start();await h.cycle(modern());
    const before=await h.requests();
    const observation=await h.page.evaluate(()=>{
      history.pushState({},"","/matches/test-native-match");
      return {hidden:document.querySelector(".mg-shell").hidden,tiles:document.querySelectorAll("[data-xc-mg-local-tile]").length};
    });
    assert.deepEqual(observation,{hidden:true,tiles:0});
    assert.equal(await h.page.evaluate(()=>window.aborts)>0,true);
    await h.page.waitForTimeout(700);assert.equal(await h.requests(),before);
    await h.page.evaluate(()=>history.replaceState({},"","/lobby/12345678-1234-4234-8234-123456789abc"));
    assert.equal(await h.page.locator("[data-xc-mg-local-tile]").count(),0);
    await h.page.evaluate(()=>history.pushState({},"","/fixture"));
    const tile=h.page.locator("[data-xc-mg-local-tile]");assert.equal(await tile.count(),1);
    await tile.click();assert.equal(await h.shell.isVisible(),true);
    assert.equal(await h.requests(),before);
  }finally{await h.close();}
});
test("lifecycle: final confirmed clear displays result and ends all board polling",{timeout:45000},async()=>{
  const [{createGolfCourses},{solveGolfCourse}]=await Promise.all([
    import("../src/domain/mini-golf-courses.js"),import("../src/domain/mini-golf-physics.js")
  ]);
  const h=await harness();
  try{
    await h.page.getByRole("button",{name:"Spieler 2 entfernen"}).click();
    await h.shell.locator(field("difficulty")).selectOption("hard");
    await h.start();await h.cycle(modern());
    const courses=createGolfCourses(5,"hard",0);let total=0;
    for(let i=0;i<courses.length;i++){
      const route=solveGolfCourse(courses[i],{difficulty:"hard"});assert.ok(route);
      let visit=[];
      for(let j=0;j<route.length;j++){
        const s=route[j],bed={inner:"singleInner",outer:"singleOuter",double:"double"}[s.bed];assert.ok(bed);
        visit.push(flatD(s.number,bed,s.bed==="double"?"D":"S",.15+(j%3)*.1));
        total++;await h.cycle(modern(visit,"throwDetected",visit.length===3?"takeout":"throw"));
        if(visit.length===3||j===route.length-1){
          if(i===courses.length-1&&j===route.length-1){
            const before=await h.requests();
            await h.respond(modern([],"takeoutFinished"));
            await h.shell.locator(".mg-results").waitFor();
            assert.match(await h.shell.locator(".mg-results").textContent(),new RegExp(total+" Schl"));
            await h.page.waitForTimeout(800);
            assert.equal(await h.requests(),before);
          }else await h.cycle(modern([],"takeoutFinished"));
          visit=[];
        }
      }
    }
  }finally{await h.close();}
});
test("normal motion: batched physical darts keep final visit score visible through takeout and next player", {timeout:30000}, async()=>{
 const h=await harness("no-preference");try{
  await h.shell.locator(field("difficulty")).selectOption("hard");await h.start();await h.cycle(modern());
  const a=flatD(6,"singleInner","S",.15),b=flatD(6,"singleOuter","S",.25),c=flatD(20,"singleInner","S",.35);
  await h.cycle(modern([a,b,c]));assert.deepEqual(await h.players(),["3","0"]);assert.match(await h.shell.locator(field("game-notice")).innerText(),/PFEILE ENTNEHMEN/);
  assert.match(await h.turn(),/Spieler 1[\s\S]*3\/9/);
  await h.cycle(modern([a,b,c],"takeoutStarted","takeoutInProgress"));
  await h.cycle(modern([],"takeoutFinished"));assert.equal((await h.players())[0],"3");
  const next=flatD(20,"singleInner","S",.45);await h.cycle(modern([next]));assert.equal((await h.players())[0],"3");
  for(let i=0;i<16&&!/Spieler 2[\s\S]*1\/9/.test(await h.turn());i++){
   await h.cycle(modern([next]));assert.equal((await h.players())[0],"3","visual score must never roll back during old swing replay");
  }
  assert.match(await h.turn(),/Spieler 2[\s\S]*1\/9/);assert.deepEqual(await h.players(),["3","1"]);
  await h.cycle(modern([next]));assert.deepEqual(await h.players(),["3","1"]);
 }finally{await h.close();}
});

// Independent target-HUD verification through the actual mounted board adapter,
// including states that must suppress any suggestion (not a local UI fixture).
test("target HUD follows authoritative board correction and owner; no recommendation while blocked",{timeout:35000},async()=>{
 const h=await harness();try{
  const aim=h.shell.locator(".mg-aim"),course=createGolfCourses(5,"easy",0)[0],opts={difficulty:"easy"};
  const waiting=async()=>{await h.page.waitForFunction(()=>document.querySelector(".mg-aim")?.dataset.targetKind==="waiting");assert.equal(await aim.getAttribute("data-target-segment"),"");assert.equal(await h.shell.locator("[data-mg-field-guide]").count(),0);};
  const prepared=async pos=>{const target=targetDisplay(recommendGolfShot(course,pos,opts).shot);await h.page.waitForFunction(text=>document.querySelector(".mg-aim")?.dataset.targetKind==="recommendation"&&document.querySelector(".mg-aim")?.dataset.targetSegment===text,target.text);assert.equal(await aim.locator(".mg-target-number").textContent(),target.text);assert.equal(await aim.locator(".mg-target-zone").textContent(),target.ring);assert.equal(await h.shell.locator("[data-mg-field-guide]").count(),1);};
  await h.start();await waiting();await h.cycle(legacy([oldD(6,"Double","D",.2)]));await waiting();await h.cycle(legacy([],"Takeout finished"));await prepared(course.start);
  const a=flatD(6,"double","D",.2);await h.cycle(modern([a]));await prepared(simulateGolfShot(course,course.start,{number:6,bed:"double"},opts).end);
  await h.shell.locator(field("correct")).click();await h.shell.locator(field("correction-bed")).selectOption("outer");await h.shell.locator(field("correction")).locator('button[type="submit"]').click();await waiting();await h.cycle(modern([a]));await h.cycle(modern([a]));await prepared(simulateGolfShot(course,course.start,{number:6,bed:"outer"},opts).end);assert.deepEqual(await h.players(),["1","0"]);
  const b=flatD(20,"singleInner","S",.3),c=flatD(3,"singleInner","S",.4);await h.cycle(modern([a,b]));await h.cycle(modern([a,b,c]));await waiting();assert.deepEqual(await h.players(),["3","0"]);await h.cycle(modern([],"takeoutFinished"));await prepared(course.start);assert.match(await h.turn(),/Spieler 2/);
  await h.respond(modern([flatD(20,undefined)]));await h.page.waitForFunction(()=>document.querySelector(".mg-status-message")?.textContent.includes("VERBINDUNG UNTERBROCHEN"));await waiting();assert.deepEqual(await h.players(),["3","0"]);
 }finally{await h.close();}
});
test("rotated physical board segment follows exact world vector through fresh correction and next player",{timeout:25000},async()=>{
 const h=await harness();try{
  await h.shell.locator(field("layout")).selectOption("dogleg");const c=createGolfCourses(5,"easy",0,{firstLayout:"dogleg"})[0],opts={difficulty:"easy"},first=recommendGolfShot(c,c.start,opts).shot;
  assert.ok(Number.isInteger(c.orientation));await h.start();await h.cycle(modern());const canvas=h.shell.locator('.mg-course canvas'),aim=h.shell.locator('.mg-aim');assert.equal(await canvas.getAttribute('data-mg-orientation'),String(c.orientation));assert.equal(await aim.getAttribute('data-target-segment'),targetDisplay(first).text);
  const a=flatD(first.number,first.bed==="double"?"double":"singleOuter",first.bed==="double"?"D":"S",.2),expected=simulateGolfShot(c,c.start,first,opts).end;await h.cycle(modern([a]));
  const point=()=>h.shell.locator('[data-mg-active-ball]').evaluate(n=>({x:Number(n.dataset.x),y:Number(n.dataset.y)}));const near=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)<1e-6;
  await h.page.waitForFunction(()=>document.querySelector('.mg-status-message')?.textContent.includes('DEIN WURF'));assert.ok(near(await point(),expected));assert.deepEqual(await h.players(),["1","0"]);
  await h.shell.locator(field("correct")).click();assert.equal(await h.shell.locator(field("correction-number")).inputValue(),String(first.number));await h.shell.locator(field("correction-bed")).selectOption("inner");await h.shell.locator(field("correction")).locator('button[type="submit"]').click();await h.cycle(modern([a]));await h.cycle(modern([a]));
  const corrected=simulateGolfShot(c,c.start,{number:first.number,bed:"inner"},opts).end;await h.page.waitForFunction(p=>{const b=document.querySelector('[data-mg-active-ball]');return b&&Math.hypot(Number(b.dataset.x)-p.x,Number(b.dataset.y)-p.y)<1e-6;},corrected);assert.equal(await canvas.getAttribute('data-mg-orientation'),String(c.orientation));assert.deepEqual(await h.players(),["1","0"]);
  await h.cycle(modern([],"takeoutFinished"));assert.match(await h.turn(),/Spieler 1/);assert.match(await h.status(),/AUFNAHME FORTSETZEN/);assert.deepEqual(await h.players(),["1","0"]);assert.ok(near(await point(),corrected));assert.equal(await h.shell.locator(field("correct")).isDisabled(),true);const b=flatD(8,"singleInner","S",.3),d=flatD(11,"singleInner","S",.4);await h.cycle(modern([b]));await h.shell.locator(field("correct")).click();assert.deepEqual(await h.shell.locator(field("correction-index")).locator("option").evaluateAll(nodes=>nodes.map(n=>n.value)),["1"]);await h.shell.locator(field("correction-bed")).selectOption("outer");await h.shell.locator(field("correction")).locator('button[type="submit"]').click();await h.cycle(modern([b]));await h.cycle(modern([b]));assert.deepEqual(await h.players(),["2","0"]);await h.cycle(modern([b,d]));assert.deepEqual(await h.players(),["3","0"]);await h.cycle(modern([],"takeoutFinished"));assert.match(await h.turn(),/Spieler 2/);assert.equal(await canvas.getAttribute('data-mg-orientation'),String(c.orientation));assert.ok(near(await point(),c.start));assert.equal(await aim.getAttribute('data-target-segment'),targetDisplay(first).text);
 }finally{await h.close();}
});

test("physical mock MISS, outer Bull, Bullseye are exact three strokes; no early owner swap",{timeout:25000},async()=>{
 const h=await harness();try{await h.start();await h.cycle(modern());const c=createGolfCourses(5,"easy",0)[0],point=()=>h.shell.locator("[data-mg-active-ball]").evaluate(n=>({x:Number(n.dataset.x),y:Number(n.dataset.y)})),close=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-6;
 const miss={bed:"miss",segmentName:"MISS",segmentNumber:0,multiplier:0,points:0,coordsX:.8,coordsY:.7,cheated:false,failed:false},sb=flatD(25,"outerBull","S",.15),db=flatD(25,"innerBull","D",.25);
 let pos=c.start;await h.cycle(modern([miss]));assert.ok(close(await point(),pos));assert.deepEqual(await h.players(),["1","0"]);await h.cycle(modern([miss,sb]));pos=simulateGolfShot(c,pos,{number:25,bed:"sb"}).end;assert.ok(close(await point(),pos));assert.deepEqual(await h.players(),["2","0"]);await h.cycle(modern([miss,sb,db]));pos=simulateGolfShot(c,pos,{number:25,bed:"db"}).end;assert.ok(close(await point(),pos));assert.deepEqual(await h.players(),["3","0"]);assert.match(await h.status(),/PFEILE ENTNEHMEN/);assert.match(await h.turn(),/Spieler 1/);await h.cycle(modern([],"takeoutFinished"));assert.match(await h.turn(),/Spieler 2/);assert.deepEqual(await h.players(),["3","0"]);
 }finally{await h.close();}
});