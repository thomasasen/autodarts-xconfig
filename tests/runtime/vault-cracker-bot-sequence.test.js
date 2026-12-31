import test from "node:test";
import assert from "node:assert/strict";
import {beginVaultCracker,createVaultCrackerState,submitVaultCrackerDart} from "../../src/domain/vault-cracker-rules.js";
import {chooseVaultCrackerBotTarget,chooseVaultCrackerBotSequenceTarget,chooseVaultCrackerBotTargetForState,evaluateVaultCrackerSequenceTarget,isVaultCrackerSequenceEnabled,sampleVaultCrackerBotDart,vaultCrackerPlannerCacheInfo} from "../../src/shared/party-games/vault-cracker-bot.js";
const a=[42,21,24,25,26],b=[42,61,60,59,58];
const base={difficulty:"easy",codes:a,codeIndex:0,need:21,dartsRemaining:2,level:7,remainingMs:300000};
const aims=/^(?:[SDT](?:[1-9]|1\d|20)|[SD]25)$/;
const score=aim=>Number(aim.slice(1))*({S:1,D:2,T:3}[aim[0]]);

test("same remainder/skill but different public suffix changes actual selected route",()=>{
 assert.equal(chooseVaultCrackerBotSequenceTarget(base),"T7");assert.equal(chooseVaultCrackerBotSequenceTarget({...base,codes:b}),"S7");
 assert.equal(chooseVaultCrackerBotTarget(21,2,7),"S7");
 assert.equal(chooseVaultCrackerBotSequenceTarget({...base,allowFutureVisits:false}),"S7");
});

test("all eleven levels raw planner never aims beyond need; enabled matrix and cached policy bounded",()=>{
 const codes=[31,67,109,137,151];
 for(let level=1;level<=11;level++){
  assert.equal(isVaultCrackerSequenceEnabled(level,"easy"),level>=7);assert.equal(isVaultCrackerSequenceEnabled(level,"medium"),level===11);assert.equal(isVaultCrackerSequenceEnabled(level,"hard"),false);
  for(const [codeIndex,code] of codes.entries())for(let d=1;d<=3;d++)for(let need=1;need<=code;need++){
   const context={...base,codes,codeIndex,need,dartsRemaining:d,level,difficulty:"hard"};const target=evaluateVaultCrackerSequenceTarget(context);assert.match(target,aims);assert.ok(score(target)<=need);assert.equal(chooseVaultCrackerBotSequenceTarget(context),chooseVaultCrackerBotTarget(need,d,level));
  }
 }
 for(let i=0;i<16;i++)chooseVaultCrackerBotSequenceTarget({...base,codes:[42,21+i,45,48,50]});
 const info=vaultCrackerPlannerCacheInfo();assert.ok(info.levels<=11&&info.sequences<=info.maxSequences&&info.maxSequences===12);
 assert.equal(isVaultCrackerSequenceEnabled(7,"toString"),false);
});

test("no affordable dart at exact deadline; fractional margin and invalid context retain reachable safe aim",()=>{
 for(const level of [1,7,11]){assert.equal(chooseVaultCrackerBotSequenceTarget({...base,level,remainingMs:8000}),null);const aimed=chooseVaultCrackerBotSequenceTarget({...base,level,remainingMs:8000.5});assert.match(aimed,aims);assert.ok(score(aimed)<=base.need);assert.equal(chooseVaultCrackerBotSequenceTarget({...base,level,remainingMs:8001}),aimed);}
 assert.equal(chooseVaultCrackerBotSequenceTarget({...base,difficulty:"hard",remainingMs:8001}),chooseVaultCrackerBotTarget(21,1,7));
 assert.equal(chooseVaultCrackerBotSequenceTarget({...base,codes:[42,42,42,42,42]}),chooseVaultCrackerBotTarget(21,2,7));
 let draws=0;const actual=sampleVaultCrackerBotDart({...base,level:1,random(){draws++;return 0;}});assert.equal(actual.score,0);assert.equal(actual.segment,"MISS");assert.equal(draws,2);
});

test("actual reducer context uses sequence in Battle and homogeneous bot Coop, R4 for shared mixed roster",()=>{
 const bot=id=>({id,name:id,kind:"bot",botLevel:7,speed:"fast"});const human={id:"human",name:"Human",kind:"human"};
 const cases=[["battle",[bot("a"),human],"T7"],["collab",[bot("a"),bot("b")],"T7"],["collab",[bot("a"),human],"S7"],["collab",[bot("a"),{...bot("b"),botLevel:4}],"S7"]];
 for(const[mode,players,expected]of cases){let s=beginVaultCracker(createVaultCrackerState({players,mode,codes:a,difficulty:"easy"}),0).state;s=submitVaultCrackerDart(s,{score:21,playerId:"a",visitId:s.visit.id,dartIndex:0,source:"bot"},0).state;assert.equal(s.visit.total,21);assert.equal(chooseVaultCrackerBotTargetForState(s),expected);}
});
