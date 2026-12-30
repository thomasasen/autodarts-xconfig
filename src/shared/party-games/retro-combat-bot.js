import { SEGMENT_ORDER } from "../dartboard-geometry.js";
import { sampleBotDart } from "./bot-engine.js";
import { getRetroCombatComboProgress, RETRO_COMBAT_BALANCE } from "../../domain/retro-combat-rules.js";

function adjacentScore(number, targets) {
  const index = SEGMENT_ORDER.indexOf(number);
  return Number(targets.includes(SEGMENT_ORDER[(index + 19) % 20])) +
    Number(targets.includes(SEGMENT_ORDER[(index + 1) % 20]));
}

export function chooseRetroCombatBotTarget(state) {
  const player = state.players[state.activePlayerIndex];
  if (player.kind !== "bot" || !["active-visit", "waiting-finisher"].includes(state.status)) return null;
  if (state.status === "waiting-finisher") return "S" + state.finisherTarget; // cosmetic only; aim for the highlighted number
  const hp = state.health[state.activePlayerIndex];
  const enemy = state.health[1 - state.activePlayerIndex];
  const { targets, streak } = state.visit;
  const maxAttack = RETRO_COMBAT_BALANCE.attack.at(-1);
  // Recovery is situational, not automatically preferred over a potential KO.
  // Keep the existing combo when safe; after a miss a critically low bot can heal.
  const recovery = hp <= 35 && enemy > maxAttack &&
    (streak.kind === "recovery" || (streak.kind !== "attack" && hp <= 25));
  const kind = recovery ? "recovery" : "attack";
  const combo = getRetroCombatComboProgress(state, kind);
  const group = combo.missingTargets.length ? combo.missingTargets : targets[kind];
  const number = [...group].sort((a, b) => adjacentScore(b, group) - adjacentScore(a, group) || a - b)[0];
  // Weak and intermediate bots prefer the wide single. Strong bots can
  // aim at triples in every difficulty because matching rings now matter.
  const ring = player.botLevel >= 8 ? "T" : "S";
  return ring + number;
}

export function sampleRetroCombatBotDart(state, random) {
  const target = chooseRetroCombatBotTarget(state);
  if (!target) return null;
  const level = state.players[state.activePlayerIndex].botLevel;
  return sampleBotDart({ level, target, random });
}
