import {
  ATTAINABLE_DART_SCORES,
  createCannonClashController,
  DEMO_PLAYERS,
  randomAttainableScore,
} from "./logic.js";
import { buildCannonClashOverlay, renderOverlay, renderVisitFeedback } from "./overlay.js";
import { createCannonClashTileReplacer } from "./tile-replacer.js";
import { STYLE_ID, buildStyleText } from "./style.js";
import { installAuthBridge } from "./live/auth-bridge.js";
import { createCannonClashApiClient } from "./live/api-client.js";
import { createCannonClashLiveAdapter } from "./live/live-adapter.js";

const DEMO_INFO_TEXT = "Cannon Clash · Demo – kein Live-Spiel · Klick auf einen freien Dart-Slot wirft einen simulierten Dartwert";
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
    return `${player?.name ?? state.currentVisit.playerId}, Dart ${state.currentVisit.darts.length + 1} von ${state.dartsPerVisit}. ${blueName}: ${state.teams.blue.xp} XP, ${redName}: ${state.teams.red.xp} XP.`;
  }
  const next = state.players?.find((entry) => entry.id === state.teams?.[state.activeTeam]?.playerIds?.[0]);
  return `Nächster Wurf: ${next?.name ?? "Spieler"}.`;
}

function setBarFill(bar, fraction) {
  if (!bar?.style?.setProperty) {
    return;
  }
  bar.style.setProperty("width", `${Math.max(0, Math.min(100, fraction * 100))}%`);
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
  if (!featureConfig || featureConfig.enabled !== true) {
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
  const showDemo = () => {
    overlay.root.classList.remove("xc-cc-hidden");
    // In live mode the lobby is meaningless; only reveal the overlay.
    if (!liveMode) {
      showLobby();
    }
  };
  const hideDemo = () => overlay.root.classList.add("xc-cc-hidden");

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
  const slotsRow = createElement(documentRef, "div", "xc-cc-hud-slots");
  // True while a real Autodarts match is being mirrored read-only; demo
  // actions (slot darts, Next, Rückgängig) are disabled in that case.
  let liveMode = false;
  // Darts of a completed visit, kept on display until "Next" simulates
  // pulling the darts out of the board (the real take-out wait).
  let pendingResultDarts = null;
  const slotButtons = [];
  for (let index = 0; index < 3; index += 1) {
    const slot = createButton(documentRef, "—", () => {
      if (liveMode) {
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
      submitDart(randomAttainableScore());
    }, "xc-cc-hud-slot", signal);
    slotsRow.appendChild(slot);
    slotButtons.push(slot);
  }
  function submitDart(score, correcting = false) {
    const visit = controller.getState()?.currentVisit;
    const result = correcting ? controller.replaceLastDart(score) : controller.applyScore(score);
    if (visit && !result.state?.currentVisit) {
      // The domain closes the visit on a win too, including a corrected dart.
      pendingResultDarts = [...(correcting ? visit.darts.slice(0, -1) : visit.darts), score];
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
  // Next ends the current player's set (early take-out is announced in
  // the banner) and calls up the next player. Beenden ends the battle
  // and returns to the pre-battle lobby. Dart correction happens by
  // clicking the last dart slot; there is no Reset button.
  const startVisitButton = createButton(documentRef, "Next", () => {
    if (liveMode) {
      return;
    }
    pendingResultDarts = null;
    controller.nextTurn();
    updateHud();
  }, "xc-cc-primary", signal);
  const undoButton = createButton(documentRef, "Rückgängig", () => {
    if (liveMode) {
      return;
    }
    pendingResultDarts = null;
    controller.undo();
    updateHud();
  }, "", signal);
  const endBattleButton = createButton(documentRef, "Beenden", showEndConfirm, "", signal);
  [startVisitButton, undoButton, endBattleButton].forEach((button) => actions.appendChild(button));
  hud.appendChild(actions);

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
    if (liveMode) {
      // Live mode is read-only; just hide the overlay.
      hideDemo();
      return;
    }
    pendingResultDarts = null;
    controller.startMatch(
      lobbyPlayers.map((player) => ({ id: player.id, name: player.name })),
      lobbyTeams(),
      lobbyXpPerPlayer,
    );
    showLobby();
    updateHud();
  }, "xc-cc-primary", signal);
  const endConfirmNo = createButton(documentRef, "Abbrechen", hideEndConfirm, "", signal);
  endConfirmActions.appendChild(endConfirmYes);
  endConfirmActions.appendChild(endConfirmNo);
  endConfirmCard.appendChild(endConfirmActions);
  endConfirm.appendChild(endConfirmCard);
  overlay.root.appendChild(endConfirm);

  function showEndConfirm() {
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
  let correctionCellScores = [];

  function showCorrectionError(message) {
    correctionError.textContent = message;
    correctionError.classList?.add("xc-cc-correction__error--visible");
  }

  function submitCustomValue() {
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

  function applyCorrection(score) {
    if (liveMode) {
      closeCorrection();
      return;
    }
    if (!ATTAINABLE_DART_SCORES.includes(score)) {
      showCorrectionError("Nur erreichbare Werte 0–60 (z. B. 60 = Triple 20).");
      return;
    }
    if (correctionIndex >= 0) {
      submitDart(score, true);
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
      applyCorrection(0);
      return;
    }
    const cellNumber = Number(event.key);
    if (Number.isInteger(cellNumber) && cellNumber >= 1 && cellNumber <= 9) {
      const cell = correctionGrid.children?.[cellNumber - 1];
      const score = correctionCellScores[cellNumber - 1];
      if (cell && !cell.disabled && typeof score === "number") {
        applyCorrection(score);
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
    ordered.forEach((segment) => {
      const isCenter = segment === centerSegment;
      const score = scoreForSegment(segment);
      const cell = createButton(
        documentRef,
        segmentLabel(segment),
        () => applyCorrection(score),
        `xc-cc-correction__cell xc-cc-correction__cell--${bedClassForSegment(segment)}${isCenter ? " xc-cc-correction__cell--current" : ""}`,
        signal
      );
      // A different field can score the same value (e.g. D8 = 16);
      // such cells change nothing, so they stay disabled.
      cell.disabled = score === correctionCurrentScore;
      cell.setAttribute("aria-label", segmentLabel(segment));
      cell.setAttribute("title", segmentLabel(segment));
      correctionGrid.appendChild(cell);
    });
  }

  function openCorrection(index) {
    if (liveMode) {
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
    const segment = segmentForScore(current);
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
  lobby.appendChild(createElement(documentRef, "h2", "xc-cc-lobby-title", "CANNON CLASH"));
  lobby.appendChild(createElement(documentRef, "p", "xc-cc-lobby-subtitle", "TWO CASTLES · THREE DARTS · ONE BATTLE"));

  // Always exactly two players: one per castle, no teams, no shuffle.
  const lobbyPlayers = DEMO_PLAYERS.slice(0, 2).map((player) => ({ id: player.id, name: player.name }));

  const teamsRow = createElement(documentRef, "div", "xc-cc-lobby-teams");
  function lobbyPlayerPanel(team, title) {
    const panel = createElement(documentRef, "div", `xc-cc-lobby-team xc-cc-lobby-team--${team}`);
    panel.appendChild(createElement(documentRef, "h3", "", title));
    const list = documentRef.createElement("ul");
    panel.appendChild(list);
    return { panel, list };
  }
  const lobbyBlue = lobbyPlayerPanel("blue", "SPIELER 1");
  const lobbyRed = lobbyPlayerPanel("red", "SPIELER 2");
  teamsRow.appendChild(lobbyBlue.panel);
  teamsRow.appendChild(createElement(documentRef, "div", "xc-cc-lobby-vs", "VS"));
  teamsRow.appendChild(lobbyRed.panel);
  lobby.appendChild(teamsRow);

  // Starting points per player: X01-style presets (180 = the real
  // Cannon Clash value) plus a free numeric input.
  let lobbyXpPerPlayer = 180;
  const xpPresets = [180, 301, 501, 701, 1001];
  const xpRow = createElement(documentRef, "div", "xc-cc-lobby-xp");
  xpRow.appendChild(createElement(documentRef, "span", "xc-cc-lobby-xp-label", "Start-XP pro Spieler:"));
  const xpButtons = xpPresets.map((value) => {
    const button = createButton(documentRef, String(value), () => {
      lobbyXpPerPlayer = value;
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
  lobby.appendChild(xpRow);

  function renderXpPresets() {
    xpButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(Number(button.textContent) === lobbyXpPerPlayer));
    });
  }

  const lobbyActions = createElement(documentRef, "div", "xc-cc-lobby-actions");
  const startBattleButton = createButton(documentRef, "Start battle", startBattle, "xc-cc-primary", signal);
  const lobbyEndButton = createButton(documentRef, "Main menu", hideDemo, "", signal);
  [startBattleButton, lobbyEndButton].forEach((button) => lobbyActions.appendChild(button));
  lobby.appendChild(lobbyActions);
  lobby.appendChild(createElement(
    documentRef,
    "p",
    "xc-cc-lobby-note",
    "Demo – kein Live-Spiel · Namen anklicken zum Bearbeiten · 2 Spieler, je eine Burg"
  ));
  overlay.root.appendChild(lobby);

  function lobbyTeams() {
    return { blue: [lobbyPlayers[0].id], red: [lobbyPlayers[1].id] };
  }

  function beginRename(item, player) {
    const input = documentRef.createElement("input");
    input.type = "text";
    input.className = "xc-cc-lobby-rename";
    input.value = player.name;
    input.setAttribute("aria-label", "Spielername bearbeiten");
    input.maxLength = 16;
    while (item.children.length) {
      item.removeChild(item.children[0]);
    }
    item.appendChild(input);
    input.focus?.();
    let committed = false;
    const commit = () => {
      if (committed) {
        return;
      }
      committed = true;
      const value = String(input.value ?? "").trim();
      if (value) {
        player.name = value;
      }
      renderLobby();
    };
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault?.();
        commit();
      } else if (event.key === "Escape") {
        committed = true;
        renderLobby();
      }
    }, signal ? { signal } : undefined);
    input.addEventListener("blur", commit, signal ? { signal } : undefined);
  }

  function renderLobby() {
    const teams = lobbyTeams();
    [[lobbyBlue, "blue"], [lobbyRed, "red"]].forEach(([target, team]) => {
      while (target.list.children.length) {
        target.list.removeChild(target.list.children[0]);
      }
      teams[team].forEach((playerId) => {
        const player = lobbyPlayers.find((entry) => entry.id === playerId);
        if (!player) {
          return;
        }
        const item = documentRef.createElement("li");
        const avatar = createElement(documentRef, "span", "xc-cc-lobby-avatar", player.name.slice(0, 1));
        item.appendChild(avatar);
        const nameButton = createButton(documentRef, player.name, () => beginRename(item, player), "xc-cc-lobby-name", signal);
        item.appendChild(nameButton);
        target.list.appendChild(item);
      });
    });
  }

  function showLobby() {
    lobby.classList.remove("xc-cc-lobby--hidden");
    renderLobby();
  }

  function hideLobby() {
    lobby.classList.add("xc-cc-lobby--hidden");
  }

  function startBattle() {
    if (liveMode) {
      return;
    }
    pendingResultDarts = null;
    const players = lobbyPlayers.map((player) => ({ id: player.id, name: player.name }));
    controller.startMatch(players, lobbyTeams(), lobbyXpPerPlayer);
    hideLobby();
    updateHud();
  }

  const controller = createCannonClashController({
    requestFrame: windowRef?.requestAnimationFrame?.bind(windowRef) || globalThis.requestAnimationFrame?.bind(globalThis),
    cancelFrame: windowRef?.cancelAnimationFrame?.bind(windowRef) || globalThis.cancelAnimationFrame?.bind(globalThis),
    reducedMotion: () => Boolean(motionQuery?.matches),
    onRender: (view) => {
      renderOverlay(overlay, view);
      // The live adapter reports mode changes only once, but each snapshot
      // can carry new darts and XP.
      if (view.live && liveMode) updateHud();
      demoInfo.textContent = view.live ? LIVE_INFO_TEXT : DEMO_INFO_TEXT;
      live.textContent = view.announcement || liveTextFor(view);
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
      if (active) {
        hideLobby();
      } else if (wasLive) {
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
      const player = state.players?.find((entry) => entry.id === side.playerIds[0]);
      const isActive = currentPlayerId === side.playerIds[0];
      target.name.textContent = isActive ? `▶ ${player?.name ?? side.playerIds[0]}` : (player?.name ?? side.playerIds[0]);
      target.name.classList?.toggle("xc-cc-hud-team--active", isActive);
      target.panel.classList?.toggle("xc-cc-hud-panel--inactive", !isActive);
      const fraction = side.maxXp > 0 ? Math.max(0, Math.min(1, side.xp / side.maxXp)) : 0;
      target.xp.textContent = `${side.xp} / ${side.maxXp} XP`;
      setBarFill(target.fill, fraction);
      target.bar.classList?.toggle("xc-cc-hud-bar--critical", fraction > 0 && fraction <= 0.25);
    };
    syncPlayer("blue", blueHud);
    syncPlayer("red", redHud);
    // A completed visit stays on display until "Next" (relabeled
    // "Pfeile abgezogen") advances to the next player.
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
    renderVisitFeedback(overlay, darts, animate && !motionQuery?.matches);
    startVisitButton.textContent = pending && state.phase === "awaitingVisit" ? "Pfeile abgezogen" : "Next";
    startVisitButton.disabled = liveMode || state.phase === "finished";
    undoButton.disabled = liveMode || !controller.canUndo?.();
    if (liveMode) {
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

  // Replace the native Cannon Clash tile in the game menu with our demo
  // tile; its click opens this overlay instead of starting the real game.
  const tileReplacer = createCannonClashTileReplacer({ documentRef, windowRef, onOpen: showDemo });
  tileReplacer.start();

  return () => {
    liveAdapter.stop();
    unsubscribeBridge();
    tileReplacer.disconnect();
    abortController?.abort();
    controller.cancelAll();
    if (totalFrame !== null) windowRef.cancelAnimationFrame(totalFrame);
    overlay.root.remove?.();
    domGuards.removeNodeById?.(STYLE_ID);
    mountedDocuments.delete(documentRef);
  };
}

export const mountCannonClash = initializeCannonClash;
export const initialize = initializeCannonClash;
export const mount = initializeCannonClash;
