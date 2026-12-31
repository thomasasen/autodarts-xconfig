import test from "node:test";
import assert from "node:assert/strict";
import {arcadeHighlightEntries,arcadeHighlightCardMarkup,mountArcadeHighlightCard} from "../../src/shared/party-games/arcade-highlights.js";
import {createRetroCombatState,reduceRetroCombat} from "../../src/domain/retro-combat-rules.js";
import {createVaultCrackerState,beginVaultCracker,submitVaultCrackerDart,confirmVaultCrackerTakeout,resetVaultCracker} from "../../src/domain/vault-cracker-rules.js";
import {createInitialState,startVisit,applyDart,endVisit,replaceFairVisitDarts,resetGame} from "../../src/domain/cannon-clash-rules.js";
import {createCannonClashController} from "../../src/features/cannon-clash/logic.js";
import {createMiniGolfState,reduceMiniGolf} from "../../src/domain/mini-golf-rules.js";
import {createMiniGolfView} from "../../src/features/mini-golf/view.js";

const players=[{id:"a",name:"<Alice>",kind:"human",fighter:"tidal"},{id:"b",name:"Bob",kind:"human",fighter:"volt"}];
let sequence=0;
function retro(state,type,extra={}){const player=state.players[state.activePlayerIndex];return reduceRetroCombat(state,{type,id:String(++sequence),generation:state.generation,visitId:state.visit?.id,playerId:player.id,source:player.kind,dartIndex:state.visit?.darts.length,...extra}).state;}
function retroVisit(state){for(const number of state.visit.targets.attack)state=retro(state,"dart",{segment:"T"+number});return state;}
function exhaustRetro(state){for(let i=0;i<20&&state.status!=="series-over";i++){if(state.status==="active-visit")state=retroVisit(state);if(state.status==="waiting-finisher"||state.status==="waiting-takeout")state=retro(state,"takeout",{empty:true,confirmed:true});}assert.equal(state.status,"series-over");return state;}

test("Retro uses only accepted combo visits, correction drops provisional achievements, rematch starts empty",()=>{
 let state=retro(createRetroCombatState({players,seed:12}),"begin",{empty:true});const active=state.players[state.activePlayerIndex].id;
 state=retroVisit(state);assert.ok(state.visit.darts.some(d=>d.perfectCombo));assert.deepEqual(state.perfectComboPlayers,[]);
 state=retro(state,"correct-last",{dartIndex:2,segment:"MISS"});assert.ok(!state.visit.darts.some(d=>d.perfectCombo));
 state=retro(state,"takeout",{empty:true,confirmed:true});assert.deepEqual(state.perfectComboPlayers,[]);
 state=retroVisit(state);const confirmed=state.players[state.activePlayerIndex].id;assert.notEqual(confirmed,active);
 state=retro(state,"takeout",{empty:true,confirmed:true});assert.deepEqual(state.perfectComboPlayers,[confirmed]);assert.deepEqual(arcadeHighlightEntries("retro",state),[]);
 state=exhaustRetro(state);assert.ok(arcadeHighlightEntries("retro",state).some(e=>e.title==="Perfect Combo"&&e.name===players.find(p=>p.id===confirmed).name));
 const rematch=reduceRetroCombat(state,{type:"rematch",id:String(++sequence),generation:state.generation,confirmed:true}).state;assert.equal(rematch.status,"waiting-board-empty");assert.deepEqual(rematch.perfectComboPlayers,[]);assert.deepEqual(arcadeHighlightEntries("retro",rematch),[]);
});

test("Cannon corrected strong dart is excluded, fair scoring accepted, tiebreak not a castle highlight",()=>{
 let state=createInitialState({players,teams:{blue:["a"],red:["b"]},config:{play:{starter:"blue",seed:1,maxXp:60,tactics:false,finish:"fair"}}}).state;
 state=startVisit(state).state;state=applyDart(state,60).state;assert.deepEqual(state.highlightHits,[]);
 state=replaceFairVisitDarts(state,[{score:20}]).state;state=endVisit(state).state;assert.deepEqual(state.highlightHits,[]);
 state=startVisit(state).state;state=applyDart(state,54).state;state=endVisit(state).state;assert.deepEqual(state.highlightHits,[{playerId:"b",score:54}]);
 for(let k=0;k<8&&state.phase!=="finished";k++){state=startVisit(state).state;state=applyDart(state,20).state;state=endVisit(state).state;}
 assert.equal(state.phase,"finished");assert.deepEqual(arcadeHighlightEntries("cannon",state,players),[{name:"Bob",title:"Starker Treffer",detail:"T18 · 54 Dartpunkte."}]);
 assert.deepEqual(resetGame(state).state.highlightHits,[]);
 let tie=createInitialState({players,teams:{blue:["a"],red:["b"]},config:{play:{starter:"blue",seed:1,maxXp:60,tactics:false,finish:"fair"}}}).state;
 for(const val of [30,30,30,30]){if(tie.phase!=="visit")tie=startVisit(tie).state;tie=applyDart(tie,val).state;if(tie.currentVisit?.darts.length===2)tie=endVisit(tie).state;}
 assert.ok(tie.tieBreak);for(const score of [60,0]){tie=startVisit(tie).state;tie=applyDart(tie,score).state;tie=endVisit(tie).state;}
 assert.equal(tie.phase,"finished");assert.deepEqual(tie.highlightHits,[]);
});

test("Cannon classic undo removes a visit-ending strong dart and no stale result leaks",()=>{
 const ctl=createCannonClashController({reducedMotion:true});ctl.startMatch(players,{blue:["a"],red:["b"]},30);ctl.startVisit();
 ctl.applyScore(60);assert.equal(ctl.getState().phase,"finished");assert.equal(arcadeHighlightEntries("cannon",ctl.getState(),players).length,1);
 ctl.undo();assert.deepEqual(ctl.getState().highlightHits,[]);assert.deepEqual(arcadeHighlightEntries("cannon",ctl.getState(),players),[]);
});

test("Vault last code belongs to actual opening player, no card before finish, reset clears",()=>{
 const roster=players.map(({id,name,kind})=>({id,name,kind}));
 let state=beginVaultCracker(createVaultCrackerState({players:roster,difficulty:"easy",mode:"collab",codes:[40,42,45,48,50]}),0).state;
 for(let i=0;i<3;i++)state=submitVaultCrackerDart(state,{score:[40,42,45][i]},i+1).state;
 assert.deepEqual(arcadeHighlightEntries("vault",state),[]);state=confirmVaultCrackerTakeout(state,5).state;
 for(let i=0;i<2;i++)state=submitVaultCrackerDart(state,{score:[48,50][i]},6+i).state;
 if(state.status!=="finished")state=confirmVaultCrackerTakeout(state,10).state;
 assert.equal(state.status,"finished");assert.deepEqual(arcadeHighlightEntries("vault",state),[{name:"Bob",title:"Letzter Code",detail:"Das fünfte Schloss geöffnet."}]);
 assert.deepEqual(arcadeHighlightEntries("vault",resetVaultCracker(state).state),[]);
});

function golfAction(state,type,extra={}){const player=state.players[state.activePlayerIndex];return reduceMiniGolf(state,{type,id:String(++sequence),generation:state.generation,visitId:state.visit?.id,playerId:player.id,source:player.kind,dartIndex:state.visit?.darts.length,...extra}).state;}

test("Golf highlight uses confirmed true hole-out, not merely one stroke, and view exposes optional card",()=>{
 let state=createMiniGolfState({players:[players[0]],length:5,seed:2});state=golfAction(state,"begin",{empty:true});
 // One deliberately short, legal fixture hole uses the actual physics and reducer.
 const c=state.courses[0],course={...c,hole:{...c.hole,x:c.start.x+40,y:c.start.y,r:30},obstacles:[],walls:[],hazards:[]};
 state={...state,courses:[course]};
 state=golfAction(state,"dart",{shot:{number:25,bed:"db"}});assert.equal(state.scores[0].holed,true);assert.deepEqual(arcadeHighlightEntries("golf",state),[]);
 // Correct the one-stroke cup before physical confirmation, then finish the real hole with misses.
 let corrected=golfAction(state,"correct",{confirmed:true,shots:[{number:0,bed:"miss"}]});assert.equal(corrected.scores[0].holed,false);assert.equal(corrected.scores[0].holeInOnes,0);
 for(let i=1;i<9;i++){corrected=golfAction(corrected,"dart",{shot:{number:0,bed:"miss"}});if(corrected.status==="waiting-takeout")corrected=golfAction(corrected,"takeout",{empty:true,confirmed:true});}
 assert.equal(corrected.status,"series-over");assert.deepEqual(arcadeHighlightEntries("golf",corrected),[]);
 state=golfAction(state,"takeout",{empty:true,confirmed:true});assert.equal(state.status,"series-over");
 const entry=arcadeHighlightEntries("golf",state);assert.deepEqual(entry,[{name:"<Alice>",title:"Hole-in-One",detail:"Bahn 1 mit einem Schlag eingelocht."}]);
 const fakeDoc={createElement:()=>({children:[],innerHTML:"",setAttribute(){},append(...nodes){this.children.push(...nodes)},remove(){}})};
 const container=fakeDoc.createElement(),view=createMiniGolfView({container,documentRef:fakeDoc});view.render(state);const results=container.children[1].children[2].innerHTML;
 assert.match(results,/TURNIERERGEBNIS/);assert.match(results,/data-xc-arcade-highlights/);assert.match(results,/&lt;Alice&gt;/);assert.match(results,/Hole-in-One/);assert.doesNotMatch(results,/data-xc-arcade-highlights[^>]*\bopen\b/);
 assert.deepEqual(arcadeHighlightEntries("golf",{...state,scores:[{...state.scores[0],history:[{holed:false,strokes:1}]}]}),[]);
});

test("card optional and escaped, only human participants, no fake fallback, repeated render retains state",()=>{
 const data={status:"series-over",players:[{id:"a",kind:"human",name:'<img src=x onerror=alert(1)>'},{id:"b",kind:"bot",name:"not displayed"}],perfectComboPlayers:["a","b"]};
 const entries=arcadeHighlightEntries("retro",data);assert.equal(entries.length,1);
 const duplicate={...data,players:[{id:"a",kind:"human",name:"Alex"},{id:"b",kind:"human",name:"Alex"}]};assert.deepEqual(arcadeHighlightEntries("retro",duplicate).map(e=>e.name),["#1 Alex","#2 Alex"]);const html=arcadeHighlightCardMarkup(entries);assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img|not displayed|<a\b|\bopen\b/);assert.equal(arcadeHighlightCardMarkup([]),"");
 let writes=0;const node={hidden:false,set innerHTML(value){this.value=value;writes++;}};const host={ownerDocument:{createElement:()=>node},appendChild(){}};
 const render=mountArcadeHighlightCard(host);assert.equal(node.hidden,true);render(entries);assert.equal(node.hidden,false);render(entries);assert.equal(writes,1);render([]);assert.equal(node.hidden,true);render(entries);assert.equal(writes,3);
});
