import test from "node:test";
import assert from "node:assert/strict";
import {createPartyPlayerEditor,PARTY_PLAYER_EDITOR_STYLE} from "../../src/shared/party-games/player-editor.js";

function fixture(player={id:"p",name:"Spieler 2",kind:"human"}){
 const doc={createElement(tag){return {tag,attributes:new Map(),children:[],value:"",hidden:false,appendChild(n){this.children.push(n);},setAttribute(k,v){this.attributes.set(k,v);}};}};
 const changes=[],listeners=new Map(),listen=(node,event,handler)=>listeners.set(node.className+":"+event,handler);
 const editor=createPartyPlayerEditor({documentRef:doc,player,slot:2,listen,onChange:p=>changes.push(p),onRemove(){},removeDisabled:false});
 const emit=(node,event)=>listeners.get(node.className+":"+event)();
 return {editor,changes,emit,find:cls=>editor.row.children.find(n=>n.className===cls)};
}
test("shared roster retains explicit slot, labeled types and visible blank-name recovery without publishing invalid participant",()=>{
 const {editor,emit,changes,find}=fixture();
 assert.equal(find("xc-party-player-slot").textContent,"#2");
 assert.equal(editor.name.attributes.get("aria-label"),"Name Spieler 2");
 assert.equal(editor.kind.children.length,12);
 editor.name.value="   ";emit(editor.name,"input");assert.equal(changes.length,0);assert.equal(find("xc-party-player-error").hidden,false);
 assert.equal(editor.name.attributes.get("aria-invalid"),"true");
 emit(editor.name,"blur");assert.equal(editor.name.value,"Spieler 2");assert.equal(editor.name.attributes.get("aria-invalid"),"false");assert.equal(find("xc-party-player-error").hidden,true);
 editor.name.value="Thomas";emit(editor.name,"input");assert.equal(changes.at(-1).name,"Thomas");assert.equal(editor.name.title,"Thomas");
 editor.kind.value="6";emit(editor.kind,"change");assert.equal(changes.at(-1).name,"Thomas");assert.equal(changes.at(-1).botLevel,6);assert.equal(editor.speed.hidden,false);
 assert.match(find("xc-party-player-info").textContent,/Punkte pro 3 Darts/);
 editor.speed.value="fast";emit(editor.speed,"change");assert.equal(changes.at(-1).speed,"fast");
 editor.kind.value="human";emit(editor.kind,"change");assert.equal(editor.speed.hidden,true);assert.equal(changes.at(-1).botLevel,undefined);
 assert.match(PARTY_PLAYER_EDITOR_STYLE,/min-width:44px;min-height:44px/);
});
test("automatic Bot name remains existing contract, human switch restores slot and ignores invalid level",()=>{
 const {editor,emit,changes}=fixture();
 editor.kind.value="5";emit(editor.kind,"change");assert.equal(changes.at(-1).name,"Bot 5");
 editor.kind.value="human";emit(editor.kind,"change");assert.equal(changes.at(-1).name,"Spieler 2");
 const count=changes.length;editor.kind.value="99";emit(editor.kind,"change");assert.equal(changes.length,count);
});


test("all eleven levels stay individually selectable with clear reference PPR labels",()=>{
 const {editor,emit,changes,find}=fixture();
 for(let level=1;level<=11;level++){
  const option=editor.kind.children.find(o=>o.value===String(level));
  assert.ok(option);
  assert.match(option.textContent,new RegExp(`Stufe ${level}.*${(level+1)*10}\\+ PPR`));
  editor.kind.value=String(level);emit(editor.kind,"change");
  assert.equal(changes.at(-1).botLevel,level);
  assert.match(find("xc-party-player-info").textContent,/Punkte pro 3 Darts bei T20/);
 }
 assert.match(editor.kind.title,/T20, nicht Spielpunkte/);
});