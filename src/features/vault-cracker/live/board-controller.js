import { createBoardAdapter } from "../../../shared/party-games/board-adapter.js";
import { createBotTurnCoordinator } from "../../../shared/party-games/bot-engine.js";
import { chooseVaultCrackerBotTargetForState } from "../../../shared/party-games/vault-cracker-bot.js";
import { beginVaultCracker, submitVaultCrackerDart, confirmVaultCrackerTakeout,
  pauseVaultCracker, resumeVaultCracker, quitVaultCracker, getActiveVault, prepareVaultCrackerBotTakeout } from "../../../domain/vault-cracker-rules.js";

// Owns transport and input arbitration, never a second game state. `apply`
// must synchronously publish the returned domain state before it returns.
// A fresh controller is required for every game, including a replay.
export function createVaultCrackerLiveController({ input, gmRequest, getState, apply,
  now = () => performance.now(), schedule = setTimeout, unschedule = clearTimeout,
  random = Math.random, isAnimating = () => false, onNotice, onStatus, onReady } = {}) {
  let status = "idle";
  let owner = null;
  let ready = false;
  let message = "";
  let faultCode;
  let boardEmpty = false;
  let board;
  let syncing = false;
  let lastBoardPhase = null;
  let timeoutClear = null;
  let handoffAfterRequest = 0;
  let handoffClockPaused = false;
  let manualPaused = false, manualResumePending = false;
  let clinchedBotVisit = null;
  const getStatus = () => ({ status, owner, ready, message, manualPaused, manualResumePending, ...(status==="fault"&&faultCode?{faultCode}:{}) });
  function update(nextStatus, nextOwner, notice) {
    status = nextStatus;
    owner = nextOwner;
    if (notice !== undefined) {
      message = notice;
      onNotice?.(notice);
    }
    onStatus?.(getStatus());
  }
  const activePlayer = (state) => state?.players.find((player) => player.id === state.activePlayerId);
  function settle(result) {
    apply(result);
    sync();
  }
  function stopInputs() {
    board?.stop();
    bots.stop();
  }
  function fault(reason,code) {
    if (["stopped", "finished", "fault"].includes(status)) return;
    faultCode=code; manualPaused = false; manualResumePending = false;
    stopInputs();
    update("fault", null, `${reason} Partie pausiert. Keine unbestätigten Darts gewertet; bitte neu starten.`);
    const state = getState();
    if (state?.status === "playing") apply(pauseVaultCracker(state, now()));
  }
  function finish() {
    if (status === "finished") return;
    stopInputs();
    update("finished", null, "Partie beendet. Board-Erfassung gestoppt; bitte Darts abziehen.");
  }
  function selectOwner() {
    const state = getState();
    if (state?.status !== "playing") return;
    const player = activePlayer(state);
    if (!player) { fault("Aktiver Spieler fehlt."); return; }
    if (player.kind === "bot") {
      if (!boardEmpty) { fault("Bot kann erst bei leerem Board beginnen."); return; }
      if (owner !== "bot") update("playing", "bot", `Bot ${player.name} wirft. Bitte keine physischen Darts werfen.`);
    } else if (owner !== "human" && owner !== "handoff") {
      update("playing", "human", `${player.name}: Darts werfen und erst nach vollständiger Aufnahme abziehen.`);
    }
  }
  // Empty evidence predating a timeout is not enough: an in-flight dart may
  // still be detected. Hold the expired visit until fresh, consistent empty
  // board observations or a real confirmed takeout.
  function sync() {
    if (syncing) return;
    syncing = true;
    try {
      const state = getState();
      if (state?.status === "finished") { finish(); return; }
      if (status !== "playing" || state?.status !== "playing") { bots.stop(); return; }
      if (owner === "human" && state.visit.ended && !state.visit.darts.length && !timeoutClear) {
        timeoutClear = { visitId: state.visit.id, afterRequest: board.getRequestSequence(), emptyCount: 0 };
        update("playing", "human", state.pendingResult ? "Ergebnis steht fest. Warte auf erneut bestätigtes leeres Board; bitte nicht werfen." : "Zeit abgelaufen. Warte auf erneut bestätigtes leeres Board; bitte keine neuen Darts werfen.");
      }
      bots.sync();
    } finally { syncing = false; }
  }
  const bots = createBotTurnCoordinator({
    getTurn() {
      const state = getState();
      if (status !== "playing" || owner !== "bot" || !boardEmpty || state?.status !== "playing") return null;
      const player = activePlayer(state);
      if (player?.kind !== "bot") return null;
      const vault = getActiveVault(state);
      return { key: `${player.id}:${state.visit.id}`, kind: "bot", playerId: player.id, visitId: state.visit.id,
        dartIndex: state.visit.darts.length, level: player.botLevel, speed: player.speed,
        target: chooseVaultCrackerBotTargetForState(state) ?? "T20", ended: state.visit.ended || vault.status !== "active" };
    },
    onDart(dart) {
      if (status === "playing" && owner === "bot" && boardEmpty) settle(submitVaultCrackerDart(getState(), dart, now()));
    },
    onEnd(turn) {
      if (status !== "playing" || owner !== "bot" || !boardEmpty) return;
      const state = getState();
      if (state?.status !== "playing" || state.visit.id !== turn.visitId) return;
      // A bot visit ends internally, not by manufacturing a Board takeout.
      // Require a fresh empty physical snapshot before the next participant.
      update("playing", "handoff", "Bot-Aufnahme beendet. Warte auf erneut bestätigtes leeres Board.");
      boardEmpty = false;
      handoffAfterRequest = board.getRequestSequence();
      // Scored bot takeout time, not the wall-clock callback delay, may
      // make a rival's result unreachable. Settle it once before handoff.
      const handoffNow = now();
      const elapsed = prepareVaultCrackerBotTakeout(state, handoffNow, turn.visitId);
      if (elapsed.state !== state) apply(elapsed);
      const settled = getState();
      if (settled.status === "finished") { finish(); return; }
      // A mathematically clinched bot result awaits newly verified empty
      // physical evidence, not the snapshot preceding this handoff.
      if (settled.pendingResult) {
        clinchedBotVisit = settled.visit.id;
        sync();
        return;
      }
      // Neither human nor bot should lose clock time while board ownership
      // remains unverified. This also protects the shared Coop clock.
      handoffClockPaused = true;
      apply(confirmVaultCrackerTakeout(settled, handoffNow, turn.visitId));
      if (getState()?.status === "finished") { finish(); return; }
      if (handoffClockPaused) apply(pauseVaultCracker(getState(), handoffNow));
      sync();
    },
    schedule, unschedule, random, isAnimating,
  });
  function syncBotSnapshot(requestSequence) {
    if (!boardEmpty) { fault("Unerwartete physische Board-Aktivität während Bot-Aufnahme oder Übergabe."); return false; }
    if (owner === "handoff" && requestSequence > handoffAfterRequest) {
      if (clinchedBotVisit !== null) {
        const state = getState(); const visitId = clinchedBotVisit; clinchedBotVisit = null;
        if (state?.status !== "playing" || !state.pendingResult || state.visit.id !== visitId) { fault("Ergebnisübergabe nicht eindeutig."); return false; }
        apply(confirmVaultCrackerTakeout(state, now(), visitId));
        if (getState()?.status === "finished") { finish(); return false; }
        fault("Ergebnisübergabe nicht eindeutig."); return false;
      }
      owner = null;
      if (handoffClockPaused) {
        handoffClockPaused = false;
        apply(resumeVaultCracker(getState(), now()));
      }
      selectOwner();
      sync();
    }
    return true;
  }

  function syncTimedOutHumanSnapshot(snapshot, previousPhase, requestSequence) {
    const state = getState();
    if (state.visit.id !== timeoutClear.visitId) { fault("Aufnahmezuordnung nach Zeitablauf unklar."); return false; }
    if (!boardEmpty) {
      timeoutClear.emptyCount = 0;
      if (snapshot.phase === "taking" && !state.visit.darts.length) {
        fault("Abziehen nach Zeitablauf ohne eindeutig erfassten Dart."); return false;
      }
      // Newly detected darts belong to this expired visit, never its successor.
      if (snapshot.darts.length) timeoutClear = null;
    } else if (snapshot.phase === "cleared" && previousPhase !== "cleared") {
      fault("Abziehen nach Zeitablauf ohne eindeutig erfassten Dart."); return false;
    } else if (requestSequence > timeoutClear.afterRequest) {
      timeoutClear.emptyCount += 1;
      if (timeoutClear.emptyCount >= 2 && state.visit.ended && !state.visit.darts.length) {
        timeoutClear = null;
        owner = null;
        apply(confirmVaultCrackerTakeout(state, now(), state.visit.id));
        if (getState()?.status === "finished") { finish(); return false; }
        selectOwner();
        sync();
      }
    }
    return true;
  }

  board = createBoardAdapter({ input, gmRequest, now, schedule, unschedule, reconnectAttempts: 2,
    onReady(snapshot) {
      if (status !== "starting") return;
      ready = true;
      boardEmpty = true;
      lastBoardPhase = snapshot.phase;
      update("playing", null, "Leeres Board bestätigt. Partie startet.");
      apply(beginVaultCracker(getState(), now()));
      selectOwner();
      onReady?.();
      sync();
    },
    onSnapshot(snapshot, { requestSequence }) {
      if (status !== "playing") return false;
      const previousPhase = lastBoardPhase;
      lastBoardPhase = snapshot.phase;
      boardEmpty = snapshot.phase !== "taking" && snapshot.darts.length === 0;
      if (owner === "bot" || owner === "handoff") return syncBotSnapshot(requestSequence);
      if (owner === "human" && timeoutClear) return syncTimedOutHumanSnapshot(snapshot, previousPhase, requestSequence);
      return true;
    },
    onDart(score) {
      const state = getState();
      if (status !== "playing" || owner !== "human" || state?.status !== "playing" || activePlayer(state)?.kind !== "human") {
        fault("Physischer Dart ist keinem aktiven menschlichen Spieler zugeordnet.");
        return false;
      }
      // Preserve ALL physical darts, even leftovers after a bust. The
      // reducer marks them unscored; no further player can claim them.
      settle(submitVaultCrackerDart(state, { score, playerId: state.activePlayerId,
        visitId: state.visit.id, dartIndex: state.visit.darts.length }, now()));
      return status === "playing";
    },
    onTakeout() {
      const state = getState();
      if (status !== "playing" || owner !== "human" || state?.status !== "playing") {
        fault("Physischer Takeout ohne aktiven menschlichen Spieler."); return;
      }
      boardEmpty = true;
      timeoutClear = null;
      owner = null;
      apply(confirmVaultCrackerTakeout(state, now(), state.visit.id));
      if (getState()?.status === "finished") { finish(); return; }
      selectOwner();
      sync();
    },
    onPause(reason, { manual = false } = {}) {
      if (status !== "playing") return false;
      bots.stop();
      if (timeoutClear) { timeoutClear.emptyCount = 0; timeoutClear.afterRequest = board.getRequestSequence(); }
      manualPaused = manual; manualResumePending = false;
      update("paused", owner, manual ? "PAUSE · Bitte nicht werfen oder abziehen. Zum Fortsetzen das unveränderte Board bestätigen." : `${reason} Bitte nicht werfen oder abziehen; Wiederverbindung wird geprüft.`);
      const state = getState();
      if (state?.status === "playing") settle(pauseVaultCracker(state, now()));
      return status === "paused";
    },
    onResume() {
      const state = getState();
      if (status !== "paused" || state?.status !== "paused") return false;
      manualPaused = false; manualResumePending = false;
      update("playing", owner, "Identischer Board-Zustand bestätigt. Partie wird fortgesetzt.");
      if (!handoffClockPaused) settle(resumeVaultCracker(state, now()));
      return status === "playing";
    },
    onFault: fault,
  });
  function start() {
    if (status !== "idle") return false;
    const state = getState();
    if (state?.status !== "ready" || !state.players.some((player) => player.kind === "human")) {
      fault("Board-Modus benötigt eine vorbereitete Partie mit mindestens einem Menschen."); return false;
    }
    update("starting", null, "Warte auf ein leeres, wurfbereites Board (maximal 60 Sekunden).");
    board.start();
    return status !== "fault";
  }
  function stop() {
    stopInputs(); manualPaused = false; manualResumePending = false;
    if (status !== "finished" && status !== "stopped") update("stopped", null, "Board-Erfassung beendet.");
  }
  return { start, sync, getStatus, getState,
    pause() { if (status === "playing") fault("Manuell pausiert."); },
    pauseManually() { return status === "playing" && owner !== "handoff" && board.pauseManual(); },
    resumeManually() { if (!manualPaused || !board.resumeManual()) {return false;} manualResumePending = true; update("paused", owner, "Fortsetzen wird geprüft. Bitte noch nicht werfen."); return true; },
    stop,
    quit() { stop(); const state = getState(); if (state) apply(quitVaultCracker(state, now())); },
    dispose: stop,
  };
}
