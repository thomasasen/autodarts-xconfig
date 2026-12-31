/* global document, window, performance, requestAnimationFrame */
import assert from "node:assert/strict";
import { readFile,mkdir,writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { build } from "esbuild";
import { chromium } from "playwright";
// Paired profiling isolates the asset change against an immutable reference
// worktree; the same JS source and fixture run in both variants. No external
// assets or actual board access.
const candidate=process.cwd();
const ref=path.resolve(process.argv[2]||candidate);
const output=process.argv[3]||"test-results/arcade-asset-profile.json";
const config=await import(pathToFileURL(path.join(ref,"scripts/userscript-build-config.mjs")));
const version=JSON.parse(await readFile(path.join(ref,"package.json"),"utf8")).version;
const entry=path.join(ref,"loader/autodarts-xconfig.user.js");
const registry=path.join(candidate,"src/shared/feature-assets.browser.js");
const gameList=[
  {key:"retro-combat",title:"Retro Combat",tile:"[data-xc-rc-local-tile]",shell:".rc-shell",close:'[data-rc="close"]'},
  {key:"mini-golf",title:"Mini Golf",tile:"[data-xc-mg-local-tile]",shell:".mg-shell",close:'[data-mg="close"]'},
  {key:"vault-cracker",title:"Vault Cracker",tile:"[data-xc-vc-local-tile]",shell:".vc-shell",close:"Schließen"},
  {key:"cannon-clash",title:"Cannon Clash",tile:"[data-xc-cc-demo-tile]",shell:".xc-cannon-clash-root",close:"Hauptmenü"}
];
const fixtureUrl="https://play.autodarts.com/fixture";
const covers=Object.fromEntries(gameList.map(g=>[g.key,`https://experiences.autodarts.com/public/${g.key}/fixture/media/cover.jpg`]));
const fixture='<html><head><style>body{margin:0;background:#081925}main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:20px}main>button{width:100%;aspect-ratio:16/9;border:0;background:#354d5b}main img{width:100%;height:100%;object-fit:contain}</style></head><body><main>'+gameList.map(g=>`<button><img src="${covers[g.key]}" alt="${g.title}"></button>`).join("")+'</main></body></html>';
const start=()=>process.hrtime.bigint();
const ms=t=>Number(process.hrtime.bigint()-t)/1e6;
const swapPlugin={name:"paired-turn-dart-registry",setup(b){b.onLoad({filter:/[\\/]src[\\/]shared[\\/]feature-assets\.browser\.js$/},async()=>({contents:await readFile(registry,"utf8"),loader:"js",resolveDir:path.dirname(registry)}));}};
async function compile(optimized){
  const t=start();const result=await build({absWorkingDir:ref,entryPoints:[entry],bundle:true,format:"iife",platform:"browser",target:config.USERSCRIPT_BROWSER_TARGETS,write:false,charset:"utf8",legalComments:"none",minifyWhitespace:config.USERSCRIPT_MINIFY_WHITESPACE,loader:config.USERSCRIPT_ASSET_LOADERS,plugins:[...(optimized?[swapPlugin]:[]),...config.userscriptScopedPlugins()],banner:{js:config.buildUserscriptBanner(version)},metafile:true});
  const largest=Object.entries(Object.values(result.metafile.outputs)[0].inputs).sort((a,b)=>b[1].bytesInOutput-a[1].bytesInOutput).slice(0,15).map(([file,m])=>({file,bytes:m.bytesInOutput}));
  return {code:result.outputFiles[0].text,bytes:result.outputFiles[0].contents.length,compileMs:ms(t),largest};
}
function statistic(values){const sorted=values.slice().sort((a,b)=>a-b);return {p50:sorted[Math.floor((sorted.length-1)*.5)]??0,p95:sorted[Math.floor((sorted.length-1)*.95)]??0,max:sorted.at(-1)??0};}
async function memory(page,cdp){
  await cdp.send("HeapProfiler.collectGarbage");
  const heap=await cdp.send("Runtime.getHeapUsage"),dom=await cdp.send("Memory.getDOMCounters");
  return {usedBytes:heap.usedSize,totalBytes:heap.totalSize,embedderBytes:heap.embedderHeapUsedSize??null,backingBytes:heap.backingStorageSize??null,documents:dom.documents,nodes:dom.nodes,listeners:dom.jsEventListeners};
}
async function workingSet(browser){
  if(process.platform!=="win32")return null;
  const session=await browser.newBrowserCDPSession();try{
    const {processInfo}=await session.send("SystemInfo.getProcessInfo");
    const ids=processInfo.map(p=>p.id).filter(id=>Number.isSafeInteger(id)&&id>0);
    if(!ids.length)return null;
    const cmd=`$p=@(Get-Process -Id ${ids.join(",")} -ErrorAction SilentlyContinue); [pscustomobject]@{count=$p.Count;workingSetBytes=($p|Measure-Object -Property WorkingSet64 -Sum).Sum;privateBytes=($p|Measure-Object -Property PrivateMemorySize64 -Sum).Sum} | ConvertTo-Json -Compress`;
    const r=spawnSync("powershell.exe",["-NoProfile","-NonInteractive","-Command",cmd],{encoding:"utf8",windowsHide:true});
    if(r.status!==0)return null;
    return JSON.parse(r.stdout.trim());
  }catch{return null;}finally{await session.detach();}
}
async function frames(page,count=16){
  const sample=await page.evaluate(count=>new Promise(resolve=>{const stamps=[];function next(t){stamps.push(t);if(stamps.length===count+1){resolve(stamps);return;}requestAnimationFrame(next);}requestAnimationFrame(next);}),count);
  return statistic(sample.slice(1).map((t,i)=>t-sample[i]));
}
async function run(compiled,kind){
  const browser=await chromium.launch({headless:true,args:["--mute-audio"]});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:600},reducedMotion:"no-preference"}),network=[],errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("**/*",route=>{
      const url=route.request().url();
      if(url===fixtureUrl)return route.fulfill({contentType:"text/html",body:fixture});
      if(Object.values(covers).includes(url))return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
      if(/^https:\/\/(?:raw\.githubusercontent\.com\/thomasasen\/autodarts-xconfig\/main\/dist|github\.com\/thomasasen\/autodarts-xconfig\/releases\/latest\/download)\/autodarts-xconfig\.meta\.js\?_adxconfig_ts=\d+$/.test(url))return route.fulfill({contentType:"text/plain",body:config.buildUserscriptHeader(version)});
      network.push({url,action:"blocked before request"});return route.abort();
    });
    await page.goto(fixtureUrl);
    await page.evaluate(()=>{Math.random=()=>7/0x100000000;window.GM_getResourceText=()=>null;});
    const cdp=await page.context().newCDPSession(page);await cdp.send("Performance.enable");
    const before=await memory(page,cdp);
    const t=start();await page.addScriptTag({content:compiled.code});await page.waitForFunction(()=>typeof window.__adXConfig?.setFeatureEnabled==="function");
    const bootMs=ms(t),ready=start();
    for(const g of gameList)await page.evaluate(k=>window.__adXConfig.setFeatureEnabled(k,true),g.key);
    for(const g of gameList)await page.locator(g.tile).waitFor({state:"visible"});
    const enableAndMenuMs=ms(ready),menu=await memory(page,cdp),menuWorkingSet=await workingSet(browser);
    const switches=[];
    for(let i=0;i<8;i++){
      const g=gameList[i%4],timer=start(),shell=page.locator(g.shell);
      await page.locator(g.tile).click();await shell.waitFor({state:"visible"});
      const openMs=ms(timer),frame=await frames(page),active=await memory(page,cdp);
      const closing=start(),close=g.key==="vault-cracker"||g.key==="cannon-clash"?shell.getByRole("button",{name:g.close,exact:true}):shell.locator(g.close);
      await close.click();await shell.waitFor({state:"hidden"});
      const closeMs=ms(closing),closed=await memory(page,cdp);
      switches.push({cycle:i+1,key:g.key,openMs,closeMs,frames:frame,active,closed}); console.log(JSON.stringify({kind,cycle:i+1,game:g.key,openMs,closeMs,heap:closed.usedBytes}));
    }
    const last=await memory(page,cdp),lastWorkingSet=await workingSet(browser);
    // Real Retro rendering with an accepted simulated hit, not a pure rAF loop.
    const rc=gameList[0];await page.locator(rc.tile).click();
    await page.locator('[data-rc="start"]').click();
    await page.waitForFunction(()=>document.querySelector('[data-rc="impact"]').hidden);
    const target=Number((await page.locator('[data-rc="attack"] .rc-number').allTextContents())[0]);
    const monitor=page.evaluate(()=>new Promise(resolve=>{const stamps=[];const begin=performance.now();function next(t){stamps.push(t);if(t-begin>=3000){resolve(stamps);return;}requestAnimationFrame(next);}requestAnimationFrame(next);}));
    await page.locator('[data-rc="segment"]').fill("D"+target);await page.locator('[data-rc="fire"]').click();
    const stamps=await monitor;
    const gameplay={frames:stamps.length,frameTiming:statistic(stamps.slice(1).map((v,i)=>v-stamps[i])),hp:await page.locator('[data-rc="health-1"]').textContent(),memory:await memory(page,cdp)};
    assert.equal(gameplay.hp,"88");
    await page.locator(rc.close).click();await page.locator(rc.shell).waitFor({state:"hidden"});
    const afterMatch=await memory(page,cdp);
    assert.deepEqual(errors,[]);
    const stats={kind,bytes:compiled.bytes,compileMs:compiled.compileMs,largest:compiled.largest,bootMs,enableAndMenuMs,before,menu,menuWorkingSet,switches,last,lastWorkingSet,gameplay,afterMatch,blockedNetworkCount:network.length};
    console.log(JSON.stringify({kind,bytes:stats.bytes,bootMs,enableAndMenuMs,menu,last,gameplay,network:network.length}));
    return stats;
  }finally{await browser.close();}
}
const baseline=await compile(false),optimized=await compile(true);
assert.ok(baseline.bytes-optimized.bytes>=2*1024*1024);
const results=[];for(const [kind,bundle] of [["baseline",baseline],["optimized",optimized],["optimized",optimized],["baseline",baseline]])results.push(await run(bundle,kind));
await mkdir(path.dirname(output),{recursive:true});await writeFile(output,JSON.stringify({reference:ref,candidate,version,method:"Identical released JS and assets except replacement of eleven lossless runtime images; two counterbalanced paired runs; 8 real menu/lobby openings per run; network denied; one simulated D hit per run; heap after GC.",results},null,2));
