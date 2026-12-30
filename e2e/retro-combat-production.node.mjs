import { PARTY_MUSIC_STREAMS } from "../src/shared/party-games/licensed-audio.js";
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
    for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[1024,600],[1920,600]]){
      await page.setViewportSize({width,height});
      const p=await page.evaluate(()=>{const shell=document.querySelector(".rc-shell"),stage=document.querySelector(".rc-stage"),tray=document.querySelector(".rc-control-tray"),r=x=>{const b=x.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,b:b.bottom}};return {shell:r(shell),stage:r(stage),tray:r(tray),action:r(document.querySelector(".rc-action")),footer:r(document.querySelector(".rc-footer")),scrollW:shell.scrollWidth,clientW:shell.clientWidth,scrollH:shell.scrollHeight,clientH:shell.clientHeight,hidden:getComputedStyle(document.querySelector("#native-board")).display,hit:shell.contains(document.elementFromPoint(innerWidth-4,70))};});
      assert.equal(p.shell.w,width);assert.equal(p.shell.h,height);assert.equal(p.shell.x,0);assert.equal(p.shell.y,0);assert.ok(p.stage.w>=width-2);assert.ok(p.stage.h>=height*.65);assert.ok(p.tray.b<=height+1);assert.ok(p.action.b<=p.footer.y+1,"action prompt must not be obscured by footer");assert.ok(p.scrollH<=p.clientH+1);assert.ok(p.scrollW<=p.clientW+1);assert.equal(p.hidden,"none");assert.ok(p.hit);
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
test("Retro Combat chip hits use a short light jab, exact HP, and no big-hit animation in production", { timeout: 45_000 }, async () => {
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
      await page.evaluate(()=>{window.unmount=RetroProduction.mountRetroCombat({documentRef:document,windowRef:window,config:{getFeatureConfig:()=>({enabled:true})},gmRequest(){throw Error("Demo must not access the board");}});});
      await page.locator("[data-xc-rc-local-tile]").click();
      const el=key=>page.locator(field(key));
      const idle=()=>page.waitForFunction(()=>document.querySelector("[data-rc=impact]")?.hidden);
      const fire=async segment=>{await el("segment").fill(segment);await el("fire").click();};
      const numbers=async key=>(await el(key).locator(".rc-number").allTextContents()).map(Number);
      await el("start").click();await idle();
      const attack=await numbers("attack"),heal=await numbers("recovery");
      const off=Array.from({length:20},(_,i)=>i+1).find(n=>!attack.includes(n)&&!heal.includes(n));assert.ok(off);
      const active=Number(await el("stage").getAttribute("data-active-player"));const defender=1-active;let expected=100;
      for(const [ring,damage] of [["S",1],["D",2],["T",3]]){
        await fire(ring+off);expected-=damage;
        await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="NEBENTREFFER");
        if(motion==="no-preference")assert.equal(await el(`health-${defender}`).textContent(),String(expected+damage),"HP must wait for light jab contact");
        await page.waitForFunction(({index,value})=>document.querySelector(`[data-rc=health-${index}]`)?.textContent===String(value),{index:defender,value:expected});
        assert.match(await el("impact-detail").textContent(),new RegExp(`Angriffsziel verfehlt.*\\u2212${damage} HP Gegner`));
        assert.ok(await el("impact").evaluate(n=>n.classList.contains("is-chip")));
        assert.equal(await el("fx").isVisible(),false);assert.equal(await el("stage").evaluate(n=>n.classList.contains("is-shake")),false);
        const geometry=await el("impact").evaluate(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,fit:n.scrollWidth<=n.clientWidth+1,unit:Number.parseFloat(getComputedStyle(n).fontSize)};});
        assert.ok(geometry.x>=0&&geometry.y>=0&&geometry.right<=width+1&&geometry.bottom<=height+1&&geometry.fit);
        if(process.env.AD_RC_SCREENSHOTS&&ring==="T")await page.screenshot({path:`${process.env.AD_RC_SCREENSHOTS}/retro-nebentreffer-${width}x${height}.png`});
        await idle();
      }
      assert.equal(await el(`health-${defender}`).textContent(),"94");await el("takeout").click();
      const attack2=await numbers("attack");await fire(`T${attack2[0]}`);
      await page.waitForFunction(()=>!document.querySelector("[data-rc=impact]").hidden);
      assert.equal(await el("impact").evaluate(n=>n.classList.contains("is-chip")),false);
      assert.notEqual(await el("impact-title").textContent(),"NEBENTREFFER");
      if(motion==="no-preference")await el("fx").waitFor({state:"visible"});
      await page.waitForFunction(index=>document.querySelector(`[data-rc=health-${index}]`)?.textContent==="80",active);
      if(process.env.AD_RC_SCREENSHOTS)await page.screenshot({path:`${process.env.AD_RC_SCREENSHOTS}/retro-attack-${width}x${height}.png`});
      await idle();
      const recovery2=await numbers("recovery");await fire(`S${recovery2[0]}`);await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="HEILUNG");assert.equal(await el("impact").evaluate(n=>n.classList.contains("is-chip")),false);await idle();
      await fire("MISS");await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="VORBEI");assert.equal(await el("impact").evaluate(n=>n.classList.contains("is-chip")),false);await idle();
      await el("takeout").click();await fire("DB");await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="BULLSEYE");assert.equal(await el("impact").evaluate(n=>n.classList.contains("is-chip")),false);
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
    for(const [difficulty,width,height,motion,board] of [["easy",1280,720,"no-preference",false],["medium",1024,600,"reduce",true],["hard",1920,600,"reduce",false]]){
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
      const attack=(await el("attack").locator(".rc-number").allTextContents()).map(Number);assert.equal(attack.length,{easy:3,medium:2,hard:1}[difficulty]);
      assert.equal(await el("perfect").textContent(),"PERFECT 0/3");const order=difficulty==="easy"?attack:difficulty==="medium"?[attack[0],attack[0],attack[1]]:[attack[0],attack[0],attack[0]];
      const segments=order.map((n,i)=>["S","D","T"][i]+n);const frames=[];
      for(let i=0;i<3;i++){
        if(board){await waitRequests(i+2);frames.push(dart(segments[i],i+1));await respond(legacyFrame(frames));}else{await el("segment").fill(segments[i]);await el("fire").click();}
        const want=i===2?"PERFECT 3/3 ✓":`PERFECT ${i+1}/3`;assert.equal(await el("perfect").textContent(),want);
        assert.equal(await el("attack").locator(".is-perfect-hit").count(),new Set(order.slice(0,i+1)).size);
        const expected=[93,81,51][i];
        if(i===2){await page.waitForFunction(()=>document.querySelector("[data-rc=impact-title]")?.textContent==="PERFECT COMBO");if(motion==="no-preference") {assert.equal(await el(`health-${defender}`).textContent(),"81");await el("fx").waitFor({state:"visible"});}}
        await page.waitForFunction(({index,value})=>document.querySelector(`[data-rc=health-${index}]`)?.textContent===String(value),{index:defender,value:expected});
        if(i===2){assert.match(await el("impact-detail").textContent(),/30 HP Gegner.*Bonus: 10 HP/);const geometry=await el("perfect").evaluate(n=>{const r=n.getBoundingClientRect(),b=n.closest(".rc-box").getBoundingClientRect();return {w:r.width,h:r.height,fit:r.left>=b.left&&r.right<=b.right+1&&r.bottom<=b.bottom+1};});assert.ok(geometry.fit);if(process.env.AD_RC_SCREENSHOTS)await page.screenshot({path:`${process.env.AD_RC_SCREENSHOTS}/retro-perfect-${difficulty}-${width}x${height}.png`});}
        await idle();
      }
      if(board){assert.equal(await el("action-title").textContent(),"PFEILE ABZIEHEN");await waitRequests(5);await respond(legacyFrame([],"Takeout finished"));await waitRequests(6);assert.equal(await el("perfect").textContent(),"PERFECT 0/3");assert.equal(await el("sim").isVisible(),false);}
      else{await el("undo").click();assert.equal(await el(`health-${defender}`).textContent(),"81");assert.equal(await el("perfect").textContent(),"PERFECT 2/3");await el("segment").fill("MISS");await el("fire").click();assert.equal(await el("perfect").textContent(),"PERFECT –");await idle();assert.equal(await el(`health-${defender}`).textContent(),"81");}
      await page.evaluate(()=>window.unmount());assert.equal(await page.locator(".rc-shell").count(),0);await page.close();
    }
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  }finally{await browser.close();}
});