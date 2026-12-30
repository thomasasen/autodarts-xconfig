import { createPartyGameCredits } from "../../shared/party-games/audio-credits.js";
import { createBoardActivationLink, setBoardActivationLink } from "../../shared/party-games/board-activation-link.js";
import { claimPartyGameOverlay, releasePartyGameOverlay } from "../../shared/party-games/overlay-owner.js";
import { createPartyPlayerEditor, partyParticipantOptions, PARTY_PLAYER_EDITOR_STYLE } from "../../shared/party-games/player-editor.js";
import { createRetroCombatState, normalizeRetroCombatSegment, reduceRetroCombat, getRetroCombatPerfectComboProgress,
  RETRO_COMBAT_FIGHTERS, RETRO_COMBAT_BEST_OF, RETRO_COMBAT_FIGHTER_PRESENTATION } from "../../domain/retro-combat-rules.js";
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
import { retroVictoryFeedback } from "./feedback.js";
import { RETRO_COMBAT_STYLE, RETRO_COMBAT_SHELL_STYLE } from "./style.js";
import { RETRO_ROSTER } from "./assets.js";

const DIFFICULTY = { easy: "Leicht", medium: "Mittel", hard: "Schwer" };
const FIGHTER_NAMES = { tidal: "Tidal", quake: "Quake", volt: "Volt", tempest: "Tempest",
  monolith: "Monolith", inferno: "Inferno", thorn: "Thorn", wraith: "Wraith" };
const ARENA_NAMES = { foundry: "Foundry", temple: "Storm Temple" };
const PLAYABLE = new Set(["active-visit", "waiting-finisher", "waiting-takeout"]);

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
    detail = bot ? "Der Bot spielt den Finisher." : "Noch ein Dart oder Pfeile entnehmen.";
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
  else if (active) { actionTitle = bot ? `${player.name} · BOT WIRFT` : `${player.name} · JETZT WERFEN`;const left=3-(state.visit?.darts.length??0);actionDetail=bot?"Bitte nicht werfen.":`${left} Dart${left===1?"":"s"} übrig · Angriff oder Heilung wählen.`; }
  return { player, playerIndex: state.activePlayerIndex, bot, prompt, detail, ended, actionTitle, actionDetail,
    canDart: !boardMode && !bot && (active || finish),
    canTakeout: !boardMode && !bot && (takeout || finish || (active && state.visit?.darts.length > 0)),
    targets: state.visit?.targets ?? { attack: [], recovery: [] }, darts: state.visit?.darts ?? [], perfect: getRetroCombatPerfectComboProgress(state),
    health: state.health, wins: state.wins, arena: ARENA_NAMES[state.stage] ?? "Arena",
    difficulty: DIFFICULTY[state.difficulty], atFull: state.health[state.activePlayerIndex] === 100,
  };
}

function markup() {
  return `<style>${RETRO_COMBAT_STYLE}${PARTY_PLAYER_EDITOR_STYLE}</style>
  <header class="rc-header"><div><small>AUTODARTS XCONFIG · LOKALES SPIEL</small><h1>RETRO <span>COMBAT</span></h1></div>
    <div class="rc-header-controls"><div class="rc-sound" data-rc="sound" aria-label="Audioeinstellungen"></div><button type="button" data-rc="quit" hidden>Zur Lobby</button><button type="button" data-rc="close" hidden>Schließen</button></div></header>
  <main class="rc-lobby" data-rc="lobby">
    <section class="rc-card rc-roster-art"><h2>CHOOSE YOUR FIGHTER</h2><img class="rc-hero-art" data-rc="roster-art" alt="Acht Kämpfer von Retro Combat">
      <p>Triff deine Angriffs- und Heilungszahlen. Double, Triple und Trefferketten verstärken deine Aktion. Wer den Gegner auf 0 HP bringt, gewinnt die Runde.</p><p><strong>PERFECT COMBO (+10 HP Schaden):</strong> Drei Angriffstreffer und alle angezeigten Angriffsziele mindestens einmal treffen. Leicht: 3 verschiedene, Mittel: beide + Wiederholung, Schwer: 3× dasselbe. Der Ring ist egal. Andere Treffer unterbrechen die Chance.</p></section>
    <section class="rc-card rc-setup"><div class="rc-setup-body"><h2>Lokales Duell</h2><div class="rc-settings">
      <label>Schwierigkeit <select data-rc="difficulty"><option value="easy">Leicht – 3 Ziele pro Typ</option><option value="medium">Mittel – 2 Ziele pro Typ</option><option value="hard">Schwer – 1 Ziel pro Typ</option></select></label>
      <label>Runden <select data-rc="best-of">${RETRO_COMBAT_BEST_OF.map(n => `<option value="${n}">${n === 1 ? "Einzelrunde" : "Best of " + n}</option>`).join("")}</select></label></div>
      <div class="rc-lobby-players" data-rc="roster"></div>
      <div class="rc-lobby-actions" data-rc="board-settings" hidden><label>Private IPv4-Adresse <input type="text" data-rc="board-ip" autocomplete="off" placeholder="192.168.x.x"></label>

        <button type="button" data-rc="native-import">Native Spieler übernehmen</button><div data-rc="native-preview"></div></div></div>
      <div class="rc-start-actions"><button type="button" class="rc-main-button" data-rc="board-start" hidden>Partie starten (echtes Board)</button>
      <button type="button" class="rc-secondary" data-rc="start">Simulation starten (ohne Board)</button>
      <p class="rc-notice" role="status" aria-live="polite" data-rc="notice">Zwei Spieler · drei Darts pro Aufnahme · kein Zeitlimit.</p></div>
    </section>
  </main>
  <main class="rc-game" data-rc="game" hidden>
    <section class="rc-stage" data-rc="stage" aria-label="Kampf-Arena">
      <div class="rc-hud"><div class="rc-hp rc-hp-left" data-rc="hp-0"><div class="rc-names"><span data-rc="name-0"></span><small data-rc="fighter-name-0"></small><b data-rc="health-0">100</b></div>
        <div class="rc-health"><div data-rc="health-bar-0"></div></div><span data-rc="wins-0"></span></div>
        <div class="rc-round"><span data-rc="arena">ARENA</span><strong data-rc="round">ROUND 1</strong><small data-rc="match-info"></small></div>
        <div class="rc-hp rc-hp-right" data-rc="hp-1"><div class="rc-names"><span data-rc="name-1"></span><small data-rc="fighter-name-1"></small><b data-rc="health-1">100</b></div>
        <div class="rc-health"><div data-rc="health-bar-1"></div></div><span data-rc="wins-1"></span></div></div>
      <img class="rc-fighter" data-rc="fighter-0" alt=""><img class="rc-fighter" data-rc="fighter-1" alt="">
      <img class="rc-fx" data-rc="fx" alt="" aria-hidden="true" hidden><div class="rc-impact" data-rc="impact" aria-hidden="true" hidden><strong data-rc="impact-title"></strong><small data-rc="impact-detail"></small></div>
      <div class="rc-prompt" data-rc="prompt" role="status" aria-live="polite" hidden><strong data-rc="prompt-title"></strong><small data-rc="prompt-detail"></small></div>
      <div class="rc-action" data-rc="action" role="status" aria-live="polite"><strong data-rc="action-title"></strong><small data-rc="action-detail"></small></div><footer class="rc-footer"><div class="rc-box rc-current"><span>AM ZUG</span><strong data-rc="active"></strong></div>
        <div class="rc-box rc-attack"><span class="rc-attack-heading">ANGRIFF <small class="rc-perfect" data-rc="perfect" role="status" aria-live="polite"></small></span><div class="rc-numbers" data-rc="attack"></div></div>
        <div class="rc-box rc-heal"><span>HEILUNG <small data-rc="full">VOLLE HP</small></span><div class="rc-numbers" data-rc="recovery"></div></div>
        <div class="rc-box"><span>DARTS</span><div data-rc="darts" class="rc-numbers rc-darts"></div></div></footer>
    </section>
    <div class="rc-control-tray"><span role="status" aria-live="polite" data-rc="message"></span>
      <div class="rc-sim" data-rc="sim"><form data-rc="dart-form"><label>Segment <input data-rc="segment" autocomplete="off" value="S20" maxlength="4" aria-label="Exaktes simuliertes Dartsegment"></label>
        <button type="submit" data-rc="fire">Dart werfen</button></form>
        <div data-rc="quick">${["S20", "D20", "T20", "MISS", "S25", "D25"].map(s => `<button type="button" data-segment="${s}">${s}</button>`).join("")}</div>
        <button type="button" data-rc="takeout">Pfeile abgezogen</button></div>
      <button type="button" data-rc="pause" hidden>Pause</button><button type="button" data-rc="resume" hidden>Fortsetzen</button>
      <button type="button" data-rc="undo" hidden>Letzten Dart zurück</button>
      <button type="button" data-rc="replay" hidden>Rematch</button></div>
  </main>`;
}

function asRoster(initialPlayers) {
  const initial = Array.isArray(initialPlayers) && initialPlayers.length === 2 ? initialPlayers :
    [{ id: "local-1", name: "Spieler 1", fighter: "inferno" }, { id: "local-2", name: "Spieler 2", fighter: "tidal" }];
  return initial.map((p, index) => ({
    ...localPlayer(p.id ?? `local-${index + 1}`, p.name ?? `Spieler ${index + 1}`, p.kind ?? "human", p.botLevel ?? 5, p.speed ?? "realistic"),
    fighter: RETRO_COMBAT_FIGHTERS.includes(p.fighter) ? p.fighter : index === 0 ? "inferno" : "tidal",
  }));
}

export function mountRetroCombatDemo(container, {
  production = false, windowRef = container?.ownerDocument?.defaultView, gmRequest, fetchLobby, onClose,
  random = Math.random, now = () => performance.now(), schedule = setTimeout, unschedule = clearTimeout, initialPlayers,
} = {}) {
  if (!container?.ownerDocument) throw new TypeError("Retro Combat requires a container");
  const doc = container.ownerDocument;
  const abort = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: abort.signal });
  container.classList.add("rc-root");container.setAttribute("data-xc-party-game-art","true");
  container.innerHTML = markup();
  const $ = (key) => container.querySelector(`[data-rc="${key}"]`);
  const credits=createPartyGameCredits(doc,container,"retro");credits.addButton(container.querySelector(".rc-header-controls"));
  const game = $("game");
  const activationLink=createBoardActivationLink(doc,container.querySelector(".rc-control-tray"));
  const lobbyActivationLink=createBoardActivationLink(doc,container.querySelector(".rc-start-actions"));
  function clearActivation(){setBoardActivationLink(activationLink,"");setBoardActivationLink(lobbyActivationLink,"");}
  function showActivation(input,status){if(status.status==="stopped")return;setBoardActivationLink(activationLink,input,status.faultCode);setBoardActivationLink(lobbyActivationLink,input,status.faultCode);}
  $("roster-art").src = RETRO_ROSTER;
  let roster = asRoster(initialPlayers), state = null, live = null, boardMode = false;
  let disposed = false, generation = 0, serial = 0, importEpoch = 0;
  let boardInfo = {}, visualStage = null, flushing = false, stopMusicOnIdle = false;
  let display = null, finishPromptKey = null, victoryPrompt = null, presentedAction = null;
  const visualQueue = [];
  const audio = createRetroCombatAudio(windowRef);
  function safely(task) { try { Promise.resolve(task()).catch(() => {}); } catch { /* Audio must never alter gameplay. */ } }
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
  function visualSnapshot(snapshot) { return { health: [...snapshot.health], wins: [...snapshot.wins], round: snapshot.round, stage: snapshot.stage }; }
  function visitKey(snapshot) { return `${snapshot.generation}:${snapshot.visit?.id}`; }
  function visualPhase(job, phase) {
    if (!state || disposed || job.snapshot?.generation !== state.generation) return false;
    if (job.action === "stage" && phase === "start") {
      display = visualSnapshot(job.snapshot); finishPromptKey = null; victoryPrompt = null;
    } else if (job.event?.type === "dart" && phase === "impact") {
      display = { ...(display ?? visualSnapshot(job.snapshot)), health: [...job.snapshot.health] };
    } else if (job.action === "ko" && phase === "start") {
      display = { ...(display ?? visualSnapshot(job.snapshot)), wins: [...job.snapshot.wins] };
    } else if (job.action === "prompt" && phase === "prompt") {
      if (state.status !== "waiting-finisher" || visitKey(state) !== visitKey(job.snapshot)) return false;
      finishPromptKey = visitKey(job.snapshot);
    } else if (job.action === "finish" && phase === "start") {
      finishPromptKey = null; victoryPrompt = null;
    } else if (job.action === "win" && phase === "end") {
      victoryPrompt = { ...job.victory, round: job.snapshot.round };
    }
    if (phase === "start" || phase === "impact" || phase === "prompt" || phase === "end") render();
    return true;
  }
  const animation = createRetroCombatAnimation({ container, windowRef, audio, now, schedule, unschedule, onIdle: visualIdle, onPhase: visualPhase });
  function clearVisual() {
    visualQueue.length = 0; stopMusicOnIdle = false; visualStage = null;
    animation.reset(); audio.cancelTransient(); audio.stopMusic(); display = null; finishPromptKey = null; victoryPrompt = null; presentedAction = null;
  }
  function isAnimating() { return visualQueue.length > 0 || animation.isAnimating(); }

  function renderRoster() {
    const list=$("roster");list.replaceChildren();
    roster.forEach((p,index)=>{
      const fighter=doc.createElement("select");fighter.className="xc-party-player-extra";fighter.setAttribute("aria-label",`Fighter Spieler ${index+1}`);fighter.append(...RETRO_COMBAT_FIGHTERS.map(id=>option(id,FIGHTER_NAMES[id])));fighter.value=p.fighter;
      on(fighter,"change",()=>{roster[index].fighter=fighter.value;});
      const {row}=createPartyPlayerEditor({documentRef:doc,player:p,slot:index+1,listen:on,extraControl:fighter,rowClass:"rc-player-editor",onChange(next){roster[index]={...next,fighter:fighter.value};}});
      list.append(row);
    });
  }

  function replaceNumbers(key, values, missing = null) {
    const el = $(key);
    el.replaceChildren(...values.map(n => { const span = doc.createElement("span"); const checked = missing !== null && !missing.includes(n); span.className = checked ? "rc-number is-perfect-hit" : "rc-number"; span.textContent = n; if(checked)span.setAttribute("aria-label",`${n}, bereits für Perfect Combo getroffen`); return span; }));
  }

  function render() {
    if (!state || disposed) return;
    const view = retroCombatPresentation(state, { boardMode, boardStatus: boardInfo.status, boardOwner: boardInfo.owner, boardNotice: boardInfo.message });
    const visual = display ?? visualSnapshot(state);
    state.players.forEach((p, i) => {
      text(`name-${i}`, p.name); text(`fighter-name-${i}`, FIGHTER_NAMES[p.fighter]); text(`health-${i}`, visual.health[i]);
      $(`health-bar-${i}`).style.width = `${visual.health[i]}%`;
      $(`hp-${i}`).classList.toggle("is-active", i === state.activePlayerIndex);
      text(`wins-${i}`, `${visual.wins[i]} RUNDENSIEG${visual.wins[i] === 1 ? "" : "E"}`);
      $(`fighter-${i}`).alt = FIGHTER_NAMES[p.fighter];
    });
    text("round", `ROUND ${visual.round || 1}`); text("arena", ARENA_NAMES[visual.stage] ?? "Arena");
    text("match-info", `BEST OF ${state.bestOf} · ${view.difficulty.toUpperCase()}`);
    text("active", view.player.name); $("stage").dataset.activePlayer = String(view.playerIndex);
    const perfect = view.perfect; const eligible = perfect.possible || perfect.achieved;
    replaceNumbers("attack", view.targets.attack, eligible ? perfect.missingTargets : null); replaceNumbers("recovery", view.targets.recovery);
    const perfectLabel = perfect.achieved ? "PERFECT 3/3 ✓" : perfect.possible ? `PERFECT ${perfect.hits}/3` : "PERFECT –";
    text("perfect", perfectLabel); $("perfect").classList.toggle("is-earned",perfect.achieved); $("perfect").classList.toggle("is-unavailable",!eligible);
    $("perfect").title = perfect.achieved ? "Perfect Combo erreicht: bis zu 10 HP Zusatzschaden" : perfect.possible ? `Noch ${3-perfect.hits} Angriffstreffer${perfect.missingTargets.length ? `; fehlende Ziele: ${perfect.missingTargets.join(", ")}` : ""}` : "In dieser Aufnahme nicht mehr möglich";
    $("full").hidden = visual.health[state.activePlayerIndex] !== 100;
    $("darts").replaceChildren(...Array.from({ length: 3 }, (_, i) => {
      const d = view.darts[i]; const slot = doc.createElement("span");
      slot.className = `rc-number rc-dart${d ? ` is-${d.kind}` : ""}`; slot.textContent = d?.kind === "finisher" ? "FIN" : d?.segment ?? "–";
      slot.setAttribute("aria-label", `Dart ${i + 1}: ${d?.segment ?? "offen"}${d?.kind === "finisher" ? ", kosmetischer Finisher" : ""}`);
      return slot;
    }));
    const safety = state.status === "paused" || (boardMode && (["fault", "paused", "stopped", "starting"].includes(boardInfo.status) || boardInfo.owner === "handoff" || state.status === "waiting-board-empty"));
    let headline = "", detail = "";
    if (safety) { headline = view.prompt; detail = view.detail; }
    else if (state.status === "waiting-finisher" && finishPromptKey === visitKey(state)) { headline = view.prompt; detail = view.detail; }
    else if (victoryPrompt && (victoryPrompt.round === visual.round)) { headline = victoryPrompt.title; detail = victoryPrompt.detail; }
    $("prompt").hidden = !headline; text("prompt-title", headline); text("prompt-detail", detail);
    const actionTitle = state.status === "waiting-finisher" && !safety && finishPromptKey !== visitKey(state) ? "TREFFER WIRD ANGEZEIGT" : view.actionTitle;
    const actionDetail = actionTitle === "TREFFER WIRD ANGEZEIGT" ? "Der Treffer wird animiert." : view.actionDetail;
    const action = `${actionTitle}|${actionDetail}`;
    if (presentedAction !== action) { presentedAction = action; text("action-title", actionTitle); text("action-detail", actionDetail); }
    $("action").classList.toggle("is-safety", safety || state.status === "waiting-takeout");
    $("sim").hidden = boardMode; $("segment").disabled = !view.canDart; $("fire").disabled = !view.canDart;
    for (const control of $("quick").querySelectorAll("button")) control.disabled = !view.canDart;
    $("takeout").disabled = !view.canTakeout;
    $("undo").hidden = boardMode || !view.darts.length || !PLAYABLE.has(state.status) || view.bot || view.darts.at(-1)?.kind === "finisher";
    $("pause").hidden = !PLAYABLE.has(state.status) || (boardMode && boardInfo.status !== "playing");
    $("pause").textContent = boardMode ? "Board-Verbindung stoppen" : "Pause";
    $("resume").hidden = boardMode || state.status !== "paused";
    $("replay").hidden = !((view.ended && !!victoryPrompt) || (boardMode && ["fault", "stopped"].includes(boardInfo.status)));
    $("replay").textContent = view.ended ? "Rematch" : "Partie neu starten";
  }

  function apply(result) {
    if (disposed) return;
    const previous = state;
    if (production && isNativeRouteBlocked(windowRef?.location)) { onClose?.(); return; }
    state = result.state;
    const correction = result.events.some(e => ["visit-rebuilt", "paused", "resumed", "quit", "reset"].includes(e.type));
    if (correction) { bots.stop(); clearVisual(); display = visualSnapshot(state); if (state.finisherPending) finishPromptKey = visitKey(state); if (state.finisherPlayed && state.roundWinner !== null) victoryPrompt = { ...retroVictoryFeedback(state, state.roundWinner), round: state.round }; }
    let snapshot = previous?.round !== state.round ? previous ?? state : state;
    for (const event of result.events) {
      if (event.type === "round-start") snapshot = state;
      // Preserve the defeated fighter's round for any finish event preceding a new round.
      visualQueue.push({ event, snapshot: event.type === "dart" ? state : snapshot });
    }
    if (state.status === "series-over") stopMusicOnIdle = true;
    if (correction && state.stage && state.status !== "paused" && state.status !== "quit") {
      animation.enqueue({type:"visit-rebuilt"},state); visualStage = state.stage; animation.setStage(state.stage); safely(() => audio.music(state.stage));
    }
    render(); flushVisual();
    if (!boardMode) bots.sync();
  }
  function dispatch(type, data = {}) {
    if (!state) return;
    const player = activePlayer();
    const result = reduceRetroCombat(state, { type, id: `ui:${state.generation}:${++serial}`, generation: state.generation,
      visitId: state.visit?.id, playerId: player.id, source: player.kind, dartIndex: state.visit?.darts.length, ...data });
    if (result.state !== state) apply(result);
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
    live?.stop(); live = null; bots.stop(); boardInfo = {};
  }
  function prepareState(replay) {
    if (replay && state?.status === "series-over") {
      generation = Math.max(generation, state.generation);
      const next = reduceRetroCombat(state, { type: "rematch", id: `ui:${state.generation}:${++serial}`, generation: state.generation, confirmed: true }).state;
      generation = next.generation; return next;
    }
    const clean = roster.map(p => ({ ...p, name: p.name.trim() }));
    generation = Math.max(generation, state?.generation ?? 0) + 1;
    return createRetroCombatState({ players: clean, difficulty: $("difficulty").value,
      bestOf: Number($("best-of").value), seed: Math.floor(random() * 0x100000000) >>> 0, generation });
  }
  function start(mode, replay = false) {
    clearActivation();
    if (disposed) return;
    if (production && isNativeRouteBlocked(windowRef?.location)) { notice("Bitte zuerst die native Lobby oder das native Match verlassen."); return; }
    if (mode === "board") {
      if (!boardEndpoint($("board-ip").value)) { notice("Bitte eine gültige private IPv4-Adresse des Board Managers eingeben."); return; }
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
    setBoardActivationLink(activationLink,"");
    importEpoch++; state = null; stopInputs(); clearVisual();
    boardMode = false; game.hidden = true; $("lobby").hidden = false; $("quit").hidden = true; container.classList.remove("is-in-game");
    delete container.dataset.boardStatus; delete container.dataset.boardOwner;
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
    try { raw = await fetchLobby(lobbyId); } catch { if (!disposed && importEpoch === epoch) notice("Native Lobby konnte nicht gelesen werden."); return; }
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
      renderRoster(); list.replaceChildren();
      notice("Zwei Teilnehmer übernommen. Native Lobby ohne Spielstart verlassen.");
    });
    list.append(accept); notice("Wähle die beiden Teilnehmertypen ausdrücklich aus.");
  }

  on($("start"), "click", () => start("simulation"));
  on($("board-start"), "click", () => start("board"));
  on($("board-ip"),"input",clearActivation);
  on($("native-import"), "click", importRoster);
  on($("quit"), "click", quit);
  on($("close"), "click", () => { quit(); onClose?.(); });
  on($("dart-form"), "submit", event => { event.preventDefault(); fire($("segment").value); });
  on($("quick"), "click", event => { const control = event.target.closest("button[data-segment]"); if (control && !control.disabled) fire(control.dataset.segment); });
  on($("takeout"), "click", () => { if (state && retroCombatPresentation(state, { boardMode }).canTakeout) dispatch("takeout", { empty: true, confirmed: true }); });
  on($("undo"), "click", () => {
    if (!boardMode && state && PLAYABLE.has(state.status) && activePlayer().kind === "human" &&
      state.visit?.darts.length && state.visit.darts.at(-1).kind !== "finisher") dispatch("undo-last", { dartIndex: state.visit.darts.length - 1 });
  });
  on($("pause"), "click", () => { if (boardMode) live?.pause(); else dispatch("pause"); });
  on($("resume"), "click", () => { if (!boardMode && state?.status === "paused") { dispatch("resume", { confirmed: true }); if (state?.stage) { visualStage = state.stage; animation.setStage(state.stage); safely(() => audio.music(state.stage)); } } });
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
  $("board-settings").hidden = !production; $("board-start").hidden = !production; $("close").hidden = !production;
  if (production) $("board-ip").value = loadBoardPreference(windowRef);
  renderRoster();

  return { getState: () => state, dispose() {
    if (disposed) return;
    disposed = true; importEpoch++; abort.abort(); stopInputs(); visualQueue.length = 0;
    credits.dispose(); animation.dispose(); audio.dispose(); container.replaceChildren(); container.classList.remove("rc-root","is-in-game");container.removeAttribute("data-xc-party-game-art");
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
  let capturedToken = "", game = null;
  const unsubscribe = installAuthBridge({ documentRef, windowRef, signal: abort.signal,
    onCapture(detail) { if (detail.token) capturedToken = detail.token; } });
  const api = createCannonClashApiClient({ getToken: () => capturedToken, gmRequest: context.gmRequest, fetchImpl: windowRef?.fetch?.bind(windowRef) });
  const shellStyle=documentRef.createElement("style");shellStyle.textContent=RETRO_COMBAT_SHELL_STYLE;(documentRef.head || documentRef.body).append(shellStyle);
  const shell = documentRef.createElement("section"); shell.className = "rc-shell"; shell.hidden = true; documentRef.body.append(shell);
  const launcher = documentRef.createElement("button"); launcher.type = "button"; launcher.textContent = "Retro Combat · Native Spieler";
  launcher.style.cssText = "position:fixed;right:16px;bottom:112px;z-index:2000;padding:8px 12px;"; documentRef.body.append(launcher);
  const close = () => {try{game?.dispose();}finally{game=null;shell.hidden=true;shell.replaceChildren();releasePartyGameOverlay(documentRef,shell);update();}};
  const open = () => {
    if (!shell.hidden||!claimPartyGameOverlay(documentRef,shell)) return;
    try{game=mountRetroCombatDemo(shell,{production:true,windowRef,gmRequest:context.gmRequest,fetchLobby:id=>api.fetchLobby(id),onClose:close});shell.hidden=false;update();}catch(error){close();throw error;}
  };
  const tile = createRetroCombatTileReplacer({ documentRef, windowRef, onOpen: open }); tile.start();
  function update() { launcher.hidden = !currentNativeLobbyId(windowRef?.location) || !shell.hidden; }
  const stopRoute = observeNativeGameRoute({ windowRef, onChange({ blocked }) { if (blocked && game?.getState()) close(); else update(); } });
  launcher.addEventListener("click", open, { signal: abort.signal });
  const timer = windowRef?.setInterval?.(update, 500); update();
  return () => { stopRoute(); close(); abort.abort(); unsubscribe(); tile.disconnect();
    if (timer != null) windowRef?.clearInterval?.(timer); shell.remove(); shellStyle.remove(); launcher.remove(); mountedDocuments.delete(documentRef); };
}
export const initialize = mountRetroCombat;
export const mount = mountRetroCombat;
