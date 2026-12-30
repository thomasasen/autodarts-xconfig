import test from "node:test";
import assert from "node:assert/strict";
import { FakeDocument } from "./fake-dom.js";
import { createRetroCombatAnimation } from "../../src/features/retro-combat/animation.js";
import { RETRO_DEFENSE_SPRITES } from "../../src/features/retro-combat/defense-assets.js";

function fixture(reduced=false) {
  const doc=new FakeDocument(),container=doc.createElement("div"),nodes={};
  doc.body.appendChild(container);
  for(const key of ["stage","fighter-0","fighter-1","fx","impact","impact-title","impact-detail"]){
    const node=doc.createElement(key.startsWith("fighter")||key==="fx"?"img":"div");
    node.setAttribute("data-rc",key);container.appendChild(node);nodes[key]=node;
  }
  let now=0,id=0;const tasks=new Map(),sounds=[],phases=[];
  function schedule(fn,ms){const n=++id;tasks.set(n,{fn,due:now+ms});return n;}
  function unschedule(n){tasks.delete(n);}
  function step(ms){const until=now+ms;while(true){const next=[...tasks].filter(([,task])=>task.due<=until).sort((a,b)=>a[1].due-b[1].due)[0];if(!next)break;tasks.delete(next[0]);now=next[1].due;next[1].fn();}now=until;}
  const players=[{fighter:"inferno",name:"A"},{fighter:"tidal",name:"B"}];
  const audio={effect(kind){sounds.push({kind,time:now});},announce(text){sounds.push({kind:text,time:now});}};
  const animation=createRetroCombatAnimation({container,windowRef:{matchMedia:()=>({matches:reduced})},audio,now:()=>now,schedule,unschedule,onPhase(job,phase){phases.push({action:job.action,phase,time:now,health:job.snapshot.health,event:job.event});}});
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
  f.step(2000);const imp=f.phases.find(p=>p.phase==="impact");const end=f.phases.find(p=>p.phase==="end");const cue=f.sounds.find(x=>x.kind===(blocked?"block":"big"));assert.equal(cue.time,imp.time);
  const base=blocked?(pose==="jumpkick"?900:800):({highpunch:950,roundhouse:1100,lowkick:1050,jumpkick:1250})[pose];const hold=blocked?240:300;const at=({highpunch:.42,roundhouse:.47,lowkick:.43,jumpkick:.46})[pose];
  assert.equal(imp.time,Math.ceil(base*at/16)*16,pose+" contact");assert.equal(end.time,Math.ceil((base*at+hold+Math.max(base*(1-at),blocked?0:1000))/16)*16,pose+" complete");f.animation.dispose();
 }}
});

test("single/double/triple slowed contact uses three distinct frames then falls and gets up",()=>{
 for(const [level,stop,fall] of [[1,200,680],[2,250,850],[3,300,1000]]){
  const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"S19",level,damage:7},f.state);
  const defender=f.nodes["fighter-1"],attacker=f.nodes["fighter-0"],spark=f.container.querySelector('[data-rc="block-spark"]'),frames=new Map(),poses=[];let first=null,last=null;
  for(let i=0;i<130;i++){f.step(16);if(!spark.hidden){const frame=spark.dataset.contactFrame;frames.set(frame,[attacker.style.transform,attacker.style.left,defender.dataset.pose,defender.style.transform,defender.style.left].join("|"));first??=i;last=i;}else if(first!==null)poses.push(defender.dataset.pose);}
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
  const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move,segment:"S19",level,damage:7},f.state);const spark=f.container.querySelector('[data-rc="block-spark"]'),def=f.nodes["fighter-1"];let sawHold=false,sawShake=false;const poses=new Set();for(let i=0;i<140;i++){f.step(16);const shaking=f.nodes.stage.classList.contains("is-shake");if(!spark.hidden){sawHold=true;assert.equal(shaking,false);assert.ok(["guard","hit","legHit"].includes(def.dataset.pose));}else if(sawHold){poses.add(def.dataset.pose);if(shaking){sawShake=true;assert.equal(f.nodes.stage.dataset.shakeStrength,level===2?"double":"triple");}}}
  assert.equal(sawShake,level>=2);assert.ok(poses.has("airhit"));assert.ok(poses.has("down"));assert.ok(poses.has("land"));if(move==="lowkick")assert.ok(poses.has("legHit"));assert.equal(def.style.left,"73.4%");assert.equal(f.phases.filter(x=>x.phase==="impact").length,1);f.animation.dispose();assert.equal(f.nodes.stage.classList.contains("is-shake"),false);
 }
 const reduced=fixture(true);reduced.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"jumpkick",segment:"T19",level:3,damage:20},reduced.state);reduced.step(128);assert.equal(reduced.container.querySelector('[data-rc="block-spark"]').hidden,true);assert.equal(reduced.nodes.stage.classList.contains("is-shake"),false);reduced.animation.dispose();
});

test("terminal knockout never schedules a nonlethal fall/get-up and correction cancels a grounded fighter",()=>{
 const f=fixture();const ko={...f.state,health:[100,0],roundWinner:0,finisherPending:true};f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",level:3,damage:20},ko);f.animation.enqueue({type:"round-ko",playerIndex:0},ko);f.animation.enqueue({type:"finisher-available",playerIndex:0,prompt:"FINISH HIM"},ko);const seen=[];for(let i=0;i<150;i++){f.step(16);seen.push(f.nodes["fighter-1"].dataset.pose);}assert.ok(!seen.includes("land"));assert.ok(seen.includes("daze"));f.animation.dispose();
 const g=fixture();g.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",level:3,damage:20},g.state);g.step(1120);assert.equal(g.nodes["fighter-1"].dataset.pose,"down");g.animation.enqueue({type:"visit-rebuilt"},{...g.state,roundWinner:null});assert.ok(["idle","guard"].includes(g.nodes["fighter-1"].dataset.pose));g.step(1800);assert.equal(g.phases.filter(x=>x.phase==="impact").length,1);assert.equal(g.animation.isAnimating(),false);g.animation.dispose();assert.equal(g.tasks.size,0);
});

test("nonterminal Perfect Combo falls once after ordinary base hit and again after bonus, with unchanged exact impacts",()=>{
 const f=fixture();f.animation.enqueue({type:"dart",playerIndex:0,kind:"attack",move:"highpunch",segment:"T19",level:3,damage:30,baseDamage:20,perfectCombo:true,perfectComboDamage:10},f.state);const poses=[];let prior=null;for(let i=0;i<450;i++){f.step(16);const pose=f.nodes["fighter-1"].dataset.pose;if(pose!==prior)poses.push(pose);prior=pose;}assert.equal(poses.filter(x=>x==="down").length,2);assert.equal(poses.filter(x=>x==="land").length,2);assert.deepEqual(f.phases.filter(x=>x.phase==="impact").map(x=>[x.action,x.health[1],x.event.damage]),[["melee",48,20],["perfect",38,10]]);assert.equal(f.sounds.filter(x=>x.kind==="combo-impact").length,1);f.animation.dispose();
});

test("prone fall preserves head direction and plants position until rising for both fighter sides",()=>{
 for(const playerIndex of [0,1]){const f=fixture(),def=f.nodes["fighter-"+(1-playerIndex)];f.animation.enqueue({type:"dart",playerIndex,kind:"attack",move:"jumpkick",segment:"T19",level:3,damage:20},f.state);let floor=null,rise=null;for(let i=0;i<150;i++){f.step(16);if(def.dataset.pose==="down"){floor??=def.style.left;assert.equal(def.style.left,floor);assert.equal(def.style.transform,`translateX(-50%) scaleX(${playerIndex===0?1:-1})`);}else if(floor&&def.dataset.pose==="land"){rise??=def.style.left;}}
 assert.equal(rise,floor);assert.ok(floor);assert.equal(def.style.left,playerIndex===0?"73.4%":"26.6%");f.animation.dispose();}
});
