/* global document, window, process */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
import {createHash} from "node:crypto";
import {USERSCRIPT_ASSET_LOADERS,USERSCRIPT_BROWSER_TARGETS,USERSCRIPT_MINIFY_WHITESPACE,userscriptScopedPlugins} from "../scripts/userscript-build-config.mjs";

test("two exact scoped core transforms preserve real SVG output and state-store behavior",{timeout:30000},async()=>{
 const source='import * as board from "./src/shared/dartboard-svg.js";import {createGameStateStore} from "./src/core/game-state-store.js";import {createEventBus} from "./src/core/event-bus.js";import {FakeDocument,FakeMessageEvent,FakeWebSocket,createFakeWindow} from "./tests/runtime/fake-dom.js";window.audit={board,createGameStateStore,createEventBus,FakeDocument,FakeMessageEvent,FakeWebSocket,createFakeWindow};';
 const config={stdin:{contents:source,resolveDir:process.cwd()},bundle:true,format:"iife",write:false,platform:"browser",target:USERSCRIPT_BROWSER_TARGETS,charset:"utf8",legalComments:"none",minifyWhitespace:USERSCRIPT_MINIFY_WHITESPACE,loader:USERSCRIPT_ASSET_LOADERS};
 const baseline={name:"untransformed-two-core-modules",setup(b){b.onLoad({filter:/[\\/]src[\\/](?:shared[\\/]dartboard-svg|core[\\/]game-state-store)\.js$/},async a=>({contents:await readFile(a.path,"utf8"),loader:"js",resolveDir:a.path.replace(/[\\/][^\\/]+$/,"")}));}};
 const builds=await Promise.all([build({...config,plugins:[baseline,...userscriptScopedPlugins()]}),build({...config,plugins:userscriptScopedPlugins()})]);assert.ok(builds[1].outputFiles[0].contents.length<builds[0].outputFiles[0].contents.length);
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),outputs=[],errors=[],network=[];try{for(const r of builds){const page=await browser.newPage({viewport:{width:720,height:720},reducedMotion:"reduce"});page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",x=>{network.push(x.request().url());return x.abort()});await page.setContent('<main><button>Undo</button><button>Next</button><svg role="img" aria-label="Dartboard" viewBox="0 0 1000 1000" width="640" height="640"><g id="board"><circle cx="500" cy="500" r="480" fill="#153244"/></g></svg></main>');await page.addScriptTag({content:r.outputFiles[0].text});const data=await page.evaluate(()=>{
  const a=window.audit,b=a.board,svg=document.querySelector("svg"),g=svg.querySelector("g"),ns="http://www.w3.org/2000/svg";
  for(let i=1;i<=20;i++){const text=document.createElementNS(ns,"text"),rad=(i-1)*Math.PI/10;text.textContent=String(i);text.setAttribute("x",String(500+440*Math.sin(rad)));text.setAttribute("y",String(500-440*Math.cos(rad)));text.setAttribute("fill","white");g.appendChild(text);}
  for(let i=0;i<46;i++){const path=document.createElementNS(ns,"path");path.setAttribute("d",`M ${i*10} 500 L ${i*10+5} 505 L ${i*10+10} 500 Z`);path.setAttribute("fill","#24d4e8");g.appendChild(path);}
  const found=b.findBoardSvgRoot(document),group=b.findBoardSvgGroup(document),surface=b.resolveBoardRenderSurface(document),ov=b.ensureOverlayGroup(g,"qa-overlay"),circle=document.createElementNS(ns,"circle");circle.setAttribute("r","20");circle.setAttribute("cx","500");circle.setAttribute("cy","500");circle.setAttribute("fill","#ffda29");ov.appendChild(circle);const repeat=b.ensureOverlayGroup(g,"qa-overlay")===ov,markup=svg.outerHTML;
  b.clearNodeChildren(ov);const cleared=ov.childNodes.length;ov.appendChild(circle);
  const doc=new a.FakeDocument(),win=a.createFakeWindow({documentRef:doc}),store=a.createGameStateStore({documentRef:doc,windowRef:win,eventBus:a.createEventBus()});const previous=Date.now;Date.now=()=>123456;
  const snapshots=[];try{store.start();for(const variant of ["Cricket","X01","Shanghai"]){const payload={variant,player:0,players:[{id:"p1"},{id:"p2"}],gameScores:[170,301],settings:{gameMode:"Tactics",mode:"Cut-Throat",outMode:"Double Out"},turns:[]},raw=JSON.stringify({channel:"autodarts.matches",topic:"match-qa.state",data:payload});const ev=new a.FakeMessageEvent(raw,new a.FakeWebSocket());void ev.data;const s=store.getSnapshot();snapshots.push(JSON.stringify(s));void ev.data;snapshots.push(store.getSnapshot()===s);}
   store.stop();snapshots.push(JSON.stringify(store.getSnapshot()));}finally{Date.now=previous;}
  return {root:found===svg,group:group===g,surface:surface?.svg===svg,radius:b.getBoardRadius(g),repeat,cleared,markup,snapshots};});
  assert.ok(data.root&&data.repeat&&data.cleared===0&&data.radius===480);const png=await page.screenshot({animations:"disabled"});outputs.push({data,png:createHash("sha256").update(png).digest("hex")});await page.close();}
  assert.deepEqual(outputs[0],outputs[1]);assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 }finally{await browser.close();}
});
