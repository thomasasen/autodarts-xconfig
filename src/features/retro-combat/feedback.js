function describeDart(event,move,signature,ring,combo) {
  if (event.perfectCombo) return {title:"PERFECT COMBO",cause:move};
  if (event.perfectRecovery) return {title:"PERFECT HEAL",cause:move};
  if (event.kind === "finisher-miss") return {title:"FINISHER VERFEHLT",cause:"Kein Zusatzschaden"};
  if (event.kind === "blocked") return {title:"BLOCKIERT",cause:event.duplicate ? "Ziel bereits getroffen" : "Ziel verfehlt"};
  if (event.segment === "MISS") return {title:"VORBEI",cause:"0 Punkte"};
  if (event.fullRecovery) return {title:"VOLLE HP",cause:event.provisional?"Heilbasis bereits 100 HP":"Keine Heilung nötig"};
  if (event.kind === "neutral") return {title:"KEIN TREFFERZIEL",cause:"Keine Wirkung"};
  if (event.kind === "chip") return {title:"NEBENTREFFER",cause:"Angriffsziel verfehlt"};
  if (event.bonus === "outer-bull") return {title:"OUTER BULL",cause:"Heilung"};
  if (event.bonus === "bullseye") return {title:"BULLSEYE",cause:""};
  if (event.kind === "recovery") return {title:combo || "HEILUNG",cause:combo ? "Heilung" : ring};
  if (combo) return {title:signature ? move : combo,cause:signature ? combo : move};
  return {title:move,cause:ring};
}
// Display describes accepted rules events, not inferred moves or physical inputs.
export function retroDartFeedback(event, move = "TREFFER", signature = false, playerName = "") {
  const damage = event.damage ?? 0, healing = event.healing ?? 0;
  const segment = event.segment ?? "–";
  let ring = "";
  if (event.ring === "D") { ring = "Double"; }
  else if (event.ring === "T") { ring = "Triple"; }
  const combo = event.actionCause === "combo" && event.streakCount >= 2 && (event.ringTier == null || event.level > event.ringTier) ? `${event.streakCount}ER-KOMBO` : "";
  const {title,cause}=describeDart(event,move,signature,ring,combo);
  const base = [playerName, segment, cause].filter(Boolean).join(" · ");
  const effects = [damage > 0 ? `−${damage} HP Gegner` : "", healing > 0 ? `+${healing} HP selbst` : ""].filter(Boolean);
  if (event.perfectCombo) effects.push(`Bonus: ${event.perfectComboDamage ?? 0} HP`);
  if (event.perfectRecovery) { if(healing===0) {effects.push("+0 HP selbst");} effects.push(`Bonus: ${event.perfectRecoveryHealing ?? 0} HP`); }
  if(event.provisional&&event.rawDamage>damage)effects.push(`Gegenrundenwert: ${event.rawDamage} Schaden`);
  if(event.provisional&&event.rawHealing>healing)effects.push(`Gegenrundenwert: ${event.rawHealing} Heilung`);
  if(event.clutchHealing>0)effects.push(`Notheilung +${event.clutchHealing}`);
  if(event.trait)effects.push(event.trait.name+": "+event.trait.shift+" HP in "+(event.trait.to==="healing"?"Heilung":"Schaden"));
  if(event.paceBonus)effects.push("Kampfdruck +"+event.paceBonus+" HP");
  return { title, before: base, after: [base, ...effects].filter(Boolean).join(" · ") };
}

export function retroVictoryFeedback(snapshot, playerIndex) {
  return { title: snapshot.matchWinner === playerIndex ? "MATCHSIEGER" : "RUNDENSIEG", detail: snapshot.players[playerIndex]?.name ?? "" };
}
