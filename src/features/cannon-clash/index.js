import { createCannonClashController } from "./logic.js";
import { buildCannonClashOverlay, renderOverlay } from "./overlay.js";
import { createCannonClashTileReplacer } from "./tile-replacer.js";
import { STYLE_ID, buildStyleText } from "./style.js";

export const FEATURE_KEY = "cannon-clash";
export const CONFIG_KEY = "cannonClash";
const QUICK_SCORES = [0, 20, 25, 40, 50, 60];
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

function readInputScore(scoreInput) {
  if (String(scoreInput.value ?? "").trim() === "") {
    return null;
  }
  const score = Number(scoreInput.value);
  return Number.isInteger(score) ? score : null;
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
    return `${player?.name ?? state.currentVisit.playerId}, Team ${state.currentVisit.team === "blue" ? "Blau" : "Rot"}, Dart ${state.currentVisit.darts.length + 1} von ${state.dartsPerVisit}. Blau: ${state.teams.blue.xp} XP, Rot: ${state.teams.red.xp} XP.`;
  }
  return `Nächster Wurf: Team ${state.activeTeam === "blue" ? "Blau" : "Rot"}.`;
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
  const showDemo = () => overlay.root.classList.remove("xc-cc-hidden");
  const hideDemo = () => overlay.root.classList.add("xc-cc-hidden");

  const panel = documentRef.createElement("div");
  panel.className = "xc-cc-panel";
  const note = documentRef.createElement("p");
  note.className = "xc-cc-demo-note";
  note.textContent = "Cannon Clash · Demo – kein Live-Spiel";
  panel.appendChild(note);

  const hint = documentRef.createElement("p");
  hint.className = "xc-cc-panel-hint";
  hint.innerHTML = "<strong>1)</strong> Wurf starten &nbsp;→&nbsp; <strong>2)</strong> Dart werfen &nbsp;·&nbsp; Blau: Alice, Cara · Rot: Ben, Dan (Demo-Zuordnung)";
  panel.appendChild(hint);

  const live = documentRef.createElement("p");
  live.className = "xc-cc-live";
  live.setAttribute("aria-live", "polite");
  live.setAttribute("role", "status");
  panel.appendChild(live);

  const scoreInput = documentRef.createElement("input");
  scoreInput.type = "number";
  scoreInput.min = "0";
  scoreInput.max = "60";
  scoreInput.value = "20";
  scoreInput.setAttribute("aria-label", "Dartwert");

  const motionQuery = typeof windowRef?.matchMedia === "function"
    ? windowRef.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  const controller = createCannonClashController({
    requestFrame: windowRef?.requestAnimationFrame?.bind(windowRef) || globalThis.requestAnimationFrame?.bind(globalThis),
    cancelFrame: windowRef?.cancelAnimationFrame?.bind(windowRef) || globalThis.cancelAnimationFrame?.bind(globalThis),
    reducedMotion: () => Boolean(motionQuery?.matches),
    onRender: (view) => {
      renderOverlay(overlay, view);
      live.textContent = liveTextFor(view);
    },
  });

  const newGameButton = createButton(documentRef, "Neues Spiel", () => { controller.startDemo(); updatePanel(); }, "", signal);
  const startVisitButton = createButton(documentRef, "Wurf starten", () => { controller.startVisit(); updatePanel(); }, "xc-cc-primary", signal);
  const throwButton = createButton(documentRef, "Dart werfen", () => {
    const score = readInputScore(scoreInput);
    if (score !== null) {
      controller.applyScore(score);
      updatePanel();
    }
  }, "xc-cc-primary", signal);
  const quickButtons = QUICK_SCORES.map((score) => createButton(documentRef, String(score), () => {
    scoreInput.value = String(score);
    controller.applyScore(score);
    updatePanel();
  }, "xc-cc-quick", signal));
  const correctionButton = createButton(documentRef, "Korrektur", () => {
    const score = readInputScore(scoreInput);
    if (score !== null) {
      controller.replaceLastDart(score);
      updatePanel();
    }
  }, "", signal);
  const takeOutButton = createButton(documentRef, "Take-Out", () => { controller.endVisit(); updatePanel(); }, "", signal);
  const closeButton = createButton(documentRef, "Schließen", hideDemo, "", signal);

  panel.appendChild(newGameButton);
  panel.appendChild(startVisitButton);
  panel.appendChild(scoreInput);
  panel.appendChild(throwButton);
  quickButtons.forEach((button) => panel.appendChild(button));
  panel.appendChild(correctionButton);
  panel.appendChild(takeOutButton);
  panel.appendChild(closeButton);
  overlay.root.appendChild(panel);

  // Replace the native Cannon Clash tile in the game menu with our demo
  // tile; its click opens this overlay instead of starting the real game.
  const tileReplacer = createCannonClashTileReplacer({ documentRef, windowRef, onOpen: showDemo });
  tileReplacer.start();

  function updatePanel() {
    const state = controller.getState();
    const inVisit = Boolean(state?.currentVisit);
    const dartCount = state?.currentVisit?.darts.length ?? 0;
    startVisitButton.disabled = inVisit;
    scoreInput.disabled = !inVisit;
    throwButton.disabled = !inVisit;
    quickButtons.forEach((button) => { button.disabled = !inVisit; });
    correctionButton.disabled = dartCount === 0;
    takeOutButton.disabled = dartCount === 0;
  }

  controller.startDemo();
  updatePanel();

  return () => {
    tileReplacer.disconnect();
    abortController?.abort();
    controller.cancelAll();
    overlay.root.remove?.();
    domGuards.removeNodeById?.(STYLE_ID);
    mountedDocuments.delete(documentRef);
  };
}

export const mountCannonClash = initializeCannonClash;
export const initialize = initializeCannonClash;
export const mount = initializeCannonClash;
