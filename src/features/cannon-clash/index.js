import {installArcadePractice} from "../../shared/party-games/arcade-practice.js";
import {isNativeRouteBlocked as isPracticeNativeRouteBlocked} from "../vault-cracker/live/native-route-guard.js";
import { createRetroFullscreenSession } from "../retro-combat/fullscreen-session.js";
import { installArcadeKeys } from "../../shared/party-games/arcade-keys.js";
import { estimateCannonClashDuration, parseCannonClashSegment, CANNON_CLASH_TACTIC_VISIT_CAP } from "../../domain/cannon-clash-match.js";
import { arcadeHighlightEntries, mountArcadeHighlightCard } from "../../shared/party-games/arcade-highlights.js";
import { registerArcadeTournamentGame,lockArcadeTournamentLobby } from "../../shared/party-games/arcade-tournament.js";
import { rankingByWinners } from "../../domain/arcade-tournament.js";
import { registerArcadeHelp } from "../../shared/party-games/arcade-help.js";
import { createPartyGameCredits } from "../../shared/party-games/audio-credits.js";
import { createVaultCrackerMusic } from "../vault-cracker/music.js";
import { RETRO_MUSIC } from "../retro-combat/assets.js";
import { PARTY_MUSIC_STREAMS } from "../../shared/party-games/licensed-audio.js";
import { createBoardActivationLink, setBoardActivationLink } from "../../shared/party-games/board-activation-link.js";
import { claimPartyGameOverlay, releasePartyGameOverlay } from "../../shared/party-games/overlay-owner.js";
import { createPartyPlayerEditor, partyParticipantOptions } from "../../shared/party-games/player-editor.js";
import {
  ATTAINABLE_DART_SCORES,
  createCannonClashController,
  DEMO_PLAYERS,
  randomAttainableScore,
  randomCannonClashDart,
} from "./logic.js";
import { chooseCannonClashBotTargetR5 } from "./bot-tactics.js";
import { createCannonClashAudio } from "./audio.js";
import { buildCannonClashOverlay, renderOverlay, renderVisitFeedback } from "./overlay.js";
import { createCannonClashTileReplacer } from "./tile-replacer.js";
import { STYLE_ID, buildStyleText } from "./style.js";
import { installAuthBridge } from "./live/auth-bridge.js";
import { createCannonClashApiClient } from "./live/api-client.js";
import { createCannonClashLiveAdapter } from "./live/live-adapter.js";
import { boardEndpoint, createBoardAdapter, loadBoardPreference, saveBoardPreference } from "./live/board-adapter.js";
import { createBotTurnCoordinator } from "../../shared/party-games/bot-engine.js";
import { balancedTeams, currentNativeLobbyId, localPlayer, nativeLobbyCandidates, shuffleRoster } from "../../shared/party-games/player-roster.js";

const DEMO_INFO_TEXT = "Cannon Clash · Demo – kein Live-Spiel · Klick auf einen freien Dart-Slot wirft einen simulierten Dartwert";
const DEMO_READY_INFO_TEXT = "Cannon Clash · Demo – kein Live-Spiel · Klicke auf „Spiel starten“, danach auf die freien Dart-Slots.";
const LIVE_INFO_TEXT = "Cannon Clash · Live – Stand aus dem echten Autodarts-Match (nur Anzeige)";

export const FEATURE_KEY = "cannon-clash";
export const CONFIG_KEY = "cannonClash";
const mountedDocuments = new WeakSet();

function createButton(documentRef, label, onClick, className = "", signal) {
  const button = documentRef.createElement("button");
  button.type = "button";
  button.textContent = label;
  if (className) {
    button.className = className;
  }
  button.addEventListener("click", onClick, signal ? { signal } : undefined);
  return button;
}

function createElement(documentRef, tagName, className = "", textContent = "") {
  const node = documentRef.createElement(tagName);
  if (className) {
    node.className = className;
  }
  if (textContent) {
    node.textContent = textContent;
  }
  return node;
}

function liveTextFor(view) {
  const state = view.state;
  if (!state) {
    return "";
  }
  if (state.phase === "finished" && state.draw) return "Spiel beendet. Unentschieden.";
  if (state.phase === "finished" && state.winner) {
    return `Spiel beendet. Team ${state.winner === "blue" ? "Blau" : "Rot"} gewinnt.`;
  }
  if (view.notice) {
    return view.notice;
  }
  if (state.currentVisit) {
    const player = state.players?.find((entry) => entry.id === state.currentVisit.playerId);
    const blueName = state.players?.find((entry) => entry.id === state.teams?.blue?.playerIds?.[0])?.name ?? "Blau";
    const redName = state.players?.find((entry) => entry.id === state.teams?.red?.playerIds?.[0])?.name ?? "Rot";
    return `${player?.name ?? state.currentVisit.playerId}, Dart ${Math.min(state.dartsPerVisit,state.currentVisit.darts.length + 1)} von ${state.dartsPerVisit}. ${blueName}: ${state.teams.blue.xp} XP, ${redName}: ${state.teams.red.xp} XP.`;
  }
  const next = state.players?.find((entry) => entry.id === state.teams?.[state.activeTeam]?.playerIds?.[state.teams?.[state.activeTeam]?.nextPlayerIndex??0]);
  return `Nächster Wurf: ${next?.name ?? "Spieler"}.`;
}

function setBarFill(bar, fraction) {
  if (!bar?.style?.setProperty) {
    return;
  }
  bar.style.setProperty("width", `${Math.max(0, Math.min(100, fraction * 100))}%`);
}

function hudTeamName(state, team, fairFinal, isActive, name) {
  if (fairFinal) {
    const winnerPrefix = state.winner === team ? "Sieger · " : "";
    const teamName = team === "blue" ? "Team Blau" : "Team Rot";
    return winnerPrefix + teamName;
  }
  return isActive ? `▶ ${name}` : name;
}

function tacticTargetLabel(visit) {
  return visit.target === 25 ? "BULL" : visit.target;
}

export function initializeCannonClash(context = {}) {
  const documentRef = context.documentRef || (typeof document !== "undefined" ? document : null);
  const windowRef = context.windowRef || (globalThis.window !== undefined ? globalThis.window : null);
  const domGuards = context.domGuards;
  const config = context.config;

  if (!documentRef || !domGuards || !documentRef.body) {
    return () => {};
  }

  const featureConfig = config && typeof config.getFeatureConfig === "function"
    ? config.getFeatureConfig(CONFIG_KEY)
    : null;
  if (featureConfig?.enabled !== true) {
    return () => {};
  }
  if (mountedDocuments.has(documentRef)) {
    return () => {};
  }
  mountedDocuments.add(documentRef);

  const abortController = typeof AbortController !== "undefined" ? new AbortController() : null;
  const signal = abortController?.signal;

  domGuards.ensureStyle(STYLE_ID, buildStyleText());
  const overlay = buildCannonClashOverlay(documentRef);
  // Hidden until the demo tile in the game menu is clicked.
  overlay.root.classList.add("xc-cc-hidden");
  documentRef.body.appendChild(overlay.root);
  const fullscreen=createRetroFullscreenSession(documentRef,overlay.root);
  const credits = createPartyGameCredits(documentRef, overlay.root, "cannon");
  const audio = createCannonClashAudio(windowRef);
  const music = createVaultCrackerMusic(windowRef,{encoded:RETRO_MUSIC.foundry,tracks:PARTY_MUSIC_STREAMS.cannon,fallbackGain:.861,storageKey:"autodarts-xconfig.cannon-clash.music"});
  const showDemo = () => {
    if(!claimPartyGameOverlay(documentRef,overlay.root))return false;
    void audio.unlock();
    overlay.root.classList.remove("xc-cc-hidden");
    liveLaunchButton.classList.add("xc-cc-live-launch--hidden");
    // In live mode the lobby is meaningless; only reveal the overlay.
    if (!liveMode && !boardMode) {
      showLobby();
    }
    return true;
  };
  let tournamentSession=null,tournamentPrevious=null;
  const hideDemo = () => {
    practice?.close();
    credits.close();
    fullscreen.leave();paused=false;resumePending=false;
    audio.stop();music.stop();
    overlay.root.classList.add("xc-cc-hidden");
    releasePartyGameOverlay(documentRef,overlay.root);
    liveLaunchButton.classList.toggle("xc-cc-live-launch--hidden", !liveMode);
    if(tournamentSession){const session=tournamentSession;tournamentSession=null;
      restoreStandalone();
      gameMode.disabled=false;finishMode.disabled=false;shuffleButton.disabled=false;nativeButton.disabled=false;boardButton.hidden=false;startBattleButton.hidden=false;lobby.querySelector(".xc-at-label")?.remove();showLobby();session.closed();}
  };
  const liveLaunchButton = createButton(documentRef, "Cannon Clash · Live-Ansicht", showDemo,
    "xc-cc-live-launch xc-cc-live-launch--hidden", signal);
  documentRef.body.appendChild(liveLaunchButton);

  const motionQuery = typeof windowRef?.matchMedia === "function"
    ? windowRef.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  // ----- Bottom HUD (team panels, turn panel, actions, demo info) -----
  const hud = createElement(documentRef, "div", "xc-cc-hud");
  const hudPanels = createElement(documentRef, "div", "xc-cc-hud-panels");

  function playerPanel(team, title) {
    const panel = createElement(documentRef, "div", `xc-cc-hud-panel xc-cc-hud-panel--${team}`);
    const row = createElement(documentRef, "div", "xc-cc-hud-team-row");
    const name = createElement(documentRef, "span", `xc-cc-hud-team xc-cc-hud-team--${team}`, title);
    const xp = createElement(documentRef, "span", "xc-cc-hud-xp", "0 / 0 XP");
    row.appendChild(name);
    row.appendChild(xp);
    const bar = createElement(documentRef, "div", `xc-cc-hud-bar xc-cc-hud-bar--${team}`);
    const fill = createElement(documentRef, "span", "xc-cc-hud-bar-fill");
    bar.appendChild(fill);
    panel.appendChild(row);
    panel.appendChild(bar);
    return { panel, name, xp, fill, bar };
  }

  const blueHud = playerPanel("blue", "Spieler 1");
  const redHud = playerPanel("red", "Spieler 2");

  const turnPanel = createElement(documentRef, "div", "xc-cc-hud-panel xc-cc-hud-panel--turn");
  const tacticalHud=createElement(documentRef,"p","xc-cc-tactic-hud","");
  tacticalHud.setAttribute("role","status");
  turnPanel.appendChild(tacticalHud);
  const slotsRow = createElement(documentRef, "div", "xc-cc-hud-slots");
  // True while a real Autodarts match is being mirrored read-only; demo
  // actions (slot darts, turn controls, Rückgängig) are disabled in that case.
  let liveMode = false;
  let boardMode = false;
  let boardAdapter = null;
  let boardNotice = "";
  let boardFailed = false;
  let boardHandoffAfterRequest = null;
  let botVisit = null;
  let paused=false, resumePending=false;
  // Darts of a completed visit, kept on display until "Pfeile abgezogen" simulates
  // pulling the darts out of the board (the real take-out wait).
  let pendingResultDarts = null;
  const slotButtons = [];
  for (let index = 0; index < 3; index += 1) {
    const slot = createButton(documentRef, "—", () => {
      if (liveMode || boardMode || botVisit || paused) {
        return;
      }
      const darts = controller.getState()?.currentVisit?.darts ?? [];
      if (index < darts.length) {
        // Filled slot: only the last dart can be corrected (like the real
        // game). Tools-for-Autodarts style: click the slot to pick a value.
        if (index === darts.length - 1) {
          openCorrection(index);
        }
        return;
      }
      // Board simulation: a click on a free slot fires a random
      // attainable dart value, like an autoscoring board would.
      closeCorrection();
      if (controller.getState()?.play?.tactics) {
        const dart=randomCannonClashDart();
        submitDart(dart.score,false,dart.segment);
      } else submitDart(randomAttainableScore());
    }, "xc-cc-hud-slot", signal);
    slotsRow.appendChild(slot);
    slotButtons.push(slot);
  }
  function submitDart(score, correcting = false, segment=null) {
    const visit = controller.getState()?.currentVisit;
    const result = correcting ? controller.replaceLastDart(score,segment) : controller.applyScore(score,segment);
    if (visit && !result.state?.currentVisit) {
      // The domain closes the visit on a win too, including a corrected dart.
      pendingResultDarts = [...(correcting ? visit.darts.slice(0, -1) : visit.darts), score];
    }
    if (result.state?.phase === "finished") {
      stopBotTurn();
      if (boardMode) {
        boardAdapter?.stop();
        setBoardNotice("Board (experimentell) · Partie beendet.");
      }
    }
    updateHud(true);
  }

  // Fourth field: the visit sum as a display chip (label + big number).
  const visitTotal = createElement(documentRef, "div", "xc-cc-hud-slot xc-cc-hud-slot--total");
  visitTotal.setAttribute("role", "group");
  const visitTotalValue = createElement(documentRef, "span", "xc-cc-hud-slot--total-value", "0");
  visitTotalValue.setAttribute("aria-hidden", "true");
  visitTotal.appendChild(visitTotalValue);

  // Expose the true sum immediately. Only the visual readout interpolates.
  let totalFrame = null;
  function showTotal(total, animate) {
    const from = Number(visitTotalValue.getAttribute("data-count") ?? visitTotalValue.textContent);
    if (totalFrame !== null) windowRef.cancelAnimationFrame(totalFrame);
    totalFrame = null;
    visitTotal.setAttribute("aria-label", `Summe der Würfe: ${total}`);
    visitTotalValue.textContent = String(total);
    visitTotalValue.removeAttribute("data-count");
    if (!animate || total === from || motionQuery?.matches || !windowRef?.requestAnimationFrame) return;

    const start = windowRef.performance.now();
    const tick = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / 320));
      if (!Number.isFinite(t) || t >= 1 || motionQuery?.matches) {
        visitTotalValue.removeAttribute("data-count");
        totalFrame = null;
        return;
      }
      visitTotalValue.setAttribute("data-count", String(Math.round(total + (from - total) * (1 - t) ** 3)));
      totalFrame = windowRef.requestAnimationFrame(tick);
    };
    tick(start);
  }

  slotsRow.appendChild(visitTotal);
  turnPanel.appendChild(slotsRow);

  hudPanels.appendChild(blueHud.panel);
  hudPanels.appendChild(turnPanel);
  hudPanels.appendChild(redHud.panel);
  hud.appendChild(hudPanels);

  const actions = createElement(documentRef, "div", "xc-cc-hud-actions");
  const actionOptions=createElement(documentRef,"details","xc-cc-action-options");
  actionOptions.appendChild(createElement(documentRef,"summary","","Optionen"));
  // The turn button ends the current player's set (early take-out is announced in
  // the banner) and calls up the next player. Beenden ends the battle
  // and returns to the pre-battle lobby. Dart correction happens by
  // clicking the last dart slot; there is no Reset button.
  const startVisitButton = createButton(documentRef, "Spiel starten", () => {
    if (liveMode || boardMode || botVisit || paused) {
      return;
    }
    pendingResultDarts = null;
    controller.nextTurn();
    settleCompletedMatch();
    syncBotTurn();
    updateHud();
  }, "xc-cc-primary", signal);
  const undoButton = createButton(documentRef, "Rückgängig", () => {
    if (liveMode || boardMode || botVisit || paused) {
      return;
    }
    pendingResultDarts = null;
    botCoordinator.stop();
    controller.undo();
    syncBotTurn();
    updateHud();
  }, "", signal);
  const endBattleButton = createButton(documentRef, "Beenden", () => liveMode ? hideDemo() : showEndConfirm(), "", signal);
  const pauseButton=createButton(documentRef,"Pause",()=>{
    if(liveMode||boardFailed||controller.getState()?.phase==="finished")return;
    if(boardMode){
      if(paused){if(boardAdapter?.resumeManual()){resumePending=true;setBoardNotice("Warte auf identischen Board-Zustand …");updateHud();}}
      else boardAdapter?.pauseManual();
    } else if(paused) resumeLocal();
    else pauseLocal();
  },"",signal);
  [startVisitButton, pauseButton, endBattleButton].forEach(button=>actions.appendChild(button));
  actionOptions.appendChild(undoButton);
  actions.appendChild(actionOptions);
  hud.appendChild(actions);

  const soundControls = [];
  function syncSoundControls() {
    const prefs = audio.getPreferences();
    const mp=music.getPreferences();
    for (const { mute, volume, musicToggle, musicVolume } of soundControls) {
      mute.textContent = prefs.muted ? "Ton aus" : "Ton an";
      mute.setAttribute("aria-pressed", String(!prefs.muted));
      volume.value = String(Math.round(prefs.volume * 100));
      musicToggle.textContent=mp.enabled?"Musik an":"Musik aus";musicToggle.setAttribute("aria-pressed",String(mp.enabled));musicVolume.value=String(Math.round(mp.volume*100));
    }
  }
  function addSoundControls(parent) {
    const controls = createElement(documentRef, "div", "xc-cc-sound-controls");
    const mute = createButton(documentRef, "Ton an", () => {
      audio.update({ muted: !audio.getPreferences().muted });
      void audio.unlock();
      syncSoundControls();
    }, "", signal);
    const volume = createElement(documentRef, "input");
    volume.type = "range";
    volume.min = "0";
    volume.max = "100";
    volume.step = "5";
    volume.setAttribute("aria-label", "Cannon Clash Lautstärke");
    volume.addEventListener("input", () => {
      audio.update({ volume: Number(volume.value) / 100 });
      void audio.unlock();
      syncSoundControls();
    }, signal ? { signal } : undefined);
    controls.appendChild(mute);
    controls.appendChild(volume);
    const musicToggle=createButton(documentRef,"Musik an",()=>{const enabled=!music.getPreferences().enabled;music.update({enabled});if(enabled&&lobby.classList.contains("xc-cc-lobby--hidden")&&!overlay.root.classList.contains("xc-cc-hidden")&&controller.getState()?.phase!=="finished"){void music.start();}syncSoundControls();},"",signal);
    const musicVolume=createElement(documentRef,"input");musicVolume.type="range";musicVolume.min="0";musicVolume.max="100";musicVolume.step="5";musicVolume.setAttribute("aria-label","Cannon Clash Musiklautstärke");musicVolume.addEventListener("input",()=>{music.update({volume:Number(musicVolume.value)/100});syncSoundControls();},signal?{signal}:undefined);
    controls.appendChild(musicToggle);controls.appendChild(musicVolume);
    credits.addButton(controls);
    parent.appendChild(controls);
    soundControls.push({ mute, volume, musicToggle, musicVolume });
    syncSoundControls();
  }
  addSoundControls(actionOptions);
  overlay.root.addEventListener("pointerdown", () => { void audio.unlock(); }, signal ? { signal } : undefined);
  overlay.root.addEventListener("keydown", () => { void audio.unlock(); }, signal ? { signal } : undefined);

  // Confirmation for "Beenden": ask before throwing away the battle.
  const endConfirm = createElement(documentRef, "div", "xc-cc-confirm");
  endConfirm.classList.add("xc-cc-confirm--hidden");
  const endConfirmCard = createElement(documentRef, "div", "xc-cc-confirm__card");
  endConfirmCard.appendChild(createElement(documentRef, "h3", "xc-cc-confirm__title", "Partie beenden?"));
  endConfirmCard.appendChild(createElement(
    documentRef,
    "p",
    "xc-cc-confirm__text",
    "Die aktuelle Partie wird verworfen und du gehst zurück zur Spieler-Auswahl.",
  ));
  const endConfirmActions = createElement(documentRef, "div", "xc-cc-confirm__actions");
  const endConfirmYes = createButton(documentRef, "Ja, beenden", () => {
    hideEndConfirm();
    if(tournamentSession){closeTournamentCannon();return;}
    if (liveMode) {
      // Live mode is read-only; just hide the overlay.
      hideDemo();
      return;
    }
    stopBotTurn();
    stopBoard();
    liveAdapter.start();
    pendingResultDarts = null;
    controller.startMatch(
      lobbyPlayers.map((player) => ({ id: player.id, name: player.name })),
      lobbyTeams(),
      lobbyXpPerPlayer,
    );
    showLobby();
    updateHud();
  }, "xc-cc-primary", signal);
  const endConfirmNo = createButton(documentRef, "Abbrechen", () => { hideEndConfirm(); botCoordinator.sync(); }, "", signal);
  endConfirmActions.appendChild(endConfirmYes);
  endConfirmActions.appendChild(endConfirmNo);
  endConfirmCard.appendChild(endConfirmActions);
  endConfirm.appendChild(endConfirmCard);
  overlay.root.appendChild(endConfirm);

  function showEndConfirm() {
    botCoordinator.stop();
    endConfirm.classList.remove("xc-cc-confirm--hidden");
  }

  function hideEndConfirm() {
    endConfirm.classList.add("xc-cc-confirm--hidden");
  }

  const live = createElement(documentRef, "p", "xc-cc-live");
  live.setAttribute("aria-live", "polite");
  live.setAttribute("role", "status");
  hud.appendChild(live);

  const demoInfo = createElement(
    documentRef,
    "p",
    "xc-cc-demo-info",
    DEMO_INFO_TEXT
  );
  hud.appendChild(demoInfo);
  const renderHighlights=mountArcadeHighlightCard(hud);
  const gameActivationLink=createBoardActivationLink(documentRef,hud);
  overlay.root.appendChild(hud);

  // ----- Correct-dart popover (adapted from Tools for Autodarts' Quick
  // Correction: click the last dart slot, pick from the board-field
  // neighbours of the current dart in a 3x3 grid, keys 1-9 / 0 / Esc;
  // a free two-digit input covers every value the neighbours miss) -----
  // Dartboard layout, clockwise from the top: numbers in this order,
  // rings inner -> outer: single, triple, double.
  const BOARD_ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const RING_ORDER = ["S", "T", "D"];
  const segmentForScore = (score) => {
    // Scores alone are ambiguous (20 = S20 or D10); decode with the most
    // common bed first: single, then double, then triple.
    if (score === 0) return { bed: "MISS" };
    if (score === 50) return { bed: "BULL" };
    if (score === 25) return { bed: "25" };
    if (score <= 20) return { bed: "S", number: score };
    if (score % 2 === 0 && score / 2 <= 20) return { bed: "D", number: score / 2 };
    return { bed: "T", number: score / 3 };
  };
  const scoreForSegment = (segment) => {
    switch (segment.bed) {
      case "MISS": return 0;
      case "BULL": return 50;
      case "25": return 25;
      case "S": return segment.number;
      case "D": return segment.number * 2;
      case "T": return segment.number * 3;
      default: return 0;
    }
  };
  const segmentLabel = (segment) => {
    if (segment.bed === "S") return String(segment.number);
    if (segment.bed === "D") return `D${segment.number}`;
    if (segment.bed === "T") return `T${segment.number}`;
    return segment.bed;
  };
  const bedClassForSegment = (segment) => {
    if (segment.bed === "T") return "triple";
    if (segment.bed === "D" || segment.bed === "BULL") return "double";
    if (segment.bed === "MISS") return "miss";
    return "single";
  };
  const neighboursForSegment = (segment) => {
    if (segment.bed === "25") {
      // Outer bull touches the whole single ring; offer the top cluster.
      return [{ bed: "BULL" }, { bed: "S", number: 20 }, { bed: "S", number: 1 }, { bed: "S", number: 18 },
        { bed: "S", number: 4 }, { bed: "S", number: 13 }, { bed: "S", number: 6 }, { bed: "S", number: 10 }];
    }
    if (segment.bed === "BULL") {
      return [{ bed: "25" }, { bed: "S", number: 20 }, { bed: "S", number: 1 }, { bed: "S", number: 18 },
        { bed: "S", number: 4 }, { bed: "S", number: 13 }, { bed: "S", number: 6 }, { bed: "S", number: 10 }];
    }
    if (segment.bed === "MISS") {
      // Miss is outside the double ring; offer the top double cluster.
      return [20, 1, 18, 4, 13, 6, 10, 15].map((number) => ({ bed: "D", number }));
    }
    const position = BOARD_ORDER.indexOf(segment.number);
    const prevNumber = BOARD_ORDER[(position + BOARD_ORDER.length - 1) % BOARD_ORDER.length];
    const nextNumber = BOARD_ORDER[(position + 1) % BOARD_ORDER.length];
    const ringIndex = RING_ORDER.indexOf(segment.bed);
    const before = RING_ORDER[(ringIndex + RING_ORDER.length - 1) % RING_ORDER.length];
    const after = RING_ORDER[(ringIndex + 1) % RING_ORDER.length];
    return [
      { bed: after, number: prevNumber },
      { bed: segment.bed, number: prevNumber },
      { bed: before, number: prevNumber },
      { bed: before, number: segment.number },
      { bed: after, number: segment.number },
      { bed: after, number: nextNumber },
      { bed: segment.bed, number: nextNumber },
      { bed: before, number: nextNumber },
    ];
  };
  const correctionPopover = createElement(documentRef, "div", "xc-cc-correction");
  correctionPopover.setAttribute("role", "dialog");
  correctionPopover.setAttribute("aria-label", "Dart korrigieren");
  correctionPopover.classList.add("xc-cc-correction--hidden");
  const correctionHeader = createElement(documentRef, "div", "xc-cc-correction__header", "");
  const correctionConnector = createElement(documentRef, "div", "xc-cc-correction__connector");
  const correctionGrid = createElement(documentRef, "div", "xc-cc-correction__grid");
  const correctionCustom = createElement(documentRef, "div", "xc-cc-correction__custom");
  const correctionInput = documentRef.createElement("input");
  correctionInput.type = "text";
  correctionInput.inputMode = "numeric";
  correctionInput.maxLength = 2;
  correctionInput.placeholder = "0–60";
  correctionInput.setAttribute("aria-label", "Beliebiger Dartwert (0–60)");
  correctionInput.className = "xc-cc-correction__input";
  const correctionApply = createButton(documentRef, "Übernehmen", submitCustomValue, "xc-cc-correction__apply", signal);
  correctionCustom.appendChild(correctionInput);
  correctionCustom.appendChild(correctionApply);
  const correctionError = createElement(documentRef, "p", "xc-cc-correction__error", "");
  correctionPopover.appendChild(correctionHeader);
  correctionPopover.appendChild(correctionGrid);
  correctionPopover.appendChild(correctionCustom);
  correctionPopover.appendChild(correctionError);
  correctionPopover.appendChild(correctionConnector);
  overlay.root.appendChild(correctionPopover);
  let correctionIndex = -1;
  let correctionOpen = false;
  let correctionCurrentScore = null;
  let correctionCurrentSegment=null;
  let correctionCellSegments=[];
  const canonicalSegment = segment => {
    if (segment.bed === "MISS") { return "MISS"; }
    if (segment.bed === "BULL") { return "D25"; }
    if (segment.bed === "25") { return "S25"; }
    return segment.bed + segment.number;
  };
  const segmentFromCanonical = segment => {
    if (segment === "MISS") { return {bed:"MISS"}; }
    if (segment === "D25") { return {bed:"BULL"}; }
    if (segment === "S25") { return {bed:"25"}; }
    return parseCannonClashSegment(segment) ? {bed:segment[0],number:Number(segment.slice(1))} : null;
  };
  let correctionCellScores = [];



  function showCorrectionError(message) {
    correctionError.textContent = message;
    correctionError.classList?.add("xc-cc-correction__error--visible");
  }

  function submitCustomValue() {
    if(controller.getState()?.play?.tactics){
      const raw=String(correctionInput.value).trim().toUpperCase(),segment=raw==="0"?"MISS":raw;
      const parsed=parseCannonClashSegment(segment);
      if(!parsed){showCorrectionError("Für Taktik das genaue Feld eingeben: S16, D8, T20, S25, D25 oder 0.");return;}
      applyCorrection(parsed.score,segment);return;
    }
    const value = Number(correctionInput.value.trim());
    if (!Number.isInteger(value) || !ATTAINABLE_DART_SCORES.includes(value)) {
      showCorrectionError("Nur erreichbare Werte 0–60 (z. B. 60 = Triple 20).");
      return;
    }
    applyCorrection(value);
  }

  function onCorrectionInputKeyDown(event) {
    if (event.key === "Enter") {
      event.preventDefault?.();
      submitCustomValue();
    } else if (event.key === "Escape") {
      closeCorrection();
    }
  }

  correctionInput.addEventListener("keydown", onCorrectionInputKeyDown, signal ? { signal } : undefined);

  function setCorrectingSlot(index) {
    slotButtons.forEach((slot, slotIndex) => {
      slot.classList?.toggle("xc-cc-hud-slot--correcting", slotIndex === index);
    });
  }

  function onCorrectionOutsidePointerDown(event) {
    if (!correctionOpen) return;
    const target = event.target;
    if (!target || correctionPopover.contains(target)) return;
    // Slots handle correction themselves (last dart opens, free dart fires).
    if (target.closest?.(".xc-cc-hud-slot")) return;
    closeCorrection();
  }

  function closeCorrection() {
    if (!correctionOpen) return;
    correctionOpen = false;
    correctionIndex = -1;
    setCorrectingSlot(-1);
    documentRef?.removeEventListener?.("mousedown", onCorrectionOutsidePointerDown);
    correctionInput.value = "";
    correctionError.textContent = "";
    correctionError.classList?.remove("xc-cc-correction__error--visible");
    correctionPopover.classList.add("xc-cc-correction--hidden");
    windowRef?.removeEventListener?.("keydown", onCorrectionKeyDown);
  }

  function applyCorrection(score,segment=null) {
    if (liveMode || boardMode || botVisit || paused) {
      closeCorrection();
      return;
    }
    if (!ATTAINABLE_DART_SCORES.includes(score)) {
      showCorrectionError("Nur erreichbare Werte 0–60 (z. B. 60 = Triple 20).");
      return;
    }
    if (correctionIndex >= 0) {
      submitDart(score, true,controller.getState()?.play?.tactics?segment:null);
    }
    closeCorrection();
  }

  function onCorrectionKeyDown(event) {
    if (!correctionOpen) return;
    if (event.target === correctionInput) return;
    if (event.key === "Escape") {
      closeCorrection();
      return;
    }
    if (event.key === "0") {
      applyCorrection(0,"MISS");
      return;
    }
    const cellNumber = Number(event.key);
    if (Number.isInteger(cellNumber) && cellNumber >= 1 && cellNumber <= 9) {
      const cell = correctionGrid.children?.[cellNumber - 1];
      const score = correctionCellScores[cellNumber - 1];
      if (cell && !cell.disabled && typeof score === "number") {
        applyCorrection(score,correctionCellSegments[cellNumber-1]);
      }
    }
  }

  function renderCorrectionGrid(centerSegment) {
    while (correctionGrid.children.length) {
      correctionGrid.removeChild(correctionGrid.children[0]);
    }
    const neighbours = neighboursForSegment(centerSegment);
    const ordered = [...neighbours.slice(0, 4), centerSegment, ...neighbours.slice(4)];
    correctionCellScores = ordered.map((segment) => scoreForSegment(segment));
    correctionCellSegments=ordered.map(canonicalSegment);
    ordered.forEach((segment) => {
      const isCenter = segment === centerSegment;
      const score = scoreForSegment(segment);
      const cell = createButton(
        documentRef,
        segmentLabel(segment),
        () => applyCorrection(score,canonicalSegment(segment)),
        `xc-cc-correction__cell xc-cc-correction__cell--${bedClassForSegment(segment)}${isCenter ? " xc-cc-correction__cell--current" : ""}`,
        signal
      );
      // A different field can score the same value (e.g. D8 = 16);
      // such cells change nothing, so they stay disabled.
      cell.disabled = controller.getState()?.play?.tactics ? canonicalSegment(segment)===correctionCurrentSegment : score === correctionCurrentScore;
      cell.setAttribute("aria-label", segmentLabel(segment));
      cell.setAttribute("title", segmentLabel(segment));
      correctionGrid.appendChild(cell);
    });
  }

  function openCorrection(index) {
    if (liveMode || boardMode || botVisit || paused) {
      return;
    }
    const darts = controller.getState()?.currentVisit?.darts ?? [];
    const current = darts[index];
    if (typeof current !== "number") return;
    correctionIndex = index;
    correctionCurrentScore = current;
    correctionInput.value = "";
    correctionError.textContent = "";
    correctionError.classList?.remove("xc-cc-correction__error--visible");
    const isTactics=Boolean(controller.getState()?.play?.tactics);
    correctionCurrentSegment=controller.getState()?.currentVisit?.segments?.[index]??null;
    correctionInput.inputMode=isTactics?"text":"numeric";
    correctionInput.maxLength=isTactics?4:2;
    correctionInput.placeholder=isTactics?"S16/D8":"0–60";
    correctionInput.setAttribute("aria-label",isTactics?"Genaues Dartfeld":"Beliebiger Dartwert (0–60)");
    const segment = isTactics?(segmentFromCanonical(correctionCurrentSegment)??segmentForScore(current)):segmentForScore(current);
    correctionHeader.textContent = `Ändere: ${segmentLabel(segment)}`;
    setCorrectingSlot(index);
    renderCorrectionGrid(segment);
    // Position above the slot, clamped to the viewport (fixed layout).
    const slot = slotButtons[index];
    const rect = slot?.getBoundingClientRect?.();
    const left = rect && rect.left > 0 ? Math.max(8, Math.min(rect.left, (windowRef?.innerWidth ?? 1200) - 240)) : 24;
    const top = rect && rect.top > 120 ? Math.max(8, rect.top - 235) : 120;
    // Connector line from the popover bottom down to the slot centre.
    if (rect && rect.width > 0) {
      const connectorLeft = Math.max(8, Math.min(212, rect.left + rect.width / 2 - left));
      correctionConnector.style.setProperty?.("left", `${connectorLeft}px`);
    }
    correctionPopover.style.setProperty?.("left", `${left}px`);
    correctionPopover.style.setProperty?.("top", `${top}px`);
    correctionPopover.classList.remove("xc-cc-correction--hidden");
    correctionOpen = true;
    windowRef?.addEventListener?.("keydown", onCorrectionKeyDown);
    documentRef?.addEventListener?.("mousedown", onCorrectionOutsidePointerDown);
  }

  // ----- Pre-battle lobby (player selection, shuffle, start) -----
  const lobby = createElement(documentRef, "div", "xc-cc-lobby");
  const setupBody=createElement(documentRef,"div","xc-cc-setup-body");
  lobby.appendChild(setupBody);
  setupBody.appendChild(createElement(documentRef, "h2", "xc-cc-lobby-title", "CANNON CLASH"));
  setupBody.appendChild(createElement(documentRef, "p", "xc-cc-lobby-subtitle", "TWO CASTLES · THREE DARTS · ONE BATTLE"));

  addSoundControls(setupBody);

  // Two default players; local games support two to eight participants.
  let localSequence = 0;
  let lobbyPlayers = DEMO_PLAYERS.slice(0, 2).map((player) => localPlayer(player.id, player.name));
  const nextId = () => `local-${++localSequence}`;

  setupBody.appendChild(createElement(documentRef,"h3","xc-cc-setup-step","1. Spieler und Teams"));
  const teamsRow = createElement(documentRef, "div", "xc-cc-lobby-teams");
  function lobbyPlayerPanel(team, title) {
    const panel = createElement(documentRef, "div", `xc-cc-lobby-team xc-cc-lobby-team--${team}`);
    panel.appendChild(createElement(documentRef, "h3", "", title));
    const list = documentRef.createElement("ul");
    panel.appendChild(list);
    return { panel, list };
  }
  const lobbyBlue = lobbyPlayerPanel("blue", "TEAM BLAU");
  const lobbyRed = lobbyPlayerPanel("red", "TEAM ROT");
  teamsRow.appendChild(lobbyBlue.panel);
  teamsRow.appendChild(createElement(documentRef, "div", "xc-cc-lobby-vs", "VS"));
  teamsRow.appendChild(lobbyRed.panel);
  setupBody.appendChild(teamsRow);
  const teamNote=createElement(documentRef,"p","xc-cc-lobby-note","");setupBody.appendChild(teamNote);
  const teamScrollHint=createElement(documentRef,"small","xc-cc-team-scroll-hint","");teamScrollHint.hidden=true;teamNote.appendChild(teamScrollHint);
  function selectControl(label, items, selected) {
    const node = createElement(documentRef, "select", "xc-cc-lobby-select");
    node.setAttribute("aria-label", label);
    for (const [value, text] of items) {
      const option = createElement(documentRef, "option", "", text);
      option.value = String(value);
      node.appendChild(option);
    }
    node.value = String(selected);
    return node;
  }
  const participantOptions = partyParticipantOptions;
  const rosterActions = createElement(documentRef, "div", "xc-cc-lobby-actions");
  const addPlayerButton = createButton(documentRef, "＋ Spielerplatz hinzufügen", () => {
    if (lobbyPlayers.length >= 8) return;
    lobbyPlayers.push(localPlayer(nextId(), `Spieler ${lobbyPlayers.length + 1}`));
    renderLobby();
  }, "", signal);
  const shuffleButton = createButton(documentRef, "Teams mischen", () => {
    lobbyPlayers = shuffleRoster(lobbyPlayers);
    renderLobby();
  }, "", signal);
  const nativeButton = createButton(documentRef, "Autodarts-Spieler übernehmen", previewNativeLobby, "", signal);
  [addPlayerButton, shuffleButton, nativeButton].forEach((button) => rosterActions.appendChild(button));
  setupBody.appendChild(rosterActions);
  const rosterStatus = createElement(documentRef, "p", "xc-cc-lobby-note", "");
  rosterStatus.setAttribute("role", "status");
  setupBody.appendChild(rosterStatus);
  const importPreview = createElement(documentRef, "div", "xc-cc-lobby-import");
  setupBody.appendChild(importPreview);

  // The button is only shown inside the actual native lobby route. It opens
  // a local preview; the standard Autodarts UI remains the selection UI.
  const nativeLauncher = createButton(documentRef, "Cannon Clash · Autodarts-Spieler übernehmen", () => {
    if (boardMode || liveMode || botVisit) return;
    if(showDemo())void previewNativeLobby();
  }, "xc-cc-live-launch xc-cc-native-launch xc-cc-live-launch--hidden", signal);
  documentRef.body.appendChild(nativeLauncher);
  let nativeImportEpoch = 0;
  async function previewNativeLobby() {
    const id = currentNativeLobbyId(windowRef?.location);
    if (!id) {
      rosterStatus.textContent = "Eine private native Autodarts-Lobby öffnen, Spieler wählen und dort Cannon Clash · Autodarts-Spieler übernehmen anklicken.";
      return;
    }
    const epoch = ++nativeImportEpoch;
    importPreview.replaceChildren();
    rosterStatus.textContent = "Lese die aktuelle native Lobby …";
    const raw = await apiClient.fetchLobby(id);
    if (signal?.aborted || epoch !== nativeImportEpoch || currentNativeLobbyId(windowRef?.location) !== id) return;
    const candidates = nativeLobbyCandidates(raw);
    if (!candidates) {
      rosterStatus.textContent = "Native Lobby nicht lesbar oder unbekanntes Teilnehmerformat. Bitte lokal auswählen.";
      return;
    }
    rosterStatus.textContent = "Import-Vorschau: Typ und lokale Anwesenheit bestätigen. Nicht ausgewählte Teilnehmer werden ausgelassen.";
    const selections = candidates.map((candidate) => {
      const row = createElement(documentRef, "div", "xc-cc-lobby-actions");
      row.appendChild(createElement(documentRef, "span", "", candidate.name));
      const kind = selectControl(`${candidate.name}: Teilnehmerart`, [["skip", "Nicht übernehmen"], ...participantOptions], "skip");
      row.appendChild(kind);
      importPreview.appendChild(row);
      return { candidate, kind };
    });
    const accept = createButton(documentRef, "Auswahl übernehmen", () => {
      if (currentNativeLobbyId(windowRef?.location) !== id) { rosterStatus.textContent = "Lobby hat sich geändert. Bitte neu importieren."; return; }
      const selected = selections.filter((item) => item.kind.value !== "skip").map((item) =>
        localPlayer(nextId(), item.candidate.name, item.kind.value === "human" ? "human" : "bot",
          item.kind.value === "human" ? 5 : Number(item.kind.value), "realistic", "native"));
      if (selected.length < 2) { rosterStatus.textContent = "Mindestens zwei Teilnehmer auswählen."; return; }
      lobbyPlayers = selected;
      importPreview.replaceChildren();
      rosterStatus.textContent = "Teilnehmer übernommen. Native Lobby normal verlassen (kein Spiel starten), dann Cannon Clash starten.";
      renderLobby();
    }, "xc-cc-primary", signal);
    const cancel = createButton(documentRef, "Import abbrechen", () => {
      importPreview.replaceChildren();
      rosterStatus.textContent = "Import abgebrochen.";
    }, "", signal);
    importPreview.appendChild(accept);
    importPreview.appendChild(cancel);
  }

  // Starting points per player: X01-style presets (180 = the real
  // Cannon Clash value) plus a free numeric input.
  let lobbyXpPerPlayer = 180;
  let lastLocalStarter=null,lastRosterKey=null;
  setupBody.appendChild(createElement(documentRef,"h3","xc-cc-setup-step","2. Spielregeln und Dauer"));
  const gameOptions=createElement(documentRef,"div","xc-cc-game-options");
  const advanced=createElement(documentRef,"details","xc-cc-advanced");const advancedSummary=createElement(documentRef,"summary","","Erweiterte Zeitplanung: Niveau und Aufnahmedauer");advancedSummary.appendChild(createElement(documentRef,"small","xc-cc-scroll-hint"," · bei Bedarf nach unten scrollen"));advanced.appendChild(advancedSummary);
  const advancedOptions=createElement(documentRef,"div","xc-cc-game-options");advanced.appendChild(advancedOptions);
  function setting(label,choices,value,host=gameOptions){
    const control=selectControl(label,choices,value);
    const row=createElement(documentRef,"label","xc-cc-game-option");row.appendChild(createElement(documentRef,"span","",label));row.appendChild(control);host.appendChild(row);return control;
  }
  const gameMode=setting("Punktewertung",[["classic","Classic (Dartwert)"],["tactics","Taktik (Zielbonus)"]],"classic");
  const finishMode=setting("Spielabschluss",[["classic","Sofort-KO (Classic)"],["fair","Fair (gleiche Aufnahmen)"]],"classic");
  const durationMode=setting("Spielzeit",[["short","Kurz · 10-15 Min."],["normal","Normal · 20-30 Min."],["long","Lang · 40-50 Min."],["expert","Expert · XP pro Spieler"]],"normal");
  const skillMode=setting("Erwartete Punkte / Aufnahme",[["20","Anfänger · 20"],["54","Gemischt · 54"],["90","Fortgeschritten · 90"]],"54",advancedOptions);
  const paceMode=setting("Aufnahme inkl. Abziehen",[["20","20 s (schnell)"],["35","35 s (Standard)"],["50","50 s"],["65","65 s"],["90","90 s"],["120","120 s (langsam)"]],"35",advancedOptions);
  const advancedInfo=createElement(documentRef,"p","xc-cc-lobby-note xc-cc-advanced-info","");advanced.appendChild(advancedInfo);
  const durationInfo=createElement(documentRef,"p","xc-cc-duration-info","");durationInfo.setAttribute("role","status");setupBody.appendChild(gameOptions);setupBody.appendChild(durationInfo);setupBody.appendChild(advanced);
  const xpPresets = [180, 301, 501, 701, 1001];
  const xpRow = createElement(documentRef, "div", "xc-cc-lobby-xp");
  xpRow.appendChild(createElement(documentRef, "span", "xc-cc-lobby-xp-label", "Start-XP pro Spieler:"));
  const xpButtons = xpPresets.map((value) => {
    const button = createButton(documentRef, String(value), () => {
      lobbyXpPerPlayer = value;
      durationMode.value="expert";
      xpInput.value = "";
      renderXpPresets();
    }, "xc-cc-lobby-xp-button", signal);
    button.setAttribute("aria-pressed", String(value === lobbyXpPerPlayer));
    xpRow.appendChild(button);
    return button;
  });
  const xpInput = documentRef.createElement("input");
  xpInput.type = "text";
  xpInput.inputMode = "numeric";
  xpInput.maxLength = 5;
  xpInput.placeholder = "Eigener Wert";
  xpInput.setAttribute("aria-label", "Eigene Start-XP (Zahl)");
  xpInput.className = "xc-cc-lobby-xp-input";
  const commitXpInput = () => {
    const value = Number(String(xpInput.value ?? "").trim());
    if (Number.isInteger(value) && value >= 1 && value <= 10000) {
      lobbyXpPerPlayer = value;
      durationMode.value="expert";
      renderXpPresets();
    } else {
      xpInput.value = String(lobbyXpPerPlayer);
    }
  };
  xpInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault?.();
      commitXpInput();
    }
  }, signal ? { signal } : undefined);
  xpInput.addEventListener("blur", commitXpInput, signal ? { signal } : undefined);
  xpRow.appendChild(xpInput);
  setupBody.appendChild(xpRow);

  function restoreStandalone(){
    if(!tournamentPrevious){return;}const p=tournamentPrevious;tournamentPrevious=null;lobbyPlayers=p.roster;gameMode.value=p.points;finishMode.value=p.finish;durationMode.value=p.duration;skillMode.value=p.skill;paceMode.value=p.pace;lobbyXpPerPlayer=p.xp;xpInput.value=p.xpText;lastLocalStarter=p.starter;lastRosterKey=p.rosterKey;advanced.open=p.advanced;
  }
  function selectedDuration(){
    return estimateCannonClashDuration({players:lobbyPlayers,teams:lobbyTeams(),preset:durationMode.value,humanPpr:Number(skillMode.value),humanSeconds:Number(paceMode.value),xpPerPlayer:lobbyXpPerPlayer,tactics:gameMode.value==="tactics"});
  }
  function selectedMatchConfig(){
    const projection=selectedDuration(),seed=Math.floor(Math.random()*2**32)>>>0;
    const rosterKey=JSON.stringify(lobbyTeams());
    let starter = null;
    if (finishMode.value === "classic") {
      starter = "blue";
    } else if (lastRosterKey === rosterKey && lastLocalStarter) {
      starter = lastLocalStarter === "blue" ? "red" : "blue";
    }
    return {xpPerPlayer:lobbyXpPerPlayer,play:{finish:finishMode.value,tactics:gameMode.value==="tactics",seed,starter,maxXp:projection.maxXp}};
  }
  function startConfiguredMatch(){
    const players=lobbyPlayers.map(player=>({id:player.id,name:player.name}));
    const result=controller.startMatch(players,lobbyTeams(),selectedMatchConfig());
    lastLocalStarter=result.state?.startingTeam;lastRosterKey=JSON.stringify(lobbyTeams());paused=false;resumePending=false;return result;
  }
  function renderXpPresets(){
    const tactics=gameMode.value==="tactics";if(tactics){finishMode.value="fair";}finishMode.disabled=tactics;xpRow.hidden=durationMode.value!=="expert";
    xpButtons.forEach(button=>button.setAttribute("aria-pressed",String(Number(button.textContent)===lobbyXpPerPlayer)));
    const duration=selectedDuration();
    let modeHint;
    if (tactics) {
      modeHint = " · Taktik: Zieltreffer +15 Schaden (max. +30/Aufnahme), gleiche Aufnahmen.";
    } else {
      modeHint = finishMode.value === "fair" ? " · Dartwert = Schaden, Sieg nach gleichen Aufnahmen." : " · Dartwert = Schaden, Sofort-KO bei 0 XP.";
    }
    advancedInfo.textContent="Planung: ca. "+duration.teamVisits+" Aufnahmen je Team, erwartete Punkte je Aufnahme Blau/Rot "+duration.expectedBlue+"/"+duration.expectedRed+". Aufnahme inkl. Abziehen "+paceMode.value+" s; ohne Stechen.";
    durationInfo.textContent=String(duration.maxXp)+" XP je Burg (Lebenspunkte) · geschätzt "+duration.minutes+" Min."+modeHint+(duration.warning?" ⚠ Lange Partie! Zeit oder XP reduzieren.":"")+" (Schätzung ohne Stechen).";
    durationInfo.classList.toggle("xc-cc-duration-warning",duration.warning);
  }
  for(const control of [gameMode,finishMode,durationMode,skillMode,paceMode])control.addEventListener("change",renderXpPresets,signal?{signal}:undefined);

  // A local board is the default. Simulation is a deliberately separate
  // secondary action, never an automatic fallback after a board error.
  const startArea=createElement(documentRef,"div","xc-cc-start-area");
  startArea.appendChild(createElement(documentRef,"h3","xc-cc-setup-step","3. Spielen"));
  const boardPanel = createElement(documentRef, "div", "xc-cc-lobby-actions");
  const boardInput = createElement(documentRef, "input", "xc-cc-lobby-input");
  boardInput.type = "text";
  boardInput.placeholder = "192.168.x.x";
  boardInput.value = loadBoardPreference(windowRef);
  boardInput.setAttribute("aria-label", "Private IPv4-Adresse des Board Managers");
  const boardButton = createButton(documentRef, "Am Dartboard starten", startBoard, "xc-cc-primary", signal);
  boardButton.setAttribute("data-xc-arcade-start","board");
  boardPanel.appendChild(boardInput);
  boardPanel.appendChild(boardButton);
  startArea.appendChild(boardPanel);
  const boardStatus = createElement(documentRef, "p", "xc-cc-lobby-note",
    "Board-Adresse (LAN) eingeben; beim Start wird die Verbindung geprüft. Simulation startet ohne Board.");
  boardStatus.setAttribute("role", "status");
  startArea.appendChild(boardStatus);
  const lobbyActivationLink=createBoardActivationLink(documentRef,startArea);
  let activationEvidence=null;
  const syncActivationLinks=()=>{const evidence=activationEvidence??{};const inLobby=!lobby.classList.contains("xc-cc-lobby--hidden");setBoardActivationLink(gameActivationLink,evidence.input,inLobby?undefined:evidence.code);setBoardActivationLink(lobbyActivationLink,evidence.input,inLobby?evidence.code:undefined);};
  const clearActivationLinks=()=>{activationEvidence=null;syncActivationLinks();};
  function boardSetupMessage() {
    if (!lobbyPlayers.some(p => p.kind === "human")) {
      return "Echtes Board benötigt mindestens einen Menschen. Simulation auch nur mit Bots möglich.";
    }
    return boardEndpoint(boardInput.value) ? "Dartboard-Adresse eingetragen; Verbindung wird beim Start geprüft." : "Dartboard einrichten: Private IP des Dartboards im Heimnetz eingeben, z.B. 192.168.1.50.";
  }
  function refreshBoardSetup() { boardStatus.textContent = boardSetupMessage(); }
  boardInput.addEventListener("input",()=>{clearActivationLinks();refreshBoardSetup();},signal?{signal}:undefined);
  const lobbyActions = createElement(documentRef, "div", "xc-cc-lobby-actions");
  const practice=installArcadePractice({root:overlay.root,host:lobbyActions,game:"cannon-clash",getBoardIp:()=>boardInput.value,gmRequest:context.gmRequest,canOpen:()=>!overlay.root.classList.contains("xc-cc-hidden")&&!lobby.classList.contains("xc-cc-lobby--hidden")&&!boardMode&&!liveMode,canUseBoard:()=>!boardMode&&!liveMode&&!isPracticeNativeRouteBlocked(windowRef?.location)&&canStartLocal()});
  const startBattleButton = createButton(documentRef, "Ohne Board ausprobieren", startBattle, "", signal);
  startBattleButton.setAttribute("data-xc-arcade-start","simulation");
  const lobbyEndButton = createButton(documentRef, "Hauptmenü", () => { nativeImportEpoch += 1; stopBoard(); hideDemo(); }, "", signal);
  [startBattleButton, lobbyEndButton].forEach((button) => lobbyActions.appendChild(button));
  startArea.appendChild(lobbyActions);
  lobby.appendChild(startArea);
  startArea.appendChild(createElement(
    documentRef,
    "p",
    "xc-cc-lobby-note",
    "Simulation nur zum Ausprobieren ohne echtes Board."
  ));
  overlay.root.appendChild(lobby);

  function lobbyTeams() {
    return balancedTeams(lobbyPlayers);
  }

  function renderLobby() {
    boardButton.disabled=boardMode||!lobbyPlayers.some(p=>p.kind==="human");
    addPlayerButton.disabled=lobbyPlayers.length>=8;
    if(!activationEvidence)refreshBoardSetup();
    const teams=lobbyTeams();
    teamNote.textContent=`${lobbyPlayers.length} Spieler · ${teams.blue.length} : ${teams.red.length} · `+(teams.blue.length===teams.red.length?"Teams gleich groß. Mit „Teams mischen“ neu aufteilen.":"Gleiche Teamaufnahmen bedeuten unterschiedlich viele Würfe pro Person. Für gleiche persönliche Chancen gerade Spielerzahl wählen.");
    teamScrollHint.textContent=" · Teamlisten scrollen";teamScrollHint.hidden=lobbyPlayers.length<=4;teamNote.appendChild(teamScrollHint);
    for(const [target,team] of [[lobbyBlue,"blue"],[lobbyRed,"red"]]){
      while(target.list.children.length)target.list.removeChild(target.list.children[0]);
      for(const playerId of teams[team]){
        const index=lobbyPlayers.findIndex(p=>p.id===playerId);if(index<0){continue;}const player=lobbyPlayers[index],slot=index+1;
        const {row}=createPartyPlayerEditor({documentRef,player,slot,rowTag:"li",rowClass:"xc-cc-lobby-slot",nameClass:"xc-cc-lobby-rename",nameLabel:`Spielername Spielerplatz ${slot}`,kindLabel:`Teilnehmerart Spielerplatz ${slot}`,maxLength:16,
          listen:(el,type,fn)=>el.addEventListener(type,fn,signal?{signal}:undefined),removeDisabled:lobbyPlayers.length<=2,onRemove(){if(lobbyPlayers.length>2){lobbyPlayers=lobbyPlayers.filter(p=>p.id!==player.id);renderLobby();}},onChange(next){lobbyPlayers[index]=next;boardButton.disabled=boardMode||!lobbyPlayers.some(p=>p.kind==="human");refreshBoardSetup();renderXpPresets();}});
        target.list.appendChild(row);
      }
    }
    renderXpPresets();
    lockTournamentCannonLobby();
  }

  function showLobby() {
    fullscreen.leave();paused=false;resumePending=false;
    audio.stop();music.stop();
    lobby.classList.remove("xc-cc-lobby--hidden");
    syncActivationLinks();
    renderLobby();
  }

  function hideLobby() {
    lobby.classList.add("xc-cc-lobby--hidden");
    syncActivationLinks();
  }

  function getBotTurn() {
    if (!botVisit || liveMode || boardFailed || paused) return null;
    const state = controller.getState();
    if (!state || state.phase === "finished") return null;
    const visit = state.currentVisit;
    if (visit && visit.visitId !== botVisit.visitId) return null;
    return { ...botVisit, kind: "bot", ended: !visit || visit.darts.length>=state.dartsPerVisit,target:chooseCannonClashBotTargetR5(botVisit.level,state,{roster:lobbyPlayers,humanPpr:Number(skillMode.value)}), dartIndex: visit?.darts.length ?? 3 };
  }
  const botCoordinator = createBotTurnCoordinator({
    getTurn: getBotTurn,
    isAnimating: () => controller.queue.pendingCount > 0,
    onDart(event) { submitDart(event.score,false,event.segment); },
    onEnd() {
      if (boardMode) boardHandoffAfterRequest = boardAdapter?.getRequestSequence() ?? Infinity;
      botVisit = null;
      pendingResultDarts = null;
      controller.nextTurn();
      settleCompletedMatch();
      syncBotTurn();
      updateHud();
    },
  });
  function stopBotTurn() {
    botCoordinator.stop();
    botVisit = null;
  }
  function lockTournamentCannonLobby(){if(!tournamentSession)return;
    lockArcadeTournamentLobby(overlay.root,tournamentSession,{extra:[".xc-cc-lobby-select[aria-label='Punktewertung']",".xc-cc-lobby-select[aria-label='Spielabschluss']"],boardStart:boardButton,simulationStart:startBattleButton,labelHost:setupBody});
    addPlayerButton.disabled=true;shuffleButton.disabled=true;nativeButton.disabled=true;gameMode.disabled=true;finishMode.disabled=true;
  }
  function closeTournamentCannon(){stopBotTurn();stopBoard();controller.cancelAll();liveAdapter.start();hideDemo();}
  function settleCompletedMatch(){
    if(controller.getState()?.phase!=="finished")return false;
    stopBotTurn();music.stop();boardHandoffAfterRequest=null;if(boardMode){boardAdapter?.stop();setBoardNotice("Board (experimentell) · Partie beendet.");}
    if(tournamentSession){const finished=controller.getState();tournamentSession.complete(rankingByWinners(finished.players,finished.winner?finished.teams[finished.winner].playerIds:[],{draw:finished.draw===true}));}return true;
  }
  function pauseLocal(){
    paused=true;resumePending=false;stopBotTurn();controller.cancelAll();audio.stop();music.stop();closeCorrection();
    if(boardMode){setBoardNotice("Pause. Board nicht berühren: beim Fortsetzen wird der unveränderte Zustand geprüft.");}updateHud();
  }
  function resumeLocal(){paused=false;resumePending=false;updateHud();if(controller.getState()?.phase!=="finished"){void music.start();syncBotTurn();}}
  function syncBotTurn() {
    if(paused||boardFailed||controller.getState()?.phase==="finished")return;
    // Neither a human nor a consecutive bot may start on a stale empty GET.
    if(boardMode&&boardHandoffAfterRequest!==null){
      stopBotTurn();
      setBoardNotice("Board (experimentell) · Warte auf leeres Board nach Bot-Aufnahme.");
      return;
    }
    const visit = controller.getState()?.currentVisit;
    const player = lobbyPlayers.find((entry) => entry.id === visit?.playerId);
    if (player?.kind !== "bot") {
      stopBotTurn();
      if (boardMode && !boardFailed) setBoardNotice("Board (experimentell) · Wirf und ziehe die Darts am Board ab.");
      return;
    }
    botVisit = { key: visit.visitId, playerId: player.id, visitId: visit.visitId, level: player.botLevel, speed: player.speed };
    if (boardMode) setBoardNotice(`Board (experimentell) · Bot Stufe ${player.botLevel} wirft. Bitte Board freihalten.`);
    botCoordinator.sync();
  }
  function canStartLocal() {
    if (currentNativeLobbyId(windowRef?.location)) {
      rosterStatus.textContent = "Bitte die native Lobby zuerst ohne Spielstart verlassen.";
      return false;
    }
    return true;
  }

  function stopBoard() {
    if (!boardMode) return;
    music.stop();boardAdapter?.stop();
    boardAdapter = null;
    boardMode = false;
    boardFailed = false;
    boardHandoffAfterRequest = null;
    boardNotice = "";
    boardButton.disabled = false;
    startBattleButton.disabled = false;
    boardInput.disabled = false;
    liveAdapter.start();
  }

  function setBoardNotice(message) {
    boardNotice = message;
    boardStatus.textContent = message;
    demoInfo.textContent = message;
  }

  function startBoard(event) {
    if(!practice.beforeMatch())return;
    clearActivationLinks();
    if (liveMode || boardMode || !canStartLocal()) return;
    if (!lobbyPlayers.some((player) => player.kind === "human")) { boardStatus.textContent = "Board-Modus benötigt mindestens einen Menschen."; return; }
    stopBotTurn();
    boardFailed = false;
    boardHandoffAfterRequest = null;
    if (!boardEndpoint(boardInput.value)) {
      boardStatus.textContent = "Bitte die private LAN-IPv4-Adresse des Board-Rechners eingeben (ohne URL, optional :3180). Keine Demo gestartet.";
      boardInput.focus?.();
      return;
    }
    if (typeof context.gmRequest !== "function") {
      boardStatus.textContent = "Tampermonkey-Netzwerkzugriff fehlt. Userscript und GM_xmlhttpRequest prüfen. Keine Demo gestartet.";
      return;
    }
    fullscreen.enter(event);
    saveBoardPreference(windowRef, boardInput.value);
    liveAdapter.stop();
    boardMode = true;
    boardButton.disabled = true;
    startBattleButton.disabled = true;
    boardInput.disabled = true;
    setBoardNotice("Board (experimentell) · Warte auf leeres, wurfbereites Board …");
    let ready = false;
    const input=boardInput.value;
    boardAdapter = createBoardAdapter({
      input,
      gmRequest: context.gmRequest,
      onReady() {
        ready = true;
        closeCorrection();
        pendingResultDarts = null;
        startConfiguredMatch();
        controller.startVisit();
        syncBotTurn();
        music.newSession();void music.start();hideLobby();
        updateHud();
      },
      onSnapshot(snapshot, metadata) {
        if ((botVisit || boardHandoffAfterRequest!==null) && (snapshot.phase === "taking" || snapshot.darts.length > 0)) {
          boardFailed = true;music.stop();
          controller.cancelAll();
          boardAdapter?.stop();
          stopBotTurn();
          setBoardNotice("Board gestoppt: unerwartete physische Board-Aktivität während Bot-Aufnahme oder Übergabe. Board leeren und Partie neu starten.");
          updateHud();
          return false;
        }
        if (boardHandoffAfterRequest!==null && Number.isInteger(metadata?.requestSequence) &&
            metadata.requestSequence>boardHandoffAfterRequest &&
            ["ready","cleared"].includes(snapshot.phase) && snapshot.darts.length===0) {
          boardHandoffAfterRequest=null;
          syncBotTurn();
          updateHud();
        }
        return true;
      },
      onDart(score,entry) {
        if (botVisit || boardHandoffAfterRequest!==null) {
          boardFailed = true;music.stop();
          controller.cancelAll();
          boardAdapter?.stop();
          stopBotTurn();
          setBoardNotice("Board gestoppt: unerwarteter physischer Dart während Bot-Aufnahme. Board leeren und Partie neu starten.");
          updateHud();
          return false;
        }
        if (!controller.getState()?.currentVisit) throw new Error("Kein aktiver Wurf");
        submitDart(score,false,entry?.segment??null);
        if (controller.getState()?.phase === "finished") {
          boardAdapter?.stop();
          setBoardNotice("Board (experimentell) · Partie beendet.");
          return false;
        }
        return true;
      },
      onCorrection(before,after){
        const visit=controller.getState()?.currentVisit;
        if(paused||botVisit||boardHandoffAfterRequest!==null||!visit||visit.darts.length!==before.length||!before.every((dart,index)=>dart.score===visit.darts[index]&&dart.segment===visit.segments?.[index]))return false;
        const corrected=controller.replaceAcceptedDarts(after);if(corrected){updateHud();}return corrected;
      },
      onPause(){pauseLocal();return true;},
      onResume(){resumeLocal();return true;},
      onTakeout() {
        pendingResultDarts = null;
        controller.nextTurn();
        syncBotTurn();
        updateHud();
      },
      onFault(message,code) {
        boardFailed = true;boardHandoffAfterRequest=null;paused=false;resumePending=false;music.stop();
        controller.cancelAll();
        stopBotTurn();
        setBoardNotice("Board gestoppt: " + message + " Bitte Partie neu starten.");
        if (!ready) {
          stopBoard();
          boardStatus.textContent = message + " Keine Demo gestartet. Bitte prüfen und erneut auf Partie starten klicken.";
        }
        activationEvidence={input,code};syncActivationLinks();
        updateHud();
      },
    });
    boardAdapter.start();
  }

  function startBattle(event) {
    if(!practice.beforeMatch())return;
    clearActivationLinks();
    if (liveMode || boardMode || !canStartLocal()) {
      return;
    }
    pendingResultDarts = null;
    stopBotTurn();
    liveAdapter.stop();
    fullscreen.enter(event);
    startConfiguredMatch();
    if (lobbyPlayers.some((player) => player.kind === "bot")) { controller.startVisit(); syncBotTurn(); }
    music.newSession();void music.start();hideLobby();
    updateHud();
  }

  const controller = createCannonClashController({
    requestFrame: windowRef?.requestAnimationFrame?.bind(windowRef) || globalThis.requestAnimationFrame?.bind(globalThis),
    cancelFrame: windowRef?.cancelAnimationFrame?.bind(windowRef) || globalThis.cancelAnimationFrame?.bind(globalThis),
    reducedMotion: () => Boolean(motionQuery?.matches),
    onSound: (event) => {
      if (event.type === "cancel" || !overlay.root.classList.contains("xc-cc-hidden")) audio.handle(event);
      if((event.type==="impact"&&event.won)||event.type==="victory")music.stop();
    },
    onRender: (view) => {
      renderOverlay(overlay, view);
      renderHighlights(!view.live&&view.sceneState?.phase==="finished"?arcadeHighlightEntries("cannon",view.sceneState,lobbyPlayers):[]);
      // The live adapter reports mode changes only once, but each snapshot
      // can carry new darts and XP.
      if (view.liveSnapshot && liveMode) updateHud(view.liveDartAdded);
      const demoReady = !view.live && !boardMode && view.state?.phase === "lobby";
      const modeInfo = view.live ? LIVE_INFO_TEXT : DEMO_INFO_TEXT;
      if (boardMode) demoInfo.textContent = boardNotice;
      else demoInfo.textContent = demoReady ? DEMO_READY_INFO_TEXT : modeInfo;
      live.textContent = demoReady ? "Bereit – starte die Partie mit „Spiel starten“." : view.announcement || liveTextFor(view);
    },
  });

  // Read-only live mirroring: capture the app's Bearer token and match
  // IDs from its own requests, then poll the match state. Inactive (and
  // harmless) until a real Cannon Clash match is detected.
  let capturedToken = "";
  let capturedMatchId = "";
  const unsubscribeBridge = installAuthBridge({
    documentRef,
    windowRef,
    signal,
    onCapture(detail) {
      if (detail.token) {
        capturedToken = detail.token;
      }
      if (detail.matchId) {
        capturedMatchId = detail.matchId;
      }
    },
  });
  const apiClient = createCannonClashApiClient({
    getToken: () => capturedToken,
    gmRequest: context.gmRequest || null,
    fetchImpl: windowRef?.fetch?.bind(windowRef),
  });
  const liveAdapter = createCannonClashLiveAdapter({
    controller,
    apiClient,
    getToken: () => capturedToken,
    getMatchId: () => capturedMatchId,
    onLiveChange(active) {
      const wasLive = liveMode;
      liveMode = active;
      pendingResultDarts = null;
      endBattleButton.textContent = active ? "Originalansicht" : "Beenden";
      if (active) {
        stopBotTurn();
        closeCorrection();
        hideLobby();
        if (overlay.root.classList.contains("xc-cc-hidden")) {
          liveLaunchButton.classList.remove("xc-cc-live-launch--hidden");
        }
      } else if (wasLive) {
        hideDemo();
        // Back to a clean demo state, not the frozen live snapshot.
        controller.startMatch(
          lobbyPlayers.map((player) => ({ id: player.id, name: player.name })),
          lobbyTeams(),
          lobbyXpPerPlayer,
        );
        showLobby();
      }
      updateHud();
    },
  });
  liveAdapter.start();

  function updateHud(animate = false) {
    const state = controller.getState();
    if (!state) {
      return;
    }
      // The player at bat: the current visit's player, or (between visits)
    // the next player of the active side.
    const nextSide = state.teams?.[state.winner ?? state.activeTeam];
    const currentPlayerId = state.currentVisit?.playerId
      ?? nextSide?.playerIds?.[nextSide.nextPlayerIndex];
    const syncPlayer = (team, target) => {
      const side = state.teams?.[team];
      if (!side) {
        return;
      }
      const id = side.playerIds.includes(currentPlayerId) ? currentPlayerId : side.playerIds[side.nextPlayerIndex] ?? side.playerIds[0];
      const player = state.players?.find((entry) => entry.id === id);
      const fairFinal=state.phase==="finished"&&state.play?.finish==="fair";
      const isActive=fairFinal?state.winner===team:side.playerIds.includes(currentPlayerId);
      const kind = lobbyPlayers.find((entry) => entry.id === id)?.kind;
      const name = `${player?.name ?? id}${!liveMode && kind === "bot" ? " · BOT" : ""}`;
      target.name.textContent = hudTeamName(state, team, fairFinal, isActive, name);
      target.name.classList?.toggle("xc-cc-hud-team--active", isActive);
      target.panel.classList?.toggle("xc-cc-hud-panel--inactive", !isActive);
      const fraction = side.maxXp > 0 ? Math.max(0, Math.min(1, side.xp / side.maxXp)) : 0;
      target.xp.textContent = `${side.xp} / ${side.maxXp} XP`;
      setBarFill(target.fill, fraction);
      target.bar.classList?.toggle("xc-cc-hud-bar--critical", fraction > 0 && fraction <= 0.25);
    };
    syncPlayer("blue", blueHud);
    syncPlayer("red", redHud);
    // A completed visit stays on display until "Pfeile abgezogen"
    // advances to the next player.
    const pending = pendingResultDarts && !state.currentVisit
      ? pendingResultDarts
      : null;
    const darts = state.currentVisit?.darts ?? pending ?? [];
    slotButtons.forEach((slot, index) => {
      const value = darts[index];
      if (value === undefined) {
        slot.textContent = "—";
        slot.classList.remove("xc-cc-hud-slot--filled", "xc-cc-hud-slot--miss");
        slot.disabled = pending ? true : !state.currentVisit;
      } else {
        slot.textContent = String(value);
        slot.classList.toggle("xc-cc-hud-slot--filled", value > 0);
        slot.classList.toggle("xc-cc-hud-slot--miss", value === 0);
        // Filled slots stay clickable: the last one opens the correction
        // popover; earlier ones are ignored by the click handler.
        slot.disabled = Boolean(pending);
      }
    });
    showTotal(darts.reduce((sum, value) => sum + value, 0), animate);
    renderVisitFeedback(overlay, darts);
    const visit=state.currentVisit;
    let status="";
    if(paused)status=resumePending?"Board wird geprüft …":"PAUSE";
    else if(state.tieBreak)status=(state.phase==="finished"?"STECHEN ERGEBNIS":"STECHEN "+state.tieBreak.round+"/3")+" · Blau "+(state.tieBreak.scores.blue??"—")+" | Rot "+(state.tieBreak.scores.red??"—");
    else if(state.provisionalWinner&&state.phase!=="finished")status="Vorläufig 0 XP · faire Antwortaufnahme";
    else if(visit?.target!=null)status=visit.bonus>=CANNON_CLASH_TACTIC_VISIT_CAP?"BONUS VOLL · "+visit.bonus+"/"+CANNON_CLASH_TACTIC_VISIT_CAP+" · Jetzt hohe Punkte werfen":"BONUSZIEL "+tacticTargetLabel(visit)+" · +15 XP/Feld · "+visit.bonus+"/"+CANNON_CLASH_TACTIC_VISIT_CAP;
    tacticalHud.textContent=status;tacticalHud.hidden=!status;
    if(visit?.target!=null&&!paused&&!state.tieBreak&&state.provisionalWinner&&state.phase!=="finished")tacticalHud.textContent+=visit.bonus>=CANNON_CLASH_TACTIC_VISIT_CAP?" · BONUS VOLL "+visit.bonus+"/"+CANNON_CLASH_TACTIC_VISIT_CAP:" · BONUSZIEL "+tacticTargetLabel(visit)+" (+"+visit.bonus+"/"+CANNON_CLASH_TACTIC_VISIT_CAP+")";
    slotButtons.forEach((slot,index)=>{const segment=visit?.segments?.[index];slot.classList.toggle("xc-cc-hud-slot--segment",Boolean(state.play?.tactics&&segment&&segment!=="MISS"));if(state.play?.tactics&&segment)slot.textContent=segment==="MISS"?"0":segment+" "+visit.darts[index];});
    const demoReady = !liveMode && !boardMode && state.phase === "lobby";
    const takeoutReady = (pending && state.phase === "awaitingVisit") || (state.play?.finish === "fair" && visit?.darts.length === 3);
    if (demoReady) startVisitButton.textContent = "Spiel starten";
    else startVisitButton.textContent = takeoutReady ? "Pfeile abgezogen" : "Nächster Spieler";
    startVisitButton.disabled=liveMode||boardMode||Boolean(botVisit)||paused||state.phase==="finished";
    startVisitButton.hidden=liveMode||boardMode;
    pauseButton.textContent=paused?"Fortsetzen":"Pause";pauseButton.disabled=liveMode||boardFailed||resumePending||state.phase==="finished";pauseButton.hidden=liveMode;
    undoButton.disabled=liveMode||boardMode||Boolean(botVisit)||paused||!controller.canUndo?.();undoButton.hidden=liveMode||boardMode;
    if (liveMode || boardMode || botVisit || paused) {
      slotButtons.forEach((slot) => { slot.disabled = true; });
    }
  }

  // Render the scene behind the lobby (default 2-player demo state).
  controller.startMatch(
    lobbyPlayers.map((player) => ({ id: player.id, name: player.name })),
    lobbyTeams(),
    lobbyXpPerPlayer
  );
  updateHud();
  showLobby();

  // Add the demo alongside the real Autodarts tile; never hide the original.
  const tileReplacer = createCannonClashTileReplacer({ documentRef, windowRef, onOpen: showDemo });
  tileReplacer.start();
  const stopHelp=registerArcadeHelp({documentRef,windowRef,key:"cannon-clash",getResourceText:context.getResourceText});
  function updateNativeLauncher() {
    nativeLauncher.classList.toggle("xc-cc-live-launch--hidden", !currentNativeLobbyId(windowRef?.location) ||
      !overlay.root.classList.contains("xc-cc-hidden") || boardMode || liveMode || Boolean(botVisit));
  }
  updateNativeLauncher();
  const nativeTimer = windowRef?.setInterval?.(updateNativeLauncher, 500) ?? null;
  gameOptions.addEventListener("change",lockTournamentCannonLobby,signal?{signal}:undefined);
  const stopTournament=registerArcadeTournamentGame(documentRef,windowRef,{key:"cannon-clash",root:overlay.root,open(session){
    if(liveMode||boardMode||!overlay.root.classList.contains("xc-cc-hidden"))return false;
    tournamentPrevious={roster:lobbyPlayers,points:gameMode.value,finish:finishMode.value,duration:durationMode.value,skill:skillMode.value,pace:paceMode.value,xp:lobbyXpPerPlayer,xpText:xpInput.value,starter:lastLocalStarter,rosterKey:lastRosterKey,advanced:advanced.open};
    tournamentSession=session;nativeImportEpoch++;importPreview.replaceChildren();lobbyPlayers=session.players.map(player=>({...player}));gameMode.value="classic";finishMode.value="fair";durationMode.value="short";
    if(!showDemo()){tournamentSession=null;restoreStandalone();return false;}
    lockTournamentCannonLobby();return true;
  },close:closeTournamentCannon});
  const arcadeKeys=installArcadeKeys({documentRef,root:overlay.root,helpHost:actionOptions,isActive:()=>!overlay.root.classList.contains("xc-cc-hidden")&&lobby.classList.contains("xc-cc-lobby--hidden"),actions:{pause:()=>paused?null:pauseButton,resume:()=>paused?pauseButton:null,quit:()=>endBattleButton,correct:()=>!boardMode&&!liveMode&&!paused&&!botVisit?slotButtons[(controller.getState()?.currentVisit?.darts.length??0)-1]??null:null}});

  return () => {
    boardAdapter?.stop();
    stopBotTurn();
    liveAdapter.stop();
    unsubscribeBridge();
    stopTournament();
    stopHelp();
    practice.dispose();arcadeKeys.dispose();fullscreen.dispose();
    tileReplacer.disconnect();
    abortController?.abort();
    controller.cancelAll();
    credits.dispose();audio.dispose();music.dispose();
    if (totalFrame !== null) windowRef.cancelAnimationFrame(totalFrame);
    releasePartyGameOverlay(documentRef,overlay.root);
    overlay.root.remove?.();
    liveLaunchButton.remove?.();
    nativeLauncher.remove?.();
    if (nativeTimer !== null) windowRef?.clearInterval?.(nativeTimer);
    domGuards.removeNodeById?.(STYLE_ID);
    mountedDocuments.delete(documentRef);
  };
}

export const mountCannonClash = initializeCannonClash;
export const initialize = initializeCannonClash;
export const mount = initializeCannonClash;
