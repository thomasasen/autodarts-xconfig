// Display describes accepted rules events, not inferred moves or physical inputs.
export function retroDartFeedback(event, move = "TREFFER") {
  const damage = event.damage ?? 0, healing = event.healing ?? 0;
  const segment = event.segment ?? "–";
  const ring = event.ring === "D" ? "Double" : event.ring === "T" ? "Triple" : "";
  const combo = event.actionCause === "combo" && event.streakCount >= 2 ? `${event.streakCount}ER-KOMBO` : "";
  let title = move, cause = ring;
  if (event.perfectCombo) { title = "PERFECT COMBO"; cause = move; }
  else if (event.perfectRecovery) { title = "PERFECT HEAL"; cause = move; }
  else if (event.kind === "finisher-miss") { title = "FINISHER VERFEHLT"; cause = "Kein Zusatzschaden"; }
  else if (event.kind === "blocked") { title = "BLOCKIERT"; cause = event.duplicate ? "Ziel bereits getroffen" : "Ziel verfehlt"; }
  else if (event.segment === "MISS") { title = "VORBEI"; cause = "0 Punkte"; }
  else if (event.fullRecovery) { title = "VOLLE HP"; cause = "Keine Heilung nötig"; }
  else if (event.kind === "neutral") { title = "KEIN TREFFERZIEL"; cause = "Keine Wirkung"; }
  else if (event.kind === "chip") { title = "NEBENTREFFER"; cause = "Angriffsziel verfehlt"; }
  else if (event.bonus === "outer-bull") { title = "OUTER BULL"; cause = "Heilung"; }
  else if (event.bonus === "bullseye") { title = "BULLSEYE"; cause = ""; }
  else if (event.kind === "recovery") { title = combo || "HEILUNG"; if (combo) cause = "Heilung"; }
  else if (combo) { title = combo; cause = move; }
  const base = [segment, cause].filter(Boolean).join(" · ");
  const effects = [damage > 0 ? `−${damage} HP Gegner` : "", healing > 0 ? `+${healing} HP selbst` : ""].filter(Boolean);
  if (event.perfectCombo) effects.push(`Bonus: ${event.perfectComboDamage ?? 0} HP`);
  if (event.perfectRecovery) { if(healing===0) effects.push("+0 HP selbst"); effects.push(`Bonus: ${event.perfectRecoveryHealing ?? 0} HP`); }
  return { title, before: base, after: [base, ...effects].filter(Boolean).join(" · ") };
}

export function retroVictoryFeedback(snapshot, playerIndex) {
  return { title: snapshot.matchWinner === playerIndex ? "MATCHSIEGER" : "RUNDENSIEG", detail: snapshot.players[playerIndex]?.name ?? "" };
}
