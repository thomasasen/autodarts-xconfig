import { ARCADE_TOURNAMENT_GAMES, createArcadeTournament, tournamentGameCompatible, startArcadeTournamentStage, cancelArcadeTournamentStage, finishArcadeTournamentStage, arcadeTournamentStandings } from "../../domain/arcade-tournament.js";
import { claimPartyGameOverlay,releasePartyGameOverlay } from "./overlay-owner.js";
import { createPartyPlayerEditor,PARTY_PLAYER_EDITOR_STYLE } from "./player-editor.js";
import { localPlayer } from "./player-roster.js";
import { isNativeRouteBlocked,observeNativeGameRoute } from "../../features/vault-cracker/live/native-route-guard.js";
const registries=new WeakMap();
const TILE="data-xc-arcade-tournament-tile";
const ROOT="data-xc-arcade-tournament";
const anchorSelector="[data-xc-cc-demo-tile],[data-xc-vc-local-tile],[data-xc-rc-local-tile],[data-xc-mg-local-tile]";
const style=`[${TILE}]{box-sizing:border-box;width:100%;min-height:110px;aspect-ratio:16/9;display:grid;place-content:center;gap:8px;cursor:pointer;background:linear-gradient(145deg,#132439,#292046);color:#fff3be;border:2px solid #e8b95c;border-radius:10px;font:800 clamp(18px,2vw,28px) system-ui;text-align:center;padding:12px}[${TILE}] small{display:block;font:600 14px system-ui;color:#d9e7f6}[${ROOT}]{position:fixed;inset:0;z-index:2147483600;background:#101b2c;color:#f8fafc;overflow:auto;box-sizing:border-box;padding:24px;font:600 17px system-ui}[${ROOT}][hidden]{display:none!important}[${ROOT}] article{max-width:980px;margin:auto;display:grid;gap:12px}[${ROOT}] h1,[${ROOT}] h2,[${ROOT}] p{margin:0}[${ROOT}] h1{font-size:clamp(28px,4vw,48px);color:#fce18d}[${ROOT}] button,[${ROOT}] select{min-height:44px;font:700 16px system-ui;padding:8px 14px;border:1px solid #aebdd2;border-radius:8px;background:#24374f;color:#f8fafc;cursor:pointer}[${ROOT}] button:disabled{opacity:.55;cursor:not-allowed}[${ROOT}] button[data-primary]{background:#e8bc5c;color:#172131;border-color:#e8bc5c}[${ROOT}] .xc-at-roster{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px}[${ROOT}] .xc-at-games{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px}[${ROOT}] .xc-at-games label{padding:10px;background:#233450;display:flex;align-items:center;gap:10px;border-radius:8px;min-height:44px}[${ROOT}] input[type=checkbox]{width:24px;height:24px}[${ROOT}] .xc-at-actions{display:flex;gap:8px;flex-wrap:wrap}[${ROOT}] .xc-at-standings{display:grid;gap:8px}[${ROOT}] .xc-at-row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;background:#24374f;border-radius:8px;padding:12px;font-size:clamp(18px,2vw,26px)}[${ROOT}] small{color:#d8e3f0}.xc-at-return{position:absolute!important;z-index:2147483602;top:12px;right:12px;min-height:48px;padding:10px 16px;background:#e8bc5c!important;color:#172131!important;font:800 17px system-ui!important;border:2px solid #fff3be!important;border-radius:8px!important;cursor:pointer}.xc-at-label{padding:6px 12px;color:#ffe9a1;font:700 16px system-ui;text-align:center}[${ROOT}] .xc-at-row span{min-width:0;overflow-wrap:anywhere}[${ROOT}] .xc-at-actions{position:sticky;bottom:0;padding:8px 0;background:#101b2c;z-index:2}@media(max-height:700px){[${ROOT}]{padding:12px;font-size:15px}[${ROOT}] article{gap:7px}[${ROOT}] h1{font-size:28px}[${ROOT}] h2{font-size:19px}[${ROOT}] .xc-at-roster{max-height:150px;overflow:auto;align-content:start}[${ROOT}] .xc-at-roster .xc-party-player-editor{padding:5px}[${ROOT}] .xc-at-games{gap:5px}[${ROOT}] .xc-at-games label{min-height:44px;padding:5px}[${ROOT}] .xc-at-actions{padding:6px 0}}${PARTY_PLAYER_EDITOR_STYLE}`;
function element(doc,tag,label="",className=""){
 const node=doc.createElement(tag);if(className){node.className=className;}if(label){node.textContent=label;}return node;
}
function button(doc,label,action,primary=false){const node=element(doc,"button",label);node.type="button";if(primary){node.setAttribute("data-primary","");}node.addEventListener("click",action);return node;}
function append(parent,...children){children.forEach(child=>parent.appendChild(child));}
function clear(node){while(node.firstChild??node.children?.[0])node.removeChild(node.firstChild??node.children[0]);}
function playerLabel(players,id){const index=players.findIndex(p=>p.id===id);return `#${index+1} ${players[index]?.name??""}`;}
function fmt(units){return (units/2).toLocaleString("de-DE",{maximumFractionDigits:1});}
function gameTitles(keys){return keys.map(key=>ARCADE_TOURNAMENT_GAMES.find(game=>game.key===key)?.title??key).join(", ");}

// A game uses its normal lobby/play path; only shared roster and mode controls
// are locked. No scores are inferred from the DOM or native cloud match.
export function lockArcadeTournamentLobby(root,session,{extra=[],boardStart,simulationStart,labelHost}={}){
 if(!session)return;
 for(const selector of [".xc-party-player-name",".xc-party-player-kind",".xc-party-player-speed",".xc-party-player-remove",...extra])for(const field of root.querySelectorAll(selector)){field.disabled=true;}
 if(boardStart)boardStart.hidden=session.mode!=="board";
 if(simulationStart)simulationStart.hidden=session.mode!=="demo";
 if(labelHost&&!labelHost.querySelector?.(".xc-at-label"))labelHost.appendChild(element(root.ownerDocument,"p",`ARCADE-ABEND · ${session.stage}/${session.total} · ${session.mode==="board"?"Echtes Board":"Simulation"} · Spielerliste fest`,"xc-at-label"));
}

function disabledGameHint(check, games, info){
 if(!check.disabled){return "";}
 if(!games.has(info.key)){return " · deaktiviert";}
 return info.key==="cannon-clash"?" · gerade Spielerzahl nötig":" · genau 2 Spieler nötig";
}
function createRegistry(doc,win){
 const games=new Map();let state=null,active=null,serial=2,roster=[localPlayer("t-1","Spieler 1"),localPlayer("t-2","Spieler 2")],selected=new Set(),mode="board",notice="",applying=false;
 const tile=button(doc,"ARCADE-ABEND",openPanel);tile.setAttribute(TILE,"");tile.setAttribute("aria-label","Arcade-Abend Turnier öffnen");tile.appendChild(element(doc,"small","2–4 Spiele · gemeinsame Rangliste"));
 const panel=element(doc,"section");panel.setAttribute(ROOT,"");panel.setAttribute("role","dialog");panel.setAttribute("aria-label","Arcade-Abend Turnier");panel.setAttribute("aria-modal","true");panel.hidden=true;doc.body.appendChild(panel);
 const sheet=element(doc,"style",style);(doc.head??doc.body).appendChild(sheet);
 function compatible(){return ARCADE_TOURNAMENT_GAMES.filter(info=>games.has(info.key)&&tournamentGameCompatible(info.key,roster.length));}
 function selectDefaults(announce=false){const before=[...selected],valid=compatible();selected=new Set(before.filter(key=>valid.some(game=>game.key===key)));if(selected.size<2)for(const game of valid){selected.add(game.key);if(selected.size>=2)break;}
   if(announce){const removed=before.filter(key=>!selected.has(key)),added=[...selected].filter(key=>!before.includes(key));notice=[removed.length?`Nicht mehr passend: ${gameTitles(removed)}.`:"",added.length?`Neu ausgewählt: ${gameTitles(added)}.`:"",valid.length<2?"Bitte mindestens zwei verfügbare Spiele oder eine andere Teilnehmerzahl wählen.":""].filter(Boolean).join(" ");}}

 function update(){if(applying){return;}applying=true;try{
   const anchor=!isNativeRouteBlocked(win?.location)&&games.size>=2?doc.querySelector?.(anchorSelector):null;
   if(anchor?.parentNode){if(tile.parentNode!==anchor.parentNode)anchor.parentNode.insertBefore(tile,anchor);}else tile.remove?.();
 }finally{applying=false;}}
 function closePanel(){panel.hidden=true;releasePartyGameOverlay(doc,panel);}
 function openPanel(){if(isNativeRouteBlocked(win?.location)||active||!claimPartyGameOverlay(doc,panel)){return false;}panel.hidden=false;render();return true;}
 function setupView(article){
   append(article,element(doc,"h1","ARCADE-ABEND"),element(doc,"p","Wählt 2 bis 4 Spiele. Alle Teilnehmenden bleiben gleich; Rangpunkte statt HP, XP oder Schlägen. Gleichstände teilen die Punkte ihrer belegten Plätze. Beispiel bei vier Spielern: 3 / 2 / 1 / 0. Zwei geteilte Erste erhalten je 2,5."));
   append(article,element(doc,"h2",`1. Teilnehmer · ${roster.length} / 8`));if(roster.length>6)article.appendChild(element(doc,"small","Spielerliste scrollen, um alle Teilnehmer zu bearbeiten."));
   const rows=element(doc,"div","","xc-at-roster");
   roster.forEach((player,index)=>{const editor=createPartyPlayerEditor({documentRef:doc,player,slot:index+1,listen:(node,event,handler)=>node.addEventListener(event,handler),onChange(next){roster[index]=next;},onRemove(){if(roster.length>2){roster.splice(index,1);selectDefaults(true);render();}},removeDisabled:roster.length<=2});rows.appendChild(editor.row);});
   const add=button(doc,"+ Spieler",()=>{if(roster.length<8){roster.push(localPlayer(`t-${++serial}`,`Spieler ${roster.length+1}`));selectDefaults(true);render();}});add.disabled=roster.length>=8;append(article,rows,add);
   append(article,element(doc,"h2","2. Eingabe: echtes Board oder Simulation"));const modeSelect=element(doc,"select");modeSelect.setAttribute("aria-label","Turnier-Spielmodus");for(const [value,name]of [["board","Echtes Board"],["demo","Simulation (ohne Board)"]]){const opt=element(doc,"option",name);opt.value=value;modeSelect.appendChild(opt);}modeSelect.value=mode;modeSelect.addEventListener("change",()=>{mode=modeSelect.value;});article.appendChild(modeSelect);
   append(article,element(doc,"h2","3. Spiele in dieser Reihenfolge"));const choices=element(doc,"div","","xc-at-games");
   for(const [position,info] of ARCADE_TOURNAMENT_GAMES.entries()){const row=element(doc,"label"),check=element(doc,"input");check.type="checkbox";check.value=info.key;check.checked=selected.has(info.key);check.disabled=!games.has(info.key)||!tournamentGameCompatible(info.key,roster.length);check.addEventListener("change",()=>{if(check.checked)selected.add(info.key);else selected.delete(info.key);});append(row,check,element(doc,"span",`${position+1}. ${info.title}`+disabledGameHint(check, games, info)));choices.appendChild(row);}
   append(article,choices,element(doc,"small","Retro Combat: genau zwei Spieler. Cannon Clash: gleich große Teams, Teammitglieder teilen ihre Plätze. Vault Cracker: Battle; nur bestätigte Sieger erhalten den oberen Platz, übrige werden gleich eingestuft, wenn keine vollständige Rangliste vorliegt."));
   const actions=element(doc,"div","","xc-at-actions");append(actions,button(doc,"Arcade-Abend starten",()=>{const chosen=ARCADE_TOURNAMENT_GAMES.filter(g=>selected.has(g.key)&&games.has(g.key)).map(g=>g.key);if(chosen.length<2){notice="Bitte mindestens zwei passende Spiele auswählen.";}else if(mode==="board"&&!roster.some(p=>p.kind==="human")){notice="Echtes Board benötigt mindestens einen Menschen. Für eine reine Bot-Runde Simulation wählen.";}else {try{state=createArcadeTournament({players:roster,games:chosen,mode});notice="";}catch{notice="Spieler und Spielauswahl prüfen. Zwei bis acht gültige Teilnehmer und zwei bis vier passende Spiele sind nötig.";}}render();},true),button(doc,"Schließen",closePanel));article.appendChild(actions);
 }
 function scoreView(article){
   const done=state.status==="finished",next=state.games[state.results.length],info=ARCADE_TOURNAMENT_GAMES.find(row=>row.key===next);
   append(article,element(doc,"h1",done?"ARCADE-ABEND · ENDERGEBNIS":"ARCADE-ABEND · ZWISCHENSTAND"),element(doc,"p",`${state.results.length} von ${state.games.length} Spielen abgeschlossen · ${state.mode==="board"?"Echtes Board":"Simulation"}`));
   const standings=element(doc,"div","","xc-at-standings");for(const row of arcadeTournamentStandings(state)){const line=element(doc,"div","","xc-at-row");append(line,element(doc,"span",`${row.place}. ${playerLabel(state.players,row.id)}${row.kind==="bot"?" · BOT":""}`),element(doc,"strong",`${fmt(row.units)} ${row.units===2?"Rangpunkt":"Rangpunkte"}`));standings.appendChild(line);}article.appendChild(standings);
   for(const result of state.results){const title=ARCADE_TOURNAMENT_GAMES.find(row=>row.key===result.key)?.title??result.key;article.appendChild(element(doc,"small",`${title}: ${result.ranking.map(group=>group.map(id=>playerLabel(state.players,id)).join(" / ")).join(" > ")}`));}
   if(!done){article.appendChild(element(doc,"p",`Als Nächstes: ${info?.title??next}. Nach dem Spiel zurück zur Rangliste. Bei Abbruch ohne bestätigtes Ergebnis bleibt das Spiel offen.`));}
   const actions=element(doc,"div","","xc-at-actions");if(!done){const start=button(doc,`Weiter: ${info?.title??next}`,startStage,true);start.disabled=!games.has(next);actions.appendChild(start);}append(actions,button(doc,done?"Neuer Arcade-Abend":"Turnier beenden",()=>{if(!done){notice="Turnier wirklich ohne weitere Wertung beenden?";const confirm=button(doc,"Ja, Turnier beenden",()=>{state=null;notice="";render();},true);actions.appendChild(confirm);return;}state=null;notice="";render();}),button(doc,"Schließen",closePanel));article.appendChild(actions);
 }
 function render(){clear(panel);const article=element(doc,"article");panel.appendChild(article);if(state)scoreView(article);else {setupView(article);}if(notice){const status=element(doc,"p",notice);status.setAttribute("role","status");article.insertBefore(status,article.querySelector?.(".xc-at-actions")??null);}}
 function startStage(){
   if(!state||active||isNativeRouteBlocked(win?.location))return;
   const candidate=startArcadeTournamentStage(state),descriptor=games.get(candidate.active?.key);if(!descriptor)return;
   state=candidate;const attempt=candidate.active.attempt,key=candidate.active.key;
   const token={attempt,key,descriptor,returnButton:null};active=token;closePanel();
   const session={mode:state.mode,players:state.players.map((player,index)=>({...player,name:state.players.filter(p=>p.name===player.name).length>1?`#${index+1} ${player.name}`.slice(0,64):player.name})),stage:state.results.length+1,total:state.games.length,
     complete(ranking){if(active!==token||state.status!=="playing"){return false;}try{state=finishArcadeTournamentStage(state,{key,attempt,ranking});}catch{notice="Ungültiges Spielergebnis: keine Rangpunkte vergeben. Spiel erneut durchführen.";return false;}if(state.active){return false;}const back=button(doc,"Zum Turnierstand",()=>descriptor.close(),true);back.className="xc-at-return";descriptor.root.appendChild(back);token.returnButton=back;return true;},
     closed(){if(active!==token){return;}token.returnButton?.remove?.();active=null;if(state.status==="playing"){state=cancelArcadeTournamentStage(state,attempt);}openPanel();}
   };
   try{if(descriptor.open(session)!==true){session.closed();notice="Spiel konnte nicht geöffnet werden. Bitte erneut versuchen.";render();}}catch{descriptor.close();session.closed();notice="Spiel konnte nicht geöffnet werden. Keine Rangpunkte vergeben.";render();}
 }
 const Observer=win?.MutationObserver??globalThis.MutationObserver,observer=typeof Observer==="function"?new Observer(update):null;observer?.observe(doc.body,{childList:true,subtree:true});
 const stopRoute=observeNativeGameRoute({windowRef:win,onChange({blocked}){if(blocked){closePanel();active?.descriptor.close();}update();}});
 return {register(descriptor){games.set(descriptor.key,descriptor);selectDefaults();update();if(!panel.hidden){render();}return ()=>{if(active?.descriptor===descriptor){descriptor.close();}games.delete(descriptor.key);selectDefaults();update();if(!panel.hidden){render();}if(!games.size){observer?.disconnect();stopRoute();closePanel();tile.remove?.();panel.remove?.();sheet.remove?.();registries.delete(doc);}};}};
}
export function registerArcadeTournamentGame(documentRef,windowRef,descriptor){
 if(!documentRef?.body||!descriptor?.root||!ARCADE_TOURNAMENT_GAMES.some(info=>info.key===descriptor.key)||typeof descriptor.open!=="function"||typeof descriptor.close!=="function")throw new TypeError("Invalid arcade tournament adapter");
 let registry=registries.get(documentRef);if(!registry){registry=createRegistry(documentRef,windowRef);registries.set(documentRef,registry);}return registry.register(descriptor);
}
