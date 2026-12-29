/* global process, window, document, RetroFixture, RetroAssets, history, AudioContext, Image, atob, console */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { Buffer } from "node:buffer";
import { existsSync } from "node:fs";
import path from "node:path";

// Explicit offline browser fixture. No real board, Autodarts account or remote request.
const dependencies = process.env.AD_NODE_MODULES
  ? createRequire(path.join(path.dirname(path.resolve(process.env.AD_NODE_MODULES)), "package.json"))
  : createRequire(import.meta.url);
const { build } = dependencies("esbuild");
const { chromium } = dependencies("playwright");
const executablePath = process.env.AD_BROWSER_EXECUTABLE || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
const fixtureUrl = "https://play.autodarts.com/fixture";
const lobbyUrl = "/lobby/00000000-0000-4000-8000-000000000001";
const field = key => `[data-rc="${key}"]`;

test("isolated Retro Combat UI: native import requires two, board controls never simulate, exact darts and optional finisher", { timeout: 75_000 }, async () => {
  const bundle = await build({ entryPoints: [path.resolve("src/features/retro-combat/index.js")],
    bundle: true, write: false, format: "iife", globalName: "RetroFixture", platform: "browser" });
  const browser = await chromium.launch({ headless: true, args: ["--mute-audio"], ...(executablePath ? { executablePath } : {}) });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const unexpected = [], errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    if (route.request().url() === fixtureUrl) return route.fulfill({ contentType: "text/html", body: "<html><body><main id='app'></main></body></html>" });
    unexpected.push(route.request().url()); return route.abort();
  });
  const getState = () => page.evaluate(() => window.demo.getState());
  const fire = async segment => { await page.locator(field("segment")).fill(segment); await page.locator(field("fire")).click(); };
  try {
    await page.goto(fixtureUrl);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => {
      window.requests = [];
      window.demo = RetroFixture.mountRetroCombatDemo(document.querySelector("#app"), { production: true, windowRef: window,
        initialPlayers: [{ id: "a", name: "Alice", fighter: "inferno" }, { id: "b", name: "Ben", fighter: "tempest" }],
        random: () => 0,
        async fetchLobby() { return { players: [{ name: "A" }, { name: "B" }, { name: "C" }] }; },
        gmRequest(options) { window.requests.push(options); return { abort() {} }; },
      });
    });
    assert.equal(await page.locator(field("board-start")).isVisible(), true);
    assert.equal(await page.locator(field("start")).isVisible(), true);
    assert.equal(await page.evaluate(() => window.requests.length), 0);
    if (process.env.AD_RC_SCREENSHOTS) await page.screenshot({path:path.join(process.env.AD_RC_SCREENSHOTS,"retro-combat-lobby.png")});
    await page.evaluate(url => history.pushState({}, "", url), lobbyUrl);
    await page.locator(field("native-import")).click();
    const selects = page.locator(field("native-preview")).locator("select");
    await selects.first().selectOption("human");
    await page.getByRole("button", { name: "Genau zwei übernehmen" }).click();
    assert.match(await page.locator(field("notice")).textContent(), /genau zwei/i);
    await selects.nth(1).selectOption("human");
    await page.getByRole("button", { name: "Genau zwei übernehmen" }).click();
    assert.equal(await page.getByRole("textbox", { name: "Name Spieler 1" }).inputValue(), "A");
    assert.equal(await page.getByRole("textbox", { name: "Name Spieler 2" }).inputValue(), "B");
    await page.locator(field("start")).click();
    assert.match(await page.locator(field("notice")).textContent(), /native Lobby/);
    await page.evaluate(() => history.pushState({}, "", "/fixture"));
    await page.locator(field("board-ip")).fill("192.168.1.50"); // injected transport only
    await page.locator(field("board-start")).click();
    assert.equal(await page.locator(field("sim")).isVisible(), false);
    assert.equal(await page.locator(field("fire")).isDisabled(), true);
    assert.equal(await page.locator(field("takeout")).isDisabled(), true);
    assert.match(await page.locator(field("prompt-title")).textContent(), /LEERES BOARD/);
    assert.deepEqual(await page.evaluate(() => { const r = window.requests[0]; return { url: r.url, method:r.method, anonymous:r.anonymous }; }),
      { url: "http://192.168.1.50:3180/api/state", method: "GET", anonymous:true });
    await page.locator(field("quit")).click();
    await page.locator(field("start")).click();
    assert.equal(await page.locator(field("sim")).isVisible(), true);
    assert.equal(await page.locator(field("takeout")).isDisabled(), true);
    await page.waitForFunction(() => document.querySelector("[data-rc=fighter-0]")?.naturalWidth > 0 && document.querySelector("[data-rc=fighter-1]")?.naturalWidth > 0);
    assert.equal(await page.locator(field("health-bar-0")).evaluate(el=>el.style.width),"100%");
    if (process.env.AD_RC_SCREENSHOTS) {
      await page.waitForFunction(() => document.querySelector("[data-rc=impact]")?.hidden);
      await page.screenshot({path:path.join(process.env.AD_RC_SCREENSHOTS,"retro-combat-stage.png")});
      await page.setViewportSize({width:1024,height:600});
      await page.screenshot({path:path.join(process.env.AD_RC_SCREENSHOTS,"retro-combat-stage-1024.png")});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),true);
      assert.equal(await page.evaluate(() => document.querySelector(".rc-footer").getBoundingClientRect().bottom<=window.innerHeight),true);
      await page.setViewportSize({width:1440,height:900});
    }
    let s = await getState();
    const exact = "T" + s.visit.targets.attack[0];
    await fire(exact);
    s = await getState();
    assert.equal(s.visit.darts[0].segment, exact);
    assert.equal(s.health[1], 80);
    await page.waitForFunction(()=>document.querySelector("[data-rc=health-1]")?.textContent==="80");
    for (let i=0;i<2;i++) { s = await getState(); await fire("T" + s.visit.targets.attack[0]); }
    await page.locator(field("takeout")).click();
    s = await getState();
    assert.equal(s.activePlayerIndex, 1);
    for (let i=0;i<3;i++) await fire("MISS");
    await page.locator(field("takeout")).click();
    for (let i=0;i<2;i++) { s = await getState(); await fire("T" + s.visit.targets.attack[0]); }
    s = await getState();
    assert.equal(s.matchWinner, 0);
    assert.equal(s.status, "waiting-finisher");
    await page.waitForFunction(()=>document.querySelector("[data-rc=prompt-title]")?.textContent==="FINISH HIM");
    if (process.env.AD_RC_SCREENSHOTS) await page.screenshot({path:path.join(process.env.AD_RC_SCREENSHOTS,"retro-combat-finish.png")});
    await fire("DB");
    s = await getState();
    assert.equal(s.status, "waiting-takeout");
    assert.equal(s.visit.darts.at(-1).kind, "finisher");
    assert.equal(s.health[1], 0);
    assert.equal(await page.locator(field("action-title")).textContent(), "PFEILE ABZIEHEN");assert.equal(await page.locator(field("prompt")).isVisible(),false);
    await page.locator(field("takeout")).click();
    assert.equal((await getState()).status, "series-over");
    await page.waitForFunction(()=>document.querySelector("[data-rc=prompt-title]")?.textContent==="MATCHSIEGER");assert.equal(await page.locator(field("replay")).isVisible(), true);
    await page.evaluate(() => window.demo.dispose());
    assert.equal(await page.locator(field("game")).count(), 0);
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
  } finally { await browser.close(); }
});


test("optimized arena Ogg Opus and character artwork decode in Chromium", { timeout: 75_000 }, async () => {
  const bundle = await build({ entryPoints: [path.resolve("src/features/retro-combat/assets.js")],
    bundle: true, write: false, format: "iife", globalName: "RetroAssets", platform: "browser" });
  const browser = await chromium.launch({ headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{}) });
  try {
    const page=await browser.newPage();
    await page.setContent("<html></html>");
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const result=await page.evaluate(async () => {
      const ctx=new AudioContext(), tracks=[];
      for(const [stage,b64] of Object.entries(RetroAssets.RETRO_MUSIC)) {
        const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
        const header=String.fromCharCode(...bytes.slice(0,128));
        const buffer=await ctx.decodeAudioData(bytes.buffer);
        let peak=0,sum=0,count=0;
        for(let i=0;i<buffer.numberOfChannels;i++){
          const samples=buffer.getChannelData(i);
          for(let j=0;j<samples.length;j++){const v=samples[j];peak=Math.max(peak,Math.abs(v));sum+=v*v;count++;}
        }
        tracks.push({stage,seconds:buffer.duration,channels:buffer.numberOfChannels,peak,rms:Math.sqrt(sum/count),opus:header.includes("OpusHead")});
      }
      const pictures=[RetroAssets.RETRO_ROSTER,...Object.values(RetroAssets.RETRO_ARENAS)];
      for(const poses of Object.values(RetroAssets.RETRO_SPRITES)) {
        pictures.push(...[...new Set(Object.values(poses).map(v=>v.url))]);
      }
      for(const effects of Object.values(RetroAssets.RETRO_EFFECTS)) pictures.push(...Object.values(effects).map(v=>v.url));
      pictures.push(...Object.values(RetroAssets.RETRO_OUTCOMES).map(v=>v.url));
      const distinct=[...new Set(pictures)];
      const dimensions=await Promise.all(distinct.map(async url=> {
        const img=new Image();img.src=url;await img.decode();return [img.naturalWidth,img.naturalHeight];
      }));
      await ctx.close();
      return {tracks,images:dimensions.length,allPositive:dimensions.every(([w,h])=>w>0&&h>0)};
    });
    const expected={foundry:54.857,temple:29.09,catacombs:33.10,harbor:30.48,courtyard:27.83};
    const media=await import("../src/features/retro-combat/assets.js");assert.equal(createHash("sha256").update(Buffer.from(media.RETRO_MUSIC.foundry,"base64")).digest("hex"),"327dcd6864854d61d1710a4adb62521fd45dc821b01d7e8014305f71ac7e1d4c");
    assert.equal(result.tracks.length,5);
    for(const track of result.tracks) {
      assert.equal(track.opus,true);
      assert.equal(track.channels,2);
      assert.ok(Math.abs(track.seconds-expected[track.stage])<0.25,JSON.stringify(track));
      assert.ok(track.peak>0.05&&track.peak<=1.05,JSON.stringify(track));
      assert.ok(track.rms>0.005&&Number.isFinite(track.rms),JSON.stringify(track));
    }
    assert.ok(result.images>=150,JSON.stringify(result));
    assert.equal(result.allPositive,true);
    console.log("Optimized asset decode:",JSON.stringify(result));
  } finally {await browser.close();}
});




test("full-motion HP is committed at impact, rapid accepted darts stay ordered, Best-of-3 announces round then match",{timeout:75_000},async()=>{
 const bundle=await build({entryPoints:[path.resolve("src/features/retro-combat/index.js")],bundle:true,write:false,format:"iife",globalName:"RetroFixture",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});
 const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:"no-preference"});const errors=[];page.on("pageerror",error=>errors.push(error.message));
 try {
  await page.setContent("<html><body><main id='app'></main></body></html>");await page.addScriptTag({content:bundle.outputFiles[0].text});
  const mount=()=>page.evaluate(()=>{window.demo=RetroFixture.mountRetroCombatDemo(document.querySelector("#app"),{windowRef:window,random:()=>0,initialPlayers:[{id:"a",name:"Alice",fighter:"inferno"},{id:"b",name:"Ben",fighter:"tempest"}]});});
  const get=()=>page.evaluate(()=>window.demo.getState());const el=key=>page.locator(field(key));const fire=async segment=>{await el("segment").fill(segment);await el("fire").click();};const waitText=(key,value)=>page.waitForFunction(({key,value})=>document.querySelector(`[data-rc="${key}"]`)?.textContent===value,{key,value});
  await mount();await el("start").click();await page.waitForFunction(()=>document.querySelector("[data-rc=impact]")?.hidden);let s=await get();const seg="S"+s.visit.targets.attack[0];
  await fire(seg);await fire(seg);assert.equal((await get()).health[1],81);assert.equal(await el("health-1").textContent(),"100");
  await waitText("health-1","93");await waitText("health-1","81");assert.equal(await el("impact-title").textContent(),"2ER-KOMBO");assert.match(await el("impact-detail").textContent(),/12 HP Gegner/);
  await el("undo").click();assert.equal((await get()).health[1],93);assert.equal(await el("health-1").textContent(),"93");await page.waitForTimeout(1000);assert.equal(await el("health-1").textContent(),"93");assert.equal(await el("impact").isVisible(),false);
  await page.evaluate(()=>window.demo.dispose());await page.emulateMedia({reducedMotion:"reduce"});await mount();await el("best-of").selectOption("3");await el("start").click();
  async function winRound(){for(let i=0;i<20;i++){s=await get();if(s.roundWinner!==null)break;if(s.status==="waiting-takeout"){await el("takeout").click();continue;}await fire(s.activePlayerIndex===0?"T"+s.visit.targets.attack[0]:"MISS");}s=await get();assert.equal(s.roundWinner,0);if(s.status==="waiting-finisher"){await waitText("prompt-title","FINISH HER");await fire("DB");}assert.equal(await el("action-title").textContent(),"PFEILE ABZIEHEN");}
  await winRound();assert.equal((await get()).matchWinner,null);await waitText("prompt-title","RUNDENSIEG");assert.equal(await el("prompt-detail").textContent(),"Alice");assert.equal(await el("replay").isVisible(),false);await el("takeout").click();await waitText("round","ROUND 2");assert.equal(await el("health-0").textContent(),"100");assert.equal(await el("health-1").textContent(),"100");
  await winRound();assert.equal((await get()).matchWinner,0);await el("takeout").click();await waitText("prompt-title","MATCHSIEGER");assert.equal(await el("prompt-detail").textContent(),"Alice");assert.equal(await el("replay").isVisible(),true);assert.deepEqual(errors,[]);
 } finally {await browser.close();}
});
