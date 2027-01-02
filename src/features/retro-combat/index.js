import {installArcadePractice} from "../../shared/party-games/arcade-practice.js";
import { arcadeHighlightEntries, mountArcadeHighlightCard } from "../../shared/party-games/arcade-highlights.js";
import { registerArcadeHelp } from "../../shared/party-games/arcade-help.js";
import { installArcadeKeys } from "../../shared/party-games/arcade-keys.js";
import { createPartyGameCredits } from "../../shared/party-games/audio-credits.js";
import { createBoardActivationLink, setBoardActivationLink } from "../../shared/party-games/board-activation-link.js";
import { registerArcadeTournamentGame,lockArcadeTournamentLobby } from "../../shared/party-games/arcade-tournament.js";
import { rankingByWinners } from "../../domain/arcade-tournament.js";
import { claimPartyGameOverlay, releasePartyGameOverlay } from "../../shared/party-games/overlay-owner.js";
import { createPartyPlayerEditor, partyParticipantOptions, PARTY_PLAYER_EDITOR_STYLE } from "../../shared/party-games/player-editor.js";
import { createRetroCombatState, normalizeRetroCombatSegment, reduceRetroCombat, getRetroCombatPerfectComboProgress, getRetroCombatComboProgress,
  RETRO_COMBAT_FIGHTERS,RETRO_COMBAT_BEST_OF,RETRO_COMBAT_FIGHTER_PRESENTATION,getRetroCombatBalance,getRetroCombatScoringHealth,getRetroCombatPaceBonus } from "../../domain/retro-combat-rules.js";
import { RETRO_COMBAT_TRAITS } from "../../domain/retro-combat-traits.js";
import { createBotTurnCoordinator } from "../../shared/party-games/bot-engine.js";
import { chooseRetroCombatBotTarget } from "../../shared/party-games/retro-combat-bot.js";
import { localPlayer, currentNativeLobbyId, nativeLobbyCandidates } from "../../shared/party-games/player-roster.js";
import { boardEndpoint } from "../../shared/party-games/board-adapter.js";
import { loadBoardPreference, saveBoardPreference } from "../cannon-clash/live/board-adapter.js";
import { installAuthBridge } from "../cannon-clash/live/auth-bridge.js";
import { createCannonClashApiClient } from "../cannon-clash/live/api-client.js";
import { isNativeRouteBlocked, observeNativeGameRoute } from "../vault-cracker/live/native-route-guard.js";
import { createRetroCombatLiveController } from "./live/board-controller.js";
import { createRetroCombatTileReplacer } from "./tile-replacer.js";
import { createRetroCombatAudio } from "./audio.js";
import { createRetroCombatAnimation } from "./animation.js";
import { createRetroFullscreenSession } from "./fullscreen-session.js";
import { retroVictoryFeedback } from "./feedback.js";
import { RETRO_COMBAT_STYLE, RETRO_COMBAT_SHELL_STYLE } from "./style.js";
import { RETRO_ROSTER, RETRO_SPRITES } from "./assets.js";

const DIFFICULTY = { easy: "Leicht", medium: "Mittel", hard: "Schwer" };
const FIGHTER_NAMES = { tidal: "Tidal", quake: "Quake", volt: "Volt", tempest: "Tempest",
  monolith: "Monolith", inferno: "Inferno", thorn: "Thorn", wraith: "Wraith" };
const ARENA_NAMES = { foundry: "Foundry", temple: "Storm Temple" };
const PLAYABLE = new Set(["active-visit", "waiting-finisher", "waiting-takeout"]);

function simulationQuickSegments(targets, finisherTarget) {
  const numbers = finisherTarget == null ? [...new Set([...targets.attack, ...targets.recovery])] : [finisherTarget];
  const segments = numbers.flatMap(number => ["S", "D", "T"].map(ring => ring + number));
  if (finisherTarget == null) segments.push("S25", "D25");
  return [...segments, "MISS"];
}
export function retroCombatPresentation(state, { boardMode = false, boardStatus = null, boardOwner = null, boardNotice = "" } = {}) {
  const player = state.players[state.activePlayerIndex];
  const bot = player?.kind === "bot";
  const active = state.status === "active-visit";
  const finish = state.status === "waiting-finisher";
  const takeout = state.status === "waiting-takeout";
  const ended = state.status === "series-over";
  let prompt = "", detail = "";
  if (boardMode && ["fault", "paused", "stopped"].includes(boardStatus)) {
    prompt = "BOARD PAUSIERT"; detail = boardNotice || "Nicht werfen. Verbindung prüfen.";
  } else if (boardMode && (boardStatus === "starting" || boardOwner === "handoff" || state.status === "waiting-board-empty")) {
    prompt = "WARTE AUF LEERES BOARD"; detail = boardNotice || "Bitte nicht werfen.";
  } else if (ended) {
    prompt = "MATCHSIEGER"; detail = state.players[state.matchWinner]?.name ?? "";
  } else if (state.status === "paused") {
    prompt = "PAUSE"; detail = "Partie pausiert.";
  } else if (finish) {
    const defeated = state.players[1 - state.activePlayerIndex].fighter;
    prompt = RETRO_COMBAT_FIGHTER_PRESENTATION[defeated] === "her" ? "FINISH HER" : "FINISH HIM";
    const left=3-(state.visit?.darts.length??0);
    const suffix=left===1?"":"s";
    detail = bot ? `Bot zielt auf ${state.finisherTarget} (${left} Dart${suffix}).` : `${left} Dart${suffix} übrig: Triff ${state.finisherTarget} (S/D/T) oder ziehe die Pfeile ab.`;
  } else if (takeout) {
    prompt = bot ? "BOT-AUFNAHME BEENDET" : "DARTS ENTNEHMEN";
    detail = bot ? "Bitte nicht werfen." : "Pfeile abziehen. Erst nach leerem Board geht es weiter.";
  }
  let actionTitle = "", actionDetail = "";
  if (prompt && (state.status === "paused" || (boardMode && (["fault", "paused", "stopped", "starting"].includes(boardStatus) || boardOwner === "handoff" || state.status === "waiting-board-empty")))) {
    actionTitle = "NICHT WERFEN"; actionDetail = detail;
  } else if (ended) { actionTitle = "PARTIE BEENDET"; actionDetail = "Neue Partie über Rematch starten."; }
  else if (finish) { actionTitle = bot ? "BOT-FINISHER" : "FINISHER VERFÜGBAR"; actionDetail = detail; }
  else if (takeout) { actionTitle = bot ? "BOT · BITTE WARTEN" : "PFEILE ABZIEHEN"; actionDetail = bot ? "Board freihalten." : "Erst nach bestätigtem Abziehen weitermachen."; }
  else if (active) { actionTitle = bot ? `${player.name} · BOT WIRFT` : `${player.name} · JETZT WERFEN`;const left=3-(state.visit?.darts.length??0);const suffix=left===1?"":"s";actionDetail=bot?"Bitte nicht werfen.":`${left} Dart${suffix} übrig · Angriff oder Heilung wählen.`; }
  const exchange=state.exchange;
  const exchangeLabel=exchange&&!ended?[
    exchange.suddenDeath?"STECHEN · 15 HP":"GEGENRUNDE",
    exchangePhaseLabel(exchange,state),
  ].join(" · "):"";
  if(exchange?.draw&&takeout)actionDetail=bot?"Gleichstand. Warte auf freie Spielfläche.":"Gleichstand! Danach Stechen mit 15 HP.";
  else if(exchange&&state.roundWinner===null&&(active||takeout))actionDetail+=" · HP bis zur Antwort vorläufig.";
  const paceBonus=getRetroCombatPaceBonus(state);
  if(state.paceMode==="accelerated"&&active&&actionTitle!=="NICHT WERFEN"){
    actionDetail+=paceBonus?` · KAMPFDRUCK +${paceBonus} HP je Angriff`:" · Kampfdruck ab Paar 7";
  }
  const targets = state.visit?.targets ?? { attack: [], recovery: [] };
  const outcome = ended ? { winner: state.players[state.matchWinner]?.name ?? "", wins: [...state.wins] } : null;
  return { player, playerIndex: state.activePlayerIndex, bot, prompt, detail, ended, outcome, actionTitle, actionDetail,exchangeLabel,
    canDart: !boardMode && !bot && (active || finish),
    canTakeout: !boardMode && !bot && (takeout || finish || (active && state.visit?.darts.length > 0)),
    targets, quickSegments: boardMode ? [] : simulationQuickSegments(targets, finish ? state.finisherTarget : null), darts: state.visit?.darts ?? [], perfect: getRetroCombatPerfectComboProgress(state), perfectHeal: getRetroCombatComboProgress(state,"recovery"), finisherTarget: state.finisherTarget,
    health: state.health, wins: state.wins, arena: ARENA_NAMES[state.stage] ?? "Arena",
    difficulty: DIFFICULTY[state.difficulty],paceBonus,atFull:getRetroCombatScoringHealth(state)[state.activePlayerIndex]===100,
    recoveryBasis:getRetroCombatScoringHealth(state)[state.activePlayerIndex],pairStart:state.exchange?.startHealth??null,
  };
}

function exchangePhaseLabel(exchange,state){
  if(exchange.draw)return "GLEICHSTAND";
  if(state.roundWinner!==null)return "ENTSCHEIDUNG";
  if(exchange.phase==="opening")return "ERÖFFNUNG";
  return "ANTWORT";
}
export function retroCombatDurationAdvice({ difficulty, bestOf, roundMode, players = [], paceMode = "standard", tournament = false }) {
  const beginnerBot=players.some(player=>player.kind==="bot"&&player.botLevel<=3);
  const hardBeginner=difficulty==="hard"&&beginnerBot;
  const extended=bestOf>=5||difficulty==="hard"&&bestOf>=3;
  const warning=hardBeginner||extended&&(roundMode==="exchange"||beginnerBot||difficulty==="hard");
  if(hardBeginner){
    const series=bestOf>1?"Einzelrunde statt Serie, ":"";
    const pressure=roundMode==="exchange"&&paceMode==="accelerated"?" Auch mit Kampfdruck sind viele Aufnahmen möglich.":"";
    const alternative=tournament?"Leicht; für den nächsten Arcade-Abend höhere Bot-Stufe wählen.":"Leicht oder höhere Bot-Stufe.";
    return {warning:true,text:`Schwer + Bot-Stufe 1–3: Schon eine Einzelrunde kann viele Aufnahmen brauchen. Tipp: ${series}${alternative}${pressure} Kein Zeitlimit.`};
  }
  return {warning,text:warning
    ?"Lange Partie möglich – besonders bei wenigen Treffern. Tipp für Einsteiger: Leicht, Einzelrunde oder Best of 3. Es gibt kein Zeitlimit."
    :"Tipp für Einsteiger: Leicht, Einzelrunde oder Best of 3. Kein Zeitlimit."};
}

function markup() {
  return `<style>${RETRO_COMBAT_STYLE}${PARTY_PLAYER_EDITOR_STYLE}</style>
  <header class="rc-header"><div><small>AUTODARTS XCONFIG · LOKALES SPIEL</small><h1>RETRO <span>COMBAT</span></h1></div>
    <div class="rc-header-controls"><div class="rc-sound" data-rc="sound" aria-label="Audioeinstellungen"></div><button type="button" data-rc="quit" hidden>Zur Lobby</button><button type="button" data-rc="close" hidden>Schließen</button></div></header>
  <main class="rc-lobby" data-rc="lobby">
    <section class="rc-card rc-setup"><div class="rc-setup-body">
      <h2>1 · Spieler wählen</h2>
      <small class="rc-scroll-hint">PPR = Referenzpunkte pro 3 Darts beim Zielen auf T20. Weitere Auswahl und Board-Adresse: nach unten scrollen.</small>
      <div class="rc-lobby-players" data-rc="roster"></div>
      <div class="rc-lobby-actions" data-rc="board-settings" hidden>
        <h3>Dartboard einrichten</h3>
        <label>Private LAN-IPv4-Adresse <input type="text" data-rc="board-ip" autocomplete="off" placeholder="192.168.x.x" aria-describedby="rc-board-help"></label>
        <small id="rc-board-help">Adresse des Board Managers im Heimnetz. localhost/127.0.0.1 wird hier nicht unterstützt.</small>
        <button type="button" data-rc="native-import">Autodarts-Spieler übernehmen</button><div data-rc="native-preview"></div>
      </div>
    </div>
      <div class="rc-start-actions">
        <p data-rc="setup-summary" class="rc-setup-summary" role="status" aria-live="polite"></p>
        <div class="rc-board-summary" data-rc="board-summary" hidden><span id="rc-board-status" data-rc="board-status" role="status" aria-live="polite"></span><button type="button" data-rc="board-edit">Adresse ändern</button></div>
        <button type="button" class="rc-main-button" data-rc="board-start" data-xc-arcade-start="board" aria-describedby="rc-board-status" hidden>Am Dartboard starten</button>
        <button type="button" class="rc-secondary" data-rc="start" data-xc-arcade-start="simulation">Ohne Board ausprobieren</button>
        <p class="rc-notice" role="status" aria-live="polite" data-rc="notice">Echtes Board: reale Darts. Simulation: virtuelle Würfe, kein Board-Zugriff.</p>
      </div>
    </section>
    <section class="rc-card rc-roster-art"><h2>2 · Spiel einstellen</h2>
      <div class="rc-settings rc-basic-settings">
        <label>Schwierigkeit <select data-rc="difficulty"><option value="easy">Leicht</option><option value="medium">Mittel</option><option value="hard">Schwer</option></select></label>
        <label>Runden <select data-rc="best-of">${RETRO_COMBAT_BEST_OF.map(n => `<option value="${n}">${n === 1 ? "Einzelrunde" : "Best of " + n}</option>`).join("")}</select></label>
      </div>
      <small data-rc="duration-note" class="rc-duration-note" role="status" aria-live="polite"></small>
      <details class="rc-advanced" data-rc="advanced">
        <summary>Erweiterte Regeln <small data-rc="advanced-summary">Classic · +10 HP Perfect-Bonus</small></summary>
        <div class="rc-settings">
          <label>Duellmodus <select data-rc="round-mode"><option value="classic">Classic - sofortiges K.O.</option><option value="exchange">Fair - Gegenrunde</option></select></label>
          <label>Trefferwertung <select data-rc="balance-mode"><option value="classic">Classic (+10 HP Perfect-Bonus)</option><option value="tactical">Taktisch (+12 HP Perfect-Bonus)</option></select></label>
          <label class="rc-trait-toggle"><input type="checkbox" data-rc="traits" disabled> Fighter-Fähigkeiten (nur Fair)</label>
          <label class="rc-trait-toggle"><input type="checkbox" data-rc="pace" disabled> Tempo: Kampfdruck (nur Fair · Schwer)</label>
          <small data-rc="rule-dependencies" class="rc-rule-dependencies"></small>
          <small data-rc="mode-note" class="rc-mode-note"></small>
        </div>
      </details>
      <div class="rc-lobby-rules"><strong>So geht’s:</strong> Drei Würfe. Orange Ziele greifen an, grüne heilen. Falsche Zahlen werden blockiert. Je stärker der Ring, desto stärker die Aktion.
        <strong>Alle drei verschiedenen Ziele</strong> einer Gruppe treffen = bis zu <span data-rc="lobby-bonus">10</span> Bonus-HP. Bei endgültigem K.O. mit Restdart nur die markierte Zahl für den Finisher werfen.</div>
      <img class="rc-hero-art" data-rc="roster-art" alt="Acht Kämpfer von Retro Combat">
    </section>
  </main>
  <main class="rc-game" data-rc="game" hidden>
    <section class="rc-stage" data-rc="stage" aria-label="Kampf-Arena">
      <div class="rc-hud"><div class="rc-hp rc-hp-left" data-rc="hp-0"><div class="rc-names"><span data-rc="name-0"></span><small data-rc="fighter-name-0"></small><b data-rc="health-0">100</b></div>
        <div class="rc-health"><div data-rc="health-bar-0"></div></div><span data-rc="wins-0"></span></div>
        <div class="rc-round"><span data-rc="arena">ARENA</span><strong data-rc="round">ROUND 1</strong><small data-rc="match-info"></small><small class="rc-exchange-info" data-rc="exchange-info" hidden></small></div>
        <div class="rc-hp rc-hp-right" data-rc="hp-1"><div class="rc-names"><span data-rc="name-1"></span><small data-rc="fighter-name-1"></small><b data-rc="health-1">100</b></div>
        <div class="rc-health"><div data-rc="health-bar-1"></div></div><span data-rc="wins-1"></span></div></div>
      <img class="rc-fighter" data-rc="fighter-0" alt=""><img class="rc-fighter" data-rc="fighter-1" alt="">
      <img class="rc-fx" data-rc="fx" alt="" aria-hidden="true" hidden><div class="rc-impact" data-rc="impact" aria-hidden="true" hidden><strong data-rc="impact-title"></strong><small data-rc="impact-detail"></small></div>
      <div class="rc-prompt" data-rc="prompt" role="status" aria-live="polite" hidden><strong data-rc="prompt-title"></strong><small data-rc="prompt-detail"></small></div>
      <footer class="rc-footer" data-rc="footer"><div class="rc-action" data-rc="action" role="status" aria-live="polite"><strong data-rc="action-title"></strong><small data-rc="action-detail"></small><small class="rc-backlog" data-rc="backlog" hidden></small></div><div class="rc-box rc-current"><span>AM ZUG</span><strong data-rc="active"></strong></div>
        <div class="rc-box rc-attack"><span class="rc-attack-heading">ANGRIFF <small class="rc-perfect" data-rc="perfect" role="status" aria-live="polite"></small><small class="rc-pace-badge" data-rc="pace-hud" hidden></small></span><div class="rc-numbers" data-rc="attack"></div></div>
        <div class="rc-box rc-heal"><span class="rc-attack-heading">HEILUNG <small class="rc-perfect" data-rc="perfect-heal" role="status" aria-live="polite"></small><small data-rc="full">VOLLE HP</small></span><div class="rc-numbers" data-rc="recovery"></div></div>
        <div class="rc-box"><span>DARTS</span><div data-rc="darts" class="rc-numbers rc-darts"></div></div>
        <div class="rc-match-result" data-rc="match-result" role="status" aria-live="polite" hidden>
          <span>ERGEBNIS</span><strong data-rc="result-score"></strong><small>Revanche mit Rematch oder zurück zur Lobby.</small>
        </div></footer>
    </section>
    <div class="rc-control-tray"><span role="status" aria-live="polite" data-rc="message"></span>
      <div class="rc-sim" data-rc="sim"><form data-rc="dart-form"><label>Segment <input data-rc="segment" aria-describedby="rc-sim-segment-help" autocomplete="off" value="S20" maxlength="4" aria-label="Exaktes simuliertes Dartsegment"></label>
        <button type="submit" data-rc="fire">Dart werfen</button></form>
        <small id="rc-sim-segment-help">S = Single (einfach), D = Double (doppelt), T = Triple (dreifach), z. B. T20. MISS = Fehlwurf.</small>
        <div data-rc="quick" role="group" aria-label="Schnellwürfe für aktuelle Ziele"></div>
        <button type="button" data-rc="takeout">Pfeile abgezogen</button></div>
      <button type="button" data-rc="pause" hidden>Pause</button><button type="button" data-rc="resume" hidden>Fortsetzen</button>
      <button type="button" data-rc="undo" hidden>Letzten Dart zurück</button><button type="button" data-rc="correct" hidden>Dart korrigieren</button>
      <div class="rc-highlight-host" data-rc="highlight-host"></div><button type="button" data-rc="replay" hidden>Rematch</button><span data-rc="key-help-host"></span></div>
    <section class="rc-correction" data-rc="correction" role="dialog" aria-label="Dart korrigieren" hidden><form data-rc="correction-form"><h2>Dart korrigieren</h2><p data-rc="correction-help"></p><label>Erkannter Dart <select data-rc="correction-dart"></select></label><label>Richtiges Segment <input data-rc="correction-segment" autocomplete="off" maxlength="4" aria-label="Richtiges Dartsegment"></label><small>Zum Beispiel S20, D16, T19, SB, DB oder MISS.</small><p data-rc="correction-error" role="status" aria-live="polite"></p><div><button type="button" data-rc="correction-cancel">Abbrechen</button><button class="rc-main-button" type="submit" data-rc="correction-save">Korrektur bestätigen</button></div></form></section>
  </main>`;
}

function rosterFighter(p,index){
  if(RETRO_COMBAT_FIGHTERS.includes(p.fighter))return p.fighter;
  return index===0?"inferno":"tidal";
}
function asRoster(initialPlayers) {
  const initial = Array.isArray(initialPlayers) && initialPlayers.length === 2 ? initialPlayers :
    [{ id: "local-1", name: "Spieler 1", fighter: "inferno" }, { id: "local-2", name: "Spieler 2", fighter: "tidal" }];
  return initial.map((p, index) => ({
    ...localPlayer(p.id ?? `local-${index + 1}`, p.name ?? `Spieler ${index + 1}`, p.kind ?? "human", p.botLevel ?? 5, p.speed ?? "realistic"),
    fighter: rosterFighter(p,index),
  }));
}

function safely(task) { try { Promise.resolve(task()).catch(() => {}); } catch { /* Audio must never alter gameplay. */ } }

function visualSnapshot(snapshot) { return { health: [...snapshot.health], wins: [...snapshot.wins], round: snapshot.round, stage: snapshot.stage }; }

function visitKey(snapshot) { return `${snapshot.generation}:${snapshot.visit?.id}`; }

export function mountRetroCombatDemo(container, {
  production = false, windowRef = container?.ownerDocument?.defaultView, gmRequest, fetchLobby, onClose,
  random = Math.random, now = () => performance.now(), schedule = setTimeout, unschedule = clearTimeout, initialPlayers,tournamentSession,motionBackend="native",
} = {}) {
  if (!container?.ownerDocument) throw new TypeError("Retro Combat requires a container");
  const doc = container.ownerDocument;
  const fullscreen = production ? createRetroFullscreenSession(doc, container) : null;
  const abort = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: abort.signal });
  container.classList.add("rc-root");container.setAttribute("data-xc-party-game-art","true");
  container.innerHTML = markup();
  const $ = (key) => container.querySelector(`[data-rc="${key}"]`);
  const credits=createPartyGameCredits(doc,container,"retro");credits.addButton(container.querySelector(".rc-header-controls"));
  const game = $("game");
  const practice=installArcadePractice({root:container,host:container.querySelector(".rc-start-actions"),game:"retro-combat",getBoardIp:()=>$("board-ip")?.value,gmRequest,canOpen:()=>!$("lobby").hidden,canUseBoard:()=>production&&!isNativeRouteBlocked(windowRef?.location)});
  const renderHighlights=mountArcadeHighlightCard($("highlight-host"));
  const activationLink=createBoardActivationLink(doc,container.querySelector(".rc-control-tray"));
  const lobbyActivationLink=createBoardActivationLink(doc,container.querySelector(".rc-start-actions"));
  function clearActivation(){setBoardActivationLink(activationLink,"");setBoardActivationLink(lobbyActivationLink,"");}
  function showActivation(input,status){if(status.status==="stopped"){return;}setBoardActivationLink(activationLink,input,status.faultCode);setBoardActivationLink(lobbyActivationLink,input,status.faultCode);}
  $("roster-art").src = RETRO_ROSTER;
  let roster = asRoster(initialPlayers), state = null, live = null, boardMode = false;
  let disposed = false, generation = 0, serial = 0, importEpoch = 0;
  let boardInfo = {}, visualStage = null, flushing = false, stopMusicOnIdle = false;
  let display = null, finishPromptKey = null, victoryPrompt = null, presentedAction = null, cinematicPrompt = null;
  let correctionVisit=null;
  const shownBonuses = new Set();
  const visualQueue = [];
  const audio = createRetroCombatAudio(windowRef);
  function text(key, value) { const el = $(key); if (el.textContent !== String(value)) el.textContent = String(value); }
  function notice(value) { text("notice", value); }
  function message(value) { text("message", value); }
  function activePlayer() { return state?.players[state.activePlayerIndex]; }
  function option(value, label) { const el = doc.createElement("option"); el.value = String(value); el.textContent = label; return el; }
  function button(label) { const el = doc.createElement("button"); el.type = "button"; el.textContent = label; return el; }

  // This queue holds only visual events. Rules and physical ownership change immediately.
  // Stage transitions wait for a preceding finisher to finish rendering.
  function flushVisual() {
    if (disposed || flushing || !state) return;
    flushing = true;
    try {
      while (visualQueue.length) {
        const { event, snapshot } = visualQueue[0];
        if (event.type === "round-start" && snapshot.stage !== visualStage) {
          if (animation.isAnimating()) break;
          visualStage = snapshot.stage;
          animation.setStage(snapshot.stage);
          safely(() => audio.music(snapshot.stage));
        }
        visualQueue.shift();
        animation.enqueue(event, snapshot);
      }
    } finally { flushing = false; }
    if (!visualQueue.length && !animation.isAnimating() && stopMusicOnIdle) {
      stopMusicOnIdle = false; audio.stopMusic();
    }
  }
  function visualIdle() {
    if (!state || disposed) return;
    flushVisual();
    if (!disposed) { if (boardMode) live?.sync(); else bots.sync(); }
  }
  function visualPhase(job, phase) {
    if (!state || disposed || job.snapshot?.generation !== state.generation) return false;
    if (job.action === "stage" && phase === "start") {
      display = visualSnapshot(job.snapshot); finishPromptKey = null; victoryPrompt = null;
    } else if (job.event?.type === "dart" && phase === "impact") {
      display = { ...(display ?? visualSnapshot(job.snapshot)), health: [...job.snapshot.health] };
      if(job.action==="perfect"||job.action==="perfect-heal") shownBonuses.add(`${visitKey(job.snapshot)}:${job.action}`);
    } else if (job.action === "ko" && phase === "start") {
      display = { ...(display ?? visualSnapshot(job.snapshot)), wins: [...job.snapshot.wins] };
    } else if (job.action === "prompt" && phase === "prompt") {
      const pending=state.status === "waiting-finisher" && visitKey(state) === visitKey(job.snapshot);
      if (!pending && !job.hasQueuedFinisher) return false;
      if(pending) finishPromptKey = visitKey(job.snapshot);
      else cinematicPrompt={title:job.prompt.toUpperCase().replace(/!+$/, ""),detail:"Finisher erkannt – wird angezeigt."};
    } else if (job.action === "prompt" && phase === "end") {cinematicPrompt=null;
    } else if (job.action === "finish" && phase === "start") {
      finishPromptKey = null; victoryPrompt = null; cinematicPrompt=null;
    } else if (job.action === "win" && phase === "end") {
      victoryPrompt = { ...job.victory, round: job.snapshot.round };
    }
    if (phase === "start" || phase === "impact" || phase === "prompt" || phase === "end") render();
    return true;
  }
  const animation = createRetroCombatAnimation({ container, windowRef, audio, now, schedule, unschedule, onIdle: visualIdle, onPhase: visualPhase,motionBackend });
  function clearVisual({keepMusic=false}={}) {
    visualQueue.length = 0; shownBonuses.clear(); stopMusicOnIdle = false; visualStage = null;
    animation.reset(); audio.cancelTransient(); if(!keepMusic){audio.stopMusic();} display = null; finishPromptKey = null; victoryPrompt = null; presentedAction = null; cinematicPrompt=null;
  }
  function isAnimating() { return visualQueue.length > 0 || animation.isAnimating(); }

  function renderRoster() {
    const list=$("roster");list.replaceChildren();
    roster.forEach((p,index)=>{
      const choice=doc.createElement("div");choice.className="xc-party-player-extra rc-fighter-choice";
      const portrait=doc.createElement("img");portrait.className="rc-fighter-choice-preview";portrait.alt="";
      const caption=doc.createElement("span");caption.textContent="Fighter";
      const fighter=doc.createElement("select");fighter.className="rc-fighter-select";fighter.setAttribute("aria-label",`Fighter Spieler ${index+1}`);fighter.append(...RETRO_COMBAT_FIGHTERS.map(id=>option(id,FIGHTER_NAMES[id])));fighter.value=p.fighter;
      choice.append(portrait,caption,fighter);
      const trait=doc.createElement("small");trait.className="rc-trait-description";
      function updateTrait(){const ability=RETRO_COMBAT_TRAITS[fighter.value];portrait.src=RETRO_SPRITES[fighter.value].idle.url;trait.hidden=!$("traits").checked;trait.textContent=ability.name+": "+ability.description;fighter.title=trait.hidden?"Nur optische Fighter-Wahl":trait.textContent;}
      on(fighter,"change",()=>{roster[index].fighter=fighter.value;updateTrait();});
      const {row}=createPartyPlayerEditor({documentRef:doc,player:p,slot:index+1,listen:on,extraControl:choice,rowClass:"rc-player-editor",onChange(next){roster[index]={...next,fighter:fighter.value};refreshDurationAdvice();refreshBoardSetup();}});
      row.append(trait);updateTrait();list.append(row);
    });
    refreshBoardSetup();
    if(tournamentSession)lockArcadeTournamentLobby(container,tournamentSession,{extra:["[data-rc=native-import]","[data-rc=round-mode]"],boardStart:$("board-start"),simulationStart:$("start"),labelHost:$("lobby")});
  }

  function refreshBoardSetup(){
    const boardInput=$("board-ip"),endpoint=boardEndpoint(boardInput.value),human=roster.some(p=>p.kind==="human");
    const saved=endpoint&&new URL(endpoint).hostname===loadBoardPreference(windowRef);
    $("board-start").disabled=!human;
    $("board-start").title=human?"Verbindung und leeres Board werden beim Start geprüft.":"Mindestens ein Mensch ist für das echte Board erforderlich.";
    let boardStatus;
    if(!human)boardStatus="Echtes Board benötigt mindestens einen Menschen. Simulation bleibt verfügbar.";
    else if(typeof gmRequest!=="function")boardStatus="Board-Anbindung nicht verfügbar. Kein automatischer Wechsel.";
    else if(endpoint){
      const addressStatus=saved?"gespeichert":"eingetragen";
      boardStatus=`Dartboard – Adresse ${addressStatus}; Verbindung wird beim Start geprüft.`;
    }else boardStatus="Dartboard einrichten: private LAN-IPv4-Adresse des Board Managers.";
    text("board-status",boardStatus);
    text("board-edit",endpoint?"Adresse ändern":"Einrichten");
  }
  function focusBoardAddress(){
    $("board-ip").focus?.();$("board-ip").scrollIntoView?.({block:"nearest"});
  }
  function refreshDurationAdvice(){
    const difficulty=$("difficulty").value,bestOf=Number($("best-of").value),roundMode=$("round-mode").value;
    const advice=retroCombatDurationAdvice({difficulty,bestOf,roundMode,players:roster,paceMode:$("pace").checked?"accelerated":"standard",tournament:Boolean(tournamentSession)});
    text("duration-note",advice.text);$("duration-note").classList.toggle("is-warning",advice.warning);
    const mode=roundMode==="exchange"?"Fair":"Classic",bonus=$("balance-mode").value==="tactical"?"+12 HP Perfect-Bonus":"+10 HP Perfect-Bonus";
    const advanced=[mode,bonus,$("traits").checked?"Fähigkeiten":null,$("pace").checked?"Kampfdruck":null].filter(Boolean).join(" · ");
    text("advanced-summary",advanced);text("setup-summary",`${DIFFICULTY[difficulty]} · ${bestOf===1?"Einzelrunde":"Best of "+bestOf} · ${advanced}`);
  }
  function refreshRuleSettings(){
    const fair=$("round-mode").value==="exchange",tactical=$("balance-mode").value==="tactical";
    $("traits").disabled=!fair;if(!fair)$("traits").checked=false;
    const paceAvailable=fair&&$("difficulty").value==="hard";$("pace").disabled=!paceAvailable;if(!paceAvailable)$("pace").checked=false;
    let dependencies;
    if(fair)dependencies=paceAvailable?"Fähigkeiten und Kampfdruck sind optional; beide bleiben zunächst aus.":"Kampfdruck ist nur mit Fair und Schwer verfügbar.";
    else dependencies="Fähigkeiten benötigen Fair. Kampfdruck benötigt zusätzlich Schwer.";
    text("rule-dependencies",dependencies);
    const descriptions=[fair?"Beide werfen auf dieselben Ziele; der Eröffner wechselt nach jedem Paar. HP sind bis zur Antwort vorläufig; nur endgültiges K.O. mit Restdart erlaubt Finisher.":"Classic: sofortiges K.O. wie bisher.",tactical?"Wiederholung nur Ringwert. Kette bis 3/2/1 (Leicht/Mittel/Schwer), Perfect +12 HP, Heilung bei 1–30 HP +2.":"Perfect-Bonus +10 HP."];
    descriptions.push(fair||tactical?"Zielgeometrie: Leicht drei Nachbarfelder, Mittel verteilt, Schwer mindestens zwei freie Felder dazwischen.":"Klassische Zielverteilung wie bisher.");
    if($("pace").checked)descriptions.push("Kampfdruck: ab Paar 7 +7 Schaden je Angriff; alle vier Paare weitere +7 bis max. +28. Nur Zieltreffer, kein Zeitlimit.");
    text("lobby-bonus",tactical?"12":"10");text("mode-note",descriptions.join(" "));refreshDurationAdvice();renderRoster();
  }
  function correctionState(){if(!state||activePlayer()?.kind!=="human"||!PLAYABLE.has(state.status)){return null;}if(boardMode){return live?.getCorrectionState?.()??null;}const segments=state.visit?.darts.map(d=>d.segment)??[];return segments.length?{visitId:state.visit.id,generation:state.generation,pending:false,segments}:null;}
  function closeCorrection(){correctionVisit=null;$("correction").hidden=true;}
  function openCorrection(){const available=correctionState();if(!available||available.pending){return;}correctionVisit=available;$("correction-dart").replaceChildren(...available.segments.map((seg,i)=>option(i,`Dart ${i+1}: ${seg}`)));$("correction-dart").value=String(available.segments.length-1);$("correction-segment").value=available.segments.at(-1);text("correction-help",boardMode?"Nur die aktuelle Aufnahme korrigieren, solange die Pfeile noch stecken. Die Spielwertung wird neu berechnet; das Autodarts-Board wird nicht verändert.":"Die aktuelle Aufnahme wird aus den korrigierten Segmenten neu berechnet.");text("correction-error","");$("correction").hidden=false;$("correction-segment").focus?.();}
  function refreshCorrection(){const available=correctionState();$("correct").hidden=!available;$("correct").disabled=!!available?.pending;if(correctionVisit&&(!available||available.pending||available.generation!==correctionVisit.generation||available.visitId!==correctionVisit.visitId||available.segments.join("|")!==correctionVisit.segments.join("|"))){closeCorrection();}return available;}
  function replaceNumbers(key, values, missing = null, finisherTarget = null) {
    const el = $(key);
    el.replaceChildren(...values.map(n => { const span = doc.createElement("span"); const checked = missing !== null && !missing.includes(n); span.className = checked ? "rc-number is-perfect-hit" : "rc-number"; if(n===finisherTarget){span.classList.add("is-finisher-target");span.setAttribute("aria-label","Finisher-Ziel " + n);} span.textContent = n; if(checked){span.setAttribute("aria-label",`${n}, bereits für ${key==="recovery"?"Perfect Heal":"Perfect Combo"} getroffen`);} return span; }));
  }

  function render() {
    if (!state || disposed) return;
    const view = retroCombatPresentation(state, { boardMode, boardStatus: boardInfo.status, boardOwner: boardInfo.owner, boardNotice: boardInfo.message });
    const visual = display ?? visualSnapshot(state);
    state.players.forEach((p, i) => {
      text(`name-${i}`,p.name);text(`fighter-name-${i}`,FIGHTER_NAMES[p.fighter]);text(`health-${i}`,visual.health[i]);
      $(`fighter-name-${i}`).title=state.traits?RETRO_COMBAT_TRAITS[p.fighter].description:"";
      $(`health-${i}`).setAttribute("aria-label",visual.health[i]+" HP"+(state.exchange&&state.roundWinner===null?", vorläufig bis zur Gegenrunde":""));
      $(`health-bar-${i}`).style.width = `${visual.health[i]}%`;
      $(`hp-${i}`).classList.toggle("is-active", !view.ended && i === state.activePlayerIndex);
      text(`wins-${i}`, `${visual.wins[i]} RUNDENSIEG${visual.wins[i] === 1 ? "" : "E"}`+(view.pairStart&&state.roundWinner===null?` · PAARSTART ${view.pairStart[i]} HP`:""));
      $(`fighter-${i}`).alt = FIGHTER_NAMES[p.fighter];
    });
    text("round", `ROUND ${visual.round || 1}`); text("arena", ARENA_NAMES[visual.stage] ?? "Arena");
    text("match-info", `BEST OF ${state.bestOf} · ${view.difficulty.toUpperCase()}`);
    text("exchange-info",view.exchangeLabel+(view.pairStart&&state.roundWinner===null?" · HP VORLÄUFIG":""));$("exchange-info").hidden=!view.exchangeLabel;
    text("active", view.player.name); $("stage").dataset.activePlayer = String(view.playerIndex);
    const renderCombo = (key, counter, progress, label, finishTarget = null) => {
      const eligible = progress.possible || progress.achieved;
      replaceNumbers(key, view.targets[key], progress.missingTargets, finishTarget);
      const bonusShown = shownBonuses.has(`${visitKey(state)}:${key==="attack"?"perfect":"perfect-heal"}`);
      let comboText;
      if(progress.achieved)comboText=bonusShown ? label + " 3/3 \u2713" : "3/3 BONUS BEREIT";
      else if(progress.possible)comboText=label + " " + progress.hits + "/3";
      else comboText=label + " \u2013";
      text(counter,comboText);
      $(counter).classList.toggle("is-earned",progress.achieved); $(counter).classList.toggle("is-unavailable",!eligible);
      const rules=getRetroCombatBalance(state),maxBonus=key==="attack"?rules.perfectComboDamage:rules.perfectComboHealing;
      const counterElement=$(counter);
      if(progress.achieved)counterElement.title="Bonus von bis zu "+maxBonus+" HP erreicht";
      else if(progress.possible)counterElement.title="Fehlende Ziele: "+progress.missingTargets.join(", ");
      else counterElement.title="In dieser Aufnahme nicht mehr möglich";
    };
    renderCombo("attack","perfect",view.perfect,"PERFECT",state.status==="waiting-finisher" ? view.finisherTarget : null);
    renderCombo("recovery","perfect-heal",view.perfectHeal,"PERFECT");
    $("perfect").setAttribute("aria-label","Perfect Combo: "+$("perfect").textContent);
    $("pace-hud").hidden=state.paceMode!=="accelerated"||!view.paceBonus||view.ended||state.roundWinner!==null;
    text("pace-hud","DRUCK +"+view.paceBonus);$("pace-hud").setAttribute("aria-label","Kampfdruck: "+view.paceBonus+" zusätzlicher Schaden je Angriff");
    $("perfect-heal").setAttribute("aria-label","Perfect Heal: "+$("perfect-heal").textContent);
    $("full").hidden=!view.atFull&&!state.exchange;
    let fullLabel;
    if(state.exchange)fullLabel=view.atFull?"VOLL · BASIS 100 HP":`BASIS ${view.recoveryBasis} HP`;
    else fullLabel="VOLLE HP";
    text("full",fullLabel);
    $("full").title=state.exchange?"Heilung basiert auf den Paarstart-HP plus bisheriger eigener Heilung; sichtbare Gegnerwirkung ist bis zur Gegenrunde vorläufig.":"";
    $("darts").replaceChildren(...Array.from({ length: 3 }, (_, i) => {
      const d = view.darts[i]; const slot = doc.createElement("span");
      slot.className = `rc-number rc-dart${d ? ` is-${d.kind}` : ""}`; slot.textContent = d?.kind === "finisher" ? "FIN" : d?.segment ?? "–";
      slot.setAttribute("aria-label", `Dart ${i + 1}: ${d?.segment ?? "offen"}${d?.kind === "finisher" ? ", kosmetischer Finisher" : ""}`);
      return slot;
    }));
    const correctionInfo=refreshCorrection(),correctionPending=!!correctionInfo?.pending;
    const safety = correctionPending || state.status === "paused" || (boardMode && (["fault", "paused", "stopped", "starting"].includes(boardInfo.status) || boardInfo.owner === "handoff" || state.status === "waiting-board-empty"));
    let headline = "", detail = "";
    if(correctionPending){headline="KORREKTUR WIRD GEPRÜFT";detail="Bitte nicht werfen oder Pfeile abziehen.";}
    else if (safety) { headline = view.prompt; detail = view.detail; }
    else if (state.status === "waiting-finisher" && finishPromptKey === visitKey(state)) { headline = view.prompt; detail = view.detail; }
    else if(cinematicPrompt){headline=cinematicPrompt.title;detail=cinematicPrompt.detail;}
    else if (victoryPrompt && (victoryPrompt.round === visual.round)) { headline = victoryPrompt.title; detail = victoryPrompt.detail; }
    $("prompt").hidden = !headline; text("prompt-title", headline); text("prompt-detail", detail);
    const actionTitle = correctionPending?"KORREKTUR WIRD GEPRÜFT":view.actionTitle;
    const actionDetail = correctionPending?"Bitte nicht werfen oder Pfeile abziehen.":view.actionDetail;
    const queued=animation.pendingCount()+visualQueue.filter(entry=>entry.event?.type==="dart").length;$("backlog").hidden=queued<2;text("backlog",queued<2?"":`${queued} Animationen · Darts erfasst`);
    const action = `${actionTitle}|${actionDetail}`;
    if (presentedAction !== action) { presentedAction = action; text("action-title", actionTitle); text("action-detail", actionDetail); }
    $("action").classList.toggle("is-safety", safety || state.status === "waiting-takeout");
    // Keep the normal scoring and correction HUD until the terminal animation
    // has completed; then show the final score instead of obsolete targets.
    const finalResult = view.ended && (!!victoryPrompt || !isAnimating());
    $("footer").classList.toggle("is-final",finalResult);
    for(const box of $("footer").querySelectorAll(".rc-box"))box.hidden=finalResult;
    $("match-result").hidden=!finalResult;
    renderHighlights(finalResult?arcadeHighlightEntries("retro",state):[]);
    if(finalResult)text("result-score",state.players[0].name+" "+view.outcome.wins[0]+":"+view.outcome.wins[1]+" "+state.players[1].name);
    $("sim").hidden = boardMode || finalResult; $("segment").disabled = !view.canDart; $("fire").disabled = !view.canDart;
    const quick = $("quick"), segmentKey = view.quickSegments.join("|");
    if (quick.dataset.segmentKey !== segmentKey) {
      quick.replaceChildren(...view.quickSegments.map(segment => {
        const button = doc.createElement("button");
        button.type = "button"; button.dataset.segment = segment; button.textContent = segment;
        return button;
      }));
      quick.dataset.segmentKey = segmentKey;
    }
    for (const control of quick.querySelectorAll("button")) control.disabled = !view.canDart;
    $("takeout").disabled = !view.canTakeout;
    $("undo").hidden = boardMode || !view.darts.length || !PLAYABLE.has(state.status) || view.bot || view.darts.at(-1)?.kind?.startsWith("finisher");
    $("pause").hidden = !PLAYABLE.has(state.status) || (boardMode && (boardInfo.status !== "playing" || boardInfo.owner === "handoff" || correctionPending));
    text("pause",boardMode?"Pause (Board unverändert lassen)":"Pause");
    $("resume").hidden = boardMode ? !(boardInfo.status==="paused"&&boardInfo.manualPaused) : state.status !== "paused";
    $("resume").disabled=boardMode&&!!boardInfo.manualResumePending;
    text("resume",boardMode?"Fortsetzen (Board prüfen)":"Fortsetzen");
    $("replay").hidden = Boolean(tournamentSession)||!(finalResult || (boardMode && ["fault", "stopped"].includes(boardInfo.status)));
    if(finalResult&&tournamentSession&&Number.isInteger(state.matchWinner)&&state.players[state.matchWinner])tournamentSession.complete(rankingByWinners(state.players,[state.players[state.matchWinner].id]));
    $("replay").textContent = view.ended ? "Rematch" : "Partie neu starten";
  }

  function apply(result) {
    if (disposed) return;
    const previous = state;
    if (production && isNativeRouteBlocked(windowRef?.location)) { onClose?.(); return; }
    state = result.state;
    const correction = result.events.some(e => ["visit-rebuilt", "paused", "resumed", "quit", "reset"].includes(e.type));
    if (correction) { bots.stop(); closeCorrection();const rebuilt=result.events.some(e=>e.type==="visit-rebuilt");clearVisual({keepMusic:rebuilt});display = visualSnapshot(state);if(rebuilt){if(getRetroCombatComboProgress(state,"attack").achieved){shownBonuses.add(`${visitKey(state)}:perfect`);}if(getRetroCombatComboProgress(state,"recovery").achieved)shownBonuses.add(`${visitKey(state)}:perfect-heal`);} if (state.finisherPending) {finishPromptKey = visitKey(state);} if (!state.finisherPending && state.roundWinner !== null) victoryPrompt = { ...retroVictoryFeedback(state, state.roundWinner), round: state.round }; }
    let snapshot = previous?.round !== state.round ? previous ?? state : state;
    for (const event of result.events) {
      if (event.type === "round-start") snapshot = state;
      // Preserve the defeated fighter's round for any finish event preceding a new round.
      let visualState;
      if(event.type==="dart")visualState=state;
      else if(event.roundResult)visualState={...snapshot,...event.roundResult};
      else visualState=snapshot;
      visualQueue.push({event,snapshot:visualState});
    }
    if (state.status === "series-over") stopMusicOnIdle = true;
    if (correction && state.stage && state.status !== "paused" && state.status !== "quit") {
      animation.enqueue({type:"visit-rebuilt"},state); visualStage = state.stage; animation.setStage(state.stage); safely(() => audio.music(state.stage));if(state.finisherPending&&result.events.some(e=>e.type==="visit-rebuilt")){const defeated=state.players[1-state.activePlayerIndex].fighter;visualQueue.push({event:{type:"finisher-available",playerIndex:state.activePlayerIndex,prompt:RETRO_COMBAT_FIGHTER_PRESENTATION[defeated]==="her"?"FINISH HER":"FINISH HIM"},snapshot:state});}
    }
    render(); flushVisual();
    if (!boardMode) bots.sync();
  }
  function dispatch(type, data = {}) {
    if (!state) return;
    const player = activePlayer();
    const result = reduceRetroCombat(state, { type, id: `ui:${state.generation}:${++serial}`, generation: state.generation,
      visitId: state.visit?.id, playerId: player.id, source: player.kind, dartIndex: state.visit?.darts.length, ...data });
    if (result.state !== state) {apply(result);return true;}return false;
  }
  const bots = createBotTurnCoordinator({
    getTurn() {
      if (disposed || boardMode || !state || !PLAYABLE.has(state.status)) return null;
      const p = activePlayer(); if (p?.kind !== "bot" || !state.visit) return null;
      return { key: `${state.generation}:${p.id}:${state.visit.id}`, kind: "bot", playerId: p.id, visitId: state.visit.id,
        dartIndex: state.visit.darts.length, level: p.botLevel, speed: p.speed,
        target: chooseRetroCombatBotTarget(state) ?? "S20", ended: state.status === "waiting-takeout" };
    },
    onDart(dart) { dispatch("dart", { segment: dart.segment, dartIndex: dart.dartIndex }); },
    onEnd() { dispatch("takeout", { empty: true, confirmed: true }); },
    schedule, unschedule, random, isAnimating,
  });

  function stopInputs() {
    closeCorrection();live?.stop(); live = null; bots.stop(); boardInfo = {};
  }
  function prepareState(replay) {
    if (replay && state?.status === "series-over") {
      generation = Math.max(generation, state.generation);
      const next = reduceRetroCombat(state, { type: "rematch", id: `ui:${state.generation}:${++serial}`, generation: state.generation, confirmed: true }).state;
      generation = next.generation; return next;
    }
    const clean = roster.map(p => ({ ...p, name: p.name.trim() }));
    generation = Math.max(generation, state?.generation ?? 0) + 1;
    return createRetroCombatState({players:clean,difficulty:$("difficulty").value,bestOf:Number($("best-of").value),
      roundMode:$("round-mode").value,balanceMode:$("balance-mode").value,traits:$("traits").checked&&!$("traits").disabled,paceMode:$("pace").checked&&!$("pace").disabled?"accelerated":"standard",
      seed:Math.floor(random()*0x100000000)>>>0,generation});
  }
  function start(mode, replay = false, event = null) {
    if(!practice.beforeMatch())return;
    clearActivation();
    if (disposed) return;
    if (production && isNativeRouteBlocked(windowRef?.location)) { notice("Bitte zuerst die native Lobby oder das native Match verlassen."); return; }
    if (mode === "board") {
      if (!boardEndpoint($("board-ip").value)) { $("board-ip").setAttribute("aria-invalid","true");notice("Bitte eine gültige private IPv4-Adresse des Board Managers eingeben.");focusBoardAddress();return; }
      if (!roster.some(p => p.kind === "human")) { notice("Echtes Board benötigt mindestens einen Menschen. Bots gegeneinander nur in der Simulation."); return; }
      if (typeof gmRequest !== "function") { notice("Board-Anbindung nicht verfügbar. Kein Wechsel in die Simulation."); return; }
    }
    let next;
    try { next = prepareState(replay); }
    catch (error) { notice(error.message === "Invalid participant" ? "Bitte zwei gültige Spielernamen eingeben." : "Spieler und Einstellungen prüfen."); return; }
    importEpoch++; state = null; stopInputs(); clearVisual(); boardMode = mode === "board"; state = next; display = visualSnapshot(state);
    $("lobby").hidden = true; game.hidden = false; $("quit").hidden = false; container.classList.add("is-in-game");
    animation.setFighters(state.players);audio.newMatch();
    safely(() => audio.unlock());
    if (!replay) fullscreen?.enter(event);
    let boardEstablished = false;
    if (!boardMode) {
      message("SIMULATION · OHNE BOARD");
      dispatch("begin", { empty: true });
    } else {
      saveBoardPreference(windowRef, $("board-ip").value);
      boardInfo = { status: "starting", owner: null, message: "Warte auf leeres Board." };
      message("ECHTES BOARD · Verbindung wird geprüft.");
      render();
      const input=$("board-ip").value;
      live = createRetroCombatLiveController({ input, gmRequest, windowRef, getState: () => state, apply,
        now, schedule, unschedule, random, isAnimating,
        onNotice: message,
        onStatus(info) {
          if (info.status === "playing") boardEstablished = true;
          if (!boardEstablished && ["fault", "stopped"].includes(info.status)) fullscreen?.leave();
          showActivation(input,info);
          boardInfo = info;
          container.dataset.boardStatus = info.status;
          container.dataset.boardOwner = info.owner ?? "";
          if (["fault", "paused", "stopped"].includes(info.status)) { bots.stop(); clearVisual(); if(state)display=visualSnapshot(state); }
          if (info.status === "playing" && state?.stage && visualStage === null) {
            visualStage = state.stage; animation.setStage(state.stage); safely(() => audio.music(state.stage));
          }
          render();
        },
      });
      live.start();
    }
    render();
  }

  function quit() {
    if(tournamentSession){onClose?.();return;}
    practice.close();
    fullscreen?.leave();
    setBoardActivationLink(activationLink,"");
    importEpoch++; state = null; stopInputs(); clearVisual();
    boardMode = false; game.hidden = true; $("lobby").hidden = false; $("quit").hidden = true; container.classList.remove("is-in-game");
    delete container.dataset.boardStatus; delete container.dataset.boardOwner;
    refreshBoardSetup();$("roster").querySelector("input")?.focus();
  }
  function fire(value) {
    if (!state || !retroCombatPresentation(state, { boardMode }).canDart) return;
    const segment = String(value).trim().toUpperCase();
    if (!normalizeRetroCombatSegment(segment)) { message("Bitte ein gültiges Segment eingeben, z. B. T20, D9, S18, DB oder MISS."); return; }
    dispatch("dart", { segment });
  }

  async function importRoster() {
    const lobbyId = currentNativeLobbyId(windowRef?.location);
    const epoch = ++importEpoch;
    const list = $("native-preview"); list.replaceChildren();
    if (!lobbyId || typeof fetchLobby !== "function") { notice("Öffne eine private native Lobby und wähle anschließend zwei lokale Teilnehmer."); return; }
    notice("Lese aktuelle native Lobby …");
    let raw;
    try { raw = await fetchLobby(lobbyId); } catch { if (!disposed && importEpoch === epoch) {notice("Native Lobby konnte nicht gelesen werden.");} return; }
    if (disposed || importEpoch !== epoch || currentNativeLobbyId(windowRef?.location) !== lobbyId) return;
    const candidates = nativeLobbyCandidates(raw);
    if (!candidates || candidates.length < 2) { notice("Mindestens zwei lokale Teilnehmer erforderlich; Remote-Spieler werden nicht importiert."); return; }
    const choices = candidates.map(candidate => {
      const row = doc.createElement("label"), label = doc.createElement("span"), kind = doc.createElement("select");
      label.textContent = candidate.name;
      kind.append(option("skip", "Nicht übernehmen"), option("human", "Mensch"),
        ...partyParticipantOptions.slice(1).map(([v,label])=>option(v,label)));
      kind.value = "skip";
      row.append(label, kind); list.append(row); return { candidate, kind };
    });
    const accept = button("Genau zwei übernehmen");
    on(accept, "click", () => {
      if (currentNativeLobbyId(windowRef?.location) !== lobbyId || importEpoch !== epoch) { notice("Lobby geändert. Erneut importieren."); return; }
      const selected = choices.filter(x => x.kind.value !== "skip");
      if (selected.length !== 2) { notice("Bitte genau zwei lokale Teilnehmer auswählen."); return; }
      roster = selected.map(({ candidate, kind }, i) => ({
        ...localPlayer(`local-import-${++serial}`, candidate.name, kind.value === "human" ? "human" : "bot",
          kind.value === "human" ? 5 : Number(kind.value), "realistic", "native"),
        fighter: i === 0 ? "inferno" : "tidal",
      }));
      renderRoster(); refreshDurationAdvice(); list.replaceChildren();
      notice("Zwei Teilnehmer übernommen. Native Lobby ohne Spielstart verlassen.");
    });
    list.append(accept); notice("Wähle die beiden Teilnehmertypen ausdrücklich aus.");
  }

  on($("difficulty"),"change",refreshRuleSettings);on($("best-of"),"change",refreshDurationAdvice);on($("round-mode"),"change",refreshRuleSettings);on($("balance-mode"),"change",refreshRuleSettings);on($("traits"),"change",refreshRuleSettings);on($("pace"),"change",refreshRuleSettings);
  on($("start"), "click", event => start("simulation", false, event));
  on($("board-start"), "click", event => start("board", false, event));
  on($("board-ip"),"input",()=>{clearActivation();const corrected=$("board-ip").getAttribute("aria-invalid")==="true"&&boardEndpoint($("board-ip").value);if(corrected){$("board-ip").removeAttribute("aria-invalid");notice("Echtes Board: reale Darts. Simulation: virtuelle Würfe, kein Board-Zugriff.");}refreshBoardSetup();});on($("board-edit"),"click",focusBoardAddress);
  on($("native-import"), "click", importRoster);
  on($("quit"), "click", quit);
  on($("close"), "click", () => { quit(); onClose?.(); });
  on($("dart-form"), "submit", event => { event.preventDefault(); fire($("segment").value); });
  on($("quick"), "click", event => { const control = event.target.closest("button[data-segment]"); if (control && !control.disabled) fire(control.dataset.segment); });
  on($("takeout"), "click", () => { if (state && retroCombatPresentation(state, { boardMode }).canTakeout) dispatch("takeout", { empty: true, confirmed: true }); });
  on($("correct"),"click",openCorrection);on($("correction-cancel"),"click",closeCorrection);on($("correction-dart"),"change",()=>{if(correctionVisit)$("correction-segment").value=correctionVisit.segments[Number($("correction-dart").value)]??"";});
  on($("correction-form"),"submit",event=>{event.preventDefault();const available=correctionState(),parsed=normalizeRetroCombatSegment($("correction-segment").value.trim().toUpperCase()),dartIndex=Number($("correction-dart").value);if(!available||!correctionVisit||available.pending||available.visitId!==correctionVisit.visitId||available.generation!==correctionVisit.generation||available.segments.join("|")!==correctionVisit.segments.join("|")){closeCorrection();return;}if(!parsed||!Number.isInteger(dartIndex)||dartIndex<0||dartIndex>=available.segments.length){text("correction-error","Bitte ein gültiges Segment eingeben.");return;}if(parsed.segment===available.segments[dartIndex]){closeCorrection();return;}const accepted=boardMode?live?.correctDart({dartIndex,segment:parsed.segment,visitId:available.visitId,generation:available.generation}):dispatch("correct-physical-visit",{segments:available.segments.map((segment,i)=>i===dartIndex?parsed.segment:segment),confirmed:true});if(accepted){closeCorrection();render();}else text("correction-error","Korrektur aktuell nicht möglich. Aufnahme erneut prüfen.");});
  on($("undo"), "click", () => {
    if (!boardMode && state && PLAYABLE.has(state.status) && activePlayer().kind === "human" &&
      state.visit?.darts.length && !state.visit.darts.at(-1).kind.startsWith("finisher")) dispatch("undo-last", { dartIndex: state.visit.darts.length - 1 });
  });
  on($("pause"), "click", () => { if (boardMode) live?.pauseManually(); else dispatch("pause"); });
  on($("resume"), "click", () => {
    if(boardMode){live?.resumeManually();return;}
    if(state?.status === "paused") { dispatch("resume", { confirmed: true }); if (state?.stage) { visualStage = state.stage; animation.setStage(state.stage); safely(() => audio.music(state.stage)); } }
  });
  on($("replay"), "click", () => start(boardMode ? "board" : "simulation", true));
  function setupSound() {
    const controls = $("sound");
    for (const [title, enabledKey, volumeKey] of [["Musik", "musicEnabled", "musicVolume"], ["Ton", "sfxEnabled", "sfxVolume"]]) {
      const toggle = button(title);
      const volume = doc.createElement("input"); volume.type = "range"; volume.min = "0"; volume.max = "1"; volume.step = "0.01";
      volume.setAttribute("aria-label", `${title} Lautstärke`);
      const refresh = () => {
        const prefs = audio.getPreferences(); const enabled = prefs[enabledKey] === true;
        toggle.textContent = `${title} ${enabled ? "an" : "aus"}`;
        toggle.setAttribute("aria-pressed", String(enabled));
        volume.value = String(prefs[volumeKey] ?? 0.5);
      };
      on(toggle, "click", () => {
        const enabled = !audio.getPreferences()[enabledKey];
        audio.update({ [enabledKey]: enabled });
        if (enabledKey === "musicEnabled") {
          if (!enabled) audio.stopMusic();
          else if (state?.stage && PLAYABLE.has(state.status) && (!boardMode || boardInfo.status === "playing")) {
            safely(() => audio.music(state.stage));
          }
        }
        refresh();
      });
      on(volume, "input", () => { audio.update({ [volumeKey]: Number(volume.value) }); refresh(); });
      refresh(); controls.append(toggle, volume);
    }
  }
  setupSound();
  const keys = installArcadeKeys({documentRef:doc,root:container,actions:{
    pause:()=>$("pause"),resume:()=>$("resume"),correct:()=>$("correct"),quit:()=>$("quit"),
  },helpHost:$("key-help-host"),isActive:()=>!disposed&&!!state&&!game.hidden});
  $("board-settings").hidden = !production; $("board-summary").hidden = !production; $("board-start").hidden = !production; $("close").hidden = !production;
  if(tournamentSession){$("round-mode").value="exchange";$("traits").checked=false;lockArcadeTournamentLobby(container,tournamentSession,{extra:["[data-rc=native-import]","[data-rc=round-mode]"],boardStart:$("board-start"),simulationStart:$("start"),labelHost:$("lobby")});}
  if(production)$("board-ip").value=loadBoardPreference(windowRef);else notice("Simulation: virtuelle Würfe, kein Board-Zugriff.");
  refreshRuleSettings();

  return { getState: () => state, dispose() {
    if (disposed) return;
    disposed = true; importEpoch++; abort.abort(); fullscreen?.dispose(); stopInputs(); visualQueue.length = 0;
    practice.dispose(); keys.dispose(); credits.dispose(); animation.dispose(); audio.dispose(); container.replaceChildren(); container.classList.remove("rc-root","is-in-game");container.removeAttribute("data-xc-party-game-art");
    delete container.dataset.boardStatus; delete container.dataset.boardOwner;
  } };
}

export const FEATURE_KEY = "retro-combat";
export const CONFIG_KEY = "retroCombat";
const mountedDocuments = new WeakSet();
export function mountRetroCombat(context = {}) {
  const documentRef = context.documentRef ?? globalThis.document, windowRef = context.windowRef ?? globalThis.window;
  if (!documentRef?.body || !context.config?.getFeatureConfig?.(CONFIG_KEY)?.enabled || mountedDocuments.has(documentRef)) return () => {};
  mountedDocuments.add(documentRef);
  const abort = new AbortController();
  let capturedToken = "", game = null,tournamentSession=null;
  const unsubscribe = installAuthBridge({ documentRef, windowRef, signal: abort.signal,
    onCapture(detail) { if (detail.token) capturedToken = detail.token; } });
  const api = createCannonClashApiClient({ getToken: () => capturedToken, gmRequest: context.gmRequest, fetchImpl: windowRef?.fetch?.bind(windowRef) });
  const shellStyle=documentRef.createElement("style");shellStyle.textContent=RETRO_COMBAT_SHELL_STYLE;(documentRef.head || documentRef.body).append(shellStyle);
  const shell = documentRef.createElement("section"); shell.className = "rc-shell"; shell.hidden = true; documentRef.body.append(shell);
  const launcher = documentRef.createElement("button"); launcher.type = "button"; launcher.textContent = "Retro Combat · Native Spieler";
  launcher.style.cssText = "position:fixed;right:16px;bottom:112px;z-index:2000;padding:8px 12px;"; documentRef.body.append(launcher);
  const close = () => {const session=tournamentSession;tournamentSession=null;try{game?.dispose();}finally{game=null;shell.hidden=true;shell.replaceChildren();releasePartyGameOverlay(documentRef,shell);update();session?.closed();}};
  const open = (_event=null,session=null) => {
    if (!shell.hidden||!claimPartyGameOverlay(documentRef,shell)) {return false;}tournamentSession=session;
    try{game=mountRetroCombatDemo(shell,{production:true,windowRef,gmRequest:context.gmRequest,fetchLobby:id=>api.fetchLobby(id),onClose:close,initialPlayers:session?.players,tournamentSession:session});shell.hidden=false;update();return true;}catch(error){close();throw error;}
  };
  const tile = createRetroCombatTileReplacer({ documentRef, windowRef, onOpen: open }); tile.start();
  const stopTournament=registerArcadeTournamentGame(documentRef,windowRef,{key:"retro-combat",root:shell,open:session=>open(null,session),close});
  const stopHelp=registerArcadeHelp({documentRef,windowRef,key:"retro-combat",getResourceText:context.getResourceText});
  function update() { launcher.hidden = !currentNativeLobbyId(windowRef?.location) || !shell.hidden; }
  const stopRoute = observeNativeGameRoute({ windowRef, onChange({ blocked }) { if (blocked && game?.getState()) close(); else update(); } });
  launcher.addEventListener("click", open, { signal: abort.signal });
  const timer = windowRef?.setInterval?.(update, 500); update();
  return () => { stopRoute(); stopTournament(); close(); abort.abort(); unsubscribe(); stopHelp(); tile.disconnect();
    if (timer != null) {windowRef?.clearInterval?.(timer);} shell.remove(); shellStyle.remove(); launcher.remove(); mountedDocuments.delete(documentRef); };
}
export const initialize = mountRetroCombat;
export const mount = mountRetroCombat;
