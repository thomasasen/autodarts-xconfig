// Local arcade match options; never used to reinterpret a native live match.
export const CANNON_CLASH_DURATION_PRESETS = Object.freeze({short: [10, 15], normal: [20, 30], long: [40, 50]});
export const CANNON_CLASH_TACTIC_TARGETS = Object.freeze([19, 7, 16, 25, 13, 20, 11, 17, 9, 14]);
export const CANNON_CLASH_TACTIC_BONUS = 15;
export const CANNON_CLASH_TACTIC_VISIT_CAP = 30;
const TEAMS = new Set(["blue", "red"]);

export function normalizeCannonClashPlay(play) {
  if (!play || typeof play !== "object" || !["fair", "classic"].includes(play.finish) ||
      typeof play.tactics !== "boolean" || !Number.isInteger(play.seed) ||
      (play.maxXp != null && (!Number.isInteger(play.maxXp) || play.maxXp < 1 || play.maxXp > 80000)) ||
      (play.starter != null && !TEAMS.has(play.starter))) {
    throw new RangeError("Invalid local Cannon Clash match options");
  }
  return { finish: play.finish, tactics: play.tactics, seed: play.seed >>> 0, maxXp: play.maxXp ?? null,
    starter: play.starter ?? null };
}

export function cannonClashStarter(play) {
  if (play.starter) return play.starter;
  const mixed = Math.imul(play.seed ^ (play.seed >>> 16), 0x45d9f3b);
  return ((mixed ^ (mixed >>> 16)) & 1) === 0 ? "blue" : "red";
}

export function cannonClashTacticTarget(play, visitSequence) {
  if (!play.tactics) return null;
  // Both teams see precisely the same target in the corresponding pair of visits.
  const pair = Math.floor((visitSequence - 1) / 2);
  return CANNON_CLASH_TACTIC_TARGETS[(play.seed % CANNON_CLASH_TACTIC_TARGETS.length + pair) % CANNON_CLASH_TACTIC_TARGETS.length];
}

export function parseCannonClashSegment(segment) {
  if (segment === "MISS") return { segment, number: 0, score: 0 };
  if (segment === "S25" || segment === "D25") return { segment, number: 25, score: segment === "S25" ? 25 : 50 };
  if (typeof segment !== "string") return null;
  const matched = /^([SDT])([1-9]|1\d|20)$/.exec(segment);
  if (!matched) return null;
  const number = Number(matched[2]);
  return { segment, number, score: number * ({S:1,D:2,T:3}[matched[1]]) };
}

export function cannonClashVisitDamage(score, segment, target, usedBonus) {
  const match = parseCannonClashSegment(segment);
  if (segment != null && (!match || match.score !== score)) throw new RangeError("Inconsistent dart segment");
  const bonus = target != null && match?.number === target
    ? Math.max(0, Math.min(CANNON_CLASH_TACTIC_BONUS, CANNON_CLASH_TACTIC_VISIT_CAP - usedBonus)) : 0;
  return { score, bonus, damage: score + bonus };
}

export function estimateCannonClashDuration({players, teams, preset = "normal", humanPpr = 54, humanSeconds = 35, xpPerPlayer = 180, tactics = false}) {
  if (!players.length || !teams.blue.length || !teams.red.length || ![20, 54, 90].includes(humanPpr) ||
      !Number.isInteger(humanSeconds) || humanSeconds < 10 || humanSeconds > 120 ||
      !Number.isInteger(xpPerPlayer) || xpPerPlayer < 1 || !["expert", ...Object.keys(CANNON_CLASH_DURATION_PRESETS)].includes(preset))
    throw new RangeError("Invalid duration estimation input");
  const estimateTeam = ids => {
    const group = ids.map(id => players.find(player => player.id === id));
    if (group.some(player=>!player)) throw new RangeError("Unknown local player");
    const count = group.length;
    const secondsForPlayer = player => {
      if (player.kind !== "bot") return humanSeconds;
      return player.speed === "fast" ? 5 : 12;
    };
    return {
      points: group.reduce((sum,player)=>sum + (player.kind === "bot" ? (Number(player.botLevel) + 1) * 10 : humanPpr),0) / count + (tactics ? 8 : 0),
      seconds: group.reduce((sum,player)=>sum + secondsForPlayer(player),0)/count,
    };
  };
  const blue = estimateTeam(teams.blue), red = estimateTeam(teams.red);
  const averagePoints = Math.max(blue.points, red.points);
  const cycleSeconds = blue.seconds + red.seconds;
  const targetMinutes = preset === "expert" ? null : CANNON_CLASH_DURATION_PRESETS[preset].reduce((sum,value)=>sum+value,0)/2;
  const maxXp = preset === "expert" ? players.length * xpPerPlayer :
    Math.max(10, Math.min(80000, Math.round((targetMinutes*60/cycleSeconds)*averagePoints/10)*10));
  const teamVisits = Math.ceil(maxXp / averagePoints);
  const minutes = Math.round(teamVisits * cycleSeconds / 60);
  return {maxXp, teamVisits, minutes, targetMinutes, expectedBlue: Math.round(blue.points), expectedRed: Math.round(red.points),
    cycleSeconds: Math.round(cycleSeconds), warning: minutes > 60 || teamVisits > 60 };
}
