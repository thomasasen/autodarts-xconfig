import { getActiveVault } from "../../domain/vault-cracker-rules.js";

// Presentation does not advance domain state or guess an unconfirmed turn.
export function vaultCrackerPresentation(state, { boardMode = false, boardStatus = null, boardOwner = null } = {}) {
  const active = getActiveVault(state);
  const player = state.players.find((p) => p.id === state.activePlayerId);
  const finished = state.status === "finished";
  const winners = state.players.filter((p) => state.result?.winnerIds.includes(p.id));
  const vault = finished && state.mode === "battle" && winners.length ? state.vaults[winners[0].id] : active;
  const next = finished ? null : Array.from({ length: state.players.length }, (_, i) =>
    state.players[(state.activePlayerIndex + i + 1) % state.players.length]).find((p) =>
    state.mode === "collab" || state.vaults[p.id].status === "active");
  const elapsed = vault.status === "cracked";
  const exhausted = finished && !elapsed;
  const clockLabel = getClockLabel(state, elapsed, exhausted);
  const clockMs = getClockMs(vault, elapsed, exhausted);
  const banner = getBanner({ state, boardMode, boardStatus, boardOwner, finished, player, active, next });
  const name = getDisplayName(state, finished, winners, player);
  const turn = getTurnLabel(state, finished, boardStatus, boardOwner, player);
  return { vault, clockLabel, clockMs, elapsed, exhausted, banner, name, turn, winners, next };
}

function getClockLabel(state, elapsed, exhausted) {
  if (elapsed) return "Benötigte Zeit";
  if (exhausted) return "Zeitlimit erreicht";
  return state.mode === "collab" ? "Gemeinsame Restzeit" : "Persönliche Restzeit";
}

function getClockMs(vault, elapsed, exhausted) {
  if (elapsed) return vault.elapsedMs;
  return exhausted ? 0 : vault.remainingMs;
}

function getDisplayName(state, finished, winners, player) {
  if (!finished) return (player?.name ?? "Spieler") + (player?.kind === "bot" ? ` · Bot ${player.botLevel}` : "");
  if (!winners.length) return "Zeit abgelaufen";
  return state.mode === "collab" ? "Gemeinsam geknackt" : winners.map((p) => p.name).join(" & ");
}

function getTurnLabel(state, finished, boardStatus, boardOwner, player) {
  if (finished) return "ERGEBNIS";
  if (boardStatus === "starting") return "VERBINDET";
  if (boardStatus === "fault") return "FEHLER";
  if (boardOwner === "handoff") return "ÜBERGABE";
  if (state.status === "paused") return "PAUSIERT";
  if (state.visit.ended) return "ABZIEHEN";
  return player?.kind === "bot" ? "BOT WIRFT" : "AM ZUG";
}

function getBanner({ state, boardMode, boardStatus, boardOwner, finished, player, active, next }) {
  // Board status takes precedence over a stale visit label. No next player
  // is announced as active until the controller confirms physical ownership.
  if (boardMode && boardStatus === "fault") return { kind: "fault", title: "BOARD-FEHLER – NICHT WERFEN", detail: "Partie sicher pausiert" };
  if (boardMode && boardStatus === "starting") return { kind: "wait", title: "BOARD MUSS LEER SEIN", detail: "Warte auf Bestätigung" };
  if (boardMode && boardOwner === "handoff") return { kind: "wait", title: "BOARD-FREIGABE WIRD GEPRÜFT", detail: "Noch nicht werfen" };
  if (state.status === "paused") return { kind: "wait", title: "PAUSIERT – NICHT WERFEN", detail: "Warte auf sichere Freigabe" };
  if (finished) {
    if (boardMode && player?.kind === "human" && state.visit.darts.length) return { kind: "takeout", title: "PFEILE ABZIEHEN", detail: "Partie beendet" };
    return null;
  }
  return getActiveBanner({ state, boardMode, player, active, next });
}

function getActiveBanner({ state, boardMode, player, active, next }) {
  if (boardMode && active.status === "timed-out" && !state.visit.darts.length && player?.kind === "human") return { kind: "wait", title: "ZEIT ABGELAUFEN – NICHT WERFEN", detail: next ? `Warte auf leeres Board · Danach: ${next.name}` : "Warte auf leeres Board" };
  if (state.visit.ended && player?.kind !== "bot") {
    const detail = next ? `Danach: ${next.name}` : "Warte auf bestätigte Freigabe";
    return { kind: "takeout", title: "PFEILE ABZIEHEN", detail: state.mode === "battle" && active.status === "cracked" ? `Tresor geöffnet – Runde läuft weiter · ${detail}` : detail };
  }
  if (boardMode && player?.kind === "bot") return { kind: "bot", title: "BOT WIRFT – NICHT WERFEN", detail: "Board freihalten" };
  if (active.status === "cracked") return { kind: "open", title: "TRESOR GEÖFFNET", detail: "Runde läuft weiter" };
  return null;
}
