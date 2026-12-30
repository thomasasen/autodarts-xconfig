import { RETRO_ARENAS, RETRO_SPRITES, RETRO_EFFECTS, RETRO_OUTCOMES } from "./assets.js";
import { retroDartFeedback, retroVictoryFeedback } from "./feedback.js";

const homes=[26.6,73.4];
const clamp=(x)=>Math.max(0,Math.min(1,x));
const smooth=(x)=>{const a=clamp(x);return a*a*(3-2*a);};
const names={tidal:"FROSTBRECHER",quake:"ERDBEBEN",volt:"DONNERGERICHT",tempest:"STURMWIRBEL",monolith:"STEINBRECHER",inferno:"PHÖNIX",thorn:"DORNENWUCHER",wraith:"SEELENSTURM"};
const colors={tidal:"#8be8ff",quake:"#c38854",volt:"#cb8dff",tempest:"#b9eff7",monolith:"#e6bf78",inferno:"#ff8e37",thorn:"#7de975",wraith:"#d190ff"};
export function createRetroCombatAnimation({container,windowRef,audio,now=()=>performance.now(),schedule=setTimeout,unschedule=clearTimeout,onIdle=()=>{},onPhase=()=>true}) {
  const $=(key)=>container.querySelector(`[data-rc="${key}"]`);
  const stage=$("stage"), sprites=[$("fighter-0"),$("fighter-1")], fx=$("fx"), impact=$("impact"),impactTitle=$("impact-title"),impactDetail=$("impact-detail");
  const frameRequest=windowRef?.requestAnimationFrame?.bind(windowRef)??((fn)=>schedule(()=>fn(now()),16));
  const frameCancel=windowRef?.cancelAnimationFrame?.bind(windowRef)??unschedule;
  const reducedMotion=Boolean(windowRef?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  let queue=[],players=[],current=null,timer=null,stageId=null,disposed=false,counter=0,dead=null,winner=null,idleTimer=null,idlePhase=0,running=false;
  const fired=new Set();let dazed=null;const moveCounters=[0,0];
  function fighter(i){return players[i]?.fighter||["inferno","tidal"][i];}
  function renderSprite(i,pose,x=homes[i],up=0,asset=null) {
    const img=sprites[i]; if(!img)return;
    const set=RETRO_SPRITES[fighter(i)]||RETRO_SPRITES.inferno;
    const a=asset||set[pose]||set.guard||set.idle;
    if(!a)return;
    if(img.getAttribute("src")!==a.url)img.src=a.url;
    img.style.left=`${x}%`;img.style.bottom=`${23.5+up}%`;img.style.height=`${a.h/720*100}%`;
    img.style.width=`${a.w/1280*100}%`;img.style.transform=`translateX(-50%) scaleX(${i===1?-1:1})`;
    img.hidden=false;
  }
  function showEffect(asset,x,y,scale,opacity=1,flip=false) {
    if(!fx||!asset)return;
    if(fx.getAttribute("src")!==asset.url)fx.src=asset.url;
    fx.hidden=false;fx.style.left=`${x}%`;fx.style.top=`${y}%`;fx.style.width=`${scale}%`;fx.style.opacity=String(opacity);fx.style.transform=`translate(-50%,-50%) scaleX(${flip?-1:1})`;
  }
  function hideEffect(){if(fx)fx.hidden=true;}
  function label(msg,color="#ffd47e",detail="",subtle=false){if(impact){impact.hidden=!msg;impactTitle.textContent=msg||"";impactDetail.textContent=detail;impact.style.color=color;impact.classList.toggle("is-chip",subtle);}}
  function dartLabel(job,progress,color){const f=job.feedback;label(f.title,color,progress?f.after:f.before,job.action==="chip");}
  function sound(id,phase,kind){const key=id+":"+phase;if(fired.has(key))return;fired.add(key);audio?.effect(kind);}
  function victorySound(job){const key=job.id+":win";if(fired.has(key))return;fired.add(key);const data={flawless:job.snapshot.health[job.player]===100,matchEnded:job.snapshot.matchWinner===job.player};if(typeof audio?.victory==="function")audio.victory(data);else audio?.effect("victory");}
  function shake(){if(!stage||reducedMotion)return;stage.classList.remove("is-shake");stage.getBoundingClientRect();stage.classList.add("is-shake");}
  function clearIdle(){if(idleTimer!==null){unschedule(idleTimer);idleTimer=null;}}
  function idle(){clearIdle();hideEffect();label("");stage?.classList.remove("is-cinematic","is-shake");for(let i=0;i<2;i++){if(dead===i){const other=fighter(1-i);const asset=(other==="inferno"||other==="volt")?RETRO_OUTCOMES.ash:other==="tidal"?RETRO_OUTCOMES.shards:RETRO_OUTCOMES[other]||null;renderSprite(i,"down",homes[i],0,asset);}else if(dazed===i){renderSprite(i,"hit");}else{const set=RETRO_SPRITES[fighter(i)];renderSprite(i,winner===i?(set?.v3?"v3":"win"):idlePhase%3===0?"idle":"guard");}}
    if(running&&!disposed&&!reducedMotion&&players.length===2&&dead===null&&dazed===null&&!current&&!queue.length){idleTimer=schedule(()=>{idleTimer=null;idlePhase++;idle();},480);}
  }
  function dash(q,from,to,reverse=false){const set=RETRO_SPRITES[fighter(current.player)];if(q<.3){const n=Math.min(3,Math.floor(q/.3*4));return {x:from+(to-from)*(.20*q/.30),pose:set?.[`walk${n}`]? `walk${reverse?3-n:n}` : n%2?"step2":"step1"};}if(q<.78)return {x:from+(to-from)*(.2+.68*smooth((q-.3)/.48)),pose:reverse?"back":"step"};return {x:from+(to-from)*(.88+.12*smooth((q-.78)/.22)),pose:"guard"};}
  function effectSet(i){return RETRO_EFFECTS[fighter(i)]||RETRO_EFFECTS.inferno;}
  function animateAt(u,job){
    const p=job.player,o=1-p,dir=p===0?1:-1,element=fighter(p),col=colors[element]||"#ffd47e",k=job.action;
    renderSprite(p,"guard");renderSprite(o,"guard");hideEffect();
    if(k==="chip"){
      // A quick, light jab with no heavy dash/jump, screen shake or elemental FX.
      const close=homes[o]-dir*17.5;
      if(u<.28)renderSprite(p,"step",homes[p]+(close-homes[p])*smooth(u/.28));
      else if(u<.62)renderSprite(p,u<.41?"guard":"highpunch",close);
      else renderSprite(p,"back",close+(homes[p]-close)*smooth((u-.62)/.38));
      if(u>=.41&&u<.68){renderSprite(o,"bodyhit",homes[o]+dir*1.1*Math.sin(Math.PI*clamp((u-.41)/.27)));}
      if(u>=.41)sound(job.id,"chip","chip");
      dartLabel(job,u>=.41,"#eadfc8");
    }else if(k==="melee"||k==="jump"){
      const close=homes[o]-dir*(k==="jump"?17:15.5),pose=job.pose;
      let pos=homes[p],attackPose,up=0;
      if(k==="jump"){
        if(u<.11)attackPose="wind";else if(u<.56){const q=(u-.11)/.45;pos=homes[p]+(close-homes[p])*smooth(q);up=15*Math.sin(Math.PI*q);attackPose=q<.55?"jump":"jumpkick";}else if(u<.65){pos=close;attackPose="land";}else{const m=dash((u-.65)/.35,close,homes[p],true);pos=m.x;attackPose=m.pose;}
      }else if(u<.36){const m=dash(u/.36,homes[p],close);pos=m.x;attackPose=m.pose;if(u>.08)sound(job.id,"step","step");if(u>.18)sound(job.id,"dash","dash");}
      else if(u<.65){pos=close;attackPose=u<.45?"wind":u<.59?pose:"guard";}
      else {const m=dash((u-.65)/.35,close,homes[p],true);pos=m.x;attackPose=m.pose;}
      renderSprite(p,attackPose,pos,up);
      if(u>=.51&&u<.80){const react=pose==="roundhouse"||pose==="uppercut"||k==="jump"?"airhit":pose==="bodypunch"||pose==="lowkick"||pose==="sweep"?"bodyhit":"hit";renderSprite(o,react,homes[o],react==="airhit"?4*Math.sin(Math.PI*clamp((u-.51)/.29)):0);if(!fired.has(job.id+":impact")){shake();sound(job.id,"impact","impact");}}
      dartLabel(job,u>=.51,col);
    }else if(k==="recovery"){
      renderSprite(p,u<.82?"recover":"guard");if(u<.86)showEffect(effectSet(p).recovery||effectSet(p).orb,homes[p],53,17,.6*Math.sin(Math.PI*u),p===1);
      sound(job.id,"recover","recovery");dartLabel(job,u>=.28,"#8ce1b4");
    }else if(k==="range"||k==="special"||k==="perfect"){
      const set=effectSet(p),perfect=k==="perfect",big=k==="special"||perfect;renderSprite(p,u<.29?"charge":u<.85?"cast":"guard");const hand=homes[p]+dir*8.2,hit=homes[o]-dir*2.7;
      if(u<.27){showEffect(set.orb,hand,49,(perfect?12:big?9:5)+u*9,.25+u*2.5,p===1);}
      else if(u<.55){const q=smooth((u-.27)/.28);showEffect(big?set.special:set.orb,hand+(hit-hand)*q,49-2*Math.sin(Math.PI*q),perfect?27:big?22:9+p*2,1,p===1);sound(job.id,"launch","projectile");}
      else if(u<.89){renderSprite(o,big?"airhit":"hit",homes[o],big?4*Math.sin(Math.PI*clamp((u-.55)/.34)):0);showEffect(set.impact||set.special,homes[o],52,(perfect?30:big?24:14)+5*smooth((u-.55)/.34),1-smooth(clamp((u-.68)/.21)),p===1);if(!fired.has(job.id+":hit")){shake();sound(job.id,"hit",perfect?"perfect":big?"big":"impact");}}
      dartLabel(job,u>=.55,perfect?"#ffe998":col);
    }else if(k==="miss"){renderSprite(p,"wind");sound(job.id,"miss","miss");dartLabel(job,true,"#c1b6ab");}
    else if(k==="quiet"){dartLabel(job,true,"#8ce1b4");}
    else if(k==="round"){label("ROUND "+job.round+" · FIGHT","#ffd47e");if(job.round===1)sound(job.id,"begin","begin");}
    else if(k==="ko"){renderSprite(o,"hit");label("K.O.","#ffd47e");}
    else if(k==="finish"){
      const set=effectSet(p);stage?.classList.add("is-cinematic");renderSprite(p,u<.24?"charge":u<.78?"cast":"win");
      if(u<.48){renderSprite(o,"hit");const q=smooth(u/.48);showEffect(set.finisher||set.special,homes[p]+(homes[o]-homes[p])*q,49,17+12*q,.2+.8*q,p===1);}
      else if(u<.68){renderSprite(o,"airhit",homes[o],6*Math.sin(Math.PI*clamp((u-.48)/.2)));showEffect(set.impact||set.special,homes[o],48,32,1,p===1);if(!fired.has(job.id+":fatal")){shake();sound(job.id,"fatal","finisher");}}
      else if(u<.87){const asset=element==="inferno"?RETRO_OUTCOMES.bones:element==="tidal"?RETRO_OUTCOMES.ice:RETRO_OUTCOMES[element]||null;renderSprite(o,asset?"down":"hit",homes[o],0,asset);showEffect(set.impact||set.special,homes[o],51,21,.55*(1-clamp((u-.68)/.19)),p===1);}
      else {const asset=(element==="inferno"||element==="volt")?RETRO_OUTCOMES.ash:element==="tidal"?RETRO_OUTCOMES.shards:RETRO_OUTCOMES[element]||null;renderSprite(o,"down",homes[o],0,asset);}
      label("FINISHER",col,names[element]);
    }else if(k==="win"){const set=RETRO_SPRITES[element];renderSprite(p,set?.v0?`v${Math.min(3,Math.floor(u*5))}`:u<.22?"recover":"win");renderSprite(o,"down",homes[o],0,(element==="inferno"||element==="volt")?RETRO_OUTCOMES.ash:element==="tidal"?RETRO_OUTCOMES.shards:RETRO_OUTCOMES[element]||null);label(job.victory.title,col,job.victory.detail);victorySound(job);}
  }
  function animateReduced(job){
    const p=job.player??0,o=1-p,k=job.action;
    hideEffect();renderSprite(p,"guard");renderSprite(o,dazed===o?"hit":"guard");
    if(k==="round"){label("ROUND "+job.round+" · FIGHT");if(job.round===1)sound(job.id,"begin","begin");return;}
    if(k==="ko"){renderSprite(o,"hit");label("K.O.");return;}
    if(k==="finish"||k==="win"){
      const element=fighter(p),asset=(element==="inferno"||element==="volt")?RETRO_OUTCOMES.ash:element==="tidal"?RETRO_OUTCOMES.shards:RETRO_OUTCOMES[element]||null;
      renderSprite(p,"win");renderSprite(o,"down",homes[o],0,asset);label(k==="win"?job.victory.title:"FINISHER","#ffd47e",k==="win"?job.victory.detail:names[element]);
      if(k==="win")victorySound(job);else sound(job.id,k,"finisher");return;
    }
    if(k==="chip"){renderSprite(p,"guard");renderSprite(o,"bodyhit");dartLabel(job,true,"#eadfc8");sound(job.id,"chip","chip");return;}
    if(k==="miss"){dartLabel(job,true,"#c1b6ab");sound(job.id,"miss","miss");return;}
    if(k==="quiet"){dartLabel(job,true,"#8ce1b4");return;}
    if(k==="recovery"){renderSprite(p,"recover");dartLabel(job,true,"#8ce1b4");sound(job.id,"recover","recovery");return;}
    renderSprite(o,"hit");dartLabel(job,true,"#ffd47e");
    sound(job.id,"hit",k==="perfect"?"perfect":k==="special"?"big":"impact");
  }
  function impactAt(job){if(reducedMotion)return 0;if(job.action==="chip")return .41;if(job.action==="melee"||job.action==="jump")return .51;if(job.action==="range"||job.action==="special"||job.action==="perfect")return .55;if(job.action==="recovery")return .28;return 0;}
  function tick(){
    timer=null;if(disposed||!current)return;
    const job=current,u=clamp((now()-job.start)/job.length);
    if(reducedMotion)animateReduced(job);else animateAt(u,job);
    if(job.event?.type==="dart"&&!job.impacted&&u>=impactAt(job)){job.impacted=true;onPhase(job,"impact");}
    if(u<1){timer=frameRequest(tick);return;}
    if(job.action==="ko")dazed=1-job.player;
    if(job.action==="finish"||job.action==="win"){dead=1-job.player;winner=job.player;dazed=null;}
    current=null;onPhase(job,"end");if(queue.length)startNext();else{idle();onIdle();}
  }
  function startNext(){
    if(disposed||current||!queue.length)return;clearIdle();const job=queue.shift();
    if(job.action==="stage"){dead=null;winner=null;dazed=null;setStage(job.stage);onPhase(job,"start");idle();if(queue.length)startNext();else onIdle();return;}
    if(job.action==="prompt"){idle();if(onPhase(job,"prompt")!==false)audio?.announce(job.prompt);if(queue.length)startNext();else onIdle();return;}
    current=job;current.start=now();if(reducedMotion)current.length=Math.min(current.length,400);fired.clear();onPhase(job,"start");tick();
  }
  function make(event,state){
    const p=event.playerIndex??state?.activePlayerIndex??0;
    if(event.type==="dart"){
      const kind=event.kind,damage=event.damage??0,healing=event.healing??0,level=event.level??0;
      if(kind==="finisher")return null;
      if(event.fullRecovery)return {player:p,action:"quiet",feedback:retroDartFeedback(event),length:650};
      if(kind==="neutral"||event.segment==="MISS")return {player:p,action:"miss",feedback:retroDartFeedback(event),length:650};
      if(event.perfectCombo)return {player:p,action:"perfect",damage,feedback:retroDartFeedback(event,names[fighter(p)]),length:2650};
      if(kind==="chip")return {player:p,action:"chip",damage,feedback:retroDartFeedback(event),length:900};
      if(kind==="recovery"||event.bonus==="outer-bull")return {player:p,action:"recovery",healing,feedback:retroDartFeedback(event),length:1100};
      if(damage===0&&healing===0)return {player:p,action:"miss",feedback:retroDartFeedback(event),length:650};
      if(level>=3||kind==="bull"&&damage>0)return {player:p,action:"special",damage,healing,feedback:retroDartFeedback(event,names[fighter(p)]),length:2350};
      if(level===2)return {player:p,action:"range",damage,healing,feedback:retroDartFeedback(event,"DISTANZANGRIFF"),length:1450};
      const n=moveCounters[p]++%7,pose=["highpunch","bodypunch","uppercut","roundhouse","lowkick","sweep","jumpkick"][n];
      return {player:p,action:n===6&&kind==="attack"?"jump":"melee",pose,damage,feedback:retroDartFeedback(event,["FAUSTSCHLAG","KÖRPERSCHLAG","AUFWÄRTSHAKEN","HOHER TRITT","TIEFER TRITT","BEINFEGER","SPRUNGTRITT"][n]),length:1500};
    }
    if(event.type==="round-ko")return {player:p,action:"ko",length:650};
    if(event.type==="finisher-triggered")return {player:p,action:"finish",length:4550};
    if(event.type==="finisher-available")return {player:p,action:"prompt",prompt:event.prompt==="FINISH HER"?"Finish her!":"Finish him!"};
    return null;
  }
  function enqueue(event,state){
    if(disposed||!event)return;
    if(event.type==="visit-rebuilt"){reset();running=true;if(state.roundWinner!==null){if(state.finisherPending)dazed=1-state.roundWinner;else if(state.finisherPlayed){dead=1-state.roundWinner;winner=state.roundWinner;}}idle();return;}
    running=true;
    if(event.type==="round-start"){const target=event.stage??state.stage;queue.push({action:"stage",stage:target,event,snapshot:state},{id:++counter,action:"round",round:event.round??state.round,player:state.activePlayerIndex,length:700,event,snapshot:state});startNext();return;}
    const job=make(event,state);
    if(job){queue.push({...job,id:++counter,event,snapshot:state});if(job.action==="finish")queue.push({id:++counter,player:job.player,action:"win",length:1750,victory:retroVictoryFeedback(state,job.player),event,snapshot:state});startNext();}
  }
  function setFighters(next){players=next??[];running=true;dead=null;winner=null;dazed=null;moveCounters.fill(0);try{for(const p of players){const set=RETRO_SPRITES[p.fighter];for(const asset of new Set(Object.values(set||{}))){const pre=new windowRef.Image();pre.src=asset.url;}}}catch { /* optional preloading */ }idle();}
  function setStage(next){if(!next||next===stageId)return;stageId=next;if(stage&&RETRO_ARENAS[next])stage.style.backgroundImage=`url("${RETRO_ARENAS[next]}")`;audio?.music(next);}
  function reset(){running=false;clearIdle();if(timer!==null)frameCancel(timer);timer=null;queue=[];current=null;dead=null;winner=null;dazed=null;stageId=null;fired.clear();idle();}
  return {setFighters,setStage,enqueue,isAnimating:()=>!!current||queue.length>0,reset,dispose(){disposed=true;reset();}};
}
