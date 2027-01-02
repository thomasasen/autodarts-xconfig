import test from "node:test";
import assert from "node:assert/strict";
import { recommendationLabel, projectGolf } from "../../src/features/mini-golf/scene.js";
import { createGolfDirectionHint } from "../../src/features/mini-golf/aim-hint.js";
import { createMiniGolfView, targetDisplay } from "../../src/features/mini-golf/view.js";

class FakeElement {
  constructor(){this.children=[];this.innerHTML="";this.attrs={};this.removed=false;}
  setAttribute(name,value){this.attrs[name]=value;}
  append(...children){this.children.push(...children);}
  remove(){this.removed=true;}
}
function fixture(){
  const documentRef={createElement:()=>new FakeElement()};
  const container=new FakeElement();
  const view=createMiniGolfView({container,documentRef});
  const [style,root]=container.children;
  const [head,players,course,aim,status]=root.children;
  const data={players:Array.from({length:8},(_,id)=>({id,name:id===0?"<Player 1>":"Bot "+id,kind:id?"bot":"human"})),
    scores:Array.from({length:8},(_,i)=>({position:{x:120+i*20,y:300},strokes:i,total:i+4})),holeIndex:0,activePlayerIndex:0,
    courses:[{id:"emerald",name:"Emerald Peaks",par:3,start:{x:90,y:300},hole:{x:820,y:300,r:19},walls:[{x:400,y:140,w:40,h:160}],bounds:{x:28,y:28,w:944,h:544}}],
    visit:{darts:[{},{}]},status:"ready"};
  return {view,style,root,head,players,course,aim,status,data};
}
test("renders 8 players, physical-world compass and active shot",()=>{
  const f=fixture();
  f.view.render(f.data,{recommendation:{shot:{number:6,bed:"outer"},path:[{x:120,y:300},{x:350,y:300}],end:{x:350,y:300}}});
  assert.equal((f.players.innerHTML.match(/class="mg-player"/g)??[]).length,8);
  assert.match(f.players.innerHTML,/data-active="true".*&lt;Player 1&gt;/);
  assert.match(f.course.innerHTML,/Richtungskompass, 20 oben, 6 rechts, 3 unten, 11 links/);
  assert.match(f.course.innerHTML,/data-mg-active-ball data-x="120" data-y="300"/);
  assert.match(f.aim.innerHTML,/mg-target-number">S6</);
  assert.match(f.aim.innerHTML,/data-selected="true">S außen/);
  assert.match(f.status.innerHTML,/PFEILE 2\/3/);
  assert.match(f.head.innerHTML,/Emerald Peaks/);
  f.view.dispose();
  assert.ok(f.root.removed&&f.style.removed);
});
test("handles bull, compatibility, animation status, and final ranking",()=>{
  const f=fixture();
  f.view.render({...f.data,compatibility:true},{recommendation:{number:25,bed:"db",end:{x:152,y:300}},animationPosition:{x:144,y:300},status:"takeout"});
  assert.match(f.aim.innerHTML,/mg-target-number mg-target-bull">DB</);
  assert.match(f.aim.innerHTML,/Bullseye/);
  assert.doesNotMatch(f.aim.innerHTML,/S innen/);
  assert.match(f.course.innerHTML,/data-x="144" data-y="300"/);
  assert.match(f.status.innerHTML,/DEINE PFEILE ENTNEHMEN/);
  f.view.render({...f.data,status:"series-over",standings:[{name:"A",place:1,total:18,holesHoled:5},{name:"B",place:1,total:18,holesHoled:5},{name:"C",place:3,total:18,holesHoled:4}]});
  assert.match(f.course.innerHTML,/TURNIERERGEBNIS/);
  assert.match(f.course.innerHTML,/1\. A.*1\. B.*3\. C/);
  assert.match(f.course.innerHTML,/18 Schläge · 5 eingelocht/);
});



test("keeps the active golf ball visible during a cup animation and hides it after settling",()=>{
  const f=fixture();
  f.data.scores[0].holed=true;
  f.view.render(f.data,{animationPosition:{x:705,y:487}});
  assert.match(f.course.innerHTML,/data-x="705" data-y="487"/);
  assert.match(f.aim.innerHTML,/SB: Äußerer Bull · kurz/);
  assert.match(f.aim.innerHTML,/DB: Bullseye · sehr kurz/);
  f.view.render(f.data);
  assert.doesNotMatch(f.course.innerHTML,/data-x="705" data-y="487"/);
});

test("uses actual hit instead of recommendation and marks miss without a false impact",()=>{
  const f=fixture(), before=JSON.stringify(f.data);
  f.view.render(f.data,{actualShot:{number:0,bed:"miss"}});
  assert.match(f.aim.innerHTML,/DANEBEN · \+1 SCHLAG.*MISS.*Ball bleibt liegen/);
  assert.doesNotMatch(f.course.innerHTML,/data-mg-impact/);
  f.view.render(f.data,{animationPosition:{x:120,y:300},recommendation:{number:6,bed:"double"},
    swing:{phase:"strike",progress:1,shot:{number:20,bed:"inner"},power:.25,impact:1,origin:{x:120,y:300},direction:{x:0,y:-1}}});
  assert.match(f.aim.innerHTML,/TREFFER.*mg-target-number">S20/);
  assert.match(f.course.innerHTML,/data-mg-golfer[^>]+data-direction="-90"/);
  assert.match(f.course.innerHTML,/data-mg-impact="1"/);
  assert.equal(JSON.stringify(f.data),before);
});

test("field guide displays exact segment and ring only when the authoritative preview path exists",()=>{
 const f=fixture(), cases=[["inner",13,"S13 · INNEN"],["outer",13,"S13 · AUSSEN"],["single",13,"S13 · SINGLE"],["double",13,"D13 · DOUBLE"],["triple",13,"T13 · TRIPLE"],["db",25,"DB · BULLSEYE"],["sb",25,"SB · OUTER BULL"]];
 for(const [bed,number,label] of cases){
  assert.equal(recommendationLabel({shot:{bed,number}}),label);
  f.view.render(f.data,{recommendation:{shot:{bed,number},path:[{x:120,y:300},{x:350,y:300}]}});
  assert.ok(f.course.innerHTML.includes('data-mg-field-guide="'+label+'"'));
  f.view.render(f.data,{recommendation:{shot:{bed,number},path:[]}});
  assert.doesNotMatch(f.course.innerHTML,/data-mg-field-guide/);
 }
 assert.equal(recommendationLabel({shot:{bed:"miss",number:0}}),"");
 const p=projectGolf({x:300,y:300}),right=projectGolf({x:340,y:300}),top=projectGolf({x:300,y:260});
 assert.ok(right.x>p.x&&right.y<p.y&&top.y<p.y);
});

test("dedicated target badge uses explicit number and exact bed, including both bull rings",()=>{
 const cases=[[{number:13,bed:"inner"},"S13","S innen"],[{number:13,bed:"outer"},"S13","S außen"],[{number:13,bed:"double"},"D13","Double"],[{number:13,bed:"triple"},"T13","Triple"],[{number:13,bed:"single"},"S13","Single"],[{number:25,bed:"sb"},"SB","Äußerer Bull · kurz"],[{number:25,bed:"db"},"DB","Bullseye · sehr kurz"]];
 const f=fixture();for(const [shot,text,ring] of cases){assert.deepEqual(targetDisplay(shot),{text,ring});f.view.render(f.data,{recommendation:{shot,path:[]}});assert.equal(f.aim.attrs["data-target-segment"],text);assert.equal(f.aim.attrs["data-target-kind"],"recommendation");assert.ok(f.aim.innerHTML.includes('>'+text+'<'));assert.ok(f.aim.innerHTML.includes('>'+ring+'<'));}
 assert.equal(targetDisplay({number:25,bed:"double"}),null);assert.equal(targetDisplay({number:7,bed:"bad"}),null);
 f.view.render(f.data,{status:"waiting-takeout"});assert.equal(f.aim.attrs["data-target-kind"],"waiting");assert.equal(f.aim.attrs["data-target-segment"],"");assert.match(f.aim.innerHTML,/Pfeile entnehmen/);
 f.view.render(f.data,{actualShot:{number:18,bed:"triple"}});assert.equal(f.aim.attrs["data-target-kind"],"actual");assert.equal(f.aim.attrs["data-target-segment"],"T18");
});

test("full, coarse direction and no aim are independent of physics difficulty; no exact recommendation leaks",()=>{
 const f=fixture(),rec={shot:{number:6,bed:"double"},path:[{x:120,y:300},{x:350,y:300}]};
 for(const difficulty of ["easy","medium","hard"]) for(const aimHelp of ["full","direction","off"]){
  const state={...f.data,difficulty,aimHelp,status:"active-visit"},hint=createGolfDirectionHint(state.courses[0],state.scores[0].position);
  f.view.render(state,{recommendation:rec,cameraRecommendation:rec,directionHint:hint});
  assert.equal(f.root.attrs["data-level"],difficulty);assert.equal(f.root.attrs["data-aim-help"],aimHelp);
  assert.equal(f.aim.attrs["data-target-kind"],aimHelp==="full"?"recommendation":aimHelp);
  assert.equal(f.aim.attrs["data-target-segment"],aimHelp==="full"?"D6":"");
  if(aimHelp==="full"){assert.match(f.course.innerHTML,/data-mg-field-guide/);assert.match(f.aim.innerHTML,/EMPFOHLENER DART/);}
  else{assert.doesNotMatch(f.course.innerHTML,/data-mg-field-guide|Ziel auf der Linie/);assert.doesNotMatch(f.aim.innerHTML,/D6|EMPFOHLENER DART|data-on="true"/);}
  if(aimHelp==="direction")assert.match(f.aim.innerHTML,/RICHTUNG ZUM LOCH.*Rechts · Weit.*Hindernisse beachten/s);
  if(aimHelp==="off")assert.match(f.aim.innerHTML,/ZIELHILFE AUS.*Frei zielen/s);
  f.view.render(state,{actualShot:{number:18,bed:"triple"},recommendation:rec});
  assert.equal(f.aim.attrs["data-target-kind"],"actual");assert.equal(f.aim.attrs["data-target-segment"],"T18");
 }
});
test("coarse hint is an eight-way projected bearing, not a numbered solution",()=>{
 const p={x:100,y:100},course={hole:{x:400,y:100},orientation:0};
 assert.deepEqual(createGolfDirectionHint(course,p),{arrow:"→",label:"Rechts",power:"Weit"});
 assert.deepEqual(createGolfDirectionHint({...course,orientation:5},p),{arrow:"↑",label:"Oben",power:"Weit"});
 assert.deepEqual(createGolfDirectionHint({hole:{x:125,y:100}},p),{arrow:"→",label:"Rechts",power:"Kurz"});
});
test("result shows tied places, best hole, hole-in-one and accessible per-hole scorecard once",()=>{
 const f=fixture(),state={...f.data,status:"series-over"};
 state.scores[0]={...state.scores[0],history:[{strokes:4,holed:true}],total:4};
 state.standings=[{index:0,place:1,name:"A",total:4,holesHoled:1,holeInOnes:0,best:4},{index:1,place:1,name:"B",total:4,holesHoled:1,holeInOnes:1,best:1}];
 f.view.render(state);
 assert.match(f.course.innerHTML,/1\. A.*1\. B/s);assert.equal((f.course.innerHTML.match(/data-winner="true"/g)??[]).length,2);assert.match(f.course.innerHTML,/1 Hole-in-One · Beste Bahn: 1/);
 assert.match(f.course.innerHTML,/Schläge je Bahn ansehen.*<th scope="col">1<\/th>.*<td>4<\/td>/s);
 assert.equal(f.aim.innerHTML,"");assert.equal((f.status.innerHTML.match(/TURNIER BEENDET/g)??[]).length,1);
});

test("takeout names the continuing player, another player or next step accurately",()=>{
 const f=fixture(),state={...f.data,status:"waiting-takeout",activePlayerIndex:1};
 state.scores=state.scores.map((s,i)=>({...s,done:i!==1}));
 f.view.render(state);
 assert.match(f.status.innerHTML,/Du bist noch dran/);
 assert.doesNotMatch(f.status.innerHTML,/Danach Spieler 2/);
 state.scores[7].done=false;
 f.view.render(state);
 assert.match(f.status.innerHTML,/Danach Spieler 8/);
 state.scores[7].done=true;
 state.scores[1].done=true;
 state.courses=[...state.courses,...state.courses];
 f.view.render(state);
 assert.match(f.status.innerHTML,/Danach nächste Bahn/);
 state.holeIndex=1;
 f.view.render(state);
 assert.match(f.status.innerHTML,/Danach Ergebnis/);
});

test("explicit victory label agrees with actual ranking including tied winners",()=>{
 const f=fixture(),state={...f.data,status:"series-over"};
 state.standings=[{index:0,place:1,name:"A",total:4,holesHoled:1},{index:1,place:2,name:"B",total:5,holesHoled:1}];
 f.view.render(state);
 assert.match(f.course.innerHTML,/1\. A<\/span><b>Sieg · 4 Schläge/);
 assert.match(f.course.innerHTML,/2\. B<\/span><b>5 Schläge/);
 state.standings[1]={...state.standings[1],place:1,total:4};
 f.view.render(state);
 assert.equal((f.course.innerHTML.match(/<b>Sieg · 4 Schläge/g)??[]).length,2);
});
