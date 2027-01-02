import { getActiveVault, isReachableVaultCrackerTotal } from "../../domain/vault-cracker-rules.js";

const SINGLE_TARGETS = Array.from({ length: 20 }, (_, i) => ({ label: "S" + (20 - i), score: 20 - i }));
const NARROW_TARGETS = [
  { label: "S25", score: 25 }, { label: "D25", score: 50 },
  ...Array.from({ length: 20 }, (_, i) => ({ label: "D" + (20 - i), score: 2 * (20 - i) })),
  ...Array.from({ length: 20 }, (_, i) => ({ label: "T" + (20 - i), score: 3 * (20 - i) })),
];

// A legal example, not a bot strategy: prefer large single fields whenever possible.
export function vaultCrackerBeginnerRoute(total, darts) {
  if (!isReachableVaultCrackerTotal(total, darts) || total <= 0) return [];
  const target = [...SINGLE_TARGETS, ...NARROW_TARGETS].find(({ score }) =>
    score <= total && isReachableVaultCrackerTotal(total - score, darts - 1));
  if (!target) return [];
  return [target.label, ...vaultCrackerBeginnerRoute(total - target.score, darts - 1)];
}

export function vaultCrackerSummaryStatus(status, finished) {
  if (status === "cracked") return "Geknackt";
  if (status === "timed-out") return "Zeit abgelaufen";
  return finished ? "Nicht fertig" : "Aktiv";
}

// Presentation does not advance domain state or guess an unconfirmed turn.
export function vaultCrackerPresentation(state, { boardMode = false, boardStatus = null, boardOwner = null } = {}) {
  const active = getActiveVault(state);
  const player = state.players.find((p) => p.id === state.activePlayerId);
  const finished = state.status === "finished";
  const winners = state.players.filter((p) => state.result?.winnerIds.includes(p.id));
  const vault = finished && state.mode === "battle" && winners.length ? state.vaults[winners[0].id] : active;
  const decided = Boolean(state.pendingResult);
  const early = ["clinchedMostCodes", "clinchedFastestCrack"].includes(state.result?.reason);
  const next = finished || decided ? null : Array.from({ length: state.players.length }, (_, i) =>
    state.players[(state.activePlayerIndex + i + 1) % state.players.length]).find((p) =>
    state.mode === "collab" || state.vaults[p.id].status === "active");
  const elapsed = vault.status === "cracked";
  const exhausted = finished && !elapsed && !early;
  const clockLabel = getClockLabel(state, elapsed, exhausted, early);
  const clockMs = getClockMs(vault, elapsed, exhausted);
  const banner = getBanner({ state, boardMode, boardStatus, boardOwner, finished, player, active, next });
  const name = getDisplayName(state, finished, winners, player);
  const turn = getTurnLabel(state, finished, boardStatus, boardOwner, player);
  return { vault, clockLabel, clockMs, elapsed, exhausted, early, decided, banner, name, turn, winners, next };
}

function getClockLabel(state, elapsed, exhausted, early) {
  if (elapsed) return "Benötigte Zeit";
  if (exhausted) return "Zeitlimit erreicht";
  if (early) return "Restzeit bei Spielende";
  if (state.pendingResult) return "Ergebnis steht fest";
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
  if (state.pendingResult) return player?.kind === "bot" ? "ERGEBNIS" : "ABZIEHEN";
  if (state.visit.ended) return "ABZIEHEN";
  return player?.kind === "bot" ? "BOT WIRFT" : "AM ZUG";
}

function getBanner({ state, boardMode, boardStatus, boardOwner, finished, player, active, next }) {
  const pendingWinner = state.players.find((p) => state.pendingResult?.winnerIds.includes(p.id));
  // Board status takes precedence over a stale visit label. No next player
  // is announced as active until the controller confirms physical ownership.
  if (boardMode && boardStatus === "fault") return { kind: "fault", title: "BOARD-FEHLER – NICHT WERFEN", detail: "Nicht werfen · Verbindung prüfen" };
  if (boardMode && boardStatus === "starting") return { kind: "wait", title: "BITTE ALLE PFEILE ABZIEHEN", detail: "Warte auf ein leeres Board" };
  if (boardMode && boardOwner === "handoff") return { kind: "wait", title: state.pendingResult ? "ERGEBNIS STEHT FEST - NICHT WERFEN" : "WARTE AUF LEERES BOARD", detail: state.pendingResult ? `Sieger: ${pendingWinner?.name ?? ""} · Warte auf ein bestätigtes leeres Board` : "Nicht werfen – wir prüfen automatisch" };
  if (state.status === "paused") return { kind: "wait", title: "PAUSIERT – NICHT WERFEN", detail: "Bitte nicht werfen" };
  if (finished) {
    if (["clinchedMostCodes", "clinchedFastestCrack"].includes(state.result?.reason)) return null;
    if (boardMode && player?.kind === "human" && state.visit.darts.length) return { kind: "takeout", title: "PFEILE ABZIEHEN", detail: "Partie beendet" };
    return null;
  }
  if (state.pendingResult) {
    const detail = `Sieger: ${pendingWinner?.name ?? ""} · Ergebnis steht fest`;
    if (player?.kind === "bot" || (boardMode && !state.visit.darts.length)) {
      return { kind: "wait", title: "ERGEBNIS STEHT FEST - NICHT WERFEN", detail: `${detail} · Warte auf leeres Board` };
    }
    return { kind: "takeout", title: "ERGEBNIS STEHT FEST - PFEILE ABZIEHEN", detail };
  }
  return getActiveBanner({ state, boardMode, player, active, next });
}

function getActiveBanner({ state, boardMode, player, active, next }) {
  if (boardMode && active.status === "timed-out" && !state.visit.darts.length && player?.kind === "human") return { kind: "wait", title: "ZEIT ABGELAUFEN – NICHT WERFEN", detail: next ? `Nicht werfen · Danach: ${next.name}` : "Nicht werfen · Warte auf leeres Board" };
  if (state.visit.ended && player?.kind !== "bot") {
    const nextText = next ? `Danach: ${next.name}` : "Warte auf ein leeres Board";
    const target = state.codes[active.codeIndex];
    const reset = active.status === "active" && state.visit.total > 0 ? `Teilpunkte verfallen · Nächster Versuch: ${target} · ` : "";
    const detail = state.mode === "battle" && active.status === "cracked" ? `Tresor geöffnet · ${nextText}` : `${reset}${nextText}`;
    return { kind: "takeout", title: state.visit.busted ? "ZU VIEL - PFEILE ABZIEHEN" : "PFEILE ABZIEHEN", detail };
  }
  if (player?.kind === "bot") return { kind: "bot", title: "BOT WIRFT", detail: `${player.name} · 8 s/Wurf + 6 s Abziehen (Wertungszeit) · Bitte nicht werfen` };
  if (active.status === "cracked") return { kind: "open", title: "TRESOR GEÖFFNET", detail: "Partie läuft weiter" };
  if (state.status === "playing") {
    const darts = 3 - state.visit.darts.length;
    const remaining = state.codes[active.codeIndex] - state.visit.total;
    const reachable = isReachableVaultCrackerTotal(remaining, darts);
    if (reachable) {
      const title = `${player?.name ?? "Spieler"} · JETZT WERFEN`;
      const dartSuffix = darts === 1 ? "" : "s";
      const pointSuffix = remaining === 1 ? "" : "e";
      const route = state.difficulty === "easy" ? vaultCrackerBeginnerRoute(remaining, darts) : [];
      const hint = route.length ? " · Tipp: " + route.join(" + ") : "";
      return { kind: "throw", title, detail: `${darts} Dart${dartSuffix} übrig · genau ${remaining} Punkt${pointSuffix}${hint}` };
    }
    return { kind: "throw", title: "NEUER VERSUCH MÖGLICH", detail: "Rest nicht mehr erreichbar · Pfeile abziehen für neuen Versuch" };
  }
  return null;
}
