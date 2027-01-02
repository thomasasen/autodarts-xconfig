import { createBoardAdapter } from "../../../shared/party-games/board-adapter.js";
import { createBotTurnCoordinator } from "../../../shared/party-games/bot-engine.js";
import { chooseRetroCombatBotTarget } from "../../../shared/party-games/retro-combat-bot.js";
import { normalizeRetroCombatSegment, reduceRetroCombat } from "../../../domain/retro-combat-rules.js";
import { isNativeRouteBlocked, observeNativeGameRoute } from "../../vault-cracker/live/native-route-guard.js";

// Owns physical transport and visit authority only. Game rules are confined
// to the reducer; the UI must synchronously publish each apply(result).
export function createRetroCombatLiveController({ input, gmRequest, windowRef, getState, apply,
  now = () => performance.now(), schedule = setTimeout, unschedule = clearTimeout,
  random = Math.random, isAnimating = () => false, onNotice, onStatus, onReady } = {}) {
  let status = "idle";
  let owner = null;
  let ready = false;
  let message = "";
  let faultCode;
  let boardEmpty = false;
  let handoffAfterRequest = 0;
  let generation = null;
  let serial = 0;
  let board;
  let stopRouteObserver = null;
  let physical = [];
  let pendingCorrection = null;
  let correctionAllowed = false;
  let manualPaused = false, manualResumePending = false;

  const getStatus = () => ({ status, owner, ready, message, manualPaused, manualResumePending, ...(status==="fault"&&faultCode?{faultCode}:{}) });
  const activePlayer = (state) => state?.players[state.activePlayerIndex];
  function update(nextStatus, nextOwner, notice) {
    status = nextStatus;
    owner = nextOwner;
    if (notice !== undefined) {
      message = notice;
      onNotice?.(notice);
    }
    onStatus?.(getStatus());
  }
  function stopInputs() {
    pendingCorrection = null; manualPaused = false; manualResumePending = false;
    correctionAllowed = false;
    board?.stop();
    bots.stop();
    stopRouteObserver?.();
    stopRouteObserver = null;
  }
  function fault(reason,code) {
    if (["fault", "finished", "stopped"].includes(status)) return;
    faultCode=code;
    stopInputs();
    update("fault", null, `${reason} Partie pausiert. Keine unbestätigten Darts gewertet; bitte neu starten.`);
    const state = getState();
    if (isCurrent(state) && ["active-visit", "waiting-finisher", "waiting-takeout"].includes(state.status)) transition("pause");
  }
  function finish() {
    if (status === "finished") return;
    stopInputs();
    update("finished", null, "Partie beendet. Board-Erfassung gestoppt.");
  }
  function isCurrent(state) {
    return state?.generation === generation;
  }
  function transition(type, data = {}) {
    const state = getState();
    if (!isCurrent(state)) return false;
    const player = activePlayer(state);
    const result = reduceRetroCombat(state, { type, id: `live:${generation}:${++serial}`, generation,
      visitId: state.visit?.id, playerId: player?.id, source: player?.kind, ...data });
    if (result.state === state) return false;
    // Pause/resume increments the reducer generation to invalidate stale
    // callbacks. Adopt that exact generation before publishing the state.
    generation = result.state.generation;
    apply(result);
    return true;
  }
  function dispatch(type, data = {}) {
    if (!transition(type, data)) { fault("Spielzustand und physische Aufnahme stimmen nicht überein."); return false; }
    if (getState()?.status === "series-over") finish();
    return status === "playing";
  }
  function selectOwner() {
    const state = getState();
    if (!isCurrent(state)) { fault("Partie wurde während der Board-Erfassung zurückgesetzt."); return; }
    if (state.status === "series-over") { finish(); return; }
    const player = activePlayer(state);
    if (!player) { fault("Aktiver Spieler fehlt."); return; }
    if (player.kind === "bot") {
      if (!boardEmpty) { fault("Bot kann erst bei leerem Board beginnen."); return; }
      update("playing", "bot", `${player.name} wirft. Bitte keine physischen Darts werfen.`);
    } else update("playing", "human", `${player.name}: Darts werfen und erst nach vollständiger Aufnahme abziehen.`);
  }
  function sync() {
    if (status !== "playing") { bots.stop(); return; }
    const state = getState();
    if (!isCurrent(state)) { fault("Partie wurde während der Board-Erfassung zurückgesetzt."); return; }
    if (state.status === "series-over") { finish(); return; }
    bots.sync();
  }
  const bots = createBotTurnCoordinator({
    getTurn() {
      const state = getState();
      if (status !== "playing" || owner !== "bot" || !boardEmpty || !isCurrent(state)) return null;
      const player = activePlayer(state);
      if (player?.kind !== "bot" || !state.visit) return null;
      return { key: `${generation}:${player.id}:${state.visit.id}`, kind: "bot", playerId: player.id,
        visitId: state.visit.id, dartIndex: state.visit.darts.length, level: player.botLevel,
        speed: player.speed, target: chooseRetroCombatBotTarget(state) ?? "S20",
        ended: state.status === "waiting-takeout" };
    },
    onDart(dart) {
      if (status !== "playing" || owner !== "bot" || !boardEmpty) return;
      if (dispatch("dart", { segment: dart.segment, dartIndex: dart.dartIndex })) sync();
    },
    onEnd(turn) {
      const state = getState();
      if (status !== "playing" || owner !== "bot" || !boardEmpty || !isCurrent(state) || state.visit.id !== turn.visitId) return;
      // Do not synthesize physical takeout; only the internal bot visit
      // finishes. The next participant waits for fresh empty board proof.
      update("playing", "handoff", "Bot-Aufnahme beendet. Warte auf erneut bestätigtes leeres Board.");
      boardEmpty = false;
      handoffAfterRequest = board.getRequestSequence();
      if (dispatch("takeout", { empty: true, confirmed: true })) sync();
    },
    schedule, unschedule, random, isAnimating,
  });

  function getCorrectionState() {
    const state = getState();
    if (status !== "playing" || owner !== "human" || !isCurrent(state) || !correctionAllowed ||
      !physical.length || !["active-visit", "waiting-finisher", "waiting-takeout"].includes(state.status)) return null;
    return { visitId: state.visit.id, generation, pending: Boolean(pendingCorrection),
      segments: physical.map(d => d.effective) };
  }
  function correctDart({ dartIndex, segment, visitId, generation: expectedGeneration } = {}) {
    const current = getCorrectionState();
    const parsed = normalizeRetroCombatSegment(segment);
    if (!current || current.pending || current.visitId !== visitId || current.generation !== expectedGeneration ||
      !Number.isInteger(dartIndex) || !physical[dartIndex] || !parsed || physical[dartIndex].effective === parsed.segment) return false;
    pendingCorrection = { dartIndex, segment: parsed.segment, visitId, generation,
      afterRequest: board.getRequestSequence() };
    correctionAllowed = true;
    update("playing", "human", "Korrektur wird mit dem Board abgeglichen. Bitte nicht werfen oder abziehen.");
    return true;
  }
  function correctionMatches(before, after, { requestSequence }) {
    const pending = pendingCorrection;
    if (!pending || requestSequence <= pending.afterRequest || before.length !== physical.length || after.length !== physical.length) return false;
    return before.every((entry, i) => {
      if (entry.key !== physical[i].key) return false;
      if (i !== pending.dartIndex) return entry.key === after[i].key;
      // The exact approved segment and unchanged non-null measured position
      // bind the replacement to the same physical dart.
      const [, x, y] = JSON.parse(entry.key);
      const [, nextX, nextY] = JSON.parse(after[i].key);
      return after[i].segment === pending.segment && Number.isFinite(x) && Number.isFinite(y) && x === nextX && y === nextY;
    });
  }
  function onAcceptedVisit(entries, { requestSequence }) {
    if (status !== "playing" || owner !== "human") return;
    if (pendingCorrection && requestSequence <= pendingCorrection.afterRequest) return;
    const changed = entries.length !== physical.length || entries.some((entry, i) => entry.key !== physical[i]?.key);
    physical = entries.map((entry, i) => ({...entry, effective: physical[i]?.effective ?? entry.segment}));
    correctionAllowed = true;
    if (pendingCorrection) {
      const correction = pendingCorrection;
      pendingCorrection = null;
      const state = getState();
      if (state.visit.id !== correction.visitId || generation !== correction.generation || !physical[correction.dartIndex]) {
        fault("Korrektur gehört nicht mehr zur aktiven Aufnahme."); return;
      }
      physical[correction.dartIndex].effective = correction.segment;
      if (!dispatch("correct-physical-visit", { segments: physical.map(d => d.effective), confirmed: true })) return;
      update("playing", "human", "Dart korrigiert. Aktueller Spielstand wurde neu berechnet.");
    } else if (changed) onStatus?.(getStatus());
  }
  function onSnapshot(snapshot, { requestSequence }) {
    if (status !== "playing" || !isCurrent(getState())) {
      fault("Partie wurde während der Board-Erfassung zurückgesetzt.");
      return false;
    }
    boardEmpty = snapshot.phase !== "taking" && snapshot.darts.length === 0;
    const wasAllowed = correctionAllowed;
    correctionAllowed = snapshot.phase === "ready";
    if (wasAllowed !== correctionAllowed && physical.length) onStatus?.(getStatus());
    if (pendingCorrection && (snapshot.phase !== "ready" || snapshot.darts.length !== physical.length)) {
      fault("Board-Aufnahme hat sich während der Korrektur verändert. Bitte neu starten."); return false;
    }
    if (owner !== "bot" && owner !== "handoff") return true;
    if (!boardEmpty) {
      fault("Unerwartete physische Board-Aktivität während Bot-Aufnahme oder Übergabe.");
      return false;
    }
    if (owner === "handoff" && requestSequence > handoffAfterRequest) {
      selectOwner();
      sync();
    }
    return true;
  }
  board = createBoardAdapter({ input, gmRequest, now, schedule, unschedule, reconnectAttempts: 2,
    onReady() {
      if (status !== "starting") return;
      ready = true;
      boardEmpty = true;
      update("playing", null, "Leeres Board bestätigt. Partie startet.");
      if (!dispatch("begin", { empty: true })) return;
      selectOwner();
      onReady?.();
      sync();
    },
    onSnapshot,
    onCorrection: correctionMatches, onAcceptedVisit,
    onDart(_score, entry) {
      const state = getState();
      if (status !== "playing" || owner !== "human" || activePlayer(state)?.kind !== "human" || !entry?.segment) {
        fault("Physischer Dart ist keinem aktiven menschlichen Spieler zugeordnet.");
        return false;
      }
      // After an already-completed KO finisher, remaining physical darts
      // belong to this same visit but may not change rules or animate again.
      // The shared cursor still records each identity and awaits real clear.
      if (state.status === "waiting-takeout" && state.roundWinner !== null) return true;
      // Never derive a ring from a numerical score. The reducer decides
      // whether this is an ordinary dart or the single cosmetic finisher.
      if (!dispatch("dart", { segment: entry.segment, dartIndex: state.visit.darts.length })) return false;
      sync();
      return status === "playing";
    },
    onTakeout() {
      if (status !== "playing" || owner !== "human") {
        fault("Physischer Takeout ohne aktiven menschlichen Spieler.");
        return;
      }
      boardEmpty = true;
      physical = []; correctionAllowed = false;
      if (!dispatch("takeout", { empty: true, confirmed: true })) return;
      selectOwner();
      sync();
    },
    onPause(reason, { manual = false } = {}) {
      if (status !== "playing") return false;
      if (pendingCorrection) { fault("Verbindung während der Korrektur unterbrochen."); return false; }
      correctionAllowed = false;
      bots.stop();
      manualPaused = manual; manualResumePending = false;
      update("paused", owner, manual ? "PAUSE · Bitte nicht werfen oder abziehen. Zum Fortsetzen das unveränderte Board bestätigen." : `${reason} Bitte nicht werfen oder abziehen; Wiederverbindung wird geprüft.`);
      if (!transition("pause")) { fault("Spielzustand konnte nicht sicher pausiert werden."); return false; }
      return status === "paused";
    },
    onResume() {
      if (status !== "paused" || !isCurrent(getState())) return false;
      if (!transition("resume", { confirmed: true })) { fault("Spielzustand konnte nicht sicher fortgesetzt werden."); return false; }
      manualPaused = false; manualResumePending = false;
      update("playing", owner, "Identischer Board-Zustand bestätigt. Partie wird fortgesetzt.");
      sync();
      return status === "playing";
    },
    onFault: fault,
  });
  function start() {
    if (status !== "idle") return false;
    const state = getState();
    if (state?.status !== "waiting-board-empty" || !state.players.some((player) => player.kind === "human")) {
      fault("Board-Modus benötigt eine vorbereitete Partie mit mindestens einem Menschen."); return false;
    }
    if (isNativeRouteBlocked(windowRef?.location)) {
      fault("Bitte zuerst die native Lobby oder das native Match verlassen."); return false;
    }
    generation = state.generation;
    update("starting", null, "Warte auf ein leeres, wurfbereites Board (maximal 60 Sekunden).");
    if (windowRef) {
      stopRouteObserver = observeNativeGameRoute({ windowRef, onChange({ blocked }) {
        if (blocked) fault("Native Lobby oder natives Match geöffnet.");
      } });
    }
    board.start();
    return status !== "fault";
  }
  function stop() {
    stopInputs();
    if (status !== "finished" && status !== "stopped") update("stopped", null, "Board-Erfassung beendet.");
  }
  return { start, sync, getStatus, getState, getCorrectionState, correctDart, stop, dispose: stop,
    pauseManually() { return status === "playing" && owner !== "handoff" && !pendingCorrection && board.pauseManual(); },
    resumeManually() { if (!manualPaused || !board.resumeManual()) {return false;} manualResumePending = true; update("paused", owner, "Fortsetzen wird geprüft. Bitte noch nicht werfen."); return true; },
    pause() { if (status === "playing") fault("Manuell pausiert."); } };
}
