/* global window, performance, requestAnimationFrame, process, console */
import assert from "node:assert/strict";
import { readFile,mkdir,writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { build } from "esbuild";
import { chromium } from "playwright";
// Compare the current source against an immutable prior Golf module; the remaining
// candidate source and fixture are identical. No live board or network.
const candidate=process.cwd();
const ref=candidate;
const output=process.argv[2]||"test-results/arcade-r5-profile.json";
const beforeSource=process.argv[3]&&!process.argv[3].startsWith("--")?process.argv[3]:undefined;
const config=await import(pathToFileURL(path.join(ref,"scripts/userscript-build-config.mjs")));
const version=JSON.parse(await readFile(path.join(ref,"package.json"),"utf8")).version;
const entry=path.join(ref,"loader/autodarts-xconfig.user.js");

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
const instrumentation={name:"profile-bot-decisions",setup(b){b.onLoad({filter:/((mini-golf-bot)|(bot-tactics))\.js$/},async args=>{const golf=args.path.endsWith("mini-golf-bot.js");let src=await readFile(golf&&beforeSource?beforeSource:args.path,"utf8");const name=golf?"golfBotTarget":"chooseCannonClashBotTargetR5";const declaration="export function "+name+"(";assert.ok(src.includes(declaration));src=src.replace(declaration,"function "+name+"ProfileInner(");src+="\nexport function "+name+"(...args){const t=performance.now();const value="+name+"ProfileInner(...args);globalThis.__profileDecisions.push({game:"+JSON.stringify(golf?"golf":"cannon")+",ms:performance.now()-t,target:value});return value;}";return {contents:src,loader:"js",resolveDir:path.dirname(args.path)};});}};
// Replicate the production scoped Mini Golf build exactly, injecting only the
// profiling onLoad into its inner graph. Otherwise the outer hook cannot see it.
const golfScoped={name:"profile-mini-golf-scoped",setup(outer){outer.onLoad({filter:/mini-golf[\\/]index\.js$/},async args=>{const reuse={name:"reuse-party-dependencies",setup(inner){inner.onResolve({filter:/^\./},request=>{const absolute=path.resolve(request.resolveDir,request.path);return /[\\/]src[\\/](?:features[\\/]mini-golf[\\/]|domain[\\/]mini-golf-|shared[\\/]party-games[\\/]mini-golf-).*\.js$/.test(absolute)?undefined:{path:absolute,external:true};});}};const inner=await build({entryPoints:[args.path],bundle:true,format:"esm",platform:"browser",target:config.USERSCRIPT_BROWSER_TARGETS,minify:true,write:false,charset:"utf8",legalComments:"none",plugins:[instrumentation,reuse]});assert.ok(inner.outputFiles[0].text.includes("__profileDecisions"),"inner Golf instrumentation missing");return {contents:inner.outputFiles[0].text,loader:"js",resolveDir:path.dirname(args.path)};});}};
async function compile(){
  const t=start();const result=await build({absWorkingDir:ref,entryPoints:[entry],bundle:true,format:"iife",platform:"browser",target:config.USERSCRIPT_BROWSER_TARGETS,write:false,charset:"utf8",legalComments:"none",minifyWhitespace:config.USERSCRIPT_MINIFY_WHITESPACE,loader:config.USERSCRIPT_ASSET_LOADERS,plugins:[golfScoped,instrumentation,...config.userscriptScopedPlugins()],banner:{js:config.buildUserscriptBanner(version)},metafile:true});
  assert.ok((result.outputFiles[0].text.match(/__profileDecisions/g)||[]).length>=2,"both compiled planners must be instrumented");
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
async function run(compiled,kind,rate){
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
    await page.evaluate(()=>{Math.random=()=>0;window.GM_getResourceText=()=>null;});
    const cdp=await page.context().newCDPSession(page);await cdp.send("Performance.enable");await cdp.send("Emulation.setCPUThrottlingRate",{rate});await page.evaluate(()=>{window.__profileDecisions=[];});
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
    const gameplay=[];
    for(const g of gameList.filter(x=>["mini-golf","cannon-clash"].includes(x.key))){
      await page.locator(g.tile).click();const shell=page.locator(g.shell);
      const golf=g.key==="mini-golf";
      for(let i=0;i<await shell.locator(".xc-party-player-kind").count();i++){await shell.locator(".xc-party-player-kind").nth(i).selectOption(golf?"6":"2");await shell.locator(".xc-party-player-speed").nth(i).selectOption("fast");}
      if(golf){await shell.locator('[data-mg="advanced"]>summary').click();await shell.locator('[data-mg="layout"]').selectOption("standard");await shell.locator('[data-mg="sound-lobby"]').selectOption("off");await shell.locator('[data-mg="music-lobby"]').selectOption("off");}
      else {const music=shell.getByRole("button",{name:"Musik an",exact:true}).first();if(await music.isVisible())await music.click();await shell.getByLabel("Punktewertung",{exact:true}).selectOption("classic");await shell.getByLabel("Spielabschluss",{exact:true}).selectOption("classic");await shell.getByLabel("Spielzeit",{exact:true}).selectOption("expert");await shell.getByRole("button",{name:"180",exact:true}).click();}
      const monitor=page.evaluate(()=>new Promise(resolve=>{const stamps=[];const begin=performance.now();function next(t){stamps.push(t);if(t-begin>=12000){resolve(stamps);return;}requestAnimationFrame(next);}requestAnimationFrame(next);}));
      await shell.getByRole("button",{name:"Ohne Board ausprobieren",exact:true}).click();
      await page.waitForFunction(game=>window.__profileDecisions.filter(x=>x.game===game).length>=1,golf?"golf":"cannon",{timeout:15000}).catch(async error=>{console.log(JSON.stringify({game:g.key,errors,decisions:await page.evaluate(()=>window.__profileDecisions),body:(await shell.innerText()).slice(0,2000)}));throw error;});
      const stamps=await monitor;
      const decisions=await page.evaluate(game=>window.__profileDecisions.filter(x=>x.game===game),golf?"golf":"cannon");
      assert.ok(decisions.length>0);
      gameplay.push({key:g.key,frames:stamps.length,frameTiming:statistic(stamps.slice(1).map((v,i)=>v-stamps[i])),decisions,memory:await memory(page,cdp)});
      await mkdir(path.dirname(output),{recursive:true});await writeFile(output+".partial-"+rate+".json",JSON.stringify({kind,rate,bootMs,enableAndMenuMs,before,menu,menuWorkingSet,switches,last,lastWorkingSet,gameplay,errors},null,2));
      if(golf)await shell.locator('[data-mg="close"]').click();
      else {const lobby=shell.getByRole("button",{name:g.close,exact:true});if(!await lobby.isVisible()){await shell.getByRole("button",{name:"Beenden",exact:true}).click({timeout:5000});await shell.getByRole("button",{name:"Ja, beenden",exact:true}).click({timeout:5000});}await lobby.click({timeout:5000});}
      await shell.waitFor({state:"hidden"});
    }
    const afterMatch=await memory(page,cdp);
    assert.deepEqual(errors,[]);
    const stats={kind,rate,bytes:compiled.bytes,compileMs:compiled.compileMs,largest:compiled.largest,bootMs,enableAndMenuMs,before,menu,menuWorkingSet,switches,last,lastWorkingSet,gameplay,afterMatch,blockedNetworkCount:network.length};
    console.log(JSON.stringify({kind,bytes:stats.bytes,bootMs,enableAndMenuMs,menu,last,gameplay,network:network.length}));
    return stats;
  }finally{await browser.close();}
}
const compiled=await compile();
if(process.argv.includes("--compile-only")){console.log(JSON.stringify({bytes:compiled.bytes}));process.exit(0);}
const results=[];for(const rate of [1,4]){results.push(await run(compiled,"current",rate));await mkdir(path.dirname(output),{recursive:true});await writeFile(output,JSON.stringify({results},null,2));}
await mkdir(path.dirname(output),{recursive:true});await writeFile(output,JSON.stringify({version,method:"Current source bundle with profiling-only wrappers, true menu mounts, 8 lobby switches, one real synthetic bot session in each Golf and Cannon, GC checkpoints, CDP CPU throttle 1x/4x, all external requests denied. Instrumented bundle size is not release size.",results},null,2));
