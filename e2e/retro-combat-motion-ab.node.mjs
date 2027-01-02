/* global window, document, RetroMotionQA, process, performance, requestAnimationFrame, cancelAnimationFrame, PerformanceObserver, getComputedStyle, console */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {chromium} from "playwright";
import {existsSync,mkdirSync,writeFileSync} from "node:fs";
import path from "node:path";
const executablePath=process.env.AD_BROWSER_EXECUTABLE||["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const destination=process.env.AD_RC_MOTION_EVIDENCE,withAnime=process.env.AD_RC_MOTION_ANIME==="1";
const modes=withAnime?["off","native","anime-waapi"]:["off","native"];
const fixture="https://play.autodarts.com/fixture";
const q=(xs,p)=>{const a=[...xs].sort((a,b)=>a-b);return +(a[Math.min(a.length-1,Math.floor(a.length*p))]??0).toFixed(2);};
const source=`import {mountRetroCombatDemo} from './src/features/retro-combat/index.js';import {RETRO_COMBAT_SHELL_STYLE} from './src/features/retro-combat/style.js';${withAnime?"import {animeBackend} from './test-results/anime-experiment/backend.js';":""}
 export function mount(mode){const root=document.createElement('section');root.className='rc-shell';document.body.appendChild(root);const style=document.createElement('style');style.textContent=RETRO_COMBAT_SHELL_STYLE;document.head.appendChild(style);let n=0x9ed3c1;const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};window.accentStarts=[];
 const adapter=mode==='off'?'off':(element,frames,timing)=>{window.accentStarts.push({time:performance.now(),kind:element.parentNode.dataset.kind,track:element.parentNode.dataset.rcMotion,duration:timing.duration,delay:timing.delay||0});return mode==='native'?element.animate(frames,timing):${withAnime?"animeBackend('anime-waapi')(element,frames,timing)":"element.animate(frames,timing)"};};
 return mountRetroCombatDemo(root,{production:true,windowRef:window,random,initialPlayers:[{id:'p0',name:'Tidal',kind:'human',fighter:'tidal'},{id:'p1',name:'Inferno',kind:'human',fighter:'inferno'}],motionBackend:adapter,gmRequest(){throw Error('Unexpected board request');}});}
 `;

test("same real Retro simulation: off/native/experimental Anime use identical accepted gameplay, actual contact/Combo/Finish and cleanup", {timeout:180000},async()=>{
 const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,format:"iife",globalName:"RetroMotionQA",platform:"browser"});
 const browser=await chromium.launch({headless:true,args:["--mute-audio"],...(executablePath?{executablePath}:{})});if(destination)mkdirSync(destination,{recursive:true});
 const evidence=[];let reference=null;
 if(process.env.AD_RC_MOTION_BANNER_RECHECK==="1"){
  const context=await browser.newContext({viewport:{width:1024,height:600}}),page=await context.newPage();
  try{await page.route("**/*",route=>route.request().url()===fixture?route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"></body></html>'}):route.abort());await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(()=>{window.game=RetroMotionQA.mount('native');});
   const music=page.getByRole('button',{name:'Musik an',exact:true});if(await music.count())await music.click();await page.locator('[data-rc=start]').click();if(await page.evaluate(()=>!!document.fullscreenElement))await page.evaluate(()=>document.exitFullscreen());
   await page.waitForFunction(()=>document.querySelector('[data-rc=fighter-0]')?.naturalWidth>0);await page.evaluate(()=>{for(const n of [...window.game.getState().visit.targets.attack]){const input=document.querySelector('[data-rc=segment]');input.value='T'+n;document.querySelector('[data-rc=fire]').click();}});
   const banner=page.locator('.rc-motion-banner[data-kind=combo]:not([hidden])');await banner.waitFor({state:'visible',timeout:20000});await page.waitForTimeout(100);
   const geometry=await banner.evaluate(node=>({bannerTop:node.getBoundingClientRect().top,hudBottom:document.querySelector('.rc-hud').getBoundingClientRect().bottom,topBorder:getComputedStyle(node.firstElementChild).borderTopWidth}));assert.equal(geometry.topBorder,'0px');assert.ok(geometry.bannerTop>=geometry.hudBottom-1,JSON.stringify(geometry));if(destination)await page.screenshot({path:path.join(destination,'retro-native-1024-combo-final.png')});console.log(JSON.stringify(geometry));await page.evaluate(()=>window.game.dispose());
  }finally{await context.close();await browser.close();}return;
 }

 async function run(mode,reduced=false,viewport={width:1024,height:600}){
  const context=await browser.newContext({viewport,reducedMotion:reduced?"reduce":"no-preference"});const page=await context.newPage(),errors=[],unexpected=[];
  page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",route=>{if(route.request().url()===fixture)return route.fulfill({contentType:"text/html",body:'<html><body style="margin:0"></body></html>'});unexpected.push(route.request().url());return route.abort();});
  const screen=async(label)=>{if(destination)await page.screenshot({path:path.join(destination,`retro-${mode}${reduced?"-reduced":""}-${viewport.width}-${label}.png`)});};
  const root=page.locator('.rc-shell'),el=k=>root.locator('[data-rc="'+k+'"]');
  try{
   await page.goto(fixture);await page.addScriptTag({content:bundle.outputFiles[0].text});await page.evaluate(mode=>{window.game=RetroMotionQA.mount(mode);},mode);
   const music=root.getByRole('button',{name:'Musik an',exact:true});if(await music.count())await music.click();
   await el('start').click();if(await page.evaluate(()=>!!document.fullscreenElement))await page.evaluate(()=>document.exitFullscreen());
   await page.waitForFunction(()=>document.querySelector('[data-rc=fighter-0]')?.naturalWidth>0&&document.querySelector('[data-rc=fighter-1]')?.naturalWidth>0);
   const trace=await page.evaluate(()=>{
    const $=key=>document.querySelector('[data-rc="'+key+'"]'),game=window.game;
    function snapshot(label){const s=game.getState();return {label,health:s.health,wins:s.wins,status:s.status,visit:s.visit.id,darts:s.visit.darts.map(d=>({segment:d.segment,damage:d.damage,healing:d.healing,kind:d.kind,perfectCombo:d.perfectCombo})),roundWinner:s.roundWinner,matchWinner:s.matchWinner};}
    const trace=[snapshot('start')],fire=segment=>{if($('fire').disabled)throw Error('Unexpected disabled input '+segment+' '+game.getState().status);$('segment').value=segment;$('fire').click();trace.push(snapshot(segment));},clear=()=>{if($('takeout').disabled)throw Error('Unexpected disabled takeout');$('takeout').click();trace.push(snapshot('takeout'));};
    const monitor={frames:[],longtasks:[],phases:[],visibleKinds:[],baselineKinds:[],started:performance.now(),last:null,raf:0};window.motionMonitor=monitor;
    try{window.motionObserver=new PerformanceObserver(list=>monitor.longtasks.push(...list.getEntries().map(e=>e.duration)));window.motionObserver.observe({entryTypes:['longtask']});}catch{/* Long tasks may be unavailable in the test browser. */}
    function frame(t){if(monitor.last!==null)monitor.frames.push(t-monitor.last);monitor.last=t;const title=$('impact-title').textContent,prompt=$('prompt-title').textContent,health=[$('health-0').textContent,$('health-1').textContent],phase={title,prompt,health};if(JSON.stringify(phase)!==JSON.stringify(monitor.phases.at(-1)?.phase))monitor.phases.push({t:t-monitor.started,phase});
     for(const n of document.querySelectorAll('.rc-motion-accent')){if(!n.hidden&&!monitor.visibleKinds.includes(n.dataset.kind))monitor.visibleKinds.push(n.dataset.kind);}
     const baseline={charge:!$('fx').hidden&&title!=='PERFECT COMBO',combo:title==='PERFECT COMBO',block:$('block-spark')?.dataset.grade==='block'&&!$('block-spark').hidden,finish:/FINISH/.test(prompt??'')&&!$('prompt').hidden};
     for(const [kind,visible] of Object.entries(baseline)){if(visible&&!monitor.baselineKinds.includes(kind))monitor.baselineKinds.push(kind);}
     monitor.raf=requestAnimationFrame(frame);}monitor.raf=requestAnimationFrame(frame);
    for(const n of [...game.getState().visit.targets.attack])fire('T'+n);clear();fire('MISS');clear();
    for(const n of [...game.getState().visit.targets.attack]){if(game.getState().status!=='active-visit')break;fire('T'+n);}
    if(game.getState().status!=='waiting-finisher')throw Error('Expected actual finisher, got '+game.getState().status);fire('S'+game.getState().finisherTarget);clear();return trace;
   });
   assert.equal(trace.at(-1).status,'series-over');assert.ok(trace.some(x=>x.darts.some(d=>d.perfectCombo)));assert.ok(trace.some(x=>x.darts.some(d=>d.kind==='blocked')));assert.ok(trace.some(x=>x.darts.some(d=>d.kind==='finisher')));
   if(reference)assert.deepEqual(trace,reference);else reference=trace;
   if(!reduced){
    // Record visible phases from the initial accepted dart before waiting for
    // later cues. A shorter combo banner may precede a later charge cue; a
    // sequential poll would incorrectly report a missed visible phase.
    const required=['charge','combo','block','finish'];
    const wait=async kind=>{await page.waitForFunction(({kind,mode})=>window.motionMonitor[mode==='off'?'baselineKinds':'visibleKinds'].includes(kind),{kind,mode},{timeout:35000});if(destination)await screen(kind);};
    try{await Promise.all(required.map(wait));}catch(error){const observed=await page.evaluate(()=>({visibleKinds:window.motionMonitor.visibleKinds,baselineKinds:window.motionMonitor.baselineKinds,starts:window.accentStarts.map(x=>x.kind)}));throw new Error(`Missing visible ${mode} cue: ${JSON.stringify(observed)}`,{cause:error});}
   }else{
    await page.waitForFunction(()=>[...document.querySelectorAll('.rc-motion-banner')].some(n=>!n.hidden&&n.dataset.static==='true'),{},{timeout:20000});await screen('static');
   }
   await el('match-result').waitFor({state:'visible',timeout:45000});
   const result=await page.evaluate(()=>{const m=window.motionMonitor;cancelAnimationFrame(m.raf);window.motionObserver?.disconnect();return {frames:m.frames,longtasks:m.longtasks,phases:m.phases,duration:performance.now()-m.started,starts:window.accentStarts,active:[...document.querySelectorAll('.rc-motion-accent')].filter(n=>!n.hidden).length,animations:[...document.querySelectorAll('.rc-motion-accent')].flatMap(n=>n.getAnimations({subtree:true})).length};});
   assert.equal(result.active,0);assert.equal(result.animations,0);if(reduced||mode==='off')assert.equal(result.starts.length,0);else assert.ok(result.starts.length>=16);
   await screen('result');
   // Actual teardown while another decorative effect is in progress; the
   // accepted scoring state (not the animator) remains the source of truth.
   if(mode!=='off'&&!reduced){if(mode==='native')await page.setViewportSize({width:1920,height:1080});await el('replay').click();await page.evaluate(()=>{const s=window.game.getState(),input=document.querySelector('[data-rc=segment]');input.value='T'+s.visit.targets.attack[0];document.querySelector('[data-rc=fire]').click();});await page.waitForFunction(()=>[...document.querySelectorAll('.rc-motion-accent')].some(n=>!n.hidden&&['charge','impact'].includes(n.dataset.kind)),{},{timeout:10000});if(destination&&mode==='native'){await page.waitForTimeout(100);await page.screenshot({path:path.join(destination,'retro-native-1920-charge.png')});}await el('pause').click();assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.rc-motion-accent')].some(n=>!n.hidden||n.getAnimations({subtree:true}).length)),false);await el('resume').click();}
   await el('quit').click();await page.evaluate(()=>window.game.dispose());assert.equal(await root.locator('.rc-motion-accent').count(),0);assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
   evidence.push({mode,reduced,viewport,acceptedTrace:trace,frames:result.frames.length,p50Gap:q(result.frames,.5),p95Gap:q(result.frames,.95),p99Gap:q(result.frames,.99),maxGap:q(result.frames,1),longtasks:result.longtasks,wallMs:result.duration,starts:result.starts.length,phaseTrace:result.phases,cleaned:true});
  }finally{await context.close();}
 }
 try{for(const mode of modes)await run(mode);await run('native',true);if(destination)writeFileSync(path.join(destination,'retro-motion-evidence.json'),JSON.stringify(evidence,null,2)+"\n");console.log(JSON.stringify(evidence.map(row=>({mode:row.mode,reduced:row.reduced,frames:row.frames,p50Gap:row.p50Gap,p95Gap:row.p95Gap,p99Gap:row.p99Gap,maxGap:row.maxGap,longtasks:row.longtasks,wallMs:row.wallMs,starts:row.starts,cleaned:row.cleaned}))));}finally{await browser.close();}
});
