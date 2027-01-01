import test from "node:test";
import assert from "node:assert/strict";
import { FakeDocument } from "./fake-dom.js";
import { createRetroCombatAnimation, getRetroSignature } from "../../src/features/retro-combat/animation.js";
import { RETRO_DEFENSE_SPRITES } from "../../src/features/retro-combat/defense-assets.js";

import { createRetroCombatState, reduceRetroCombat, RETRO_COMBAT_FIGHTERS } from "../../src/domain/retro-combat-rules.js";

function fixture(reduced=false,roster=["inferno","tidal"],motionBackend="native") {
  const doc=new FakeDocument(),container=doc.createElement("div"),nodes={};
  doc.body.appendChild(container);
  for(const key of ["stage","fighter-0","fighter-1","fx","impact","impact-title","impact-detail","prompt"]){
    const node=doc.createElement(key.startsWith("fighter")||key==="fx"?"img":"div");
    node.setAttribute("data-rc",key);container.appendChild(node);nodes[key]=node;
  }
  let now=0,id=0;const tasks=new Map(),sounds=[],phases=[];
  function schedule(fn,ms){const n=++id;tasks.set(n,{fn,due:now+ms});return n;}
  function unschedule(n){tasks.delete(n);}
  function step(ms){const until=now+ms;while(true){const next=[...tasks].filter(([,task])=>task.due<=until).sort((a,b)=>a[1].due-b[1].due)[0];if(!next)break;tasks.delete(next[0]);now=next[1].due;next[1].fn();}now=until;}
  const players=roster.map((fighter,i)=>({fighter,name:i?"B":"A",id:String(i),kind:"human"}));
  const audio={effect(kind){sounds.push({kind,time:now});},announce(text){sounds.push({kind:text,time:now});}};
  const animation=createRetroCombatAnimation({container,windowRef:{matchMedia:()=>({matches:reduced})},audio,now:()=>now,schedule,unschedule,motionBackend,onPhase(job,phase){phases.push({action:job.action,phase,time:now,health:job.snapshot.health,event:job.event});}});
  animation.setFighters(players);
  return {animation,step,nodes,sounds,phases,tasks,container,state:{players,health:[100,38],activePlayerIndex:0,round:1}};
}

test("third ordinary attack impact precedes separate bonus announcement, charge, impact and final HP",()=>{
  for(const reduced of [false,true]){
    const f=fixture(reduced);
    f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",ring:"T",level:3,streakCount:3,actionCause:"ring",damage:30,baseDamage:20,perfectCombo:true,perfectComboDamage:10},f.state);
    f.step(7000);
    const impacts=f.phases.filter(p=>p.phase==="impact");assert.deepEqual(impacts.map(p=>[p.action,p.health[1],p.event.damage]),[["melee",48,20],["perfect",38,10]]);
    const voice=f.sounds.filter(x=>x.kind==="perfect");assert.equal(voice.length,1);const bonusImpact=f.sounds.filter(x=>x.kind==="combo-impact").at(-1);assert.ok(voice[0].time>impacts[0].time);
    assert.ok(bonusImpact.time-voice[0].time>=1100);assert.ok(bonusImpact.time<=impacts[1].time+16);
    if(!reduced){const projectile=f.sounds.find(x=>x.kind==="projectile");assert.ok(projectile.time-voice[0].time>=1100&&projectile.time<bonusImpact.time);}
    f.animation.dispose();assert.equal(f.tasks.size,0);
  }
});

test("low block uses raised-shin pose, grounded sweep, contact spark and zero HP with no stagger",()=>{
 const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"blocked",move:"lowkick",segment:"MISS",damage:0,healing:0},f.state);f.step(400);
 assert.equal(f.nodes["fighter-0"].dataset.pose,"lowAttack");assert.equal(f.nodes["fighter-0"].src,RETRO_DEFENSE_SPRITES.inferno.lowAttack.url);assert.equal(f.nodes["fighter-1"].dataset.pose,"blockLow");assert.equal(f.nodes["fighter-1"].src,RETRO_DEFENSE_SPRITES.tidal.blockLow.url);assert.equal(f.container.querySelector('[data-rc="block-spark"]').hidden,false);assert.equal(f.nodes.stage.classList.contains("is-shake"),false);
 assert.equal(f.sounds.filter(x=>x.kind==="block").length,1);assert.equal(f.phases.find(p=>p.phase==="impact").health[1],38);
 f.step(1000);assert.equal(f.container.querySelector('[data-rc="block-spark"]').hidden,true);f.animation.dispose();
});

test("finish prompt keeps defeated fighter standing dazed and sways without moving feet or replaying voice",()=>{
 const f=fixture();f.animation.enqueue({type:"round-ko",playerIndex:0},{...f.state,health:[100,0]});f.animation.enqueue({type:"finisher-available",playerIndex:0,prompt:"FINISH HIM"},{...f.state,health:[100,0]});f.step(900);
 const defender=f.nodes["fighter-1"],first=defender.style.transform;assert.equal(defender.dataset.pose,"daze");assert.equal(defender.src,RETRO_DEFENSE_SPRITES.tidal.daze.url);const left=defender.style.left;f.step(500);assert.notEqual(defender.style.transform,first);assert.equal(defender.style.left,left);assert.equal(f.sounds.filter(x=>x.kind==="Finish him!").length,1);
 f.animation.dispose();assert.equal(f.tasks.size,0);
 const reduced=fixture(true);reduced.animation.enqueue({type:"round-ko",playerIndex:0},reduced.state);reduced.animation.enqueue({type:"finisher-available",playerIndex:0,prompt:"FINISH HIM"},reduced.state);reduced.step(700);const pose=reduced.nodes["fighter-1"].style.transform;reduced.step(500);assert.equal(reduced.nodes["fighter-1"].style.transform,pose);reduced.animation.dispose();
});

test("four moves and blocks use matching contact timeline, hold contact and never move defender before impact",()=>{
 for(const pose of ["highpunch","roundhouse","lowkick","jumpkick"]){for(const blocked of [false,true]){
  const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:blocked?"blocked":"attack",move:pose,segment:"S19",level:3,damage:blocked?0:20},f.state);
  f.step(160);assert.equal(f.nodes["fighter-1"].style.left,"73.4%");
  f.step(2500);const imp=f.phases.find(p=>p.phase==="impact");const end=f.phases.find(p=>p.phase==="end");const cue=f.sounds.find(x=>x.kind===(blocked?"block":"big"));assert.equal(cue.time,imp.time);
  const base=blocked?(pose==="jumpkick"?900:800):({highpunch:950,roundhouse:1100,lowkick:1050,jumpkick:1250})[pose];const hold=blocked?240:300;const at=({highpunch:.42,roundhouse:.47,lowkick:.43,jumpkick:.46})[pose];
  assert.equal(imp.time,Math.ceil(base*at/16)*16,pose+" contact");assert.equal(end.time,Math.ceil((base*at+hold+Math.max(base*(1-at),blocked?0:1520))/16)*16,pose+" complete");f.animation.dispose();
 }}
});

test("single/double/triple slowed contact uses three distinct frames then falls and gets up",()=>{
 for(const [level,stop,fall] of [[1,200,1120],[2,250,1320],[3,300,1520]]){
  const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"S19",level,damage:7},f.state);
  const defender=f.nodes["fighter-1"],attacker=f.nodes["fighter-0"],spark=f.container.querySelector('[data-rc="block-spark"]'),frames=new Map(),poses=[];let first=null,last=null;
  for(let i=0;i<164;i++){f.step(16);if(!spark.hidden){const frame=spark.dataset.contactFrame;frames.set(frame,[attacker.style.transform,attacker.style.left,defender.dataset.pose,defender.style.transform,defender.style.left].join("|"));first??=i;last=i;}else if(first!==null)poses.push(defender.dataset.pose);}
  assert.deepEqual([...frames.keys()],["0","1","2"]);assert.equal(new Set(frames.values()).size,3);assert.ok((last-first)*16>=stop-32);assert.ok(poses.indexOf("airhit")<poses.indexOf("down"));assert.ok(poses.indexOf("down")<poses.indexOf("land"));assert.ok(poses.indexOf("land")<poses.lastIndexOf("guard"));assert.equal(defender.style.left,"73.4%");
  assert.equal(f.phases.find(p=>p.phase==="impact").time,400);assert.equal(f.phases.find(p=>p.phase==="end").time,Math.ceil((950*.42+stop+fall)/16)*16);assert.equal(f.phases.filter(p=>p.phase==="impact").length,1);assert.equal(f.sounds.filter(x=>x.kind===(level===3?"big":"impact")).length,1);f.animation.dispose();
 }
});

test("rapid accepted finisher remains queued behind spoken prompt and does not change scoring HP",()=>{
 const f=fixture();const ko={...f.state,health:[100,0],visit:{id:5,darts:[{segment:"T20"}]},finisherPending:true};const done={...ko,finisherPending:false,visit:{id:5,darts:[{segment:"T20"},{segment:"S19"}]}};
 f.animation.enqueue({type:"round-ko",playerIndex:0},ko);f.animation.enqueue({type:"finisher-available",playerIndex:0,prompt:"FINISH HIM"},ko);f.animation.enqueue({type:"finisher-triggered",playerIndex:0},done);
 f.step(8000);const voice=f.sounds.find(s=>s.kind==="Finish him!"),charge=f.sounds.find(s=>s.kind==="finisher-charge");assert.ok(charge.time-voice.time>=1300);assert.equal(f.sounds.filter(s=>s.kind==="Finish him!").length,1);assert.equal(f.phases.find(p=>p.action==="finish"&&p.phase==="start").health[1],0);f.animation.dispose();
});

test("accepted outcome stays readable for 1800 ms after impact without extending play or bot animation",()=>{
 for(const reduced of [false,true]){const f=fixture(reduced);f.animation.enqueue({type:"dart",playerIndex:0,kind:"blocked",move:"lowkick",segment:"MISS",damage:0,healing:0},f.state);f.step(1100);assert.equal(f.animation.isAnimating(),false);const contact=f.phases.find(p=>p.phase==="impact").time;assert.equal(f.nodes["impact-title"].textContent,"BLOCKIERT");assert.match(f.nodes["impact-detail"].textContent,/MISS/);assert.equal(f.nodes.impact.hidden,false);f.step(contact+1799-1100);assert.equal(f.nodes.impact.hidden,false);f.step(2);assert.equal(f.nodes.impact.hidden,true);f.animation.dispose();assert.equal(f.tasks.size,0);}
});

test("rapid dart queue replaces held result only at next contact and correction clears it immediately",()=>{
 const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"blocked",move:"highpunch",segment:"MISS",damage:0,healing:0},f.state);f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"S19",ring:"S",level:1,damage:7},{...f.state,health:[100,31]});f.step(900);assert.equal(f.nodes["impact-title"].textContent,"BLOCKIERT");assert.match(f.nodes["impact-detail"].textContent,/MISS/);f.step(600);assert.equal(f.nodes["impact-title"].textContent,"FAUSTSCHLAG");assert.match(f.nodes["impact-detail"].textContent,/S19/);assert.equal(f.phases.filter(p=>p.phase==="impact").length,2);f.animation.enqueue({type:"visit-rebuilt"},{...f.state,roundWinner:null});assert.equal(f.nodes.impact.hidden,true);assert.equal(f.nodes["impact-detail"].textContent,"");f.animation.dispose();assert.equal(f.tasks.size,0);
});

test("block contact advances three distinct defensive frames for 240 ms, including queued darts",()=>{
 for(const move of ["highpunch","roundhouse","lowkick","jumpkick"]){
  const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"blocked",move,segment:"MISS",damage:0,level:0},f.state);f.animation.enqueue({type:"dart",playerIndex:1,kind:"attack",move:"highpunch",segment:"D20",damage:12,level:2},f.state);
  const expectedPose=move==="lowkick"?"lowAttack":move,guard=move==="lowkick"?"blockLow":"blockHigh";
  const contact=({highpunch:.42,roundhouse:.47,lowkick:.43,jumpkick:.46})[move];
  // Queue may already be present before start in batch mode, but this enqueue
  // starts the first animation before the second; its original base is 800/900.
  const contactTime=Math.ceil((move==="jumpkick"?900:800)*contact/16)*16;f.step(contactTime);
  const a=f.nodes["fighter-0"],d=f.nodes["fighter-1"],spark=f.container.querySelector('[data-rc="block-spark"]'),transform=a.style.transform,x=a.style.left,y=a.style.bottom;
  assert.equal(a.dataset.pose,expectedPose);assert.equal(d.dataset.pose,guard);assert.equal(spark.hidden,false);
  f.step(208);assert.equal(a.dataset.pose,expectedPose);assert.equal(d.dataset.pose,guard);assert.notEqual([a.style.transform,a.style.left,a.style.bottom].join("|"),[transform,x,y].join("|"));assert.equal(spark.dataset.contactFrame,"2");assert.equal(spark.hidden,false);assert.equal(f.phases.filter(p=>p.phase==="impact").length,1);
  f.step(2000);assert.equal(f.phases.filter(p=>p.phase==="impact").length,2);assert.equal(f.sounds.filter(x=>x.kind==="block").length,1);assert.equal(f.sounds.filter(x=>x.kind==="impact").length,1);f.animation.dispose();assert.equal(f.tasks.size,0);
 }
});
test("correction during the held contact clears spark and cancels queued stale impact",()=>{
 const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",level:3,damage:20},f.state);f.animation.enqueue({type:"dart",playerIndex:1,kind:"attack",move:"jumpkick",segment:"D20",level:2,damage:12},f.state);
 f.step(450);assert.equal(f.nodes["fighter-0"].dataset.pose,"highpunch");assert.equal(f.container.querySelector('[data-rc="block-spark"]').hidden,false);assert.equal(f.phases.filter(p=>p.phase==="impact").length,1);
 f.animation.enqueue({type:"visit-rebuilt"},{...f.state,roundWinner:null});assert.equal(f.container.querySelector('[data-rc="block-spark"]').hidden,true);assert.equal(f.nodes.impact.hidden,true);assert.equal(f.animation.isAnimating(),false);
 f.step(1800);assert.equal(f.phases.filter(p=>p.phase==="impact").length,1);assert.equal(f.sounds.filter(x=>x.kind==="impact").length,0);assert.equal(f.sounds.filter(x=>x.kind==="big").length,1);f.animation.dispose();assert.equal(f.tasks.size,0);
});

test("arcade contact burst grades are directional and cycle core, burst, embers, held without replaying impact",()=>{
 for(const [level,grade] of [[1,"single"],[2,"double"],[3,"triple"],[0,"block"]])for(const side of [0,1]){
  const f=fixture(),blocked=level===0;f.animation.enqueue({type:"dart",playerIndex:side,kind:blocked?"blocked":"attack",move:"highpunch",segment:blocked?"MISS":"S19",level,damage:blocked?0:7},f.state);const spark=f.container.querySelector('[data-rc="block-spark"]');const phases=new Set();let firstStyle=null;for(let i=0;i<80;i++){f.step(16);if(spark.hidden)continue;phases.add(spark.dataset.phase);assert.equal(spark.dataset.grade,grade);assert.equal(spark.style.transform,`translate(-50%,-50%) scaleX(${side===0?1:-1})`);firstStyle??=spark.style.width;assert.equal(spark.style.width,firstStyle);}
  assert.deepEqual([...phases],["core","burst","embers","held"]);assert.equal(f.phases.filter(x=>x.phase==="impact").length,1);assert.equal(f.sounds.filter(x=>x.kind===(blocked?"block":level===3?"big":"impact")).length,1);f.animation.dispose();assert.equal(f.tasks.size,0);
 }
});

test("post-impact knockdown and recovery retain move-specific recoil and strength, with stage-only shake on doubles/triples only",()=>{
 for(const move of ["highpunch","roundhouse","lowkick","jumpkick"])for(const level of [1,2,3]){
  const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move,segment:"S19",level,damage:7},f.state);const spark=f.container.querySelector('[data-rc="block-spark"]'),def=f.nodes["fighter-1"];let sawHold=false,sawShake=false;const poses=new Set();for(let i=0;i<180;i++){f.step(16);const shaking=f.nodes.stage.classList.contains("is-shake");if(!spark.hidden){sawHold=true;assert.equal(shaking,false);assert.ok(["guard","hit","legHit"].includes(def.dataset.pose));}else if(sawHold){poses.add(def.dataset.pose);if(shaking){sawShake=true;assert.equal(f.nodes.stage.dataset.shakeStrength,level===2?"double":"triple");}}}
  assert.equal(sawShake,level>=2);assert.ok(poses.has("airhit"));assert.ok(poses.has("down"));assert.ok(poses.has("land"));if(move==="lowkick")assert.ok(poses.has("legHit"));assert.equal(def.style.left,"73.4%");assert.equal(f.phases.filter(x=>x.phase==="impact").length,1);f.animation.dispose();assert.equal(f.nodes.stage.classList.contains("is-shake"),false);
 }
 const reduced=fixture(true);reduced.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"jumpkick",segment:"T19",level:3,damage:20},reduced.state);reduced.step(128);assert.equal(reduced.container.querySelector('[data-rc="block-spark"]').hidden,true);assert.equal(reduced.nodes.stage.classList.contains("is-shake"),false);reduced.animation.dispose();
});

test("terminal knockout never schedules a nonlethal fall/get-up and correction cancels a grounded fighter",()=>{
 const f=fixture();const ko={...f.state,health:[100,0],roundWinner:0,finisherPending:true};f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",level:3,damage:20},ko);f.animation.enqueue({type:"round-ko",playerIndex:0},ko);f.animation.enqueue({type:"finisher-available",playerIndex:0,prompt:"FINISH HIM"},ko);const seen=[];for(let i=0;i<150;i++){f.step(16);seen.push(f.nodes["fighter-1"].dataset.pose);}assert.ok(!seen.includes("land"));assert.ok(seen.includes("daze"));f.animation.dispose();
 const g=fixture();g.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",level:3,damage:20},g.state);g.step(1500);assert.equal(g.nodes["fighter-1"].dataset.pose,"down");g.animation.enqueue({type:"visit-rebuilt"},{...g.state,roundWinner:null});assert.ok(["idle","guard"].includes(g.nodes["fighter-1"].dataset.pose));g.step(1800);assert.equal(g.phases.filter(x=>x.phase==="impact").length,1);assert.equal(g.animation.isAnimating(),false);g.animation.dispose();assert.equal(g.tasks.size,0);
});

test("nonterminal Perfect Combo falls once after ordinary base hit and again after bonus, with unchanged exact impacts",()=>{
 const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",level:3,damage:30,baseDamage:20,perfectCombo:true,perfectComboDamage:10},f.state);const poses=[];let prior=null;for(let i=0;i<450;i++){f.step(16);const pose=f.nodes["fighter-1"].dataset.pose;if(pose!==prior)poses.push(pose);prior=pose;}assert.equal(poses.filter(x=>x==="down").length,2);assert.equal(poses.filter(x=>x==="land").length,2);assert.deepEqual(f.phases.filter(x=>x.phase==="impact").map(x=>[x.action,x.health[1],x.event.damage]),[["melee",48,20],["perfect",38,10]]);assert.equal(f.sounds.filter(x=>x.kind==="combo-impact").length,1);f.animation.dispose();
});

test("prone fall preserves head direction and plants position until rising for both fighter sides",()=>{
 for(const playerIndex of [0,1]){const f=fixture(),def=f.nodes["fighter-"+(1-playerIndex)];f.animation.enqueue({type:"dart",playerIndex,kind:"attack",move:"jumpkick",segment:"T19",level:3,damage:20},f.state);let floor=null,rise=null;for(let i=0;i<180;i++){f.step(16);if(def.dataset.pose==="down"){floor??=def.style.left;assert.equal(def.style.left,floor);assert.equal(def.style.transform,`translateX(-50%) scaleX(${playerIndex===0?1:-1})`);}else if(floor&&def.dataset.pose==="land"){rise??=def.style.left;}}
 assert.equal(rise,floor);assert.ok(floor);assert.equal(def.style.left,playerIndex===0?"73.4%":"26.6%");f.animation.dispose();}
});

let signatureEventId=0;
function accepted(state,type,more={}){const player=state.players[state.activePlayerIndex];return reduceRetroCombat(state,{type,id:String(++signatureEventId),generation:state.generation,visitId:state.visit?.id,playerId:player.id,source:player.kind,dartIndex:state.visit?.darts.length,...more});}
function acceptedState(roster,side,difficulty="hard",health=[100,100]){
  const players=roster.map((fighter,i)=>({fighter,name:i?"B":"A",id:String(i),kind:"human"}));let state;
  for(let seed=1;seed<100;seed++){state=accepted(createRetroCombatState({difficulty,bestOf:1,players,seed}),"begin",{empty:true}).state;if(state.activePlayerIndex===side)break;}
  assert.equal(state.activePlayerIndex,side);return {...state,health,visit:{...state.visit,before:{...state.visit.before,health:[...health]}}};
}
function acceptAttack(state,ring,target=state.visit.targets.attack[0]){return accepted(state,"dart",{segment:ring+target});}
function queueAccepted(f,result){for(const e of result.events)f.animation.enqueue(e,result.state);}
test("16 character signatures execute accepted double/triple events on both sides, range remains distant with one HP impact",()=>{
 const names=new Set();
 for(const fighter of RETRO_COMBAT_FIGHTERS)for(const level of [2,3])for(const side of [0,1]){
  const roster=side?[fighter==="tidal"?"inferno":"tidal",fighter]:[fighter,fighter==="tidal"?"inferno":"tidal"],f=fixture(false,roster),state=acceptedState(roster,side),sig=getRetroSignature(fighter,level),result=acceptAttack(state,level===2?"D":"T");
  names.add(sig.name);queueAccepted(f,result);const a=f.nodes["fighter-"+side],d=f.nodes["fighter-"+(1-side)],spark=f.container.querySelector('[data-rc="block-spark"]'),frames=new Set(),poses=new Set();let held=false,fx=false;
  for(let i=0;i<220;i++){f.step(16);if(!f.nodes.fx.hidden)fx=true;if(sig.mode==="range")assert.equal(a.style.left,side?"73.4%":"26.6%");if(!spark.hidden){held=true;frames.add(spark.dataset.contactFrame);assert.equal(spark.dataset.grade,level===2?"double":"triple");}else if(held)poses.add(d.dataset.pose);}
  assert.deepEqual([...frames],["0","1","2"]);assert.ok(fx);assert.ok(poses.has("down")&&poses.has("land"));const impacts=f.phases.filter(x=>x.phase==="impact");assert.equal(impacts.length,1);assert.equal(impacts[0].action,"signature");assert.equal(impacts[0].health[1-side],level===2?88:80);assert.equal(f.sounds.filter(x=>x.kind==="combo-impact").length,1);f.animation.dispose();assert.equal(f.tasks.size,0);
 }
 assert.equal(names.size,16);
});
test("actual streak-upgraded Singles show individual techniques, off-target and heal never do, Perfect is separate",()=>{
 const roster=["inferno","tidal"],f=fixture(false,roster);let s=acceptedState(roster,0,"easy");
 const first=acceptAttack(s,"S",s.visit.targets.attack[0]);queueAccepted(f,first);s=first.state;
 const second=acceptAttack(s,"S",s.visit.targets.attack[1]);queueAccepted(f,second);s=second.state;
 const third=acceptAttack(s,"S",s.visit.targets.attack[2]);queueAccepted(f,third);f.step(12000);
 assert.ok(["melee","jump"].includes(f.phases.find(x=>x.phase==="impact").action));assert.deepEqual(f.phases.filter(x=>x.phase==="impact").map(x=>[x.action,x.event.ring,x.event.level,x.health[1]]),[[f.phases.find(x=>x.phase==="impact").action,"S",1,93],["signature","S",2,81],["signature","S",3,61],["perfect","S",3,51]]);
 assert.equal(f.sounds.filter(x=>x.kind==="perfect").length,1);f.animation.dispose();
 for(const ring of ["D","T"]){const g=fixture(false,roster),st=acceptedState(roster,0,"hard",[80,100]);const off=Array.from({length:20},(_,i)=>i+1).find(n=>!st.visit.targets.attack.includes(n)&&!st.visit.targets.recovery.includes(n));const miss=accepted(st,"dart",{segment:ring+off});queueAccepted(g,miss);const heal=accepted(miss.state,"dart",{segment:ring+st.visit.targets.recovery[0]});queueAccepted(g,heal);g.step(6000);assert.deepEqual(g.phases.filter(x=>x.phase==="impact").map(x=>x.action),["blocked","recovery"]);g.animation.dispose();}
});
test("signature KO and reduced motion stay deterministic, correction cancels pending effects",()=>{
 const roster=["tidal","inferno"];
 const lethal=fixture(false,roster),s=acceptedState(roster,0,"hard",[100,5]);queueAccepted(lethal,acceptAttack(s,"T"));let down=false;for(let i=0;i<180;i++){lethal.step(16);down ||= lethal.nodes["fighter-1"].dataset.pose==="down";}assert.equal(down,false);assert.equal(lethal.phases.filter(x=>x.phase==="impact").length,1);lethal.animation.dispose();
 const short=fixture(true,roster),r=acceptedState(roster,0);queueAccepted(short,acceptAttack(r,"D"));short.step(200);assert.equal(short.nodes.fx.hidden,true);assert.equal(short.nodes.stage.classList.contains("is-shake"),false);assert.equal(short.phases.filter(x=>x.phase==="impact").length,1);short.animation.dispose();
 const corrected=fixture(false,roster),state=acceptedState(roster,0);const one=acceptAttack(state,"T");queueAccepted(corrected,one);queueAccepted(corrected,acceptAttack(one.state,"D"));corrected.step(100);corrected.animation.enqueue({type:"visit-rebuilt"},{...state,roundWinner:null});corrected.step(6000);assert.equal(corrected.phases.filter(x=>x.phase==="impact").length,0);assert.equal(corrected.nodes.fx.hidden,true);assert.equal(corrected.animation.isAnimating(),false);corrected.animation.dispose();
});

test("signature fire and large ghost/rock plumes remain behind readable silhouettes during all three held frames",()=>{
 for(const fighter of ["inferno","wraith","monolith"])for(const level of fighter==="inferno"?[2,3]:[3])for(const side of [0,1]){
  const roster=side?["tidal",fighter]:[fighter,"tidal"],f=fixture(false,roster),st=acceptedState(roster,side),sig=getRetroSignature(fighter,level);queueAccepted(f,acceptAttack(st,level===2?"D":"T"));const sparks=f.container.querySelector('[data-rc="block-spark"]'),frames=new Set();
  for(let i=0;i<180;i++){f.step(16);if(sparks.hidden)continue;frames.add(sparks.dataset.contactFrame);assert.equal(f.nodes.fx.style.zIndex,"0");assert.ok(Number(f.nodes.fx.style.opacity)<=.70);assert.ok(parseFloat(f.nodes.fx.style.width)<=sig.size*.73);assert.notEqual(f.nodes.fx.style.left,sparks.style.left);}
  assert.deepEqual([...frames],["0","1","2"]);assert.equal(f.phases.filter(x=>x.phase==="impact").length,1);f.animation.dispose();
 }
});


test("ranged signatures charge and launch from the mirrored authored hand before reaching the receiver",()=>{
 for(const fighter of RETRO_COMBAT_FIGHTERS)for(const level of [2,3]){
  const sig=getRetroSignature(fighter,level);if(sig.mode!=="range")continue;const paths=[];
  for(const side of [0,1]){
   const roster=side?["inferno",fighter]:[fighter,"inferno"],f=fixture(false,roster),st=acceptedState(roster,side),a=f.nodes["fighter-"+side],fx=f.nodes.fx,spark=f.container.querySelector('[data-rc="block-spark"]');queueAccepted(f,acceptAttack(st,level===2?"D":"T"));const rows=[];
   for(let i=0;i<120;i++){f.step(16);if(!spark.hidden)break;if(!fx.hidden)rows.push({pose:a.dataset.pose,x:parseFloat(fx.style.left),y:parseFloat(fx.style.top),w:parseFloat(fx.style.width)});}
   assert.ok(rows.some(x=>x.pose==="cast"));const first=rows[0],casting=rows.find(x=>x.pose==="cast"),last=rows.at(-1),home=side?73.4:26.6;
   assert.ok(Math.abs(first.x-home)<12&&first.w<=5);assert.ok(Math.abs(casting.x-home)<13);assert.ok(Math.abs(last.x-home)>28);assert.ok(last.w>first.w*2);
   const direction=side?-1:1;assert.ok((last.x-casting.x)*direction>20);assert.ok(Math.abs(last.y-parseFloat(spark.style.top))<8);paths.push({first,casting});f.animation.dispose();
  }
  for(const phase of ["first","casting"]){assert.ok(Math.abs(paths[0][phase].x+paths[1][phase].x-100)<.01);assert.ok(Math.abs(paths[0][phase].y-paths[1][phase].y)<.01);}
 }
});

test("normal and blocked punches visibly chamber then extend and retract during defender knockdown on both sides",()=>{
 for(const fighter of RETRO_COMBAT_FIGHTERS)for(const side of [0,1])for(const blocked of [false,true]){
  const roster=side?["inferno",fighter]:[fighter,"inferno"],f=fixture(false,roster),a=f.nodes["fighter-"+side],d=f.nodes["fighter-"+(1-side)],spark=f.container.querySelector('[data-rc="block-spark"]');f.animation.enqueue({type:"dart",playerIndex:side,kind:blocked?"blocked":"attack",move:"highpunch",level:1,damage:blocked?0:7,segment:"S19"},f.state);let chamber=null,extension=null,contact=null,retract=false,held=false,fall=false;
  for(let i=0;i<150;i++){f.step(16);if(!held&&spark.hidden&&a.dataset.pose==="guard"&&a.style.transform.includes("rotate("))chamber=parseFloat(a.style.left);if(!held&&spark.hidden&&a.dataset.pose==="highpunch")extension=parseFloat(a.style.left);if(!spark.hidden){held=true;contact??=parseFloat(a.style.left);}else if(held){if(a.dataset.pose==="guard")retract=true;if(!blocked&&d.dataset.pose==="down")fall=true;}}
  assert.notEqual(chamber,null);assert.notEqual(extension,null);assert.notEqual(contact,null);const dir=side?-1:1;assert.ok((extension-chamber)*dir>0);assert.ok((contact-extension)*dir>0);assert.ok(retract);assert.equal(fall,!blocked);assert.equal(f.phases.filter(x=>x.phase==="impact").length,1);f.animation.dispose();
 }
});

test("graded hit reaction has readable grounded stagger, falling arc, stationary prone, supported rise and one contact on both sides",()=>{
 for(const side of [0,1])for(const move of ["highpunch","roundhouse","lowkick","jumpkick"]){
  const distances=[],dwell=[];
  for(const level of [1,2,3]){
   const f=fixture(),d=f.nodes["fighter-"+(1-side)],spark=f.container.querySelector('[data-rc="block-spark"]'),home=side===0?73.4:26.6,dir=side===0?1:-1;
   f.animation.enqueue({type:"dart",playerIndex:side,kind:"attack",move,segment:"S19",level,damage:7},f.state);
   let held=false,firstPose=null,prone=null,maxShift=0,maxLift=0;const sequence=[],counts=new Map();
   for(let i=0;i<200;i++){
    f.step(16);if(!spark.hidden){held=true;if(spark.dataset.contactFrame==="0"){assert.equal(d.dataset.pose,"guard");assert.equal(parseFloat(d.style.left),home);}continue;}
    if(!held||!f.animation.isAnimating())continue;
    const pose=d.dataset.pose;firstPose??=pose;if(sequence.at(-1)!==pose)sequence.push(pose);
    counts.set(pose,(counts.get(pose)??0)+16);
    maxShift=Math.max(maxShift,(parseFloat(d.style.left)-home)*dir);maxLift=Math.max(maxLift,parseFloat(d.style.bottom)-23.5);
    if(pose==="down"){prone??=d.style.left;assert.equal(d.style.left,prone);assert.equal(d.style.bottom,"23.5%");}
    if(pose==="land")assert.equal(d.style.left,prone);
   }
   assert.equal(firstPose,move==="lowkick"?"legHit":"hit");assert.ok(sequence.indexOf("airhit")>0);assert.ok(sequence.indexOf("down")>sequence.indexOf("airhit"));assert.ok(sequence.indexOf("land")>sequence.indexOf("down"));assert.ok(sequence.indexOf("step")>sequence.indexOf("land"));
   for(const pose of [firstPose,"airhit","down","land"])assert.ok(counts.get(pose)>=160,pose+" must remain readable");
   assert.ok(maxLift>0);assert.equal(parseFloat(d.style.left),home);assert.equal(f.phases.filter(x=>x.phase==="impact").length,1);distances.push(maxShift);dwell.push(counts.get("down"));f.animation.dispose();
  }
  assert.ok(distances[0]<distances[1]&&distances[1]<distances[2]);assert.ok(dwell[0]<dwell[1]&&dwell[1]<dwell[2]);
 }
});

test("defender block absorbs contact while staying planted and never enters a damage fall",()=>{
 for(const side of [0,1])for(const move of ["highpunch","roundhouse","lowkick","jumpkick"]){
  const f=fixture(),d=f.nodes["fighter-"+(1-side)],home=side===0?73.4:26.6,spark=f.container.querySelector('[data-rc="block-spark"]');const transforms=new Set();let held=false;
  f.animation.enqueue({type:"dart",playerIndex:side,kind:"blocked",move,segment:"MISS",level:0,damage:0},f.state);
  for(let i=0;i<100;i++){f.step(16);assert.equal(parseFloat(d.style.left),home);assert.notEqual(d.dataset.pose,"down");assert.notEqual(d.dataset.pose,"airhit");if(!spark.hidden){held=true;transforms.add(d.style.transform);}}
  assert.ok(held);assert.equal(transforms.size,3);assert.equal(f.phases.filter(x=>x.phase==="impact").length,1);assert.equal(f.sounds.filter(x=>x.kind==="block").length,1);f.animation.dispose();
 }
});


// A recording adapter with no RAF of its own demonstrates the accent cue
// contract without browser timing. Both visual policies execute the same
// authored sprite and actual scoring/sound phases under the same test clock.
function motionRecorder(){const calls=[],canceled=[];return {calls,canceled,backend(element,frames,timing){const record={element,frames,timing};calls.push(record);return {finished:new Promise(()=>{}),cancel(){canceled.push(record);}};}};}
function ordinaryTrace(f){return {sprites:[f.nodes["fighter-0"],f.nodes["fighter-1"]].map(n=>({pose:n.dataset.pose,src:n.src,left:n.style.left,bottom:n.style.bottom,transform:n.style.transform})),fx:{src:f.nodes.fx.src,hidden:f.nodes.fx.hidden,left:f.nodes.fx.style.left,top:f.nodes.fx.style.top},title:f.nodes["impact-title"].textContent,detail:f.nodes["impact-detail"].textContent,sounds:[...f.sounds],phases:[...f.phases]};}
test("decorative motion preserves authored sprite, projectile, hit, scoring and sound timeline exactly",()=>{
 const recording=motionRecorder(),a=fixture(false,["tidal","inferno"],"off"),b=fixture(false,["tidal","inferno"],recording.backend);
 const sequence=[{type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T20",ring:"T",ringTier:3,level:3,damage:20},{type:"dart",playerIndex:1,kind:"blocked",move:"lowkick",segment:"MISS",damage:0},{type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",ring:"T",ringTier:3,level:3,damage:30,baseDamage:20,perfectCombo:true,perfectComboDamage:10},{type:"finisher-available",playerIndex:0,prompt:"FINISH HIM"},{type:"finisher-triggered",playerIndex:0}];
 for(const event of sequence){a.animation.enqueue(event,a.state);b.animation.enqueue(event,b.state);}
 for(let t=0;t<15000;t+=80){a.step(80);b.step(80);assert.deepEqual(ordinaryTrace(a),ordinaryTrace(b));}
 // 16 authored cue boundaries across charge/travel/contact/Combo/Finish; two layers per cue.
 assert.equal(recording.calls.length,32);
 assert.ok(recording.calls.every(x=>x.frames.every(frame=>Object.keys(frame).every(key=>["opacity","transform"].includes(key)))));
 assert.ok(recording.calls.every(x=>x.timing.duration>0&&x.timing.duration<=820));
 assert.ok(recording.calls.some(x=>x.element.parentNode?.dataset.rcMotion==="energy"));assert.ok(recording.calls.some(x=>x.element.parentNode?.dataset.rcMotion==="contact"));assert.ok(recording.calls.some(x=>x.element.parentNode?.dataset.rcMotion==="banner"));
 a.animation.dispose();b.animation.dispose();assert.equal(a.tasks.size,0);assert.equal(b.tasks.size,0);assert.equal(recording.canceled.length,recording.calls.length);assert.equal(b.container.querySelectorAll(".rc-motion-accent").length,0);
});
test("decorative charge follows the existing hand anchor and correction/reset removes all accents",()=>{
 const recording=motionRecorder(),f=fixture(false,["tidal","inferno"],recording.backend);
 f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T20",ring:"T",ringTier:3,level:3,damage:20},f.state);
 const energy=f.container.querySelector(".rc-motion-energy");let observed=0;
 for(let i=0;i<35;i++){f.step(16);if(!energy.hidden){assert.equal(energy.style.left,f.nodes.fx.style.left);assert.equal(energy.style.top,f.nodes.fx.style.top);observed++;}}
 assert.ok(observed>0);f.animation.reset();assert.equal(energy.hidden,true);assert.ok(recording.canceled.length>0);assert.equal(f.tasks.size,0);f.animation.dispose();
});
test("prefers-reduced-motion keeps only a static banner and never uses an animated accent backend",()=>{
 const recording=motionRecorder(),f=fixture(true,["inferno","tidal"],recording.backend);f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",level:3,damage:30,baseDamage:20,perfectCombo:true,perfectComboDamage:10},f.state);f.step(450);
 assert.equal(recording.calls.length,0);assert.equal(f.container.querySelector(".rc-motion-energy").hidden,true);assert.equal(f.container.querySelector(".rc-motion-contact").hidden,true);
 assert.ok([...f.container.querySelectorAll(".rc-motion-banner")].some(n=>!n.hidden&&n.dataset.static==="true"));f.animation.reset();assert.ok([...f.container.querySelectorAll(".rc-motion-accent")].every(n=>n.hidden));f.animation.dispose();assert.equal(f.tasks.size,0);
});

test("Inferno triple uppercut loads low, rises into one exact contact, jumps and lands in both mirrored directions",()=>{
 for(const side of [0,1]){
  const f=fixture(false,side?["tidal","inferno"]:["inferno","tidal"]),attacker=f.nodes["fighter-"+side],defender=f.nodes["fighter-"+(1-side)],spark=f.container.querySelector('[data-rc="block-spark"]');
  const state={...f.state,activePlayerIndex:side,health:side?[80,100]:[100,80]};
  f.animation.enqueue({type:"dart",playerIndex:side,kind:"attack",move:"lowkick",segment:"T19",level:3,ring:"T",ringTier:3,damage:20},state);
  let firstRaised=-1,firstContact=-1,peak=0;const before=[],after=[],frames=new Map();
  for(let t=0;t<=2672;t+=16){if(t)f.step(16);const a=attacker.dataset.pose,d=defender.dataset.pose;
   if(a==="uppercut"&&firstRaised<0)firstRaised=t;if(!spark.hidden){firstContact=firstContact<0?t:firstContact;frames.set(spark.dataset.contactFrame,parseFloat(attacker.style.bottom));assert.ok(parseFloat(spark.style.width)<4);}else if(firstContact<0){if(before.at(-1)!==a)before.push(a);assert.equal(d,"guard");}else{if(after.at(-1)!==a)after.push(a);peak=Math.max(peak,parseFloat(attacker.style.bottom));}
  }
  assert.ok(before.indexOf("wind")<before.indexOf("bodypunch"));assert.ok(before.indexOf("bodypunch")<before.indexOf("jump"));assert.ok(before.indexOf("jump")<before.indexOf("uppercut"));
  assert.equal(firstContact,848);assert.ok(firstContact-firstRaised<=48);assert.deepEqual([...frames.keys()],["0","1","2"]);assert.ok(frames.get("0")<frames.get("1")&&frames.get("1")<frames.get("2"));
  assert.ok(peak>32);assert.ok(after.indexOf("uppercut")<after.indexOf("jump"));assert.ok(after.indexOf("jump")<after.indexOf("land"));assert.ok(after.indexOf("land")<after.indexOf("guard"));
  assert.equal(f.phases.filter(x=>x.phase==="impact").length,1);assert.equal(f.phases.find(x=>x.phase==="impact").time,848);assert.equal(f.phases.find(x=>x.phase==="end").time,2672);assert.equal(f.sounds.filter(x=>x.kind==="combo-impact").length,1);assert.deepEqual(f.phases.find(x=>x.phase==="impact").health,state.health);f.animation.dispose();assert.equal(f.tasks.size,0);
 }
});