// Native lobby import is intentionally strict and read-only. Until a live
// response is captured, the displayed type is a candidate, not confirmed.
export function currentNativeLobbyId(location) {
  if (location?.origin !== "https://play.autodarts.com") return null;
  const match = /^\/lobby\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(location.pathname ?? "");
  return match?.[1] ?? null;
}

export function nativeLobbyCandidates(raw) {
  if (!raw || !Array.isArray(raw.players) || raw.players.length < 1 || raw.players.length > 6) return null;
  const rows = [];
  for (const player of raw.players) {
    if (!player || typeof player.name !== "string" || !player.name.trim() || player.name.trim().length > 64) return null;
    const level = Number.isInteger(player.cpuPPR) && player.cpuPPR >= 20 &&
      player.cpuPPR <= 120 && player.cpuPPR % 10 === 0 ? player.cpuPPR / 10 - 1 : null;
    // Explicit remote markers are never imported as a local participant.
    if (player.remote === true || player.isRemote === true) return null;
    rows.push({ name: player.name.trim(), suggestedLevel: level });
  }
  return rows;
}

export function localPlayer(id, name, kind = "human", level = 5, speed = "realistic", source = "local") {
  if (typeof id !== "string" || !id || typeof name !== "string" || !name.trim() || name.trim().length > 64 ||
    !["human", "bot"].includes(kind) || (kind === "bot" && (!Number.isInteger(level) || level < 1 || level > 11 ||
      !["fast", "realistic"].includes(speed)))) throw new RangeError("Invalid participant");
  return { id, name: name.trim(), kind, source, ...(kind === "bot" ? { botLevel: level, speed } : {}) };
}

export function balancedTeams(players) {
  return { blue: players.filter((_, i) => i % 2 === 0).map((p) => p.id),
    red: players.filter((_, i) => i % 2 !== 0).map((p) => p.id) };
}

export function shuffleRoster(players, random = Math.random) {
  const next = players.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}
