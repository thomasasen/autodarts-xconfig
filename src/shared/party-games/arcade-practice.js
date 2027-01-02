import { boardEndpoint, createBoardAdapter } from "./board-adapter.js";

const profiles={
 "cannon-clash":{title:"Cannon Clash",target:"S20 / T20 / D20",intro:"Hohe Punktzahlen verursachen mehr Schaden. Triple multipliziert den Zahlenwert; ein Fehlwurf kostet einen Dart, verursacht aber keinen Schaden. Taktik-Ziele gelten erst im Match."},
 "vault-cracker":{title:"Vault Cracker",target:"Übungscode 60 (z. B. S20 + S20 + S20)",intro:"Erreiche einen Code exakt. Zu viel beendet im Match die Aufnahme; genau getroffen öffnet das Schloss und Restdarts gelten für den nächsten Code. Die Übung bleibt bei drei Würfen."},
 "retro-combat":{title:"Retro Combat",target:"ANGRIFF 20 · 10 · 5 / HEILUNG 16 · 8 · 2",intro:"Triff eine Angriffs- oder Heilungszahl. Double und Triple verstärken Treffer; andere Zahlen werden blockiert. Alle drei verschiedenen Ziele einer Gruppe lösen einen Bonus aus. Im Match wechseln die Zahlen."},
 "mini-golf":{title:"Mini Golf",target:"S20 innen → D6 → T5",intro:"Die Zahl gibt die Richtung vor, der Ring die Kraft: Single innen kurz, Triple mittel, Single außen kräftig, Double stark. Outer Bull (SB, 25) und Bullseye (DB, 50) putten direkt kurz zum Loch; MISS zählt ohne Ballbewegung. Diese Übung erklärt Würfe, sie simuliert keine Bahn."},
};

export function parsePracticeDart(segment){
 const s=String(segment??"").toUpperCase();
 if(s==="MISS")return {segment:s,score:0,number:0,bed:"miss"};
 if(s==="SB"||s==="S25")return {segment:"SB",score:25,number:25,bed:"sb"};
 if(s==="DB"||s==="D25")return {segment:"DB",score:50,number:25,bed:"db"};
 const m=/^(SI|SO|S|D|T)([1-9]|1\d|20)$/.exec(s);if(!m)return null;
 return {segment:s,score:Number(m[2])*({D:2,T:3}[m[1]]??1),number:Number(m[2]),bed:({S:"single",SI:"inner",SO:"outer",D:"double",T:"triple"})[m[1]]};
}

function fromEntry(entry){
 const parsed=parsePracticeDart(entry.segment);if(!parsed)return null;
 if(parsed.bed==="single"&&["inner","outer"].includes(entry.bed))return parsePracticeDart((entry.bed==="inner"?"SI":"SO")+parsed.number);
 return parsed;
}

export function practiceFeedback(game,darts){
 if(!profiles[game])throw new TypeError("Unknown practice game");
 let vaultTotal=0,vaultBusted=false,vaultOpened=false;const combo={attack:new Set(),heal:new Set()};
 return darts.map(d=>{
  if(game==="vault-cracker"){
   if(vaultBusted)return "Im Match wäre die Aufnahme wegen Überwerfens beendet. Übungswurf erfasst.";
   if(vaultOpened)return "Im Match jetzt nächster Code; Übungswurf erfasst.";
   vaultTotal+=d.score;if(vaultTotal>60){vaultBusted=true;return "ZU VIEL – Aufnahme im Match beendet.";}
   if(vaultTotal===60){vaultOpened=true;return "CODE OFFEN – Restdarts im Match zum nächsten Code.";}
   return  "Noch "+(60-vaultTotal)+" Punkte zum Übungscode.";
  }
  if(game==="cannon-clash"){
   if(d.score===0)return "Kein Schaden.";
   let message="Treffer · "+d.score+" Grundpunkte";
   if(d.score>=50)message+=" · starker Treffer";
   return message+".";
  }
  if(game==="mini-golf"){
   const label={miss:"Ball bleibt liegen.",sb:"Outer Bull · kurzer Putt zum Loch.",db:"Bullseye · sehr kurzer Putt zum Loch.",inner:"Single innen · kurzes Rollen.",outer:"Single außen · kräftiges Rollen.",single:"Single · genaue Kraft laut gewähltem Board-Modell.",triple:"Triple · mittlere Kraft.",double:"Double · stärkster Schlag."};
   return label[d.bed];
  }
  let kind=null;
  if([20,10,5].includes(d.number))kind="attack";
  else if([16,8,2].includes(d.number))kind="heal";
  if(!kind)return "BLOCKIERT · keine der Übungszielzahlen.";
  const prior=combo[kind].size;combo[kind].add(d.number);
  const action=(kind==="attack"?"ANGRIFF":"HEILUNG")+" · ";
  let strength="Single";
  if(d.bed==="double")strength="Double";
  else if(d.bed==="triple")strength="Triple";
  return action+strength+(prior===2&&combo[kind].size===3?" · BONUS!":"")+".";
 });
}

const STYLE=".xc-practice-dialog{box-sizing:border-box;width:min(94vw,1160px);max-width:94vw;max-height:92dvh;overflow:auto;background:#102331;color:#fff;border:2px solid #53d9e8;border-radius:16px;padding:clamp(12px,2vw,30px);font:clamp(17px,2vw,26px)/1.35 system-ui}.xc-practice-dialog::backdrop{background:#000d}.xc-practice-dialog h2{margin:0;color:#7ce6ff;font-size:clamp(24px,4vw,48px)}.xc-practice-dialog p{margin:8px 0}.xc-practice-dialog button,.xc-practice-dialog select{font:700 clamp(16px,1.4vw,22px) system-ui;min-height:44px;background:#1f4257;color:#fff;border:1px solid #e6de80;border-radius:7px;padding:7px 12px}.xc-practice-dialog button:disabled{opacity:.45}.xc-practice-dialog [hidden]{display:none!important}.xc-practice-dialog :focus-visible{outline:3px solid #7ce6ff}.xc-practice-dialog [data-practice=status]{min-height:2em;padding:12px;background:#273c26;color:#fff3a8;font-size:clamp(22px,3vw,36px);font-weight:900}.xc-practice-dialog [data-practice=target]{font-size:clamp(20px,3vw,36px);font-weight:850;color:#ffdd6c}.xc-practice-dialog ol{padding-left:1.75em;min-height:5em}.xc-practice-dialog li{margin:6px 0}.xc-practice-dialog label{display:inline-flex;gap:8px;align-items:center;margin:4px}.xc-practice-dialog .xc-practice-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.xc-practice-dialog [data-practice=effect]{color:#fff3ab}.xc-practice-dialog [data-practice=heading],.xc-practice-dialog [data-practice=heading] :is(strong,b){display:inline!important;color:#fff!important;opacity:1!important;visibility:visible!important}.xc-practice-dialog [data-practice=count]{color:#ffefb0!important}@media(max-height:700px){.xc-practice-dialog{font-size:17px;line-height:1.25;padding:12px 16px}.xc-practice-dialog h2{font-size:30px}.xc-practice-dialog p{margin:5px 0}.xc-practice-dialog [data-practice=status]{min-height:0;font-size:26px;padding:8px}.xc-practice-dialog [data-practice=target]{font-size:24px}.xc-practice-dialog ol{margin:6px 0;min-height:0}.xc-practice-dialog li{margin:3px 0}.xc-practice-dialog .xc-practice-actions{gap:6px}.xc-practice-dialog label{margin:2px;gap:4px}.xc-practice-dialog button,.xc-practice-dialog select{font-size:15px;min-height:44px;padding:5px 9px}.xc-practice-dialog [data-practice=effect]{font-size:15px}}";
// One document-wide barrier survives an interrupted physical practice even if the lobby is disposed.
const boardClearRequired=new WeakMap();
const noop={close(){},beforeMatch(){return true;},dispose(){}};
function dartLabel(d){
 if(d.bed==="inner")return "S"+d.number+" innen";
 if(d.bed==="outer")return "S"+d.number+" außen";
 return d.segment;
}
function practiceOptionLabel(seg){
 if(seg==="SB")return "SB · Outer Bull (25)";
 if(seg==="DB")return "DB · Bullseye (50)";
 if(seg==="SI20")return "S20 innen";
 if(seg.startsWith("SI"))return "S"+seg.slice(2)+" innen";
 if(seg.startsWith("SO"))return "S"+seg.slice(2)+" außen";
 return seg;
}
function practiceStatusLabel(phase,ready,waiting,darts){
 if(phase==="idle")return "Wähle die Übungsart.";
 if(phase==="connecting")return "BOARD LEER MACHEN · Warte auf Erkennung";
 if(ready)return "DART "+(darts.length+1)+" / 3 · Werfen";
 if(waiting)return "3 / 3 · PFEILE ENTNEHMEN";
 if(phase==="complete")return "ÜBUNG FERTIG · Keine Punkte übernommen";
 if(phase==="released")return "BOARD LEER · Start wieder möglich";
 if(phase==="recovery")return "BOARD-FREIGABE FEHLT · Nicht werfen";
 return "ÜBUNG GESTOPPT · Bitte Board prüfen";
}

export function installArcadePractice({root,host,game,getBoardIp,gmRequest,canUseBoard=()=>true,normalizeDart,canOpen=()=>true}={}){
 const doc=root?.ownerDocument,profile=profiles[game];
 if(!doc||!host||!profile)return noop;
 const dialog=doc.createElement("dialog");if(typeof dialog.showModal!=="function")return noop;
 const open=doc.createElement("button");open.type="button";open.textContent="Probeturnus · 3 Darts";open.dataset.arcadePractice=game;
 host.append(open);dialog.className="xc-practice-dialog";dialog.setAttribute("aria-label",profile.title+" Probeturnus");
 dialog.innerHTML='<style>'+STYLE+'</style><h2>'+profile.title+' · Probeturnus</h2><p><span data-practice="heading">PROBE · <strong>ZÄHLT NICHT</strong> · kein Einfluss auf die Partie · <b data-practice="count">0 / 3</b></span></p><p>'+profile.intro+'</p><p data-practice="target">'+profile.target+'</p><p data-practice="status" role="status" aria-live="polite"></p><ol data-practice="darts" aria-label="Übungswürfe"></ol><div data-practice="setup" class="xc-practice-actions"><button type="button" data-practice="simulation">Simulation üben</button><button type="button" data-practice="physical">Am echten Board üben</button></div><div data-practice="inputs" class="xc-practice-actions" hidden><label>Übungsdart<select data-practice="throw"></select></label><button type="button" data-practice="submit">Dart werfen</button></div><div data-practice="corrections" class="xc-practice-actions" hidden><label>Dart korrigieren<select data-practice="index" aria-label="Dartnummer"></select></label><label>Neuer Treffer<select data-practice="replacement"></select></label><button type="button" data-practice="correct">Korrektur übernehmen</button></div><div class="xc-practice-actions"><button type="button" data-practice="takeout" hidden>Pfeile entnommen</button><button type="button" data-practice="again" hidden>Nochmal üben</button><button type="button" data-practice="close">Zur Lobby (ohne Wertung)</button></div><p data-practice="effect" role="status"></p>';
 root.append(dialog);
 const $=key=>dialog.querySelector('[data-practice="'+key+'"]');
 const options=["MISS","SB","DB",...Array.from({length:20},(_,i)=>i+1).flatMap(n=>(game==="mini-golf"?["SI","SO","T","D"]:["S","D","T"]).map(r=>r+n))];
 for(const key of ["throw","replacement"])for(const seg of options){const opt=doc.createElement("option");opt.value=seg;opt.textContent=practiceOptionLabel(seg);$(key).append(opt);}
 $("throw").value=game==="mini-golf"?"SI20":"S20";$("replacement").value=$("throw").value;
 let mode=null,phase="idle",darts=[],physical=[],adapter=null,pending=null,note="",disposed=false;
 function stop(){adapter?.stop();adapter=null;pending=null;}
 function reset(){stop();mode=null;phase=boardClearRequired.has(doc)?"recovery":"idle";darts=[];physical=[];note=phase==="recovery"?"Vor einer neuen Partie muss das Board der unterbrochenen Probe leer bestätigt werden.":"";render();}
 function render(){
  const ready=phase==="throw",waiting=phase==="takeout",terminal=["complete","released","fault","recovery"].includes(phase);
  dialog.dataset.practicePhase=phase;dialog.dataset.practiceMode=mode??"";$("count").textContent=darts.length+" / 3";
  $("status").textContent=practiceStatusLabel(phase,ready,waiting,darts);
  $("effect").textContent=note;
  $("setup").hidden=phase!=="idle";$("physical").disabled=!canUseBoard()||typeof gmRequest!=="function";
  $("inputs").hidden = mode !== "simulation" || !ready;
  $("corrections").hidden = darts.length === 0 || (!ready && !waiting);
  $("correct").disabled=Boolean(pending);
  $("takeout").hidden = mode !== "simulation" || !waiting;$("again").hidden=!terminal;$("again").textContent=boardClearRequired.has(doc)?"Leeres Board prüfen":"Nochmal üben";$("again").disabled=boardClearRequired.has(doc)&&!canUseBoard();
  const list=$("darts");list.replaceChildren();const results=practiceFeedback(game,darts);
  for(let i=0;i<3;i++){const li=doc.createElement("li");li.textContent=darts[i]?dartLabel(darts[i])+" · "+results[i]:"Noch kein Dart";list.append(li);}
  const index=$("index"),previous=index.value;index.replaceChildren();
  darts.forEach((_,i)=>{const o=doc.createElement("option");o.value=String(i);o.textContent=String(i+1);index.append(o);});index.value=darts[Number(previous)]?previous:String(Math.max(0,darts.length-1));
 }
 function accept(d){if(phase!=="throw"||!d||darts.length>=3){return false;}darts.push(d);phase=darts.length===3?"takeout":"throw";note=practiceFeedback(game,darts).at(-1);render();return true;}
 function fail(message){stop();phase="fault";note=message+" · Keine Match-Punkte.";render();}
 function clear(){if(mode==="physical"){boardClearRequired.delete(doc);}if(darts.length!==3){fail("Pfeile zu früh entnommen. Für drei Darts bitte Übung neu starten.");return;}stop();phase="complete";note="Die Partie beginnt erst nach Rückkehr in die Lobby und einem neuen Start.";render();}
 function beginPhysical(){
  if(phase!=="idle"||!canUseBoard())return;
  const input=getBoardIp?.();if(!boardEndpoint(input)){note="Bitte zuerst in der Lobby eine gültige private Board-IP eintragen.";render();return;}
  boardClearRequired.set(doc,{input});mode="physical";phase="connecting";note="Nur bestehende Board-Erkennung wird gelesen.";render();
  adapter=createBoardAdapter({input,gmRequest,normalizeDart,onReady(){if(!canUseBoard()){fail("Native Partie/Lobby geöffnet; Übung beendet.");return;}phase="throw";note="Board leer. Wirf den ersten Übungsdart.";render();},
   onSnapshot(snapshot,meta){
    if(!canUseBoard()){fail("Native Partie/Lobby geöffnet; Übung beendet.");return false;}
    if(pending&&meta.requestSequence>pending.sequence){
     const request=pending;pending=null;
     if(snapshot.phase!=="ready"||snapshot.darts.length!==physical.length||snapshot.darts.some((d,i)=>d.key!==physical[i]?.key)){fail("Korrektur nicht eindeutig: Board hat sich verändert.");return false;}
     darts[request.index]=request.dart;note="Korrektur bestätigt · "+practiceFeedback(game,darts)[request.index];render();
    }
    return true;
   },
   onDart(_score,entry){physical.push(entry);const dart=fromEntry(entry);if(!accept(dart)){fail("Unerwarteter Dart erkannt.");return false;}return true;},
   onCorrection(before,after){
    const changed=before.map((d,i)=>d.key!==after[i]?.key?i:-1).filter(i=>i>=0);
    if(changed.length!==1)return false;
    const i=changed[0],oldKey=JSON.parse(before[i].key),newKey=JSON.parse(after[i].key);
    if(oldKey[1]===null||oldKey[2]===null||oldKey[1]!==newKey[1]||oldKey[2]!==newKey[2])return false;
    const dart=fromEntry(after[i]);if(!dart){return false;}physical=[...after];darts[i]=dart;note="Board-Korrektur erkannt · "+practiceFeedback(game,darts)[i];render();return true;
   },
   onTakeout:clear,onFault:fail,
  });adapter.start();
 }
 function verifyClear(){
  const blocked=boardClearRequired.get(doc);if(!blocked){reset();return;}
  if(!canUseBoard()||typeof gmRequest!=="function"){note="Bitte zur lokalen Lobby zurückkehren, damit die Entnahme geprüft werden kann.";render();return;}
  stop();mode="physical";phase="connecting";note="Leeres Board zur Freigabe bestätigen. Nicht werfen.";render();
  adapter=createBoardAdapter({input:blocked.input,gmRequest,onReady(){if(!canUseBoard()){fail("Nicht in lokaler Lobby.");return;}boardClearRequired.delete(doc);stop();phase="released";note="Board leer bestätigt. Eine neue Partie kann sicher gestartet werden.";render();},onDart(){fail("Bitte Board vollständig leeren.");return false;},onTakeout(){},onFault:fail});adapter.start();
 }
 function close(){
  if(boardClearRequired.has(doc)){
   if(mode==="physical"&&(phase==="connecting"||(phase==="throw"&&darts.length===0))){stop();phase="recovery";note="Probe abgebrochen. Leeres Board vor Matchstart bestätigen.";render();return false;}
   else{if(phase==="fault"||phase==="recovery"){note="Bitte leeres Board prüfen, bevor eine Partie startet.";render();}else{note="Pfeile entnehmen und auf Board-Bestätigung warten. Bei Verbindungsfehler danach leeres Board prüfen.";render();}return false;}
  }
  if(dialog.open){dialog.close();}stop();reset();return true;
 }
 open.onclick=()=>{if(disposed||dialog.open||!canOpen()){return;}reset();try{dialog.showModal();$("simulation").focus();}catch{stop();}};
 $("simulation").onclick=()=>{mode="simulation";phase="throw";note="Simulation: Treffer auswählen und werfen.";render();};
 $("physical").onclick=beginPhysical;
 $("submit").onclick=()=>accept(parsePracticeDart($("throw").value));
 $("correct").onclick=()=>{
  const i=Number($("index").value),dart=parsePracticeDart($("replacement").value);if(!dart||!darts[i]||pending||!["throw","takeout"].includes(phase))return;
  if(mode==="physical"){pending={index:i,dart,sequence:adapter.getRequestSequence()};note="Warte auf frischen, unveränderten Board-Snapshot.";render();}
  else{darts[i]=dart;note="Korrektur · "+practiceFeedback(game,darts)[i];render();}
 };
 $("takeout").onclick=clear;$("again").onclick=()=>boardClearRequired.has(doc)?verifyClear():reset();$("close").onclick=close;
 dialog.addEventListener("close",()=>{stop();reset();if(open.isConnected&&canOpen())open.focus();});
 dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
 render();
 return {close,beforeMatch(){if(dialog.open){return false;}if(boardClearRequired.has(doc)){open.click();return false;}return true;},dispose(){disposed=true;stop();dialog.remove();open.remove();}};
}
