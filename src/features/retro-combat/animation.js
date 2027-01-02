import { RETRO_ARENAS, RETRO_SPRITES, RETRO_EFFECTS, RETRO_OUTCOMES } from "./assets.js";
import { RETRO_DEFENSE_SPRITES } from "./defense-assets.js";
import { retroDartFeedback, retroVictoryFeedback } from "./feedback.js";
import { createRetroMotionAccents } from "./motion-accents.js";
import {isDecisiveImpact,decisiveContactHoldMs,createDecisiveMotionPlan,decisiveSceneElapsed} from "./decisive-motion.js";
import { articulateRetroPunch, RETRO_FACE_PIXELS, RETRO_SHIN_PIXELS } from "./contact-geometry.js";

import {spriteFacingScale,fitDirectionalFrames} from "./directional-motion.js";
import {INFERNO_UPPERCUT_FRAMES} from "./uppercut-art.js";
const homes=[26.6,73.4];
function isInfernoUppercut(s){return s.element==="inferno"&&s.sig.pose==="uppercut";}
const clamp=(x)=>Math.max(0,Math.min(1,x));
const smooth=(x)=>{const a=clamp(x);return a*a*(3-2*a);};
const names={tidal:"FROSTBRECHER",quake:"ERDBEBEN",volt:"DONNERGERICHT",tempest:"STURMWIRBEL",monolith:"STEINBRECHER",inferno:"PHÖNIX",thorn:"DORNENWUCHER",wraith:"SEELENSTURM"};
const colors={tidal:"#8be8ff",quake:"#c38854",volt:"#cb8dff",tempest:"#b9eff7",monolith:"#e6bf78",inferno:"#ff8e37",thorn:"#7de975",wraith:"#d190ff"};
// Original motion profiles: effects have distinct silhouettes, paths and victory staging.
const specialProfiles={
 inferno:{chargeY:48,travel:q=>48-18*Math.sin(Math.PI*q),size:30,endSize:43,win:["charge","cast","win"],lift:0},
 tidal:{chargeY:55,travel:q=>58-9*Math.sin(Math.PI*q),size:29,endSize:42,win:["recover","cast","win"],lift:0},
 quake:{chargeY:66,travel:q=>68-4*Math.sin(Math.PI*q),size:34,endSize:46,win:["wind","recover","win"],lift:0},
 volt:{chargeY:41,travel:q=>40+8*q+5*Math.sin(5*Math.PI*q),size:22,endSize:39,win:["charge","uppercut","win"],lift:0},
 tempest:{chargeY:43,travel:q=>45-12*Math.sin(Math.PI*q)+4*Math.sin(3*Math.PI*q),size:28,endSize:42,win:["cast","recover","win"],lift:0},
 monolith:{chargeY:56,travel:q=>55-24*Math.sin(Math.PI*q),size:37,endSize:47,win:["wind","uppercut","win"],lift:0},
 thorn:{chargeY:64,travel:q=>64-20*q, size:32,endSize:44,win:["recover","charge","win"],lift:0},
 wraith:{chargeY:46,travel:q=>47-11*Math.sin(2*Math.PI*q),size:27,endSize:45,win:["cast","charge","win"],lift:3}
};
// Coordinates are normalized to the exact source crop facing right. Receiver points
// are leading forehead / ribs / shin, not sprite center; new authored block/low
// poses can supply their own measured anchor metadata in defense-assets.js.
// Fighter-specific D/T attacks use existing original sprite and effect assets.
const signatures={
 tidal:[["FROSTSTOSS","range","highpunch","recover","cast",1050,.57,55,3,13],["EISSPLITTERWELLE","range","lowkick","charge","cast",1450,.63,64,5,21]],
 quake:[["STEINRAMME","melee","highpunch","wind","highpunch",1100,.5,54,0,13],["BODENBEBEN","range","lowkick","wind","recover",1500,.65,72,-2,25]],
 volt:[["BLITZFAUST","melee","highpunch","charge","highpunch",950,.43,43,0,12],["DONNERBOGEN","range","highpunch","charge","uppercut",1400,.61,33,18,21]],
 inferno:[["FEUERFAUST","melee","highpunch","charge","highpunch",1050,.46,48,0,13],["FLAMMEN-UPPERCUT","melee","uppercut","wind","uppercut",850,.58,38,12,22]],
 wraith:[["SCHATTENSCHLAG","melee","lowkick","recover","lowAttack",1080,.48,64,0,13],["GEISTERWIRBEL","range","highpunch","cast","charge",1500,.64,42,16,24]],
 tempest:[["WINDHAKEN","melee","roundhouse","wind","roundhouse",1100,.5,42,7,13],["ZYKLON-SPRUNGKICK","melee","jumpkick","charge","jumpkick",1480,.56,33,14,24]],
 monolith:[["SCHWERER UNTERARMSCHLAG","melee","highpunch","wind","highpunch",1180,.53,50,0,14],["FELS-HAMMER","melee","cast","recover","wind",1480,.62,67,0,25]],
 thorn:[["DORNENSTOSS","range","highpunch","recover","cast",1080,.56,57,3,13],["RANKENPEITSCHE","range","lowkick","charge","cast",1520,.66,63,12,23]]
};
export function getRetroSignature(fighter,level){const a=signatures[fighter]?.[level-2];if(!a){return null;}
  const [name,mode,pose,wind,cast,length,contact,y,arc,size]=a;return {name,mode,pose,wind,cast,length,contact,y,arc,size};}
const contactAnchors={
 inferno:{uppercut:[.825,.041],highpunch:[.987,.23],roundhouse:[.986,.16],lowAttack:[.96,.89],jumpkick:[.985,.44],head:[.61,.14],body:[.61,.35],leg:[.82,.85],blockHigh:[.71,.16],blockLow:[.76,.75]},
 tidal:{highpunch:[.987,.187],roundhouse:[.987,.166],lowAttack:[.97,.88],jumpkick:[.99,.45],head:[.53,.14],body:[.65,.34],leg:[.78,.85],blockHigh:[.7,.17],blockLow:[.76,.76]},
 quake:{highpunch:[.986,.159],roundhouse:[.985,.158],lowAttack:[.95,.87],jumpkick:[.983,.441],head:[.58,.11],body:[.67,.37],leg:[.78,.82],blockHigh:[.82,.31],blockLow:[.78,.6]},
 volt:{highpunch:[.987,.201],roundhouse:[.985,.09],lowAttack:[.96,.89],jumpkick:[.985,.51],head:[.54,.18],body:[.65,.39],leg:[.79,.87],blockHigh:[.94,.28],blockLow:[.77,.63]},
 tempest:{highpunch:[.988,.208],roundhouse:[.984,.16],lowAttack:[.97,.82],jumpkick:[.99,.43],head:[.55,.14],body:[.66,.35],leg:[.82,.86],blockHigh:[.76,.28],blockLow:[.7,.62]},
 monolith:{cast:[.915,.436],highpunch:[.988,.232],roundhouse:[.985,.12],lowAttack:[.97,.89],jumpkick:[.99,.4],head:[.56,.12],body:[.68,.37],leg:[.77,.83],blockHigh:[.91,.25],blockLow:[.74,.65]},
 thorn:{highpunch:[.987,.23],roundhouse:[.984,.168],lowAttack:[.97,.86],jumpkick:[.99,.55],head:[.58,.13],body:[.66,.37],leg:[.77,.86],blockHigh:[.89,.3],blockLow:[.72,.6]},
 wraith:{highpunch:[.985,.186],roundhouse:[.985,.1],lowAttack:[.97,.8],jumpkick:[.985,.53],head:[.6,.14],body:[.67,.36],leg:[.77,.85],blockHigh:[.86,.27],blockLow:[.73,.65]}
};
// Leading palm/fist in each authored pose, measured in its own image crop.
// A charge follows the current hand as the sprite changes; projectile flight is
// pinned to the cast pose rather than an arbitrary stage coordinate.
const handAnchors={
 inferno:{guard:[.72,.23],wind:[.9,.4],step:[.81,.3],recover:[.65,.29],charge:[.84,.21],cast:[.96,.24],highpunch:[.97,.23],uppercut:[.83,.04]},
 tidal:{guard:[.81,.28],wind:[.94,.34],step:[.91,.28],recover:[.57,.35],charge:[.87,.24],cast:[.96,.2],highpunch:[.97,.19],uppercut:[.74,.04]},
 quake:{guard:[.84,.28],wind:[.66,.94],step:[.83,.39],recover:[.88,.18],charge:[.66,.94],cast:[.94,.2],highpunch:[.97,.16],uppercut:[.97,.16]},
 volt:{guard:[.91,.23],wind:[.65,.94],step:[.93,.44],recover:[.94,.07],charge:[.65,.94],cast:[.94,.22],highpunch:[.97,.2],uppercut:[.97,.2]},
 tempest:{guard:[.77,.25],wind:[.83,.92],step:[.91,.46],recover:[.96,.13],charge:[.83,.92],cast:[.89,.23],highpunch:[.79,.23],uppercut:[.79,.23]},
 monolith:{guard:[.91,.14],wind:[.9,.32],step:[.92,.17],recover:[.92,.36],charge:[.9,.32],cast:[.93,.26],highpunch:[.97,.21],uppercut:[.97,.21]},
 thorn:{guard:[.91,.31],wind:[.95,.16],step:[.91,.39],recover:[.96,.06],charge:[.95,.16],cast:[.93,.27],highpunch:[.97,.23],uppercut:[.97,.23]},
 wraith:{guard:[.75,.24],wind:[.65,.94],step:[.89,.45],recover:[.96,.08],charge:[.65,.94],cast:[.93,.22],highpunch:[.97,.18],uppercut:[.97,.18]}
};
// Some original charge art is a deep crouch. For ranged casts, use the
// upright ready hands then the extending cast, except the grounded earth wave.
function rangedChargePose(element){
  if(element==="inferno"||element==="tidal")return "charge";
  return element==="quake"?"wind":"guard";
}
function castPath(from,to,q,arc=0,wave=0){const w=smooth(q);return {x:from.x+(to.x-from.x)*w,y:from.y+(to.y-from.y)*w-arc*Math.sin(Math.PI*w)+wave*Math.sin(2*Math.PI*w)};}
function fallDuration(level){if(level>=3){return 1520;}return level===2?1320:1120;}
const contactTimes={jumpkick:.46,lowkick:.43,roundhouse:.47};
function moveContact(job){return job.signature?.contact??(Object.hasOwn(contactTimes,job.pose)?contactTimes[job.pose]:.42);}
function isContactAction(job){return ["melee","jump","blocked","signature"].includes(job.action);}
function signatureWave(element){if(element==="volt"||element==="wraith"){return 5;}return element==="thorn"?3:0;}
function signatureTravel(element,q){if(element==="quake"){return q*q;}if(element==="volt"){return 1-Math.pow(1-q,4);}return element==="wraith"?smooth(q):q;}
function signatureMeleePose({sig,element,t,setup,launch},punching,chamber){
  if(t<setup)return sig.wind;
  if(t<(punching?chamber:launch)){
    if(sig.pose==="jumpkick")return "jump";
    if(punching)return "guard";
    return element==="monolith"?"charge":"step";
  }
  return sig.pose==="lowkick"?"lowAttack":sig.pose;
}
function receiveContactPose(pose,blocked){if(!blocked){return "guard";}return pose==="lowkick"?"blockLow":"blockHigh";}
function receiverAnchor(pose,blocked,receivePose){if(blocked){return receivePose;}if(pose==="lowkick"){return "leg";}return pose==="cast"?"body":"head";}
function aftermathAsset(element){
  if(element==="inferno"||element==="volt"){return RETRO_OUTCOMES.ash;}
  return element==="tidal"?RETRO_OUTCOMES.shards:RETRO_OUTCOMES[element]||null;
}
function finisherIntermediateAsset(element){
  if(element==="inferno"){return RETRO_OUTCOMES.bones;}
  return element==="tidal"?RETRO_OUTCOMES.ice:RETRO_OUTCOMES[element]||null;
}
function ordinaryMotionLength(kind,pose){
  if(kind==="blocked"){return pose==="jumpkick"?900:800;}
  if(pose==="jumpkick"){return 1250;}
  if(pose==="roundhouse"){return 1100;}
  return pose==="lowkick"?1050:950;
}
function writeStyle(node,properties){if(typeof node.style.cssText==="string")node.style.cssText=Object.entries(properties).map(([k,v])=>k.replace(/[A-Z]/g,m=>"-"+m.toLowerCase())+":"+v).join(";");else Object.assign(node.style,properties);}

// Distinct post-contact weight: short shoulder recoil, low rooted knee/hip
// compression, high head recoil, or airborne kick rebound. Each returns to
// the original stage mark, with severity scaled only by the accepted level.
function recoilProfile(pose,level,q){
  const w=Math.pow(Math.sin(Math.PI*clamp(q)),.85)*(1-.25*q);
  if(pose==="lowkick")return {pose:"legHit",slide:(.5+level*.45)*w,up:0,lean:(3+level)*w,squash:1-(.025+.015*level)*w};
  if(pose==="roundhouse")return {pose:level===1?"hit":"airhit",slide:(1+level*.83)*w,up:level===1?0:(level-1)*1.8*w,lean:(5+level*1.6)*w,squash:1};
  if(pose==="jumpkick")return {pose:"airhit",slide:(1.5+level*.95)*w,up:(2.5+level*1.65)*w,lean:(4+level*1.6)*w,squash:1};
  return {pose:"hit",slide:(.65+level*.63)*w,up:0,lean:(2.3+level*1.1)*w,squash:1};
}

// The actual impact has a brief hit-stop. The slowdown starts *after* that,
// eases continuously through moving follow-through/recoil, and returns to speed 1.
function motionElapsed(job,u){return decisiveSceneElapsed(u*job.length,job.decisiveSlow);}

export function createRetroCombatAnimation({container,windowRef,audio,now=()=>performance.now(),schedule=setTimeout,unschedule=clearTimeout,onIdle=()=>{},onPhase=()=>true,motionBackend="native"}) {
  const $=(key)=>container.querySelector(`[data-rc="${key}"]`);
  const stage=$("stage"), sprites=[$("fighter-0"),$("fighter-1")], fx=$("fx"), impact=$("impact"),impactTitle=$("impact-title"),impactDetail=$("impact-detail");
  const spark=container.ownerDocument?.createElement("span");if(spark){spark.className="rc-block-spark";spark.dataset.rc="block-spark";spark.hidden=true;spark.setAttribute("aria-hidden","true");const shards=container.ownerDocument.createElement("i");shards.className="rc-spark-shards";spark.appendChild(shards);stage?.appendChild(spark);}
  const frameRequest=windowRef?.requestAnimationFrame?.bind(windowRef)??((fn)=>schedule(()=>fn(now()),16));
  const frameCancel=windowRef?.cancelAnimationFrame?.bind(windowRef)??unschedule;
  const reducedMotion=Boolean(windowRef?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  const accents=createRetroMotionAccents({stage,impact,prompt:$("prompt"),backend:motionBackend,reducedMotion,now});
  let queue=[],players=[],current=null,timer=null,stageId=null,disposed=false,counter=0,dead=null,winner=null,idleTimer=null,idlePhase=0,running=false;
  const fired=new Set();let dazed=null, finishedSpecial=false, defeatedMark=null;let frameSprites=null,frameFx=null,frameSpark=null;const renderedSprites=[null,null];let renderedFx=null,renderedSpark=null;let lastOutcome=null,outcomeTimer=null;const OUTCOME_HOLD_MS=1800;
  function fighter(i){return players[i]?.fighter||["inferno","tidal"][i];}
  function spriteAsset(i,pose){const set=RETRO_SPRITES[fighter(i)]||RETRO_SPRITES.inferno;return RETRO_DEFENSE_SPRITES[fighter(i)]?.[pose]||(fighter(i)==="tidal"&&pose==="highpunch"?set.punch:set[pose])||set[({blockHigh:"guard",blockLow:"jump",lowAttack:"sweep",legHit:"land",daze:"idle",daze2:"idle"})[pose]]||set.guard||set.idle;}
  function assetPoint(i,a,xy){const rect=stage?.getBoundingClientRect?.(),width=stage?.clientWidth||rect?.width||1280,height=stage?.clientHeight||rect?.height||720,scale=Math.min(width/1280,height/720,width*.34/a.w);return {x:(xy[0]-.5)*a.w*scale/width*100*spriteFacingScale(i,a),up:(1-xy[1])*a.h*scale/height*100,xy,a,width,height,scale};}
  function spritePoint(i,pose,point){
    const a=spriteAsset(i,pose),entry=contactAnchors[fighter(i)]??contactAnchors.inferno;
    let face=null;
    if(pose==="guard"){
      if(point==="head")face=RETRO_FACE_PIXELS[fighter(i)];
      else if(point==="leg")face=RETRO_SHIN_PIXELS[fighter(i)];
    }
    const own=a?.anchor;
    let xy=entry[point]??[.5,.5];
    if(face)xy=[face[0]/a.w,face[1]/a.h];
    else if(own)xy=[own.x,own.y];
    return assetPoint(i,a,xy);
  }
  function handPoint(i,pose,x=homes[i],up=0,geometry=null){const known=handAnchors[fighter(i)]??handAnchors.inferno,art=pose===geometry?.attackPose&&geometry.asset;const point=art?assetPoint(i,art,geometry.strikeAnchor):assetPoint(i,spriteAsset(i,pose),known[pose]??known.guard);return {x:x+point.x,y:76.5-up-point.up};}
  function plantedLean(i,pose,angle){const a=spriteAsset(i,pose),rect=stage?.getBoundingClientRect?.(),scale=Math.min((rect?.width||1280)/1280,(rect?.height||720)/720),x=((a.support?.x??.09)-.5)*a.w*scale,y=((a.support?.y??.98)-1)*a.h*scale,c=Math.cos(angle),sn=Math.sin(angle);spriteTransform(i,`translateX(-50%) scaleX(${i===0?1:-1}) translate(${x-(c*x-sn*y)}px,${y-(sn*x+c*y)}px) rotate(${angle}rad)`);}
  const roundSupport={inferno:.24,tidal:.29,quake:.26,volt:.12,tempest:.38,monolith:.39,thorn:.34,wraith:.35};
  function contactGeometry(p,pose,blocked){
    const o=1-p,attackPose=pose==="lowkick"?"lowAttack":pose,receivePose=receiveContactPose(pose,blocked),
      receiver=receiverAnchor(pose,blocked,receivePose);
    let hit=spritePoint(o,receivePose,receiver),strike=spritePoint(p,attackPose,attackPose),asset=null,groundUp=0;
    // High kicks and punches meet the measured face; low sweeps meet the measured shin.
    const targetUp=hit.up*strike.height/100/strike.scale;
    if(fighter(p)==="inferno"&&attackPose==="uppercut"){
      const frames=fitDirectionalFrames(INFERNO_UPPERCUT_FRAMES[p],targetUp),contact=frames[2];
      asset=contact.asset;strike=assetPoint(p,asset,contact.anchor);
      return {x:homes[o]+hit.x-strike.x,sparkX:homes[o]+hit.x,sparkY:76.5-hit.up,jumpUp:0,groundUp:0,attackPose,asset,strikeAnchor:contact.anchor,tilt:null,uppercutFrames:frames};
    }
    // Quake's wide front boot overlaps Monolith's wide guard stance. Tuck only
    // its lower stance; preserve the rotating arm and exact cheek anchor.
    const source=strike.a,compactStance=fighter(p)==="quake"&&fighter(o)==="monolith",articulated=articulateRetroPunch(fighter(p),attackPose,source,targetUp,1,compactStance);
    if(articulated){
      asset=articulated.asset;strike=assetPoint(p,asset,articulated.anchor);
      groundUp=-articulated.sourceGroundOffset*strike.scale/strike.height*100;
      try{const pre=new windowRef.Image();pre.src=asset.url;Promise.resolve(pre.decode?.()).catch(()=>{});}catch { /* optional predecode */ }
      return {x:homes[o]+hit.x-strike.x,sparkX:homes[o]+hit.x,sparkY:76.5-hit.up,jumpUp:0,groundUp,attackPose,asset,strikeAnchor:articulated.anchor,tilt:null,punchFrames:attackPose==="highpunch"?[.42,.74].map(q=>articulateRetroPunch(fighter(p),attackPose,source,targetUp,q,compactStance)):null};
    }
    let offset=strike.x,tilt=null,actualStrikeUp=strike.up;
    if(pose!=="jumpkick"){
      const a=strike.a,scale=strike.scale,pivotX=((a.support?.x??(pose==="roundhouse"?roundSupport[fighter(p)]??.3:.15))-.5)*a.w*scale,
        pivotY=((a.support?.y??.98)-1)*a.h*scale,sx=(strike.xy[0]-.5)*a.w*scale,sy=(strike.xy[1]-1)*a.h*scale;
      const rx=sx-pivotX,ry=sy-pivotY,r=Math.hypot(rx,ry),goal=-hit.up*strike.height/100-pivotY;
      // Exact forward-reaching solution around the measured planted foot.
      const angle=Math.asin(Math.max(-1,Math.min(1,goal/r)))-Math.atan2(ry,rx),c=Math.cos(angle),sn=Math.sin(angle);
      const dx=pivotX-(c*pivotX-sn*pivotY),dy=pivotY-(sn*pivotX+c*pivotY);
      offset=(c*sx-sn*sy+dx)/strike.width*100*(p===0?1:-1);actualStrikeUp=-(sn*sx+c*sy+dy)/strike.height*100;
      tilt={angle,pivotX,pivotY};
    }
    return {x:homes[o]+hit.x-offset,sparkX:homes[o]+hit.x,sparkY:76.5-(pose==="jumpkick"?hit.up:actualStrikeUp),jumpUp:Math.max(0,hit.up-strike.up),groundUp,attackPose,asset,strikeAnchor:strike.xy,tilt};
  }
  function applyContactTilt(p,geometry,q=1){
    if(!geometry.tilt){return;}
    const {angle,pivotX:x,pivotY:y}=geometry.tilt,a=angle*q,c=Math.cos(a),sn=Math.sin(a);
    spriteTransform(p,`translateX(-50%) scaleX(${p===0?1:-1}) translate(${x-(c*x-sn*y)}px,${y-(sn*x+c*y)}px) rotate(${a}rad)`);
  }
  function beginFrame(){frameSprites=[null,null];frameFx=null;frameSpark=null;}
  function commitSprite(i,data){const img=sprites[i];if(!img||!data){return;}
    const {a,pose,x,up,transform,z=1}=data,prev=renderedSprites[i];const css={left:x+"%",bottom:(23.5+up)+"%",height:(a.h/720*100)+"%",width:(a.w/1280*100)+"%",transform,transformOrigin:"50% 100%",zIndex:String(z)};
    if(prev?.url!==a.url){img.src=a.url;}
    if(!prev||Object.keys(css).some(k=>prev.css[k]!==css[k])){if(typeof img.style.cssText==="string")img.style.cssText=`left:${css.left};bottom:${css.bottom};height:${css.height};width:${css.width};transform:${css.transform};transform-origin:50% 100%;z-index:${css.zIndex}`;else Object.assign(img.style,css);}
    if(prev?.pose!==pose){img.dataset.pose=pose;}if(img.hidden){img.hidden=false;}renderedSprites[i]={url:a.url,pose,css};}
  function endFrame(){const batch=frameSprites;frameSprites=null;if(batch){for(let i=0;i<2;i++){commitSprite(i,batch[i]);}commitEffect(frameFx);commitSpark(frameSpark);}}
  function renderSprite(i,pose,x=homes[i],up=0,asset=null){const a=asset||spriteAsset(i,pose);if(!a){return;}const data={a,pose,x,up,transform: `translateX(-50%) scaleX(${spriteFacingScale(i,a)})`};if(frameSprites){frameSprites[i]=data;}else {commitSprite(i,data);}}
  function spriteLayer(i,z){if(frameSprites?.[i])frameSprites[i].z=z;}
  function spriteTransform(i,transform){if(frameSprites?.[i])frameSprites[i].transform=transform;else if(sprites[i]){sprites[i].style.transform=transform;renderedSprites[i]=null;}}
  function commitEffect(data){if(!fx){return;}if(!data){if(!fx.hidden){fx.hidden=true;}return;}if(renderedFx?.url!==data.url){fx.src=data.url;}if(!renderedFx||Object.keys(data.css).some(k=>renderedFx.css[k]!==data.css[k])){writeStyle(fx,data.css);}if(fx.hidden){fx.hidden=false;}renderedFx=data;}
  function commitSpark(data){if(!spark){return;}if(!data){if(!spark.hidden){spark.hidden=true;}return;}if(renderedSpark?.blocked!==data.blocked){spark.classList.toggle("is-hit",!data.blocked);}if(renderedSpark?.grade!==data.grade){spark.dataset.grade=data.grade;}if(renderedSpark?.phase!==data.phase){spark.dataset.phase=data.phase;}if(renderedSpark?.contactFrame!==data.contactFrame){spark.dataset.contactFrame=String(data.contactFrame);}if(!renderedSpark||Object.keys(data.css).some(k=>renderedSpark.css[k]!==data.css[k])){writeStyle(spark,data.css);}if(spark.hidden){spark.hidden=false;}renderedSpark=data;}
  function showEffect(asset,x,y,scale,opacity=1,flip=false,back=false){if(!asset){return;}
    const data={url:asset.url,css:{left:x+"%",top:y+"%",width:scale+"%",opacity:String(opacity),zIndex:back?"0":"2",transform: `translate(-50%,-50%) scaleX(${flip?-1:1})`}};if(frameSprites)frameFx=data;else commitEffect(data);}
  function hideEffect(){if(frameSprites){frameFx=null;frameSpark=null;}else {commitEffect(null);commitSpark(null);}}
  function blockSpark(p,blocked=true,level=1,contact=null,contactFrame=0,scale=1){
    if(!spark||reducedMotion){return;}
    const dir=p===0?1:-1;let grade="single";
    if(blocked){grade="block";}else if(level>=3){grade="triple";}else if(level===2){grade="double";}
    const size=blocked?5:[0,3.8,5.6,7.2][Math.max(1,Math.min(3,level))],phase=["core","burst","embers"][Math.max(0,Math.min(2,contactFrame))];
    const data={blocked,grade,phase,contactFrame,css:{left:(contact?.sparkX??homes[1-p])+"%",top:(contact?.sparkY??50)+"%",width:(size*scale)+"%",opacity:"1",transform:`translate(-50%,-50%) scaleX(${dir})`}};
    if(frameSprites){frameSpark=data;}else{commitSpark(data);}
  }
  function renderDazed(i,phase=idlePhase){const n=reducedMotion?0:Math.sin(phase*Math.PI/7);const pose=phase%14<7?"daze":"daze2";renderSprite(i,RETRO_DEFENSE_SPRITES[fighter(i)]?.[pose]?pose:"daze");if(!reducedMotion)spriteTransform(i,`translateX(-50%) rotate(${n*4.2}deg) scaleX(${i===1?-1:1})`);}
  function label(msg,color="#ffd47e",detail="",subtle=false){if(impact){if(impact.hidden!==!msg){impact.hidden=!msg;}if(impactTitle.textContent!==(msg||"")){impactTitle.textContent=msg||"";}if(impactDetail.textContent!==detail){impactDetail.textContent=detail;}if(impact.style.color!==color){impact.style.color=color;}if(impact.classList.contains("is-chip")!==subtle){impact.classList.toggle("is-chip",subtle);}}}
  function cancelOutcomeTimer(){if(outcomeTimer!==null){unschedule(outcomeTimer);outcomeTimer=null;}}
  function clearOutcome(){cancelOutcomeTimer();lastOutcome=null;}
  function displayOutcome(){if(lastOutcome)label(lastOutcome.title,lastOutcome.color,lastOutcome.detail,lastOutcome.subtle);}
  function holdIdleOutcome(){cancelOutcomeTimer();if(!lastOutcome||now()>=lastOutcome.until){lastOutcome=null;label("");return;}displayOutcome();const held=lastOutcome;outcomeTimer=schedule(()=>{outcomeTimer=null;if(!current&&lastOutcome===held){lastOutcome=null;label("");}},Math.max(1,held.until-now()));}
  function dartLabel(job,progress,color){const f=job.feedback,subtle=job.action==="blocked";if(progress){if(!job.outcomeShown){job.outcomeShown=true;cancelOutcomeTimer();lastOutcome={title:f.title,color,detail:f.after,subtle,until:now()+OUTCOME_HOLD_MS};}label(f.title,color,f.after,subtle);return;}
    // Keep the accepted result through a subsequent ordinary windup. A new
    // contact replaces it immediately; the Combo announcement stays legible.
    if(lastOutcome&&now()<lastOutcome.until&&job.action!=="perfect"&&job.action!=="perfect-heal"){displayOutcome();return;}label(f.title,color,f.before,subtle);}
  function sound(id,phase,kind){const key=id+":"+phase;if(fired.has(key)){return;}fired.add(key);const j=current;audio?.effect(kind,{pose:j?.pose,level:j?.event?.level??1,ring:j?.event?.ring,durationMs:Math.max(100,j?.length?j.length-(now()-j.start):1000),fighter:fighter(j?.player??0),defenderFighter:fighter(1-(j?.player??0)),variantKey:`${j?.snapshot?.seed??0}:${j?.snapshot?.visit?.id??0}:${j?.snapshot?.visit?.darts?.length??0}:${j?.event?.segment??j?.action??""}:${phase}`,stage:stageId});accents.cue(j,kind);}
  function victorySound(job){const key=job.id+":win";if(fired.has(key)){return;}fired.add(key);const data={flawless:job.snapshot.health[job.player]===100,matchEnded:job.snapshot.matchWinner===job.player};if(typeof audio?.victory==="function"){audio.victory(data);}else {audio?.effect("victory");}}
  function shake(level=3,dir=1){if(!stage||reducedMotion){return;}stage.classList.remove("is-shake");stage.dataset.shakeStrength=level===2?"double":"triple";stage.dataset.shakeDirection=dir===1?"right":"left";stage.getBoundingClientRect();stage.classList.add("is-shake");}
  function clearIdle(){if(idleTimer!==null){unschedule(idleTimer);idleTimer=null;}}
  function renderIdleFighter(i){if(dead===i){const other=fighter(1-i);const asset=finishedSpecial?aftermathAsset(other):null;if(!asset&&defeatedMark?.player===i)renderDefeated(i);else renderSprite(i,"down",homes[i],0,asset);}else if(dazed===i){renderDazed(i);}else{const set=RETRO_SPRITES[fighter(i)];let pose;
      if(winner===i){pose=set?.v3?"v3":"win";}
      else{pose=idlePhase%3===0?"idle":"guard";}
      renderSprite(i,pose);}}
  function idle(){clearIdle();beginFrame();hideEffect();holdIdleOutcome();stage?.classList.remove("is-cinematic","is-shake");stage?.classList.toggle("is-finisher-daze",dazed!==null);for(let i=0;i<2;i++){renderIdleFighter(i);}
    endFrame();if(running&&!disposed&&!reducedMotion&&players.length===2&&dead===null&&!current&&!queue.length){idleTimer=schedule(()=>{idleTimer=null;idlePhase++;idle();},dazed===null?480:95);}
  }
  // One short planting step, then an explosive accented lunge; the return is a quick planted step.
  function lunge(q,from,to,reverse=false){
    q=clamp(q);const set=RETRO_SPRITES[fighter(current.player)];
    let pose="guard";if(reverse){pose=q<.6?"back":"guard";}else if(q<.28){pose=set?.walk1?"walk1":"step1";}else if(q<.78){pose=set?.walk2?"walk2":"step2";}
    let travel;if(reverse){travel=1-Math.pow(1-q,2);}else{travel=q<.28?.1*q/.28:.1+.9*(1-Math.pow(1-(q-.28)/.72,2.4));}
    return {x:from+(to-from)*travel,pose};
  }
  function effectSet(i){return RETRO_EFFECTS[fighter(i)]||RETRO_EFFECTS.inferno;}
  // The first held frame is the original exact anatomical contact. Only
  // compression/release frames move the defender: a rooted lean through the
  // upper body, then the authored hit/leg pose. No pre-hit flinch.
  function showReceiverContact(p,pose,blocked,frame,level){
    if(!frame)return;
    const o=1-p,dir=p===0?1:-1,low=pose==="lowkick";
    let reaction="hit";
    if(blocked)reaction=low?"blockLow":"blockHigh";
    else if(frame===1)reaction="guard";
    else if(low)reaction="legHit";
    const weight=blocked?.38:Math.max(1,Math.min(3,level));
    let shift=0;
    if(!blocked)shift=frame===1?.08:.28+.13*weight;
    renderSprite(o,reaction,homes[o]+dir*shift);
    // Negative local rotation moves the head away from the strike on either
    // mirrored side, around the rear support point rather than the torso center.
    plantedLean(o,reaction,-(blocked?(.022+frame*.022):(.025+weight*.012)*frame));
  }
  function showContactFrame(p,pose,blocked,geometry,frame,{pos,up},level){
    if(!frame)return;
    const dir=p===0?1:-1,attack=pose==="lowkick"?"lowAttack":pose;
    renderSprite(p,attack,pos-dir*(frame===1?.2:.65),up+(geometry.groundUp??0)+(pose==="jumpkick"?frame*.35:0),geometry.asset);
    applyContactTilt(p,geometry);
    showReceiverContact(p,pose,blocked,frame,level);
  }
  // Enough real time to read the stagger, falling arc, prone floor contact
  // and a supported rise. Severity adds momentum and dwell, not hitstop.
  function showKnockdown(o,dir,pose,level,q){
    const t=clamp(q),low=pose==="lowkick",launch=pose==="jumpkick"||pose==="uppercut";
    let baseDistance=1.75;
    if(launch)baseDistance=2.8;
    else if(pose==="roundhouse"||pose==="cast")baseDistance=2.45;
    else if(low)baseDistance=1.35;
    const distance=baseDistance+level*1.05,
      staggerEnd=.19,fallEnd=.46,downEnd=.67,riseEnd=.85,sign=o===1?-1:1;
    if(t<staggerEnd){
      // Stay grounded during the initial loss of balance. The head and chest
      // recoil visibly before the feet leave the original support.
      const f=clamp(t/staggerEnd),reaction=low?"legHit":"hit";
      renderSprite(o,reaction,homes[o]+dir*distance*.16*smooth(f));
      plantedLean(o,reaction,-(.055+(.065+level*.025)*smooth(f)));
    }else if(t<fallEnd){
      const f=clamp((t-staggerEnd)/(fallEnd-staggerEnd)),position=distance*(.16+.84*smooth(f)),
        lean=(5+level*1.8)+(13+level*2)*smooth(f),angle=dir*lean*Math.PI/180,
        a=spriteAsset(o,"airhit"),point=assetPoint(o,a,[.5,1]),
        clearance=Math.abs(Math.sin(angle))*a.w*.5*point.scale/point.height*100;
      let baseLift=1.7;
      if(low)baseLift=.7;
      else if(launch)baseLift=2.7;
      const lift=baseLift+level*.65;
      // The authored air-hit pose carries the falling silhouette. Rotation is
      // applied in world direction, with ground clearance and a settling arc.
      renderSprite(o,"airhit",homes[o]+dir*position,clearance+lift*Math.sin(Math.PI*f));
      spriteTransform(o,`translateX(-50%) rotate(${dir*lean}deg) scaleX(${sign})`);
      if(f>.72){const landQ=smooth((f-.72)/.28),landAngle=-dir*30*(1-landQ),prone=spriteAsset(o,"down"),pronePoint=assetPoint(o,prone,[.5,1]),lift=Math.abs(Math.sin(landAngle*Math.PI/180))*prone.w*.5*pronePoint.scale/pronePoint.height*100;renderSprite(o,"fall-land",homes[o]+dir*position,lift,prone);spriteTransform(o,`translateX(-50%) rotate(${landAngle}deg) scaleX(${-sign})`);}
    }else if(t<downEnd){
      renderSprite(o,"down",homes[o]+dir*distance);
      spriteTransform(o,`translateX(-50%) scaleX(${-sign})`);
    }else if(t<riseEnd){
      // Prone and hand/knee-supported recovery share exactly the landing mark.
      renderSprite(o,"land",homes[o]+dir*distance);
    }else{
      const f=clamp((t-riseEnd)/(1-riseEnd));
      // A visible forward step, then guard back at the original stage mark.
      let returnPose="guard";
      if(f<.24){returnPose="recover";}
      else if(f<.78){returnPose="step";}
      renderSprite(o,returnPose,homes[o]+dir*distance*(1-smooth(f)));
    }
  }
  // Terminal victim motion is a separate presentation state: while a finisher
  // is available, the opponent loses balance, recovers into a daze, and sways.
  // Without a finisher opportunity, continue the fall all the way to the floor.
  function renderDefeated(o){const mark=defeatedMark?.player===o?defeatedMark.x:homes[o];renderSprite(o,"down",mark);spriteTransform(o,`translateX(-50%) scaleX(${o===1?1:-1})`);}
  function showTerminalFall(o,dir,q){
    const t=clamp(q),x=homes[o]+dir*2.35*smooth(t/.68),sign=o===1?-1:1;
    if(t<.18){renderSprite(o,"hit",x);plantedLean(o,"hit",-(.075+.13*smooth(t/.18)));}
    else if(t<.57){const f=(t-.18)/.39,angle=dir*(12+24*smooth(f)),a=spriteAsset(o,"airhit"),point=assetPoint(o,a,[.5,1]),lift=Math.abs(Math.sin(angle*Math.PI/180))*a.w*.5*point.scale/point.height*100;renderSprite(o,"airhit",x,lift+2.6*Math.sin(Math.PI*f));spriteTransform(o,`translateX(-50%) rotate(${angle}deg) scaleX(${sign})`);}
    else if(t<.78){const f=smooth((t-.57)/.21),angle=-dir*34*(1-f),a=spriteAsset(o,"down"),point=assetPoint(o,a,[.5,1]),lift=Math.abs(Math.sin(angle*Math.PI/180))*a.w*.5*point.scale/point.height*100;renderSprite(o,"fall-land",x,lift,a);spriteTransform(o,`translateX(-50%) rotate(${angle}deg) scaleX(${-sign})`);}
    else {defeatedMark={player:o,x:homes[o]+dir*2.35};renderDefeated(o);}
  }
  function showDecisiveVictim(job,post,pose,level){
    const o=1-job.player,dir=job.player===0?1:-1;
    if(job.fallMs){showKnockdown(o,dir,pose,level,post/job.fallMs);return;}
    const duration=job.decisiveVictimMs??Math.max(620,job.motionLength*(1-moveContact(job))),q=clamp(post/duration);
    if(!job.snapshot?.finisherPending){showTerminalFall(o,dir,q);return;}
    const drift=1.6*Math.sin(Math.PI*q),x=homes[o]+dir*drift;
    if(q<.23){renderSprite(o,"hit",x);plantedLean(o,"hit",-(.06+.13*smooth(q/.23)));}
    else if(q<.47){const f=(q-.23)/.24;renderSprite(o,"bodyhit",x);plantedLean(o,"bodyhit",-.19*(1-smooth(f)));}
    else if(q<.65){const f=(q-.47)/.18;renderSprite(o,"back",x);plantedLean(o,"back",.07*Math.sin(Math.PI*f));}
    else {const f=(q-.65)/.35;const dazePose=f<.46?"daze2":"daze";renderSprite(o,dazePose,x);plantedLean(o,dazePose,-.07*Math.sin(Math.PI*f));}
  }
  function signatureRangeGeometry(o,sig){
    const a=spritePoint(o,"guard",sig.pose==="lowkick"?"leg":"body");
    return {sparkX:homes[o]+a.x,sparkY:100-23.5-a.up};
  }
  function signatureRangeWindup(s){
    const {p,element,sig,set,t,setup,launch,impactX,impactY,job}=s;
    const q=clamp(t/sig.contact),chargePose=rangedChargePose(element),pose=t<setup?chargePose:"cast",hand=handPoint(p,pose);
    renderSprite(p,pose);
    const travel=clamp((t-launch)/(sig.contact-launch));
    if(t<launch){
      showEffect(set.orb,hand.x,hand.y,3+sig.size*.28*q,.78,p===1);
      sound(job.id,"signature-charge","charge");
    }else{
      const target={x:impactX,y:impactY},path=castPath(handPoint(p,"cast"),target,travel,sig.arc,signatureWave(element));
      showEffect(set.special,path.x,path.y,4+sig.size*.85*smooth(travel),.95,p===1);
      sound(job.id,"signature-launch","projectile");
    }
  }
  // Two native facing sequences with the same anatomical right striking hand.
  // Full-body authored raster frames replace the R2 shoulder/arm polygon rig.
  function uppercutHand(p,frame,pos,up){const point=assetPoint(p,frame.asset,frame.anchor);return {x:pos+point.x,y:76.5-up-point.up};}
  function uppercutWindup(s){
    const {p,dir,t,sig,geometry,set,job}=s,q=clamp(t/sig.contact),home=homes[p],close=geometry.x,frames=geometry.uppercutFrames;
    let pose,pos,frame=null;const up=0;
    if(q<.53){const m=lunge(q/.53,home,close-dir*3.4);pose=m.pose;pos=m.x;}
    else if(q<.72){pose="wind";frame=frames[0];pos=close-dir*3.4;}
    else if(q<.965){pose="uppercut-rise";frame=frames[1];pos=close-dir*(3.4-2.6*smooth((q-.72)/.245));}
    else {pose="uppercut";frame=frames[2];pos=close-dir*.8*(1-smooth((q-.965)/.035));}
    renderSprite(p,pose,pos,up,frame?.asset??null);
    if(frame){const hand=uppercutHand(p,frame,pos,up);showEffect(set.orb,hand.x,hand.y,2.4+1.4*smooth((q-.53)/.47),.46,p===1,true);}
    sound(job.id,"signature-charge","charge");
  }
  function uppercutHold(s){
    const {p,dir,geometry,frame,level,set,impactX,impactY,sig}=s;
    const up=[0,.65,1.7][frame],shift=[0,.12,.27][frame],art=geometry.uppercutFrames[frame===2?3:2];
    renderSprite(p,"uppercut",geometry.x+dir*shift,up,art.asset);
    spriteLayer(p,2);showReceiverContact(p,"uppercut",false,frame,level);
    blockSpark(p,false,level,geometry,frame,.4);
    showEffect(set.impact||set.special,impactX+dir*2.7,impactY-2.5,sig.size*[.32,.46,.54][frame],[.38,.55,.42][frame],p===1,true);
  }
  function uppercutRecover(s){
    const {p,o,dir,geometry,sig,post,job,set,level}=s,home=homes[p],close=geometry.x,frames=geometry.uppercutFrames;
    const duration=Math.max(job.motionLength*(1-sig.contact),job.decisiveVictimMs??0),q=clamp(post/duration);
    let pose,pos,up=0,frame=null;
    if(q<.24){const f=smooth(q/.24);pose="uppercut";frame=frames[3];pos=close+dir*(.27+.28*f);up=1.7+1.7*f;}
    else if(q<.54){const f=smooth((q-.24)/.3);pose="uppercut-retract";frame=f<.6?frames[2]:frames[1];pos=close+dir*.55+(home-close-dir*.55)*.36*f;up=3.4*(1-f);}
    else if(q<.68){pose="land";frame=frames[0];pos=close+dir*.55+(home-close-dir*.55)*(.36+.14*smooth((q-.54)/.14));}
    else {const f=smooth((q-.68)/.32);pose=q<.96?"back":"guard";pos=(close+dir*.55+(home-close-dir*.55)*.5)+(home-(close+dir*.55+(home-close-dir*.55)*.5))*f;}
    renderSprite(p,pose,pos,up,frame?.asset??null);
    if(frame&&q<.24){const hand=uppercutHand(p,frame,pos,up);showEffect(set.orb,hand.x,hand.y,2.7*(1-q/.24),.4*(1-q/.24),p===1,true);}
    if(job.decisiveSlow)showDecisiveVictim(job,post,sig.pose,level);
    else if(job.fallMs)showKnockdown(o,dir,sig.pose,level,post/job.fallMs);
    else if(job.snapshot?.health?.[o]===0)renderSprite(o,"hit");
    if(!job.recoilShake){job.recoilShake=true;shake(level,dir);}
  }
  function signatureMeleeWindup(s){
    const {p,dir,element,sig,set,t,setup,geometry,job}=s;
    const q=clamp(t/sig.contact),q2=clamp((t-setup)/(sig.contact-setup)),travel=signatureTravel(element,q2);
    let pos=homes[p]+(geometry.x-homes[p])*travel;
    const up=sig.pose==="jumpkick"?geometry.jumpUp*Math.sin(Math.PI*q2/2):0;
    const punching=sig.pose==="highpunch"||sig.pose==="uppercut",chamber=sig.contact*.77;
    const pose=signatureMeleePose(s,punching,chamber),reach=clamp((t-chamber)/(sig.contact-chamber));
    let intermediate=null;
    if(punching&&pose===geometry.attackPose&&reach<.91){intermediate=geometry.punchFrames?.[reach<.68?0:1];}
    if(punching){pos-=dir*2.7*(1-smooth((t-chamber)/(sig.contact-chamber)))*smooth(t/setup);}
    renderSprite(p,pose,pos,up+(pose===geometry.attackPose?geometry.groundUp??0:0),intermediate?.asset??(pose===geometry.attackPose?geometry.asset:null));
    if(punching&&pose==="guard"){plantedLean(p,pose,.055*smooth((t-setup)/(chamber-setup)));}
    if(pose===geometry.attackPose){applyContactTilt(p,geometry,smooth((t-chamber)/(sig.contact-chamber)));}
    if(punching||t<setup){
      const point=intermediate?assetPoint(p,intermediate.asset,intermediate.anchor):null,hand=point?{x:pos+point.x,y:76.5-up-point.up}:handPoint(p,pose,pos,up,geometry);
      showEffect(set.orb,hand.x,hand.y,Math.min(5,sig.size*(.15+.1*q)),.53,p===1);
    }
    sound(job.id,"signature-charge","charge");
  }
  function signaturePlume(s){
    const {p,dir,element,sig,level,set,impactX,impactY,frame}=s;
    const plume=element==="inferno"||(level===3&&(element==="wraith"||element==="monolith"));
    if(plume){
      let scale=.72;
      if(element==="inferno")scale=level===2?.6:.68;
      let plumeSize=.68,opacity=.45;
      if(frame===0){plumeSize=.75;opacity=.55;}
      else if(frame===1){plumeSize=1;opacity=.7;}
      showEffect(set.impact||set.special,impactX+dir*(element==="wraith"?4.2:3),impactY-(element==="inferno"?3:1.5),sig.size*scale*plumeSize,opacity,p===1,true);
    }else{
      let burstSize=.72;
      if(frame===0)burstSize=.85;
      else if(frame===1)burstSize=1;
      showEffect(set.impact||set.special,impactX,impactY,sig.size*burstSize,frame===2?.62:.9,p===1);
    }
  }
  function signatureHold(s){
    const {p,sig,level,range,frame,geometry}=s;
    if(range){
      renderSprite(p,frame===2?"recover":"cast");
      showReceiverContact(p,sig.pose,false,frame,level);
    }else{
      const pos=geometry.x,up=sig.pose==="jumpkick"?geometry.jumpUp:0;
      renderSprite(p,sig.pose==="lowkick"?"lowAttack":sig.pose,pos,up+(geometry.groundUp??0),geometry.asset);
      applyContactTilt(p,geometry);
      showContactFrame(p,sig.pose,false,geometry,frame,{pos,up},level);
      spriteLayer(p,2);
    }
    blockSpark(p,false,level,geometry,frame);
    // Keep anatomy visible: large plumes are behind the fighters and offset from the exact foreground spark.
    signaturePlume(s);
  }
  // Retract the extended kick in the air; plant on a fixed landing mark
  // before retreating. Contact and total attack timing remain identical.
  function signatureJumpLanding(p,geometry,q){
    const close=geometry.x,home=homes[p],land=close+(home-close)*.35;
    if(q<.42){const f=smooth(q/.42);renderSprite(p,"jump",close+(land-close)*f,geometry.jumpUp*(1-f));}
    else if(q<.6){renderSprite(p,"land",land);}
    else {const f=smooth((q-.6)/.4);renderSprite(p,q<.96?"back":"guard",land+(home-land)*f);}
  }
  function signatureRecover(s){
    const {p,o,dir,sig,level,range,geometry,post,job}=s;
    const returnQ=clamp(post/(job.motionLength*(1-sig.contact)));
    if(range){renderSprite(p,returnQ<.3?"recover":"guard");}
    else if(sig.pose==="jumpkick"){signatureJumpLanding(p,geometry,returnQ);}
    else{
      const x=geometry.x+(homes[p]-geometry.x)*smooth(returnQ),returnPose=returnQ>=.22&&returnQ<.48?"back":"guard";
      renderSprite(p,returnPose,x);
    }
    if(job.decisiveSlow)showDecisiveVictim(job,post,sig.pose,level);
    else if(job.fallMs)showKnockdown(o,dir,sig.pose,level,post/job.fallMs);
    else if(job.snapshot?.health?.[o]===0)renderSprite(o,"hit");
    if(!job.recoilShake){job.recoilShake=true;shake(level,dir);}
  }
  function animateSignature(u,job){
    const p=job.player,o=1-p,dir=p===0?1:-1,element=fighter(p),sig=job.signature,level=job.event.level,set=effectSet(p),col=colors[element],range=sig.mode==="range";
    const elapsed=motionElapsed(job,u),contactMs=sig.contact*job.motionLength,post=Math.max(0,elapsed-contactMs-job.contactHoldMs),hit=elapsed>=contactMs,slow=hit&&elapsed<contactMs+job.contactHoldMs;
    const frame=Math.min(2,Math.floor(Math.max(0,elapsed-contactMs)*3/job.contactHoldMs)),t=Math.min(1,hit?sig.contact+post/job.motionLength:elapsed/job.motionLength);
    const geometry=job.geometry??=(range?signatureRangeGeometry(o,sig):contactGeometry(p,sig.pose,false));
    const impactX=geometry.sparkX,impactY=geometry.sparkY,setup=sig.contact*.37,launch=sig.contact*.65;
    const s={p,o,dir,element,sig,level,set,col,range,elapsed,contactMs,post,frame,t,geometry,impactX,impactY,setup,launch,job};
    if(!hit){
      if(range)signatureRangeWindup(s);
      else if(isInfernoUppercut(s))uppercutWindup(s);
      else signatureMeleeWindup(s);
    }else if(slow){if(isInfernoUppercut(s))uppercutHold(s);else signatureHold(s);}
    else if(isInfernoUppercut(s))uppercutRecover(s);
    else signatureRecover(s);
    if(hit)sound(job.id,"signature-impact","combo-impact");
    dartLabel(job,hit,col);
  }
  // The qualifying third dart can consume the last HP before its bonus. Keep
  // the earned Combo banner/announcement, but never strike or revive that victim.
  function showZeroTerminalCombo(job){
    const p=job.player,o=1-p;
    renderSprite(p,"guard");renderDefeated(o);
    dartLabel(job,true,"#ffe998");sound(job.id,"announce","perfect");
  }
  function animateAt(u,job){
    const p=job.player,o=1-p,dir=p===0?1:-1,element=fighter(p),col=colors[element]||"#ffd47e",k=job.action;
    renderSprite(p,"guard");renderSprite(o,"guard");hideEffect();
    if(k==="signature"){animateSignature(u,job);return;}
    if(k==="chip"){
      // A quick, light jab with no heavy dash/jump, screen shake or elemental FX.
      const geometry=job.geometry??=contactGeometry(p,"highpunch",false),close=geometry.x;
      if(u<.28)renderSprite(p,"step",homes[p]+(close-homes[p])*smooth(u/.28));
      else if(u<.62){const striking=u>=.41;renderSprite(p,striking?"highpunch":"guard",close+(striking?-dir*.7*smooth((u-.41)/.21):0),striking?geometry.groundUp:0,striking?geometry.asset:null);if(striking){applyContactTilt(p,geometry);spriteLayer(p,2);}}
      else renderSprite(p,"back",close+(homes[p]-close)*smooth((u-.62)/.38));
      if(u>=.49&&u<.68){renderSprite(o,"hit",homes[o]+dir*.7*Math.sin(Math.PI*clamp((u-.49)/.19)));}
      if(u>=.41)sound(job.id,"chip","chip");
      dartLabel(job,u>=.41,"#eadfc8");
    }else if(k==="melee"||k==="jump"||k==="blocked"){
      const jumping=k==="jump"||job.pose==="jumpkick",blocked=k==="blocked",pose=job.pose;
      const level=job.event?.level??1, contact=moveContact(job),geometry=job.geometry??=contactGeometry(p,pose,blocked);
      const close=geometry.x,elapsed=motionElapsed(job,u),contactMs=contact*job.motionLength,atContact=elapsed>=contactMs;
      // Preserve the original approach marker and then play three distinct
      // slow contact keyframes. The actual dart is already accepted by the domain.
      const post=Math.max(0,elapsed-contactMs-job.contactHoldMs),slow=atContact&&elapsed<contactMs+job.contactHoldMs,contactFrame=Math.min(2,Math.floor(Math.max(0,elapsed-contactMs)*3/job.contactHoldMs));const t=elapsed<contactMs?elapsed/job.motionLength:Math.min(1,contact+post/job.motionLength);
      let pos,attackPose,up=0;
      if(t<.12){attackPose="wind";pos=homes[p]-dir*1.1*Math.sin(Math.PI*t/.24);sound(job.id,"anticipation","anticipation");}
      else if(jumping&&slow){pos=close;up=geometry.jumpUp;attackPose="jumpkick";} else if(jumping&&t<.69){const q=(t-.12)/.57;pos=homes[p]+(close-homes[p])*smooth(clamp(q/((contact-.12)/.57)));const apex=geometry.jumpUp/Math.sin(Math.PI*(contact-.12)/.57);up=apex*Math.sin(Math.PI*q);attackPose=t<contact-.08?"jump":"jumpkick";}
      else if(jumping&&t<.77){pos=close;attackPose="land";sound(job.id,"land","land");}
      else if(!jumping&&pose==="highpunch"&&t<contact-.12){const m=lunge((t-.12)/(contact-.24),homes[p]-dir,close-dir*3);pos=m.x;attackPose=m.pose;}
      else if(!jumping&&pose==="highpunch"&&t<contact){const extension=smooth((t-(contact-.12))/.12);pos=close-dir*3*(1-extension);attackPose=extension<.48?"guard":"highpunch";}
      else if(!jumping&&pose==="highpunch"&&slow){pos=close;attackPose="highpunch";}
      else if(!jumping&&pose==="highpunch"&&t<.65){pos=close-dir*3*smooth((t-contact)/(.65-contact));attackPose="guard";}
      else if(!jumping&&t<contact-.06){const m=lunge((t-.12)/(contact-.18),homes[p]-dir,close);pos=m.x;attackPose=m.pose;}
      else if(!jumping&&t<.65){pos=close;attackPose=pose==="lowkick"?"lowAttack":pose;}
      else {const start=jumping?.77:.65;const m=lunge((t-start)/(1-start),pose==="highpunch"?close-dir*3:close,homes[p],true);pos=m.x;attackPose=m.pose;}
            const extension=clamp((t-(contact-.12))/.12),retraction=clamp((t-contact)/.13),partial=!jumping&&pose==="highpunch"&&geometry.punchFrames&&((!atContact&&attackPose==="highpunch"&&extension<.91)||(!slow&&atContact&&retraction<.8));
      let intermediate=null;
      if(partial){
        let frameIndex;
        if(!atContact){frameIndex=extension<.68?0:1;}
        else{frameIndex=retraction<.35?1:0;}
        intermediate=geometry.punchFrames[frameIndex];
      }
      if(intermediate)attackPose="highpunch";
      // A kick has one contiguous extension: chamber, contact hold, retract,
      // then land/guard and retreat. Never re-enter the extended sprite after contact.
      if(!slow&&pose!=="highpunch"&&!jumping){
        const chamber=pose==="roundhouse"?"blockLow":"land";
        if(!atContact&&t>=contact-.105&&t<contact-.035)attackPose=chamber;
        else if(atContact&&t<.65)attackPose=t<contact+.075?chamber:"guard";
      }
      if(jumping&&!slow&&atContact&&t<.69)attackPose="jump";
      renderSprite(p,attackPose,pos,up+(attackPose===geometry.attackPose?geometry.groundUp??0:0),intermediate?.asset??(attackPose===geometry.attackPose?geometry.asset:null));
      if(!jumping&&pose==="highpunch"&&attackPose==="guard"&&t>=contact-.12&&t<contact)plantedLean(p,attackPose,.075*smooth((t-(contact-.12))/.12));
      if(attackPose===geometry.attackPose)applyContactTilt(p,geometry,clamp((t-(contact-.06))/.06));
      if(blocked&&t>=contact-.11&&t<.8){const guard=pose==="lowkick"?"blockLow":"blockHigh";renderSprite(o,guard);if(atContact&&!slow){const q=clamp((t-contact)/(.8-contact));plantedLean(o,guard,-(.075+(jumping?.04:0))*(1-smooth(q)));}}
      // Full knockdown and heavier scenery recoil start only after the three
      // contact keyframes; the original scoring/audio marker remains untouched.
      if(!blocked&&!slow&&atContact){if(job.decisiveSlow){showDecisiveVictim(job,post,pose,level);}else if(job.fallMs){showKnockdown(o,dir,pose,level,post/job.fallMs);}else if(t<.86){const r=recoilProfile(pose,level,clamp((t-contact)/(.86-contact)));renderSprite(o,r.pose,homes[o]+dir*r.slide,r.up);spriteTransform(o,`translateX(-50%) rotate(${dir*r.lean}deg) scale(${o===1?-1:1},${r.squash})`);}else if(job.snapshot?.health?.[o]===0){renderSprite(o,"hit");}if(level>=2&&!job.recoilShake){job.recoilShake=true;shake(level,dir);}}
      if(slow){showContactFrame(p,pose,blocked,geometry,contactFrame,{pos,up},level);spriteLayer(blocked?o:p,2);blockSpark(p,blocked,level,geometry,contactFrame);}
      if(atContact){if(blocked)sound(job.id,"block","block");else sound(job.id,"impact",level>=3?"big":"impact");}
      dartLabel(job,atContact,blocked?"#a8c9ee":col);
    }else if(k==="perfect-heal"){
      const set=effectSet(p);let healPose="guard";
      if(u<.28){healPose="charge";}
      else if(u<.85){healPose="recover";}
      renderSprite(p,healPose);if(u<.88){showEffect(set.recovery||set.special||set.orb,homes[p],52,14+23*Math.sin(Math.PI*u),.85*Math.sin(Math.PI*u),p===1);}if(u>=.28){sound(job.id,"perfect-heal","perfect-heal");}dartLabel(job,u>=.28,"#a4ffd7");
    }else if(k==="recovery"){
      renderSprite(p,u<.82?"recover":"guard");if(u<.86)showEffect(effectSet(p).recovery||effectSet(p).orb,homes[p],53,17,.6*Math.sin(Math.PI*u),p===1);
      if(u>=.28){sound(job.id,"recover","recovery");}dartLabel(job,u>=.28,"#8ce1b4");
    }else if(k==="perfect"){
      if(job.zeroTerminalCombo){showZeroTerminalCombo(job);return;}
      if(job.perfectMotionLength){const elapsed=motionElapsed(job,u),post=elapsed-job.perfectMotionLength*.94;if(post>=0&&job.fallMs){stage?.classList.remove("is-cinematic");showKnockdown(o,dir,"jumpkick",2,(elapsed-job.perfectMotionLength*.68)/(job.perfectMotionLength*.26+job.fallMs));sound(job.id,"tail","combo-tail");dartLabel(job,true,"#ffe998");return;}u=clamp(elapsed/job.perfectMotionLength);}
      const set=effectSet(p),profile=specialProfiles[element]??specialProfiles.inferno,chargePose=rangedChargePose(element),chargeHand=handPoint(p,chargePose),castHand=handPoint(p,"cast"),receiver=spritePoint(o,"guard","body"),hit={x:homes[o]+receiver.x,y:76.5-receiver.up};
      sound(job.id,"announce","perfect");
      if(u<.4){renderSprite(p,"guard");}
      else if(u<.53){stage?.classList.add("is-cinematic");const extending=u>=.49,h=extending?castHand:chargeHand;renderSprite(p,extending?"cast":chargePose);sound(job.id,"charge","charge");showEffect(set.orb,h.x,h.y,4+8*smooth((u-.4)/.13),.82,p===1);}
      else if(u<.68){stage?.classList.add("is-cinematic");renderSprite(p,"cast");const q=clamp((u-.53)/.15),path=castPath(castHand,hit,q,element==="quake"?-6:10);showEffect(set.special,path.x,path.y,6+profile.size*smooth(q),1,p===1);sound(job.id,"launch","projectile");}
      else if(u<.94){stage?.classList.add("is-cinematic");renderSprite(p,"cast");if(job.fallMs){showKnockdown(o,dir,"jumpkick",2,(u-.68)*job.perfectMotionLength/(job.perfectMotionLength*.26+job.fallMs));}else {renderSprite(o,"airhit",homes[o]+dir*2.3*Math.sin(Math.PI*clamp((u-.68)/.26)),6*Math.sin(Math.PI*clamp((u-.68)/.26)));}showEffect(set.impact||set.special,homes[o],49,profile.endSize-8+8*smooth((u-.68)/.26),1-smooth(clamp((u-.8)/.14)),p===1);if(!fired.has(job.id+":hit")){shake();sound(job.id,"hit","combo-impact");}}
      if(job.decisiveSlow&&u>=.68&&!job.fallMs){showDecisiveVictim(job,(u-.68)*job.perfectMotionLength,"cast",2);}if(u>=.9){sound(job.id,"tail","combo-tail");}dartLabel(job,u>=.68,"#ffe998");
    }else if(k==="miss"){renderSprite(p,"wind");sound(job.id,"miss","miss");dartLabel(job,true,"#c1b6ab");}
    else if(k==="finisher-miss"){renderDazed(o,idlePhase+u*7);dartLabel(job,true,"#c1b6ab");sound(job.id,"miss","miss");}
    else if(k==="quiet"){dartLabel(job,true,"#8ce1b4");}
    else if(k==="round"){label("ROUND "+job.round+" · FIGHT","#ffd47e");sound(job.id,"round",job.round===1?"begin":"round");}
    else if(k==="prompt"){renderDazed(o,idlePhase+u*7);stage?.classList.add("is-finisher-daze");label(job.prompt.toUpperCase(),"#ffb8d7");}
    else if(k==="ko"){if(job.snapshot?.finisherPending){renderDazed(o,idlePhase+u*7);}else if(defeatedMark?.player===o){renderDefeated(o);}else{showTerminalFall(o,dir,u);}label("K.O.","#ffd47e");sound(job.id,"ko","ko");if(u>=.65&&job.snapshot?.finisherPending){sound(job.id,"daze","daze");}}
    else if(k==="finish"){
      const set=effectSet(p),chargePose=rangedChargePose(element);stage?.classList.add("is-cinematic");
      let finishPose="win";
      if(u<.19)finishPose=chargePose;
      else if(u<.78)finishPose="cast";
      renderSprite(p,finishPose);
      if(u<.48){renderDazed(o,idlePhase+u*7);sound(job.id,"charge","finisher-charge");if(u>=.24){sound(job.id,"travel","finisher-projectile");}
        const receiver=spritePoint(o,"guard","body"),target={x:homes[o]+receiver.x,y:76.5-receiver.up};if(u<.24){const hand=handPoint(p,u<.19?chargePose:"cast");showEffect(set.orb,hand.x,hand.y,4+7*smooth(u/.24),.83,p===1);}else {const q=clamp((u-.24)/.24),path=castPath(handPoint(p,"cast"),target,q,10);showEffect(set.finisher||set.special,path.x,path.y,5+24*smooth(q),.95,p===1);}}
      else if(u<.68){renderSprite(o,"airhit",homes[o],6*Math.sin(Math.PI*clamp((u-.48)/.2)));showEffect(set.impact||set.special,homes[o],48,32,1,p===1);if(!fired.has(job.id+":fatal")){shake();sound(job.id,"fatal","finisher-impact");}}
      else if(u<.87){const asset=finisherIntermediateAsset(element);renderSprite(o,asset?"down":"hit",homes[o],0,asset);showEffect(set.impact||set.special,homes[o],51,21,.55*(1-clamp((u-.68)/.19)),p===1);}
      else {const asset=aftermathAsset(element);renderSprite(o,"down",homes[o],0,asset);}
      if(u>=.87){sound(job.id,"tail","finisher-tail");}label("FINISHER",col,names[element]);
    }else if(k==="win"){const set=RETRO_SPRITES[element],profile=specialProfiles[element]??specialProfiles.inferno;renderSprite(p,set?.v0?`v${Math.min(3,Math.floor(u*5))}`:profile.win[Math.min(2,Math.floor(u*4))],homes[p],profile.lift*Math.sin(Math.PI*u));if(u<.7){showEffect(effectSet(p).recovery,homes[p],profile.chargeY,12+12*Math.sin(Math.PI*u),.55*Math.sin(Math.PI*u),p===1);}let aftermath=null;if(job.specialAftermath){if(element==="inferno"||element==="volt"){aftermath=RETRO_OUTCOMES.ash;}else{aftermath=element==="tidal"?RETRO_OUTCOMES.shards:RETRO_OUTCOMES[element]||null;}}if(!aftermath&&defeatedMark?.player===o){renderDefeated(o);}else {renderSprite(o,"down",homes[o],0,aftermath);}label(job.victory.title,col,job.victory.detail);victorySound(job);}
  }
  function renderReducedTerminal(job,p,o,k){
    if(k==="round"){label("ROUND "+job.round+" · FIGHT");sound(job.id,"round",job.round===1?"begin":"round");return true;}
    if(k==="prompt"){renderDazed(o);label(job.prompt.toUpperCase(),"#ffb8d7");return true;}
    if(k==="ko"){if(job.snapshot?.finisherPending){renderDazed(o);}else {renderDefeated(o);}label("K.O.");sound(job.id,"ko","ko");return true;}
    if(k==="finish"||k==="win"){
      const element=fighter(p),asset=aftermathAsset(element);
      renderSprite(p,"win");renderSprite(o,"down",homes[o],0,k==="finish"||job.specialAftermath?asset:null);label(k==="win"?job.victory.title:"FINISHER","#ffd47e",k==="win"?job.victory.detail:names[element]);
      if(k==="win"){victorySound(job);}else {sound(job.id,k,"finisher-impact");}return true;
    }
    return false;
  }
  function animateReduced(job,u){
    const p=job.player??0,o=1-p,k=job.action;
    hideEffect();renderSprite(p,"guard");if(dazed===o)renderDazed(o);else renderSprite(o,"guard");
    if(renderReducedTerminal(job,p,o,k)){return;}
    if(k==="signature"){const rightUppercut=fighter(p)==="inferno"&&job.signature.pose==="uppercut";let art=null;
      if(rightUppercut){
        let geometry=job.geometry;
        if(geometry===null||geometry===undefined){geometry=contactGeometry(p,"uppercut",false);job.geometry=geometry;}
        art=geometry.asset;
      }renderSprite(p,job.signature.cast,homes[p],0,art);renderSprite(o,"hit");dartLabel(job,true,colors[fighter(p)]);sound(job.id,"signature-impact","combo-impact");return;}
    if(k==="chip"){renderSprite(p,"guard");renderSprite(o,"bodyhit");dartLabel(job,true,"#eadfc8");sound(job.id,"chip","chip");return;}
    if(k==="blocked"){renderSprite(p,job.pose==="lowkick"?"lowAttack":job.pose);renderSprite(o,job.pose==="lowkick"?"blockLow":"blockHigh");dartLabel(job,true,"#a8c9ee");sound(job.id,"block","block");return;}
    if(k==="finisher-miss"){renderDazed(o);dartLabel(job,true,"#c1b6ab");sound(job.id,"miss","miss");return;}
    if(k==="perfect"){if(job.zeroTerminalCombo){showZeroTerminalCombo(job);return;}sound(job.id,"announce","perfect");if(u<.7){renderSprite(p,"guard");dartLabel(job,false,"#ffe998");return;}renderSprite(o,"hit");dartLabel(job,true,"#ffe998");sound(job.id,"hit","combo-impact");return;}
    if(k==="perfect-heal"){renderSprite(p,"recover");dartLabel(job,true,"#a4ffd7");sound(job.id,"perfect-heal","perfect-heal");return;}
    if(k==="miss"){dartLabel(job,true,"#c1b6ab");sound(job.id,"miss","miss");return;}
    if(k==="quiet"){dartLabel(job,true,"#8ce1b4");return;}
    if(k==="recovery"){renderSprite(p,"recover");dartLabel(job,true,"#8ce1b4");sound(job.id,"recover","recovery");return;}
    renderSprite(p,job.pose==="lowkick"?"lowAttack":job.pose||"guard");renderSprite(o,"hit");dartLabel(job,true,"#ffd47e");
    let impactSound="impact";
    if(k==="perfect"){impactSound="perfect";}
    else if(k==="special"){impactSound="big";}
    sound(job.id,"hit",impactSound);
  }
  function prepareDecisiveSlow(job){
    if(!isDecisiveImpact(job,reducedMotion))return;
    if(job.action==="perfect"){job.perfectMotionLength??=job.length;job.decisiveVictimMs=job.perfectMotionLength*.32;}
    const contactMs=job.action==="perfect"?job.perfectMotionLength*.68:moveContact(job)*job.motionLength;
    const plan=createDecisiveMotionPlan({contactMs,holdMs:job.contactHoldMs??0,sceneLength:job.length});
    if(plan){job.decisiveSlow=plan;job.length=plan.length;}
  }
  function prepareContactHold(job){
    const level=job.event?.level??1,decisive=isDecisiveImpact(job,reducedMotion);job.motionLength=job.length;
    const nativeUppercut=job.action==="signature"&&fighter(job.player)==="inferno"&&job.signature?.pose==="uppercut";
    // A normal Uppercut is a fast arcade strike. Its three compact contact
    // frames are NOT slow motion; only actual HP depletion enables the ramp.
    if(decisive)job.contactHoldMs=decisiveContactHoldMs(level);
    else if(nativeUppercut)job.contactHoldMs=72;
    else if(job.action==="blocked"){job.contactHoldMs=72;}
    else if(level>=3){job.contactHoldMs=104;}
    else{job.contactHoldMs=level===2?88:72;}
    const contactMs=moveContact(job)*job.motionLength;
    let fallMs=0;
    if(job.action!=="blocked"&&(job.damage>0||job.event?.rawDamage>0)&&(job.snapshot?.health?.[1-job.player]>0||(job.event?.provisional&&job.snapshot?.roundWinner===null))){
      fallMs=nativeUppercut?760:fallDuration(level);
    }
    job.fallMs=fallMs;
    if(decisive&&!job.fallMs)job.decisiveVictimMs=Math.max(780,job.motionLength-contactMs);
    job.length=contactMs+job.contactHoldMs+Math.max(job.motionLength-contactMs,job.fallMs,job.decisiveVictimMs??0);
  }
  function impactAt(job){if(job.zeroTerminalCombo){return 0;}if(reducedMotion){return job.action==="perfect"?.7:0;}if(job.action==="chip"){return .41;}if(isContactAction(job)){return moveContact(job)*job.motionLength/job.length;}if(job.action==="perfect"){return job.perfectMotionLength?.68*job.perfectMotionLength/job.length:.68;}if(job.action==="recovery"||job.action==="perfect-heal"){return .28;}return 0;}
  function tick(){
    timer=null;if(disposed||!current)return;
    const job=current,u=clamp((now()-job.start)/job.length);
    beginFrame();if(reducedMotion){animateReduced(job,u);}else {animateAt(u,job);}endFrame();
    accents.frame(job,{fx:frameFx,spark:frameSpark,color:colors[fighter(job.player)]});
    if(job.event?.type==="dart"&&!job.impacted&&u>=impactAt(job)){job.impacted=true;onPhase(job,"impact");}
    if(u<1||(job.action==="prompt"&&job.voicePending&&now()-job.start<2600)){timer=frameRequest(tick);return;}
    if(job.action==="prompt"&&job.voicePending){job.voicePending=false;audio?.cancelTransient?.();}
    if(job.action==="ko"){dazed=job.snapshot?.finisherPending?1-job.player:null;idlePhase=0;}
    if(job.action==="finish"||job.action==="win"){dead=1-job.player;winner=job.player;dazed=null;finishedSpecial=job.action==="finish"||!!job.specialAftermath;}
    accents.clear();current=null;onPhase(job,"end");if(queue.length)startNext();else{idle();onIdle();}
  }
  function startPromptJob(job){idle();clearIdle();job.hasQueuedFinisher=queue.some(next=>next.action==="finish"&&next.snapshot?.visit?.id===job.snapshot?.visit?.id);if(onPhase(job,"prompt")===false){if(queue.length){startNext();}else {onIdle();}return;}current=job;current.start=now();current.length=Math.max(1300,audio?.announcementLeadMs?.(job.prompt)??1300);const announce=audio?.announce(job.prompt);if(announce?.then){const epoch=job;epoch.voicePending=true;Promise.resolve(announce).then(ok=>{epoch.voicePending=false;if(ok&&current===epoch&&!disposed){epoch.length=Math.max(epoch.length,now()-epoch.start+(audio?.announcementLeadMs?.(epoch.prompt)??1300));}}).catch(()=>{epoch.voicePending=false;});}tick();return;}
  function startStageJob(job){dead=null;winner=null;dazed=null;finishedSpecial=false;defeatedMark=null;setStage(job.stage);onPhase(job,"start");idle();if(queue.length){startNext();}else {onIdle();}return;}
  function startNext(){
    if(disposed||current||!queue.length){return;}clearIdle();cancelOutcomeTimer();const job=queue.shift();if(!job.feedback){clearOutcome();}
    if(job.action==="stage"){startStageJob(job);return;}
    if(job.action==="prompt"){startPromptJob(job);return;}
    stage?.classList.remove("is-cinematic","is-shake");current=job;current.start=now();const backlog=queue.filter(next=>["melee","jump","blocked","recovery","quiet","perfect-heal","perfect"].includes(next.action)).length;if(!reducedMotion&&backlog>=1&&["melee","jump","blocked"].includes(job.action)){let floor=850;
      if(job.action==="blocked")floor=650;
      else if(job.action==="jump")floor=1050;
      job.length=Math.max(floor,Math.round(job.length*(backlog>=2?.76:.9)));}
    if(reducedMotion){current.length=current.action==="perfect"?2000:Math.min(current.length,400);}
    else if(isContactAction(job)){prepareContactHold(job);}
    else if(job.action==="perfect"&&(job.damage>0||job.event?.rawDamage>0)&&(job.snapshot?.health?.[1-job.player]>0||(job.event?.provisional&&job.snapshot?.roundWinner===null))){job.perfectMotionLength=job.length;job.fallMs=fallDuration(2);job.length=job.length*.94+job.fallMs;}
    if(!reducedMotion){prepareDecisiveSlow(job);}fired.clear();onPhase(job,"start");tick();
  }
  function makeDart(event,state,p){
      const kind=event.kind,damage=event.damage??0,healing=event.healing??0;
      const feedback=(move,signature=false)=>retroDartFeedback(event,move,signature,state?.players?.[p]?.name??"");
      if(kind==="finisher")return null;
      if(kind==="finisher-miss")return {player:p,action:"finisher-miss",feedback:feedback(),length:650};
      if(event.perfectRecovery)return {player:p,action:"perfect-heal",healing,feedback:feedback(names[fighter(p)]),length:2300};
      if(event.fullRecovery)return {player:p,action:"quiet",feedback:feedback(),length:650};
      if(event.perfectCombo){const zeroTerminalCombo=damage===0&&state.health[1-p]===0&&(!event.provisional||state.roundWinner===p);return {player:p,action:"perfect",damage,zeroTerminalCombo,feedback:feedback(names[fighter(p)]),length:zeroTerminalCombo?1300:3350};}
      if(kind==="recovery")return {player:p,action:"recovery",healing,feedback:feedback(),length:1100};
      const signature=kind==="attack"&&event.ringTier>=1?getRetroSignature(fighter(p),event.level):null;
      if(signature)return {player:p,action:"signature",pose:signature.pose,signature,damage,feedback:feedback(signature.name,true),length:signature.length};
      const pose=event.move||"highpunch",moveLabel={highpunch:"FAUSTSCHLAG",jumpkick:"SPRUNGTRITT",roundhouse:"HOHER TRITT",lowkick:"TIEFER TRITT"}[pose]||"FAUSTSCHLAG";
      let action="melee";
      if(kind==="blocked"){action="blocked";}
      else if(pose==="jumpkick"){action="jump";}
      return {player:p,action,pose,damage,feedback:feedback(moveLabel),length:ordinaryMotionLength(kind,pose)};
    }
  function make(event,state){
    const p=event.playerIndex??state?.activePlayerIndex??0;
    if(event.type==="dart"){return makeDart(event,state,p);}
    if(event.type==="round-ko")return {player:p,action:"ko",length:650};
    if(event.type==="finisher-skipped")return {player:p,action:"win",length:1750,victory:retroVictoryFeedback(state,p),specialAftermath:false};
    if(event.type==="finisher-triggered")return {player:p,action:"finish",length:4550};
    if(event.type==="finisher-available")return {player:p,action:"prompt",prompt:event.prompt==="FINISH HER"?"Finish her!":"Finish him!"};
    return null;
  }
  function enqueue(event,state){
    if(disposed||!event)return;
    if(event.type==="visit-rebuilt"){reset();running=true;if(state.roundWinner!==null){if(state.finisherPending)dazed=1-state.roundWinner;else {dead=1-state.roundWinner;winner=state.roundWinner;finishedSpecial=state.finisherPlayed;}}idle();return;}
    running=true;
    if(event.type==="round-start"){const target=event.stage??state.stage;queue.push({action:"stage",stage:target,event,snapshot:state},{id:++counter,action:"round",round:event.round??state.round,player:state.activePlayerIndex,length:1350,event,snapshot:state});startNext();return;}
    // The third scoring dart remains a normal move. Only its capped bonus is a second, separate visual strike.
    if(event.type==="dart"&&event.perfectCombo){
      const p=event.playerIndex??state.activePlayerIndex,bonus=event.perfectComboDamage??0,base=event.baseDamage??event.damage;
      const baseEvent={...event,perfectCombo:false,perfectComboDamage:0,damage:base,delta:base,rawDamage:event.rawBaseDamage};
      const baseSnapshot={...state,health:[...state.health]};baseSnapshot.health[1-p]+=bonus;
      const bonusEvent={...event,damage:bonus,delta:bonus,baseDamage:0,healing:0,rawHealing:0,rawDamage:event.rawPerfectComboDamage,trait:null};
      queue.push({...make(baseEvent,baseSnapshot),id:++counter,event:baseEvent,snapshot:baseSnapshot},{...make(bonusEvent,state),id:++counter,event:bonusEvent,snapshot:state});startNext();return;
    }
    const job=make(event,state);
    if(job){queue.push({...job,id:++counter,event,snapshot:state});if(job.action==="finish"){queue.push({id:++counter,player:job.player,action:"win",length:1750,victory:retroVictoryFeedback(state,job.player),specialAftermath:true,event,snapshot:state});}startNext();}
  }
  // Keep the selected images alive and use the same collection to deduplicate URLs.
  const preload=new Map();
  function setFighters(next){
    accents.clear();clearOutcome();players=next??[];running=true;dead=null;winner=null;dazed=null;finishedSpecial=false;defeatedMark=null;preload.clear();
    try{
      for(const p of players){
        const set=RETRO_SPRITES[p.fighter];
        for(const asset of [...Object.values(set||{}),...Object.values(RETRO_DEFENSE_SPRITES[p.fighter]||{}),...Object.values(RETRO_EFFECTS[p.fighter]||{}),...(p.fighter==="inferno"?INFERNO_UPPERCUT_FRAMES.flat():[])]){
          if(!asset?.url||preload.has(asset.url)){continue;}
          const pre=new windowRef.Image();pre.src=asset.url;preload.set(asset.url,pre);Promise.resolve(pre.decode?.()).catch(()=>{});
        }
      }
    }catch { /* optional selected-fighter preloading */ }
    idle();
  }
  function setStage(next){if(!next||next===stageId){return;}stageId=next;if(stage&&RETRO_ARENAS[next]){stage.style.backgroundImage=`url("${RETRO_ARENAS[next]}")`;}audio?.music(next);}
  function reset(){accents.clear();clearOutcome();running=false;preload.clear();clearIdle();if(timer!==null){frameCancel(timer);}timer=null;queue=[];current=null;dead=null;winner=null;dazed=null;finishedSpecial=false;defeatedMark=null;stageId=null;fired.clear();idle();}
  return {setFighters,setStage,enqueue,isAnimating:()=>!!current||queue.length>0,pendingCount:()=>queue.filter(j=>j.event?.type==="dart").length+(current?.event?.type==="dart"?1:0),reset,dispose(){disposed=true;reset();accents.dispose();spark?.remove();}};
}
