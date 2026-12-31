import { SEGMENT_ORDER } from "../../shared/dartboard-geometry.js";
import { MINI_GOLF_STYLES } from "./style.js";
import { createGolfScene, recommendationLabel } from "./scene.js";

const PALETTE = ["#9bf171","#f9cb5b","#62cdff","#fa8db4","#dab7ff","#ff8c56","#65eed1","#d7dded"];
const ZONES = [
  ["inner-single","S innen",1],
  ["triple","Triple",2],
  ["outer-single","S außen",3],
  ["double","Double",4]
];
const STATUS = {
  ready:"DEIN WURF", playing:"DEIN WURF", "active-visit":"DEIN WURF", "waiting-board-empty":"BOARD LEEREN", "waiting-takeout":"DEINE PFEILE ENTNEHMEN", "series-over":"TURNIER BEENDET", animating:"BALL IN BEWEGUNG",
  moving:"BALL IN BEWEGUNG", takeout:"DEINE PFEILE ENTNEHMEN",
  awaitingTakeout:"DEINE PFEILE ENTNEHMEN", "awaiting-takeout":"DEINE PFEILE ENTNEHMEN",
  disconnected:"VERBINDUNG UNTERBROCHEN", paused:"PAUSE",
  holeComplete:"LOCH GESCHAFFT", "hole-complete":"LOCH GESCHAFFT",
  finished:"TURNIER BEENDET", complete:"TURNIER BEENDET"
};
const esc = value => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const num = (n, fallback=0) => Number.isFinite(Number(n)) ? Number(n) : fallback;
const color = (p,i) => /^#[0-9a-f]{3,8}$/i.test(p?.color ?? "") ? p.color : PALETTE[i%PALETTE.length];
const scoreFor = (state,p,i) => (Array.isArray(state?.scores)?state.scores[i]:state?.scores?.[p?.id]??state?.scores?.[i])??{};
const bedKey = bed => {
  const b = String(bed??"").toLowerCase().replaceAll("_","-").replaceAll(" ","-");
  return ({inner:"inner-single",outer:"outer-single",is:"inner-single",si:"inner-single",innersingle:"inner-single",singleinner:"inner-single","single-inner":"inner-single",
    os:"outer-single",so:"outer-single",outersingle:"outer-single",singleouter:"outer-single","single-outer":"outer-single",single:"single",s:"single",t:"triple",d:"double",
    sb:"single-bull",db:"double-bull",outerbull:"single-bull",innerbull:"double-bull"})[b] ?? b;
};
const ringLabel = key => ({single:"Single","single-bull":"Outer Bull","double-bull":"Bullseye"})[key] ?? ZONES.find(x=>x[0]===key)?.[1] ?? "";
export function targetDisplay(shot){const b=bedKey(shot?.bed),n=Number(shot?.number);if(b==="miss"){return {text:"MISS",ring:"Ball bleibt liegen"};}if(b==="single-bull"&&n===25){return{text:"SB",ring:"Äußerer Bull · kurz"};}if(b==="double-bull"&&n===25){return{text:"DB",ring:"Bullseye · sehr kurz"};}if(!Number.isInteger(n)||n<1||n>20){return null;}const prefix={"inner-single":"S","outer-single":"S",single:"S",double:"D",triple:"T"}[b];return prefix?{text:prefix+n,ring:ringLabel(b)}:null;}
function aimMarkup({actual,target,active,ring,bed,course,power,unavailable}){
    const powerRows=ring.map(z=>`<i data-ring="${z[0]}" data-on="${bed===z[0]}"></i>`).join(""),ringRows=ring.map(z=>`<span class="mg-ring-row" data-selected="${bed===z[0]}">${esc(z[1])} · ${["","kurz","mittel","kräftig","maximal"][z[2]]}</span>`).join("");
    const obstacleKey=course?.bumpers?.length||course?.spinners?.length||course?.slingshots?.length?`<div class="mg-bull-key">● Bumper · ↻ Spinner · → Slingshot</div>`:"",tunnelKey=course?.tunnels?.length?`<div class="mg-bull-key">Tunnel: EIN → AUS</div>`:"";
    let targetLabel="KEIN ZIEL";if(actual){targetLabel=bed==="miss"?"DANEBEN · +1 SCHLAG":"TREFFER";}else if(target){targetLabel=active?.kind==="bot"?"BOT-TIPP":"EMPFOHLENER DART";}
    return (`<div class="mg-target-card"><span class="mg-label">${targetLabel}</span><strong class="mg-target-number${bed.includes("bull")||bed==="miss"?" mg-target-bull":""}">${esc(target?.text??"–")}</strong><span class="mg-target-zone">${esc(target?.ring??unavailable)}</span></div><div class="mg-bull-key mg-always-key">Zahl = Richtung · Ring = Kraft<br>SB: äußerer Bull · kurz<br>DB: Bullseye · sehr kurz<br>Direkt zum Loch, ohne Magnet</div><div class="mg-coach-details"><span class="mg-bull-key">Mitte → Rand</span><div class="mg-power" aria-label="Ringzonen von innen nach außen · Kraft ${power}">${powerRows}</div><div class="mg-ring-key">${ringRows}</div>${obstacleKey}${tunnelKey}</div>`);
}
function nextAfterClear(state){const count=state.players.length;for(let i=1;i<=count;i++){const n=(state.activePlayerIndex+i)%count;if(!state.scores[n].done){return "Danach Spieler "+(n+1);}}return state.holeIndex+1<state.courses.length?"Danach nächste Bahn":"Danach Ergebnis";}
function unavailableLabel(rawStatus,displayStatus,final){
 if(rawStatus==="waiting-takeout"||displayStatus.includes("ENTNEHMEN")){return "Pfeile entnehmen";}
 if(rawStatus==="paused"||displayStatus.includes("PAUSE")){return "Partie pausiert";}
 if(displayStatus.includes("BOARD")||displayStatus.includes("VERBINDUNG")){return "Board prüfen";}
 return final?"Turnier beendet":"Frei wählen";
}
function playerMarkup(state,p,i,idx){const s=scoreFor(state,p,i);let sub="Gesamt "+num(s.total);
 if(s.holed){sub="Eingelocht";}else if(s.done){sub="Limit erreicht";}else if(p.kind==="bot"){sub="Bot "+esc(p.botLevel??"")+" · Σ "+num(s.total);}
 return `<div class="mg-player" data-active="${i===idx}" data-done="${Boolean(s.done||s.holed)}"><i class="mg-player-mark" style="background:${color(p,i)}"></i><div><div class="mg-player-name" title="${esc(p.name??"Spieler "+(i+1))}">${i===idx?"▶ ":""}${i+1}. ${esc(p.name??"Spieler "+(i+1))}</div><div class="mg-player-sub">${sub}</div></div><b class="mg-player-number">${num(s.strokes)}</b></div>`;}
export function createMiniGolfView({container,documentRef=container?.ownerDocument,windowRef:_windowRef=documentRef?.defaultView,getResourceText}={}){
  if(!container||!documentRef){throw new TypeError("Mini Golf view requires a container");}
  const style=documentRef.createElement("style");style.textContent=MINI_GOLF_STYLES;
  const root=documentRef.createElement("section");root.className="mg-game";root.setAttribute("aria-label","Mini Golf");
  container.append(style,root);
  const regions={};
  for(const [cls,tag] of [["head","header"],["players","aside"],["course","main"],["aim","aside"],["status","footer"]]){
    const el=documentRef.createElement(tag);el.className=`mg-${cls}${cls==="players"||cls==="aim"?" mg-panel":""}`;root.append(el);regions[cls]=el;
  }
  regions.status.setAttribute("aria-live","polite");regions.aim.setAttribute("aria-live","polite");regions.aim.setAttribute("aria-atomic","true");
  const cache={};
  const set=(key,markup)=>{if(cache[key]!==markup){regions[key].innerHTML=markup;cache[key]=markup;}};
  let scene,sceneMarker,sceneMarkup;
  function paintCourse(course,state,rec,position,results,swing,cameraRecommendation){
    if(!course){regions.course.innerHTML="<span>Bahn wird geladen.</span>"+results;return;}
    const idx=state.activePlayerIndex??0,player=state.players?.[idx],score=scoreFor(state,player,idx),p=position??score.position??course.start;
    const active=Boolean(player&&(!score.holed||position)),shot=swing?.shot,phase=swing?.phase??"aim";
    const direction=swing?.direction??{x:course.hole.x-p.x,y:course.hole.y-p.y};
    const angle=Math.atan2(direction.y,direction.x)*180/Math.PI;
    const visual=active?'<span class="mg-scene-data" data-mg-active-ball data-x="'+num(p.x)+'" data-y="'+num(p.y)+'"></span><span class="mg-scene-data" data-mg-golfer data-player="'+esc(player.id??idx)+'" data-color="'+color(player,idx)+'" data-phase="'+esc(phase)+'" data-direction="'+angle+'"></span>':'';
    const effects=swing&&shot?.bed!=="miss"?'<span class="mg-scene-data" data-mg-impact="'+num(swing.impact)+'" data-power="'+num(swing.power)+'"></span>':'';
    const guide=rec?.path?.length>1?recommendationLabel(rec):"";const compass=[0,5,10,15].map(i=>SEGMENT_ORDER[i]);const semantic='<span class="mg-sr-only">Richtungskompass, '+compass[0]+' oben, '+compass[1]+' rechts, '+compass[2]+' unten, '+compass[3]+' links</span>'+(guide?'<span class="mg-sr-only" data-mg-field-guide="'+esc(guide)+'">Ziel auf der Linie: '+esc(guide)+'</span>':"")+visual+effects+results;
    if(typeof documentRef.createElement("canvas").getContext!=="function"){regions.course.innerHTML=semantic;return;}
    if(!scene){scene=createGolfScene(documentRef,getResourceText,status=>{root.setAttribute("data-art",status);root.setAttribute("aria-label",({fallback:"Mini Golf, Offline-Grafik",loading:"Mini Golf, Grafik wird geprüft"})[status]??"Mini Golf");});regions.course.replaceChildren(scene.canvas);sceneMarker=documentRef.createElement("div");sceneMarker.className="mg-scene-marker";regions.course.append(sceneMarker);}
    scene.draw(course,state,rec,position,swing,cameraRecommendation);
    if(sceneMarkup!==semantic){sceneMarker.innerHTML=semantic;sceneMarkup=semantic;}
  }
  function render(state={}, {course=state.courses?.[state.holeIndex??0],recommendation,animationPosition,status,mode,swing,actualShot,cameraRecommendation}={}){
    const players=state.players??[],idx=state.activePlayerIndex??0,active=players[idx],score=scoreFor(state,active,idx);
    recommendation=recommendation?.shot?{...recommendation,...recommendation.shot}:recommendation;
    const actual=swing?.shot??actualShot?.shot??actualShot, guide=actual??recommendation;
    const bed=bedKey(guide?.bed),target=targetDisplay(guide),targetKind=target?"recommendation":"waiting",kind=actual?"actual":targetKind;
    root.setAttribute("data-level",state.difficulty??"easy");regions.aim.setAttribute("data-target-kind",kind);regions.aim.setAttribute("data-target-segment",target?.text??"");
    regions.aim.setAttribute("data-bed",bed);
    const ring=state.compatibility?ZONES.filter(z=>z[0]!=="inner-single"&&z[0]!=="outer-single").concat([["single","Single",1]]).sort((a,b)=>a[2]-b[2]):ZONES;
    const power=ring.find(z=>z[0]===bed)?.[2]??(bed.includes("bull")?1:0);
    const rawStatus=status??state.status??"ready";
    const displayStatus=typeof rawStatus==="string"?(STATUS[rawStatus]??rawStatus):rawStatus?.label??"DEIN WURF";
    const darts=Array.isArray(state.visit?.darts)?state.visit.darts.length:num(state.visit?.darts);
    set("head",`<span class="mg-title">MINI GOLF</span><strong class="mg-course-name">${esc(course?.name??"")}</strong><span class="mg-tag">LOCH ${(state.holeIndex??0)+1}/${state.courses?.length??1} · PAR ${esc(course?.par??"—")}${mode?" · "+esc(mode):""}</span>`);
    const playerRows=players.map((p,i)=>playerMarkup(state,p,i,idx)).join("");
    set("players",`<span class="mg-label">Spieler · Schläge</span>${playerRows}`);
    const final=["finished","complete","series-over"].includes(rawStatus)||state.status==="series-over";
    const standings=state.standings?.length?state.standings:players.map((p,i)=>({name:p.name,total:num(scoreFor(state,p,i).total),holesHoled:num(scoreFor(state,p,i).holesHoled)})).sort((a,b)=>a.total-b.total||b.holesHoled-a.holesHoled);
    const resultRows=final?standings.map(row=>`<div><span>${row.place??standings.findIndex(x=>x.total===row.total&&x.holesHoled===row.holesHoled)+1}. ${esc(row.name)}</span><b>${num(row.total)} Schläge · ${num(row.holesHoled)} eingelocht</b></div>`).join(""):"";
    const results=final?`<div class="mg-results"><strong>TURNIERERGEBNIS</strong>${resultRows}</div>`:"";
    paintCourse(course,state,recommendation,animationPosition,results,swing,cameraRecommendation);
    const unavailable=unavailableLabel(rawStatus,displayStatus,final);
    set("aim",aimMarkup({actual,target,active,ring,bed,course,power,unavailable}));
    const clearHint=!swing&&state.status==="waiting-takeout"&&state.players?.length?`<small>${esc(nextAfterClear(state))}</small>`:"";
    set("status",`<span class="mg-turn" title="${esc(active?.name??"")}"><span class="mg-turn-name">${idx+1}. ${esc(active?.name??"")}</span><b class="mg-strokes">BAHN ${num(score.strokes)}/9 SCHLÄGE</b></span><strong class="mg-status-message">${esc(displayStatus)}${clearHint}</strong><span class="mg-darts">PFEILE ${Math.min(3,darts)}/3</span>`);
  }
  function dispose(){scene?.dispose();root.remove();style.remove();}
  return {render,dispose};
}
