/* global process, document, getComputedStyle, DOMMatrix, DOMPoint, window, RCAnim, console */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { RETRO_COMBAT_STYLE } from "../src/features/retro-combat/style.js";
import { RETRO_SPRITES } from "../src/features/retro-combat/assets.js";
import { getRetroSignature } from "../src/features/retro-combat/animation.js";

const fighters=Object.keys(RETRO_SPRITES),pairs=fighters.flatMap(attacker=>fighters.flatMap(defender=>[0,1].map(side=>({attacker,defender,side}))));
const sizes=[{width:1920,height:940},{width:1366,height:640},{width:1024,height:480}];
const ordinary=(move,blocked)=>pairs.map(p=>({...p,move,blocked}));
const punches=[...ordinary("highpunch",false),...ordinary("highpunch",true)];
const kicks=["roundhouse","lowkick","jumpkick"].flatMap(move=>[...ordinary(move,false),...ordinary(move,true)]);
const signatures=pairs.flatMap(p=>[2,3].filter(level=>getRetroSignature(p.attacker,level)?.mode==="melee").map(level=>({...p,move:getRetroSignature(p.attacker,level).pose,level,blocked:false})));
const contactBundle=()=>build({stdin:{contents:'export {createRetroCombatAnimation} from "./src/features/retro-combat/animation.js"; export {RETRO_SPRITES} from "./src/features/retro-combat/assets.js"; export {RETRO_DEFENSE_SPRITES} from "./src/features/retro-combat/defense-assets.js"; export {RETRO_FACE_PIXELS,RETRO_SHIN_PIXELS} from "./src/features/retro-combat/contact-geometry.js";',resolveDir:process.cwd()},bundle:true,write:false,format:"iife",globalName:"RCAnim",platform:"browser"});
async function init(page,{width,height},script){
 await page.setContent(`<style>${RETRO_COMBAT_STYLE} html,body{margin:0}.rc-stage{width:${width}px;height:${height}px;aspect-ratio:auto;background:#243437}.rc-root{position:relative}</style><div class="rc-root"><div class="rc-stage" data-rc="stage"><img class="rc-fighter" data-rc="fighter-0"><img class="rc-fighter" data-rc="fighter-1"><img class="rc-fx" data-rc="fx"><div data-rc="impact"><strong data-rc="impact-title"></strong><small data-rc="impact-detail"></small></div></div></div>`);
 await page.addScriptTag({content:script});
 await page.evaluate(()=>{
  const stage=document.querySelector(".rc-stage"),container=document.querySelector(".rc-root");
  const body={inferno:[.61,.35],tidal:[.65,.34],quake:[.67,.37],volt:[.65,.39],tempest:[.66,.35],monolith:[.68,.37],thorn:[.66,.37],wraith:[.67,.36]};
  // Independently apply the browser's real object-fit dimensions, actual CSS
  // transform matrix, mirroring and containing-block coordinates to source pixels.
  function project(img,xy){const cs=getComputedStyle(img),w=parseFloat(cs.width),h=parseFloat(cs.height),
    scale=Math.min(w/img.naturalWidth,h/img.naturalHeight),x=(w-img.naturalWidth*scale)/2+xy[0]*img.naturalWidth*scale,
    y=h-img.naturalHeight*scale+xy[1]*img.naturalHeight*scale,m=new DOMMatrix(cs.transform),
    p=new DOMPoint(x-w/2,y-h).matrixTransform(m);
   return {x:stage.getBoundingClientRect().x+stage.clientLeft+stage.clientWidth*parseFloat(img.style.left)/100+w/2+p.x,
     y:stage.getBoundingClientRect().y+stage.clientTop+stage.clientHeight*(1-parseFloat(img.style.bottom)/100)+p.y,scale};}
  // Alpha test actual decoded sprite pixels, not the debug/impact marker.
  function opaqueDistance(img,xy){const c=document.createElement("canvas");c.width=img.naturalWidth;c.height=img.naturalHeight;
    const ctx=c.getContext("2d");ctx.drawImage(img,0,0);const x=Math.round(xy[0]*c.width),y=Math.round(xy[1]*c.height),pix=ctx.getImageData(0,0,c.width,c.height).data;
    let best=999;for(let j=Math.max(0,y-10);j<Math.min(c.height,y+11);j++)for(let i=Math.max(0,x-10);i<Math.min(c.width,x+11);i++)
      if(pix[(j*c.width+i)*4+3]>128)best=Math.min(best,Math.hypot(i-x,j-y));return best;}
  let active=null;
  window.runContactCase=async({attacker:a,defender:d,side,move,blocked,level=1},keep=false)=>{
   active?.dispose();active=null;let now=0,id=0,job=null,impacts=0;const tasks=new Map(),
    schedule=(fn,ms)=>{tasks.set(++id,{fn,due:now+ms});return id},unschedule=n=>tasks.delete(n);
   active=RCAnim.createRetroCombatAnimation({container,windowRef:{matchMedia:()=>({matches:false})},audio:{effect(){}},
    now:()=>now,schedule,unschedule,onPhase(j,p){if(p==="impact"){job=j;impacts++;}}});
   const players=(side?[d,a]:[a,d]).map((fighter,i)=>({fighter,name:String(i),id:String(i),kind:"human"}));
   active.setFighters(players);
   active.enqueue({type:"dart",playerIndex:side,kind:blocked?"blocked":"attack",move,segment:blocked?"MISS":"S19",level,
    ...(level>1?{ringTier:1,ring:level===2?"D":"T"}:{}),damage:blocked?0:7},{players,health:[100,93],activePlayerIndex:side,round:1});
   const tick=()=>{const next=[...tasks].sort((a,b)=>a[1].due-b[1].due)[0];if(!next)return false;now=next[1].due;tasks.delete(next[0]);next[1].fn();return true;};
   while(now<1800&&!job&&tick());if(!job?.geometry)throw Error("Missing actual impact geometry");
   const attacker=container.querySelector('[data-rc="fighter-'+side+'"]'),def=container.querySelector('[data-rc="fighter-'+(1-side)+'"]');
   await Promise.all([attacker.decode(),def.decode()]);
   const g=blocked?RCAnim.RETRO_DEFENSE_SPRITES[d][move==="lowkick"?"blockLow":"blockHigh"]:RCAnim.RETRO_SPRITES[d].guard;
   const pixels=move==="lowkick"?RCAnim.RETRO_SHIN_PIXELS[d]:RCAnim.RETRO_FACE_PIXELS[d];
   const dy=blocked?[g.anchor.x,g.anchor.y]:move==="cast"?body[d]:pixels.map((v,i)=>v/(i?g.h:g.w));
   const ax=job.geometry.strikeAnchor,p=project(attacker,ax),q=project(def,dy),
    err=Math.hypot(p.x-q.x,p.y-q.y),aa=opaqueDistance(attacker,ax)*p.scale,da=opaqueDistance(def,dy)*q.scale;
   const attackerPose=attacker.dataset.pose,defenderPose=def.dataset.pose,layerCorrect=blocked?Number(getComputedStyle(def).zIndex)>Number(getComputedStyle(attacker).zIndex):Number(getComputedStyle(attacker).zIndex)>Number(getComputedStyle(def).zIndex);
   const rects=[attacker,def].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};});
   if(!keep){while(active.isAnimating()&&now<6500&&tick());if(impacts!==1)throw Error("Scoring impact repeated");active.dispose();active=null;}
   return {a,d,side,blocked,move,level,err,aa,da,rects,attackerPose,defenderPose,layerCorrect};
  };
  window.runContactCases=async cases=>{const rows=[];for(const c of cases)rows.push(await window.runContactCase(c));return rows;};
 });
}
const summarize=rows=>({count:rows.length,maxError:Math.max(...rows.map(r=>r.err)),maxAlphaAttacker:Math.max(...rows.map(r=>r.aa)),maxAlphaDef:Math.max(...rows.map(r=>r.da)),worst:rows.slice().sort((a,b)=>b.err-a.err).slice(0,3)});
function verify(rows){
 const bad=rows.filter(r=>r.err>1.75||r.aa>2.5||r.da>2.5||!r.layerCorrect);
 assert.equal(bad.length,0,JSON.stringify(bad.slice(0,12)));
}
test("every fighter punches actual face or blocking limb in both directions at three aspect ratios, all kick and melee-signature contacts remain anatomical",{timeout:300000},async()=>{
 const bundle=await contactBundle(),browser=await chromium.launch({headless:true,args:["--mute-audio"]});
 try{
  for(const size of sizes){
   const page=await browser.newPage({viewport:size});await init(page,size,bundle.outputFiles[0].text);
   const cases=size.width===1366?[...punches,...kicks,...signatures]:punches;
   const rows=await page.evaluate(cases=>window.runContactCases(cases),cases);
   console.log(JSON.stringify({size,...summarize(rows)}));verify(rows);
   await page.close();
  }
  if(process.env.AD_RC_CONTACT_SCREENSHOTS){
   const folder=process.env.AD_RC_CONTACT_SCREENSHOTS;await mkdir(folder,{recursive:true});
   const page=await browser.newPage({viewport:{width:1280,height:720}});await init(page,{width:1280,height:720},bundle.outputFiles[0].text);
   const sheets=[];
   for(const side of [0,1])for(const attacker of fighters){
    const tiles=[];
    for(const defender of fighters){
     const result=await page.evaluate(c=>window.runContactCase(c,true),{attacker,defender,side,move:"highpunch",blocked:false});
     // QA-only no-VFX screenshot leaves both authored silhouettes visible.
     await page.evaluate(()=>document.querySelector('[data-rc="block-spark"]').style.visibility="hidden");
     const x=Math.max(0,Math.floor(Math.min(...result.rects.map(r=>r.x))-5)),y=Math.max(0,Math.floor(Math.min(...result.rects.map(r=>r.y))-5)),
       right=Math.min(1280,Math.ceil(Math.max(...result.rects.map(r=>r.right))+5)),bottom=Math.min(720,Math.ceil(Math.max(...result.rects.map(r=>r.bottom))+5));
     const shot=await page.screenshot({clip:{x,y,width:right-x,height:bottom-y}});
     tiles.push(`<article><label>${attacker} → ${defender} · ${side?"R":"L"}</label><img src="data:image/png;base64,${shot.toString("base64")}"></article>`);
    }
    sheets.push({name:`retro-contact-${side}-${attacker}.png`,html:tiles.join("")});
   }
   await page.close();
   for(const sheet of sheets){
    const imagePage=await browser.newPage({viewport:{width:1600,height:720}});
    await imagePage.setContent('<style>body{display:grid;grid-template-columns:repeat(4,400px);grid-template-rows:repeat(2,360px);margin:0;background:#243437;font:18px Arial;color:white}article{display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden}img{width:390px;height:315px;object-fit:contain}label{padding:4px}</style>'+sheet.html);
    await imagePage.screenshot({path:folder+"/"+sheet.name});await imagePage.close();
   }
  }
 }finally{await browser.close();}
});



test("Inferno uppercut makes exact anatomical contact with every defender in both directions at three aspect ratios",{timeout:60000},async()=>{
 const bundle=await contactBundle(),browser=await chromium.launch({headless:true,args:["--mute-audio"]});
 try{for(const size of sizes){
  const page=await browser.newPage({viewport:size});await init(page,size,bundle.outputFiles[0].text);
  const cases=signatures.filter(c=>c.attacker==="inferno"&&c.move==="uppercut");
  const rows=await page.evaluate(cases=>window.runContactCases(cases),cases);
  assert.equal(rows.length,16);console.log(JSON.stringify({size,...summarize(rows)}));verify(rows);
  await page.close();
 }}finally{await browser.close();}
});