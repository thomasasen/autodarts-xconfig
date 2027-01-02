import test from "node:test";
import assert from "node:assert/strict";
import { createVaultCrackerState, beginVaultCracker, submitVaultCrackerDart, confirmVaultCrackerTakeout, tickVaultCracker, isReachableVaultCrackerTotal } from "../../src/domain/vault-cracker-rules.js";
import { vaultCrackerPresentation, vaultCrackerBeginnerRoute, vaultCrackerSummaryStatus } from "../../src/features/vault-cracker/presentation.js";
const players=[{id:"a",name:"Alice",kind:"human"},{id:"b",name:"Ben",kind:"human"}];
const codes=[21,22,23,24,25];
const begin=(mode="battle",clockMs=1000)=>beginVaultCracker(createVaultCrackerState({players,mode,difficulty:"easy",codes,clockMs}),0).state;
const dart=(state,score,now)=>submitVaultCrackerDart(state,{score,playerId:state.activePlayerId,visitId:state.visit.id,dartIndex:state.visit.darts.length},now).state;

test("takeout is persistent for ignored physical leftovers and reliably shows the next active player",()=>{
  let state=dart(begin(),60,10); const first=vaultCrackerPresentation(state,{boardMode:true,boardStatus:"playing",boardOwner:"human"});
  assert.equal(first.banner.kind,"takeout");assert.match(first.banner.title,/ZU VIEL.*PFEILE ABZIEHEN/);assert.match(first.banner.detail,/Nächster Versuch: 21.*Danach: Ben/);
  state=dart(state,0,20);assert.deepEqual(vaultCrackerPresentation(state,{boardMode:true,boardStatus:"playing",boardOwner:"human"}).banner,first.banner);
  assert.equal(first.name,"Alice");assert.equal(first.turn,"ABZIEHEN");
  const waiting=vaultCrackerPresentation(state,{boardMode:true,boardStatus:"paused",boardOwner:"handoff"});assert.equal(waiting.banner.title,"WARTE AUF LEERES BOARD");assert.equal(waiting.turn,"ÜBERGABE");
});
test("battle winner focus and elapsed time stay aligned, even after the last active player times out",()=>{
  let state=begin("battle",1000);
  // Alice opens all five within two visits; Ben times out afterward.
  state=dart(state,21,10);state=dart(state,22,20);state=dart(state,20,30);
  state=confirmVaultCrackerTakeout(state,40).state;state=dart(state,0,50);state=confirmVaultCrackerTakeout(state,60).state;
  state=dart(state,20,70);state=dart(state,3,80);state=dart(state,24,90);state=confirmVaultCrackerTakeout(state,100).state;
  state=dart(state,0,110);state=confirmVaultCrackerTakeout(state,120).state;state=dart(state,25,130);
  assert.equal(state.vaults.a.status,"cracked");const open=vaultCrackerPresentation(state,{boardMode:true,boardStatus:"playing",boardOwner:"human"});assert.equal(open.clockLabel,"Benötigte Zeit");assert.match(open.banner.detail,/Tresor geöffnet/);
  state=confirmVaultCrackerTakeout(state,140).state;state=tickVaultCracker(state,1140).state;assert.equal(state.status,"finished");
  const result=vaultCrackerPresentation(state);assert.equal(result.name,"Alice");assert.equal(result.vault,state.vaults.a);assert.equal(result.clockMs,state.vaults.a.elapsedMs);assert.equal(result.clockLabel,"Benötigte Zeit");assert.equal(result.turn,"ERGEBNIS");
});
test("collab timeout uses an explicit final clock label, not a live rest-time counter",()=>{
  const state=tickVaultCracker(begin("collab",10),10).state;const result=vaultCrackerPresentation(state);assert.equal(result.clockLabel,"Zeitlimit erreicht");assert.equal(result.clockMs,0);assert.equal(result.name,"Zeit abgelaufen");
});

test("expired empty human visit waits for fresh board proof; a late dart changes to takeout instruction",()=>{
  let state=tickVaultCracker(begin("battle",10),10).state;
  const expired=vaultCrackerPresentation(state,{boardMode:true,boardStatus:"playing",boardOwner:"human"});
  assert.equal(expired.name,"Alice");assert.equal(expired.banner.title,"ZEIT ABGELAUFEN – NICHT WERFEN");assert.match(expired.banner.detail,/Danach: Ben/);
  state=dart(state,20,11);const late=vaultCrackerPresentation(state,{boardMode:true,boardStatus:"playing",boardOwner:"human"});assert.equal(late.banner.title,"PFEILE ABZIEHEN");assert.equal(state.visit.darts[0].scored,false);
});
// Explicit remaining points, darts left, reset and safety without changing rules.
test("clear human instructions follow legal score, missed dart and confirmed handoff",()=>{
 let state=begin("collab"); let view=vaultCrackerPresentation(state);
 assert.match(view.banner.title,/Alice.*JETZT WERFEN/);assert.match(view.banner.detail,/3 Darts.*21 Punkt/);
 state=dart(state,20,10);view=vaultCrackerPresentation(state);assert.match(view.banner.detail,/2 Darts.*1 Punkt/);
 state=dart(state,0,20);view=vaultCrackerPresentation(state);assert.match(view.banner.detail,/1 Dart.*1 Punkt/);
 state=dart(state,0,30);view=vaultCrackerPresentation(state);assert.equal(view.banner.title,"PFEILE ABZIEHEN");assert.match(view.banner.detail,/Nächster Versuch: 21.*Danach: Ben/);
 state=confirmVaultCrackerTakeout(state,40).state;view=vaultCrackerPresentation(state);assert.match(view.banner.title,/Ben.*JETZT WERFEN/);assert.match(view.banner.detail,/3 Darts.*21 Punkt/);
});

test("mathematically decided Battle preserves physical owner, persistent takeout and true unfinished code count", () => {
  let s=begin("battle");
  s={...s,vaults:{a:{status:"active",codeIndex:4,elapsedMs:100,remainingMs:900},
    b:{status:"timed-out",codeIndex:3,elapsedMs:1000,remainingMs:0}}};
  s=tickVaultCracker(s,1).state;
  let v=vaultCrackerPresentation(s,{boardMode:true,boardStatus:"playing",boardOwner:"human"});
  assert.equal(v.decided,true);
  assert.equal(v.name,"Alice");
  assert.match(v.banner.title,/ERGEBNIS STEHT FEST.*NICHT WERFEN/);
  assert.match(v.banner.detail,/Sieger: Alice/);
  assert.equal(v.next,null);
  s=dart(s,25,2); // physical leftover, not awarded fifth code
  v=vaultCrackerPresentation(s,{boardMode:true,boardStatus:"playing",boardOwner:"human"});
  assert.equal(v.banner.kind,"takeout");
  assert.match(v.banner.title,/ERGEBNIS STEHT FEST.*PFEILE ABZIEHEN/);
  assert.equal(v.vault.codeIndex,4);
  assert.equal(v.clockLabel,"Ergebnis steht fest");
  s=confirmVaultCrackerTakeout(s,3).state;
  v=vaultCrackerPresentation(s);
  assert.equal(v.early,true);
  assert.equal(v.elapsed,false);
  assert.equal(v.exhausted,false);
  assert.equal(v.vault.codeIndex,4);
  assert.equal(v.clockMs,899);
  assert.equal(v.clockLabel,"Restzeit bei Spielende");
  assert.equal(v.name,"Alice");
  assert.equal(vaultCrackerPresentation(s,{boardMode:true,boardStatus:"finished"}).banner,null);
});

test("completed fastest winner presentation keeps real time and does not announce a next physical player",()=>{
 let s=begin("battle");
 s={...s,vaults:{a:{status:"active",codeIndex:2,elapsedMs:150,remainingMs:850},
   b:{status:"cracked",codeIndex:5,elapsedMs:100,remainingMs:900}}};
 s=tickVaultCracker(s,1).state;
 const pending=vaultCrackerPresentation(s,{boardMode:true,boardStatus:"playing",boardOwner:"human"});
 assert.equal(pending.name,"Alice");
 assert.match(pending.banner.detail,/Sieger: Ben/);
 assert.equal(pending.next,null);
 const handoff=vaultCrackerPresentation(s,{boardMode:true,boardStatus:"playing",boardOwner:"handoff"});
 assert.match(handoff.banner.title,/ERGEBNIS STEHT FEST.*NICHT WERFEN/);
 s=confirmVaultCrackerTakeout(s,2).state;
 const result=vaultCrackerPresentation(s);
 assert.equal(result.name,"Ben");
 assert.equal(result.clockLabel,"Benötigte Zeit");
 assert.equal(result.clockMs,100);
 assert.equal(result.vault.codeIndex,5);
});


test("beginner advice warns low-level Vault bots even on Easy without changing start conditions",async()=>{
 const {vaultCrackerBeginnerAdvice}=await import("../../src/features/vault-cracker/index.js");
 const human={kind:"human"},bot=botLevel=>({kind:"bot",botLevel});
 for(const difficulty of ["easy","medium","hard"])for(const mode of ["collab","battle"])for(const level of [1,2]){const advice=vaultCrackerBeginnerAdvice({difficulty,mode,players:[human,bot(level)]});assert.equal(advice.warning,true);assert.match(advice.text,/Bot-Stufe 1–2.*fünf Codes.*fünf Minuten.*unwahrscheinlich.*höhere Bot-Stufe/);if(difficulty!=="easy")assert.match(advice.text,/Tipp: Leicht/);if(mode==="battle")assert.match(advice.text,/Gemeinsam mit stärkerem Mitspieler/);else assert.match(advice.text,/stärkerem Mitspieler gemeinsam/);}
 assert.equal(vaultCrackerBeginnerAdvice({difficulty:"hard",mode:"battle",players:[human,bot(3)]}).warning,false);assert.equal(vaultCrackerBeginnerAdvice({difficulty:"hard",mode:"collab",players:[human]}).text,"");
 const tournament=vaultCrackerBeginnerAdvice({difficulty:"hard",mode:"battle",players:[human,bot(2)],tournament:true});assert.match(tournament.text,/Leicht.*nächsten Arcade-Abend/);assert.doesNotMatch(tournament.text,/oder Gemeinsam/);
});

test("easy checkout hints use only real dart fields and remaining darts",()=>{
  for(let darts=1;darts<=3;darts++)for(let total=1;total<=65;total++){
    const route=vaultCrackerBeginnerRoute(total,darts);
    assert.equal(route.length>0,isReachableVaultCrackerTotal(total,darts));
    assert.ok(route.length<=darts);
    const scores=route.map(label=>{
      const match=/^([SDT])([1-9]|1[0-9]|20|25)$/.exec(label);
      assert.ok(match,label);
      assert.notEqual(label,"T25");
      return Number(match[2])*({S:1,D:2,T:3}[match[1]]);
    });
    if(route.length)assert.equal(scores.reduce((sum,n)=>sum+n,0),total);
  }
  assert.deepEqual(vaultCrackerBeginnerRoute(21,3),["S20","S1"]);
  assert.deepEqual(vaultCrackerBeginnerRoute(1,1),["S1"]);
  assert.deepEqual(vaultCrackerBeginnerRoute(23,1),[]);
  let state=begin("collab");
  assert.match(vaultCrackerPresentation(state).banner.detail,/Tipp: S20 \+ S1/);
  state=dart(state,20,10);
  assert.match(vaultCrackerPresentation(state).banner.detail,/Tipp: S1/);
  assert.doesNotMatch(vaultCrackerPresentation({...state,difficulty:"medium"}).banner.detail,/Tipp:/);
  assert.doesNotMatch(vaultCrackerPresentation(state,{boardMode:true,boardStatus:"fault"}).banner.detail,/Tipp:/);
  assert.doesNotMatch(vaultCrackerPresentation(dart(state,60,20)).banner.detail,/Tipp:/);
});

test("final unfinished player label is not active; other statuses stay accurate",()=>{
  assert.equal(vaultCrackerSummaryStatus("active",false),"Aktiv");
  assert.equal(vaultCrackerSummaryStatus("active",true),"Nicht fertig");
  assert.equal(vaultCrackerSummaryStatus("cracked",true),"Geknackt");
  assert.equal(vaultCrackerSummaryStatus("timed-out",true),"Zeit abgelaufen");
});
