import { PARTY_MUSIC_STREAMS } from "../src/shared/party-games/licensed-audio.js";
import { RETRO_DEFENSE_SPRITES } from "../src/features/retro-combat/defense-assets.js";
/* global window, document, RetroProduction, history, getComputedStyle, innerWidth, process */
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";

const fixtureUrl = "https://play.autodarts.com/fixture";
const imageUrl = "https://experiences.autodarts.com/public/retro-combat/fixture/media/cover.jpg";
const field = key => `[data-rc="${key}"]`;
const legacyFrame = (throws = [], event = "Throw detected", status = "Throw") =>
  ({ connected: true, running: true, status, event, numThrows: throws.length, throws });
const dart = (name, x) => ({ segment: { name }, coords: { x, y: 1 } });

test("actual Retro Combat registration tile: opt-in, exact physical snapshots and route-isolated teardown", { timeout: 60_000 }, async () => {
  const bundle = await build({ entryPoints: ["src/features/retro-combat/index.js"], bundle: true,
    write: false, format: "iife", globalName: "RetroProduction", platform: "browser" });
  const browser = await chromium.launch({ headless: true, args: ["--mute-audio"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  const unexpected = [], errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === fixtureUrl) return route.fulfill({ contentType: "text/html",
      body: `<html><body style="margin:0"><main id="host"><button id="native"><img src="${imageUrl}" alt="Retro Combat"></button></main><div id="native-board" role="img" aria-label="Dartboard" style="position:fixed;right:0;top:50px;width:180px;height:180px;z-index:2147483647;background:#f00;border-radius:100%"></div></body></html>` });
    if (url === imageUrl) return route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg"/>' });
    if(PARTY_MUSIC_STREAMS.retro.some(track=>track.url===url))return route.abort();unexpected.push(url); return route.abort();
  });
  const tile = page.locator("[data-xc-rc-local-tile]");
  const shell = page.locator(".rc-shell");
  const requests = () => page.evaluate(() => window.requests.length);
  const waitRequest = n => page.waitForFunction(count => window.requests.length >= count, n);
  const respond = raw => page.evaluate(raw => {
    const request = window.requests.at(-1);
    request.onload({ status: 200, responseText: JSON.stringify(raw), finalUrl: request.url });
  }, raw);
  try {
    await page.goto(fixtureUrl);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => {
      window.requests = []; window.aborts = 0;
      const options = { documentRef: document, windowRef: window,
        gmRequest(request) { window.requests.push(request); return { abort() { window.aborts++; } }; } };
      RetroProduction.mountRetroCombat({ ...options, config: { getFeatureConfig: () => ({ enabled: false }) } });
      window.disabledTileCount = document.querySelectorAll("[data-xc-rc-local-tile]").length;
      window.unmount = RetroProduction.mountRetroCombat({ ...options, config: { getFeatureConfig: () => ({ enabled: true }) } });
    });
    assert.equal(await page.evaluate(() => window.disabledTileCount), 0);
    assert.equal(await tile.count(), 1);
    assert.equal(await page.locator("#native").count(), 1);
    assert.equal(await shell.isVisible(), false);
    await tile.click();
    assert.equal(await shell.isVisible(), true);
    assert.equal(await page.locator("#native-board").isVisible(),false);
    assert.equal(await shell.locator(".xc-party-player-editor").count(),2);
    const kind=shell.locator(".xc-party-player-kind").last();await kind.selectOption("6");
    assert.equal(await shell.locator(".xc-party-player-speed").last().isVisible(),true);
    await kind.selectOption("human");
    assert.equal(await shell.locator(".xc-party-player-speed").last().isVisible(),false);
    assert.equal(await requests(), 0);
    await shell.locator(field("board-ip")).fill("192.168.1.50");
    await shell.locator(field("board-start")).click();
    await waitRequest(1);
    assert.deepEqual(await page.evaluate(() => { const r = window.requests[0]; return { url:r.url, method:r.method, anonymous:r.anonymous, redirect:r.redirect }; }),
      { url:"http://192.168.1.50:3180/api/state", method:"GET", anonymous:true, redirect:"error" });
    await respond(legacyFrame()); await waitRequest(2);
    // Chromium cannot resize its fullscreen window; exercise manual exit first,
    // then verify all normal-window overlay geometries without interrupting the visit.
    await page.waitForFunction(()=>document.fullscreenElement?.classList.contains("rc-shell"));
    await page.evaluate(()=>document.exitFullscreen());
    await page.waitForFunction(()=>!document.fullscreenElement);
    for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[1024,600],[1920,600]]){
      await page.setViewportSize({width,height});
      const p=await page.evaluate(()=>{const shell=document.querySelector(".rc-shell"),stage=document.querySelector(".rc-stage"),tray=document.querySelector(".rc-control-tray"),r=x=>{const b=x.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,b:b.bottom}};return {shell:r(shell),stage:r(stage),tray:r(tray),action:r(document.querySelector(".rc-action")),footer:r(document.querySelector(".rc-footer")),fighters:[...document.querySelectorAll(".rc-fighter")].map(r),scrollW:shell.scrollWidth,clientW:shell.clientWidth,scrollH:shell.scrollHeight,clientH:shell.clientHeight,hidden:getComputedStyle(document.querySelector("#native-board")).display,hit:shell.contains(document.elementFromPoint(innerWidth-4,70))};});
      assert.equal(p.shell.w,width);assert.equal(p.shell.h,height);assert.equal(p.shell.x,0);assert.equal(p.shell.y,0);assert.ok(p.stage.w>=width-2);assert.ok(p.stage.h>=height*.65);assert.ok(p.tray.b<=height+1);assert.ok(p.action.y>=p.footer.y-1&&p.action.b<=p.footer.b+1,"action strip must occupy its own footer row below fighters");assert.ok(p.fighters.every(f=>f.b<=p.action.y+1),"safety strip must not cover planted fighter feet");assert.ok(p.scrollH<=p.clientH+1);assert.ok(p.scrollW<=p.clientW+1);assert.equal(p.hidden,"none");assert.ok(p.hit);
      if(process.env.AD_RC_SCREENSHOTS)await page.screenshot({path:`${process.env.AD_RC_SCREENSHOTS}/retro-fullscreen-${width}x${height}.png`});
    }
    assert.equal(await shell.locator(field("sim")).isVisible(), false);
    assert.equal(await shell.locator(field("takeout")).isDisabled(), true);
    const a = dart("S18", 1), b = dart("D9", 2);
    await respond(legacyFrame([a])); await waitRequest(3);
    await respond(legacyFrame([a])); await waitRequest(4);
    assert.deepEqual(await shell.locator(field("darts")).locator("span").allTextContents(), ["S18", "–", "–"]);
    await respond(legacyFrame([a,b])); await waitRequest(5);
    assert.deepEqual(await shell.locator(field("darts")).locator("span").allTextContents(), ["S18", "D9", "–"]);
    // Early takeout after two exactly captured, same-score different-ring
    // darts remains a real handoff and never opens manual scoring controls.
    await respond(legacyFrame([], "Takeout finished")); await waitRequest(6);
    assert.deepEqual(await shell.locator(field("darts")).locator("span").allTextContents(), ["–", "–", "–"]);
    assert.equal(await shell.locator(field("sim")).isVisible(), false);
    assert.equal(await shell.locator(field("takeout")).isDisabled(), true);
    await page.evaluate(() => history.pushState({}, "", "/matches/fixture"));
    assert.equal(await shell.isVisible(), false);
    const count = await requests();
    assert.ok(await page.evaluate(() => window.aborts >= 1));
    await respond(legacyFrame([dart("T20", 3)]));
    await page.waitForTimeout(700);
    assert.equal(await requests(), count);
    await page.evaluate(() => window.unmount());
    assert.equal(await tile.count(), 0);
    assert.equal(await page.locator("#native").count(), 1);
    assert.equal(await shell.count(), 0);
    assert.deepEqual(unexpected, []);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

// Real local menu entry, simulated segments only. Compare full- and reduced-motion
// chip feedback with genuine attack, recovery, Bullseye and misses.
test("Retro Combat off-target hits are blocked with zero HP in full and reduced motion", { timeout: 45_000 }, async () => {
  const bundle = await build({ entryPoints: ["src/features/retro-combat/index.js"], bundle: true, write: false,
    format: "iife", globalName: "RetroProduction", platform: "browser" });
  const browser = await chromium.launch({ headless: true, args: ["--mute-audio"] });
  const errors = [], unexpected = [];
  try {
    for (const [width,height,motion] of [[1280,720,"no-preference"],[1024,600,"reduce"]]) {
      const page = await browser.newPage({ viewport: { width,height }, reducedMotion: motion });
      page.on("pageerror",error=>errors.push(error.message));
      await page.route("**/*",route=>{
        const url=route.request().url();
        if(url===fixtureUrl)return route.fulfill({ contentType:"text/html",body:`<html><body style="margin:0"><main><button><img src="${imageUrl}" alt="Retro Combat"></button></main></body></html>` });
        if(url===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
        if(PARTY_MUSIC_STREAMS.retro.some(track=>track.url===url))return route.abort();unexpected.push(url);return route.abort();
      });
      await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});
      await page.evaluate(()=>{Math.random=()=>7/0x100000000;window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("Demo must not access the board");}});});
      await page.locator("[data-xc-rc-local-tile]").click();
      const el=key=>page.locator(field(key));
      const idle=()=>page.waitForFunction(()=>document.querySelector("[data-rc=impact]")?.hidden);
      const fire=async segment=>{await el("segment").fill(segment);await el("fire").click();};
      const numbers=async key=>(await el(key).locator(".rc-number").allTextContents()).map(Number);
      await el("start").click();await idle();
      const attack=await numbers("attack"),heal=await numbers("recovery");
      const off=Array.from({length:20},(_,i)=>i+1).find(n=>!attack.includes(n)&&!heal.includes(n));assert.ok(off);
      const active=Number(await el("stage").getAttribute("data-active-player")),defender=1-active;
      assert.equal(attack.length,3);assert.equal(heal.length,3);
      for(const ring of ["S","D","T"]){
        await fire(ring+off);await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="BLOCKIERT");
        assert.equal(await el("health-"+defender).textContent(),"100");assert.equal(await el("fx").isVisible(),false);
        assert.equal(await el("stage").evaluate(n=>n.classList.contains("is-shake")),false);
        if(motion==="no-preference"){const defense=ring==="D"?"blockLow":"blockHigh",low=ring==="D";await page.waitForFunction(({a,d,defense,low,defURL,attackURL})=>{const target=document.querySelector("[data-rc=fighter-"+d+"]"),attacker=document.querySelector("[data-rc=fighter-"+a+"]"),spark=document.querySelector("[data-rc=block-spark]");return !spark.hidden&&target.dataset.pose===defense&&target.src===defURL&&target.naturalWidth>0&&(!low||(attacker.dataset.pose==="lowAttack"&&attacker.src===attackURL&&attacker.naturalWidth>0));},{a:active,d:defender,defense,low,defURL:RETRO_DEFENSE_SPRITES.tidal[defense].url,attackURL:RETRO_DEFENSE_SPRITES.inferno.lowAttack.url});if(process.env.AD_RC_SCREENSHOTS)await page.screenshot({path:process.env.AD_RC_SCREENSHOTS+"/block-"+ring+"-"+width+"x"+height+".png"});}
        await idle();
      }
      assert.equal(await el("health-"+defender).textContent(),"100");await el("takeout").click();
      const attack2=await numbers("attack");await fire("T"+attack2[0]);await page.waitForFunction(index=>document.querySelector("[data-rc=health-"+index+"]")?.textContent==="80",active);await idle();
      await fire("D"+attack2[0]);await page.waitForFunction(index=>document.querySelector("[data-rc=health-"+index+"]")?.textContent==="68",active);assert.equal(await el("perfect").textContent(),"PERFECT –");await idle();
      await fire("DB");await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="BLOCKIERT");await idle();
      assert.equal(await el("health-"+active).textContent(),"68");
      await page.evaluate(()=>window.unmount());assert.equal(await page.locator(".rc-shell").count(),0);await page.close();
    }
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  } finally {await browser.close();}
});
// Actual menu entry and real owning game path, never a real board request.
test("Perfect Combo shows target progress, character special, exact bonus HP and safe undo in live/demo", { timeout: 60_000 }, async () => {
  const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});
  const browser=await chromium.launch({headless:true,args:["--mute-audio"]});const errors=[],unexpected=[];
  try {
    for(const [difficulty,width,height,motion,board] of [["easy",1280,720,"no-preference",false],["medium",1024,600,"reduce",true],["hard",1920,1080,"reduce",false]]){
      const page=await browser.newPage({viewport:{width,height},reducedMotion:motion});page.on("pageerror",e=>errors.push(e.message));
      await page.route("**/*",route=>{const url=route.request().url();if(url===fixtureUrl)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main><button><img src="${imageUrl}" alt="Retro Combat"></button></main></body></html>`});if(url===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});if(PARTY_MUSIC_STREAMS.retro.some(track=>track.url===url))return route.abort();unexpected.push(url);return route.abort();});
      await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});
      await page.evaluate(()=>{window.requests=[];window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(r){window.requests.push(r);return{abort(){}};}});});
      await page.locator("[data-xc-rc-local-tile]").click();const el=key=>page.locator(field(key));await el("difficulty").selectOption(difficulty);
      const idle=()=>page.waitForFunction(()=>document.querySelector("[data-rc=impact]")?.hidden);
      const waitRequests=n=>page.waitForFunction(count=>window.requests.length>=count,n);
      const respond=raw=>page.evaluate(raw=>{const r=window.requests.at(-1);r.onload({status:200,responseText:JSON.stringify(raw),finalUrl:r.url});},raw);
      if(board){await el("board-ip").fill("192.168.1.50");await el("board-start").click();await waitRequests(1);await respond(legacyFrame());await waitRequests(2);assert.equal(await el("sim").isVisible(),false);}else await el("start").click();
      await idle();const active=Number(await el("stage").getAttribute("data-active-player")),defender=1-active;
      const attack=(await el("attack").locator(".rc-number").allTextContents()).map(Number);assert.equal(attack.length,3);assert.equal(await el("recovery").locator(".rc-number").count(),3);
      assert.equal(await el("perfect").textContent(),"PERFECT 0/3");const order=attack;
      const segments=order.map((n,i)=>["S","D","T"][i]+n);const frames=[];
      for(let i=0;i<3;i++){
        if(board){await waitRequests(i+2);frames.push(dart(segments[i],i+1));await respond(legacyFrame(frames));}else{await el("segment").fill(segments[i]);await el("fire").click();}
        const want=i===2?"3/3 BONUS BEREIT":`PERFECT ${i+1}/3`;assert.equal(await el("perfect").textContent(),want);
        assert.equal(await el("attack").locator(".is-perfect-hit").count(),new Set(order.slice(0,i+1)).size);
        const expected=[93,81,51][i];
        if(i===2){await page.waitForFunction(({index})=>document.querySelector("[data-rc=health-"+index+"]")?.textContent==="61",{index:defender});await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="PERFECT COMBO");if(motion==="no-preference") {assert.equal(await el(`health-${defender}`).textContent(),"61");await el("fx").waitFor({state:"visible"});}}
        await page.waitForFunction(({index,value})=>document.querySelector(`[data-rc=health-${index}]`)?.textContent===String(value),{index:defender,value:expected});
        if(i===2){assert.match(await el("impact-detail").textContent(),/10 HP Gegner.*Bonus: 10 HP/);const geometry=await el("perfect").evaluate(n=>{const r=n.getBoundingClientRect(),b=n.closest(".rc-box").getBoundingClientRect();return {w:r.width,h:r.height,fit:r.left>=b.left&&r.right<=b.right+1&&r.bottom<=b.bottom+1};});assert.ok(geometry.fit);if(process.env.AD_RC_SCREENSHOTS)await page.screenshot({path:`${process.env.AD_RC_SCREENSHOTS}/retro-perfect-${difficulty}-${width}x${height}.png`});}
        await idle();
      }
      if(board){assert.equal(await el("action-title").textContent(),"PFEILE ABZIEHEN");await waitRequests(5);await respond(legacyFrame([],"Takeout finished"));await waitRequests(6);assert.equal(await el("perfect").textContent(),"PERFECT 0/3");assert.equal(await el("sim").isVisible(),false);}
      else{await el("undo").click();assert.equal(await el(`health-${defender}`).textContent(),"81");assert.equal(await el("perfect").textContent(),"PERFECT 2/3");await el("segment").fill("MISS");await el("fire").click();assert.equal(await el("perfect").textContent(),"PERFECT –");await idle();assert.equal(await el(`health-${defender}`).textContent(),"81");}
      await page.evaluate(()=>window.unmount());assert.equal(await page.locator(".rc-shell").count(),0);await page.close();
    }
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  }finally{await browser.close();}
});
test("actual production healing combo, highlighted finisher retry and confirmed victory",{timeout:45000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]});const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"reduce"});const errors=[];page.on("pageerror",error=>errors.push(error.message));
 try{await page.route("**/*",route=>{const url=route.request().url();if(url===fixtureUrl)return route.fulfill({contentType:"text/html",body:"<html><body><main><button><img src=\""+imageUrl+"\" alt=\"Retro Combat\"></button></main></body></html>"});if(url===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:"<svg/>"});return route.abort();});
 await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{Math.random=()=>7/0x100000000;window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("Simulation may not access board");}});});
 await page.locator("[data-xc-rc-local-tile]").click();const el=key=>page.locator(field(key));await el("start").click();const idle=()=>page.waitForFunction(()=>document.querySelector("[data-rc=impact]")?.hidden);await idle();const starter=Number(await el("stage").getAttribute("data-active-player")),rival=1-starter;
 const health=(i)=>el("health-"+i).textContent();const targets=async key=>(await el(key).locator(".rc-number").allTextContents()).map(Number);
 const fire=async segment=>{await el("segment").fill(segment);await el("fire").click();await page.waitForFunction(()=>!document.querySelector("[data-rc=impact]")?.hidden);};
 const turn=async(key,rings)=>{const nums=await targets(key);assert.equal(nums.length,3);for(let i=0;i<rings.length;i++){await fire(rings[i]+nums[i]);if(i===rings.length-1)return;await idle();}};
 await turn("attack",["D","T","S"]);await idle();assert.equal(await health(rival),"38");await el("takeout").click();
 await turn("recovery",["D","T","S"]);await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="PERFECT HEAL");assert.match(await el("perfect-heal").textContent(),/^(3\/3 BONUS BEREIT|PERFECT 3\/3 \u2713)$/);assert.match(await el("impact-detail").textContent(),/21 HP selbst.*Bonus: 10 HP/);await idle();assert.equal(await health(rival),"77");await el("takeout").click();
 await turn("attack",["T","T","T"]);await idle();assert.equal(await health(rival),"7");await el("takeout").click();
 await turn("attack",["D","T","S"]);await idle();assert.equal(await health(starter),"38");await el("takeout").click();
 await turn("attack",["T"]);await page.waitForFunction(()=>document.querySelector(".is-finisher-target")!==null);assert.equal(await health(rival),"0");const target=(await el("attack").locator(".is-finisher-target").textContent()).trim();assert.ok([...(await targets("attack"))].includes(Number(target)));
 await fire("MISS");await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="FINISHER VERFEHLT");await idle();assert.equal((await el("attack").locator(".is-finisher-target").textContent()).trim(),target);
 await el("segment").fill("D"+target);await el("fire").click();await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="FINISHER");await idle();await el("takeout").click();await page.waitForFunction(()=>document.querySelector("[data-rc=prompt-title]")?.textContent==="MATCHSIEGER");assert.equal(await health(rival),"0");assert.deepEqual(errors,[]);await page.evaluate(()=>window.unmount());
 }finally{await browser.close();}
});

test("physical burst snapshot is immediately visible, owns darts until confirmed removal, keeps contact HP asynchronous",{timeout:30000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]});const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"no-preference"});const errors=[];page.on("pageerror",e=>errors.push(e.message));
 try{await page.route("**/*",route=>{const url=route.request().url();if(url===fixtureUrl)return route.fulfill({contentType:"text/html",body:`<html><body><main><button><img src="${imageUrl}" alt="Retro Combat"></button></main></body></html>`});if(url===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:"<svg/>"});return route.abort();});
 await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{Math.random=()=>7/0x100000000;window.requests=[];window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(r){window.requests.push(r);return {abort(){}};}});});
 await page.locator("[data-xc-rc-local-tile]").click();const el=key=>page.locator(field(key));const waitRequests=n=>page.waitForFunction(count=>window.requests.length>=count,n);
 const respond=raw=>page.evaluate(raw=>{const r=window.requests.at(-1);r.onload({status:200,responseText:JSON.stringify(raw),finalUrl:r.url});return {darts:[...document.querySelectorAll('[data-rc="darts"] span')].map(e=>e.textContent),hp:document.querySelector('[data-rc="health-1"]').textContent,player:document.querySelector('[data-rc="stage"]').dataset.activePlayer};},raw);
 await el("board-ip").fill("192.168.1.50");await el("board-start").click();await waitRequests(1);await respond(legacyFrame());await waitRequests(2);
 const targets=(await el("attack").locator(".rc-number").allTextContents()).map(Number);const segments=targets.map((n,i)=>["D","T","S"][i]+n);const frames=segments.map((x,i)=>dart(x,i+1));
 const instant=await respond(legacyFrame(frames));assert.deepEqual(instant.darts,segments);assert.equal(instant.hp,"100");assert.equal(instant.player,"0");await waitRequests(3);const duplicated=await respond(legacyFrame(frames));assert.deepEqual(duplicated.darts,segments);assert.equal(duplicated.player,"0");assert.equal(await el("action-title").textContent(),"PFEILE ABZIEHEN");await waitRequests(4);
 const taken=await respond(legacyFrame([],"Takeout finished"));assert.equal(taken.player,"1");assert.deepEqual(taken.darts,["\u2013","\u2013","\u2013"]);await page.waitForFunction(()=>document.querySelector('[data-rc="health-1"]').textContent==="38");assert.equal(await el("sim").isVisible(),false);assert.deepEqual(errors,[]);await page.evaluate(()=>window.unmount());
 }finally{await browser.close();}
});

test("unblocked highpunch/highkick contact and low-leg recoil in actual production, hard-mode Single base remains ordinary",{timeout:40000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});const browser=await chromium.launch({headless:true,args:["--mute-audio"]});
 try{for(const seed of [9,7]){const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:"no-preference"});const errors=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>{const u=route.request().url();if(u===fixtureUrl)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main><button><img src="${imageUrl}" alt="Retro Combat"></button></main></body></html>`});if(u===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:"<svg/>"});return route.abort();});
 await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(seed=>{Math.random=()=>seed/0x100000000;window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("No physical board");}});},seed);await page.locator("[data-xc-rc-local-tile]").click();const el=key=>page.locator(field(key));await el("difficulty").selectOption("hard");await el("start").click();const idle=()=>page.waitForFunction(()=>document.querySelector('[data-rc="impact"]').hidden);await idle();const nums=(await el("attack").locator(".rc-number").allTextContents()).map(Number);const poses=seed===9?["highpunch","roundhouse","roundhouse"]:["roundhouse","lowAttack","jumpkick"];
 for(let i=0;i<3;i++){await el("segment").fill("S"+nums[i]);await el("fire").click();if(i===2)assert.equal(await el("perfect").textContent(),"3/3 BONUS BEREIT");await page.waitForFunction(pose=>document.querySelector('[data-rc="fighter-0"]').dataset.pose===pose&&!document.querySelector('[data-rc="block-spark"]').hidden,poses[i]);const title=await el("impact-title").textContent();if(seed===9&&i===2)assert.equal(title,"HOHER TRITT");if(process.env.AD_RC_SCREENSHOTS)await page.screenshot({path:`${process.env.AD_RC_SCREENSHOTS}/unblocked-${seed}-${i}-${poses[i]}.png`});if(poses[i]==="lowAttack"){await page.waitForFunction(()=>document.querySelector('[data-rc="fighter-1"]').dataset.pose==="legHit");if(process.env.AD_RC_SCREENSHOTS)await page.screenshot({path:`${process.env.AD_RC_SCREENSHOTS}/unblocked-leg-recoil.png`});}await idle();}
 assert.equal(await el("health-1").textContent(),"69");assert.deepEqual(errors,[]);await page.evaluate(()=>window.unmount());await page.close();}}
 finally{await browser.close();}
});

test("manual correction through real production UI while a mocked physical combo is animating",{timeout:40000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});const browser=await chromium.launch({headless:true,args:["--mute-audio"]});const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"no-preference"});const errors=[];page.on("pageerror",e=>errors.push(e.message));
 try{await page.route("**/*",route=>{const u=route.request().url();if(u===fixtureUrl)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main><button><img src="${imageUrl}" alt="Retro Combat"></button></main></body></html>`});if(u===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:"<svg/>"});return route.abort();});
 await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{Math.random=()=>7/0x100000000;window.requests=[];window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(r){window.requests.push(r);return {abort(){}};}});});
 await page.locator("[data-xc-rc-local-tile]").click();const el=key=>page.locator(field(key));const count=()=>page.evaluate(()=>window.requests.length);const waitRequests=n=>page.waitForFunction(count=>window.requests.length>=count,n);const respond=raw=>page.evaluate(raw=>{const r=window.requests.at(-1);r.onload({status:200,responseText:JSON.stringify(raw),finalUrl:r.url});},raw);
 await el("board-ip").fill("192.168.1.50");await el("board-start").click();await waitRequests(1);await respond(legacyFrame());await waitRequests(2);const nums=(await el("attack").locator(".rc-number").allTextContents()).map(Number);const segments=nums.map((n,i)=>["D","T","S"][i]+n);const frames=segments.map((seg,i)=>dart(seg,i+1));await respond(legacyFrame(frames));await el("correct").waitFor({state:"visible"});assert.equal(await el("perfect").textContent(),"3/3 BONUS BEREIT");
 const correct=async(i,seg,expected)=>{await el("correct").click();await el("correction-dart").selectOption(String(i));await el("correction-segment").fill(seg);await el("correction-save").click();await page.waitForFunction(()=>document.querySelector('[data-rc="action-title"]').textContent.includes("KORREKTUR"));assert.equal(await el("sim").isVisible(),false);let n=await count();await respond(legacyFrame(frames));await waitRequests(n+1);if(await el("action-title").textContent()==="KORREKTUR WIRD GEPR\u00dcFT"){await respond(legacyFrame(frames));}await page.waitForFunction(expected=>document.querySelector('[data-rc="health-1"]').textContent===String(expected),expected);assert.equal(await el("impact").isVisible(),false);};
 await correct(0,"MISS",68);assert.deepEqual(await el("darts").locator("span").allTextContents(),["MISS",segments[1],segments[2]]);assert.match(await el("perfect").textContent(),/^PERFECT /);assert.equal(await el("stage").getAttribute("data-active-player"),"0");await waitRequests((await count())+1);await correct(1,"S"+nums[0],81);assert.deepEqual(await el("darts").locator("span").allTextContents(),["MISS","S"+nums[0],segments[2]]);await page.waitForTimeout(500);assert.equal(await el("health-1").textContent(),"81");assert.equal(await el("impact").isVisible(),false);assert.equal(await el("stage").getAttribute("data-active-player"),"0");assert.deepEqual(errors,[]);await page.evaluate(()=>window.unmount());
 }finally{await browser.close();}
});

test("manual simulation correction rebuilds combo, capped healing, KO and already accepted cosmetic dart",{timeout:50000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});const browser=await chromium.launch({headless:true,args:["--mute-audio"]});const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"no-preference"});const errors=[];page.on("pageerror",e=>errors.push(e.message));
 try{await page.route("**/*",route=>{const u=route.request().url();if(u===fixtureUrl)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main><button><img src="${imageUrl}" alt="Retro Combat"></button></main></body></html>`});if(u===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:"<svg/>"});return route.abort();});await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{Math.random=()=>7/0x100000000;window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("No physical board");}});});
 await page.locator("[data-xc-rc-local-tile]").click();const el=key=>page.locator(field(key));const targets=async key=>(await el(key).locator(".rc-number").allTextContents()).map(Number);const fire=async segment=>{await el("segment").fill(segment);await el("fire").click();};const turn=async(key,rings)=>{const ns=await targets(key);const segs=rings.map((r,i)=>r+ns[i]);for(const seg of segs)await fire(seg);return segs;};const health=()=>el("health-1").textContent();const edit=async(i,seg)=>{await el("correct").click();await el("correction-dart").selectOption(String(i));await el("correction-segment").fill(seg);await el("correction-save").click();await el("correction").waitFor({state:"hidden"});};
 await el("start").click();const start=await turn("attack",["D","T","S"]);await edit(2,"MISS");assert.equal(await health(),"68");assert.match(await el("perfect").textContent(),/^PERFECT /);await el("takeout").click();const heals=await turn("recovery",["T","T","T"]);await edit(1,"MISS");assert.equal(await health(),"90");await edit(1,heals[1]);assert.equal(await health(),"100");assert.equal(await el("perfect-heal").textContent(),"PERFECT 3/3 \u2713");
 await el("quit").click();await el("start").click();await turn("attack",["D","T","S"]);await el("takeout").click();for(let i=0;i<3;i++)await fire("MISS");await el("takeout").click();const ko=await turn("attack",["T","T"]);const highlighted=el("attack").locator(".is-finisher-target");assert.equal(await highlighted.count(),1);await edit(1,"MISS");assert.equal(await health(),"18");assert.equal(await highlighted.count(),0);assert.equal(await el("prompt").isVisible(),false);await edit(1,ko[1]);assert.equal(await health(),"0");assert.equal(await highlighted.count(),1);assert.match(await el("action-detail").textContent(),/^1 Dart/);const fin=Number(await highlighted.textContent());await fire("D"+fin);assert.equal(await highlighted.count(),0);await edit(1,"MISS");assert.equal(await health(),"6");assert.equal(await highlighted.count(),0);assert.equal(await el("prompt").isVisible(),false);assert.equal(await el("wins-0").textContent(),"0 RUNDENSIEGE");assert.equal(await el("action-title").textContent(),"PFEILE ABZIEHEN");assert.ok(start.length===3);assert.deepEqual(errors,[]);await page.evaluate(()=>window.unmount());
 }finally{await browser.close();}
});

test("four-character MISS and three-character dart segments fit at both required landscape sizes",{timeout:20000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});const browser=await chromium.launch({headless:true,args:["--mute-audio"]});try{for(const viewport of [{width:1024,height:600},{width:1920,height:1080}]){const page=await browser.newPage({viewport,reducedMotion:"reduce"});await page.route("**/*",route=>{const u=route.request().url();if(u===fixtureUrl)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main><button><img src="${imageUrl}" alt="Retro Combat"></button></main></body></html>`});if(u===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:"<svg/>"});return route.abort();});await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("No physical board");}});});await page.locator("[data-xc-rc-local-tile]").click();const el=key=>page.locator(field(key));await el("start").click();for(const segment of ["MISS","D25","T20"]){await el("segment").fill(segment);await el("fire").click();}const fit=await el("darts").locator("span").evaluateAll(nodes=>nodes.map(n=>{const range=document.createRange();range.selectNodeContents(n);return{label:n.textContent,slot:n.getBoundingClientRect().width,text:range.getBoundingClientRect().width,scroll:n.scrollWidth,client:n.clientWidth}}));assert.deepEqual(fit.map(x=>x.label),["MISS","D25","T20"]);assert.ok(fit.every(x=>x.text+2<=x.slot&&x.scroll<=x.client+1),JSON.stringify({viewport,fit}));if(process.env.AD_RC_SCREENSHOTS)await page.screenshot({path:`${process.env.AD_RC_SCREENSHOTS}/dart-labels-${viewport.width}x${viewport.height}.png`});await page.evaluate(()=>window.unmount());await page.close();}}
 finally{await browser.close();}
});

test("accepted MISS feedback stays legible after animation at both landscape sizes and never blocks input",{timeout:30000},async()=>{
 const bundle=await build({entryPoints:["src/features/retro-combat/index.js"],bundle:true,write:false,format:"iife",globalName:"RetroProduction",platform:"browser"});const browser=await chromium.launch({headless:true,args:["--mute-audio"]});try{for(const viewport of [{width:1024,height:600},{width:1920,height:1080}]){const page=await browser.newPage({viewport,reducedMotion:"no-preference"});const errors=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>{const u=route.request().url();if(u===fixtureUrl)return route.fulfill({contentType:"text/html",body:`<html><body style="margin:0"><main><button><img src="${imageUrl}" alt="Retro Combat"></button></main></body></html>`});if(u===imageUrl)return route.fulfill({contentType:"image/svg+xml",body:"<svg/>"});return route.abort();});await page.goto(fixtureUrl);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{Math.random=()=>7/0x100000000;window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("No physical board");}});});await page.locator("[data-xc-rc-local-tile]").click();const el=key=>page.locator(field(key));await el("start").click();await page.waitForFunction(()=>document.querySelector('[data-rc="impact"]').hidden);await el("segment").fill("MISS");await el("fire").click();await page.waitForFunction(()=>!document.querySelector('[data-rc="block-spark"]').hidden);const contact=await page.evaluate(()=>performance.now());await page.waitForTimeout(1000);assert.equal(await el("impact-title").textContent(),"BLOCKIERT");assert.match(await el("impact-detail").textContent(),/MISS/);assert.equal(await el("impact").isVisible(),true);assert.equal(await el("fire").isEnabled(),true);assert.equal(await el("health-1").textContent(),"100");if(process.env.AD_RC_SCREENSHOTS)await page.screenshot({path:`${process.env.AD_RC_SCREENSHOTS}/held-MISS-${viewport.width}x${viewport.height}.png`});await page.waitForFunction(()=>document.querySelector('[data-rc="impact"]').hidden);const dwell=await page.evaluate(()=>performance.now())-contact;assert.ok(dwell>=1600&&dwell<=2300,JSON.stringify({viewport,dwell}));const n=Number((await el("attack").locator(".rc-number").allTextContents())[0]);await el("segment").fill("S"+n);await el("fire").click();await el("segment").fill("D"+n);await el("fire").click();assert.deepEqual(await el("darts").locator("span").allTextContents(),["MISS","S"+n,"D"+n]);assert.deepEqual(errors,[]);await page.evaluate(()=>window.unmount());await page.close();}}
 finally{await browser.close();}
});
