import test from "node:test";
import assert from "node:assert/strict";
import { createVaultCrackerState, beginVaultCracker, submitVaultCrackerDart, confirmVaultCrackerTakeout, tickVaultCracker } from "../../src/domain/vault-cracker-rules.js";
import { vaultCrackerPresentation } from "../../src/features/vault-cracker/presentation.js";
const players=[{id:"a",name:"Alice",kind:"human"},{id:"b",name:"Ben",kind:"human"}];
const codes=[21,22,23,24,25];
const begin=(mode="battle",clockMs=1000)=>beginVaultCracker(createVaultCrackerState({players,mode,difficulty:"easy",codes,clockMs}),0).state;
const dart=(state,score,now)=>submitVaultCrackerDart(state,{score,playerId:state.activePlayerId,visitId:state.visit.id,dartIndex:state.visit.darts.length},now).state;

test("takeout is persistent for ignored physical leftovers and reliably shows the next active player",()=>{
  let state=dart(begin(),60,10); const first=vaultCrackerPresentation(state,{boardMode:true,boardStatus:"playing",boardOwner:"human"});
  assert.deepEqual(first.banner,{kind:"takeout",title:"PFEILE ABZIEHEN",detail:"Danach: Ben"});
  state=dart(state,0,20);assert.deepEqual(vaultCrackerPresentation(state,{boardMode:true,boardStatus:"playing",boardOwner:"human"}).banner,first.banner);
  assert.equal(first.name,"Alice");assert.equal(first.turn,"ABZIEHEN");
  const waiting=vaultCrackerPresentation(state,{boardMode:true,boardStatus:"paused",boardOwner:"handoff"});assert.equal(waiting.banner.title,"BOARD-FREIGABE WIRD GEPRÜFT");assert.equal(waiting.turn,"ÜBERGABE");
});
test("battle winner focus and elapsed time stay aligned, even after the last active player times out",()=>{
  let state=begin("battle",1000);
  // Alice opens all five within two visits; Ben times out afterward.
  state=dart(state,21,10);state=dart(state,22,20);state=dart(state,20,30);
  state=confirmVaultCrackerTakeout(state,40).state;state=dart(state,0,50);state=confirmVaultCrackerTakeout(state,60).state;
  state=dart(state,20,70);state=dart(state,3,80);state=dart(state,24,90);state=confirmVaultCrackerTakeout(state,100).state;
  state=dart(state,0,110);state=confirmVaultCrackerTakeout(state,120).state;state=dart(state,25,130);
  assert.equal(state.vaults.a.status,"cracked");const open=vaultCrackerPresentation(state,{boardMode:true,boardStatus:"playing",boardOwner:"human"});assert.equal(open.clockLabel,"Benötigte Zeit");assert.match(open.banner.detail,/Runde läuft weiter/);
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