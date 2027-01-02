import { ballPositionAt, bigHitSegment, CASTLE_COLLAPSE_MS, createConfettiPieces, explosionRadiusForScore, shakeClassForScore } from "./logic.js";
import { ROOT_CLASS } from "./style.js";
import { ART } from "./art.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const GROUND_Y = 445;
const CASTLE_SCALE = 0.625;
// Cannons sit slightly lower and smaller than the castles so the castle
// bodies stay readable above the gun carriages.
const CANNON_GROUND_Y = 495;
const CANNON_SCALE = 0.55;
const BARREL_PIVOT = [116, 125];
const BARREL_RAISED = -35;
const BARREL_LOWERED = 8;

function svgEl(documentRef, tagName, attrs = {}) {
  const node = documentRef.createElementNS(SVG_NS, tagName);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
  return node;
}

function textEl(documentRef, value, attrs = {}) {
  const node = svgEl(documentRef, "text", attrs);
  node.textContent = String(value ?? "");
  return node;
}

function rect(documentRef, x, y, width, height, attrs = {}) {
  return svgEl(documentRef, "rect", { x, y, width, height, ...attrs });
}

// Mounts an inlined art fragment as a <g>. In browsers the fragment's
// children are imported into the scene document; in test harnesses (no
// importNode) a labelled placeholder is kept instead.
function mountFragment(documentRef, parent, key, className = "") {
  const holder = svgEl(documentRef, "g", { class: `xc-cc-art xc-cc-art--${key}${className ? ` ${className}` : ""}` });
  const art = ART[key];
  if (art && typeof DOMParser !== "undefined" && typeof documentRef.importNode === "function") {
    const parsed = new DOMParser().parseFromString(`<svg xmlns="${SVG_NS}">${art.inner}</svg>`, "image/svg+xml");
    if (parsed.querySelector?.("parsererror")) {
      holder.setAttribute("data-art", key);
    } else {
      [...parsed.documentElement.childNodes].forEach((child) => holder.appendChild(documentRef.importNode(child, true)));
    }
  } else {
    holder.setAttribute("data-art", key);
  }
  parent.appendChild(holder);
  return holder;
}

// Re-exported for the demo-tile cover (same inlining rules as the scene).
export { mountFragment as mountArtFragment };

function clearChildren(node) {
  while (node?.children?.length) {
    node.removeChild?.(node.children[0]);
  }
}

function nestedSvg(documentRef, x, y, width, height, viewBox, className = "") {
  const svg = svgEl(documentRef, "svg", { x, y, width, height, viewBox, class: className, "aria-hidden": "true" });
  return svg;
}

// Exact loss thresholds use the original XP integers, not a rounded fraction.
const STAGE_ORDER = ["intact", ...Array.from({ length: 9 }, (_, i) => `damage-${(i + 1) * 10}`), "ruin"];

function castleStage(xp, maxXp) {
  if (xp <= 0 || maxXp <= 0) return "ruin";
  const step = Math.min(9, Math.max(0, Math.floor(10 * (maxXp - xp) / maxXp)));
  return STAGE_ORDER[step];
}

function castleArt(documentRef, team, x) {
  const group = svgEl(documentRef, "g", {
    class: `xc-cc-castle xc-cc-castle--${team}`,
    transform: `translate(${x - 240 * CASTLE_SCALE} ${GROUND_Y - 322 * CASTLE_SCALE}) scale(${CASTLE_SCALE})`,
  });
  const art = svgEl(documentRef, "g", { class: "xc-cc-castle-art" });
  group.appendChild(art);
  mountFragment(documentRef, art, `castle-${team}-intact`);
  // Paths use the castle artwork's own coordinates. They stay mounted
  // across stage swaps so only the newly damaged portion is drawn.
  const cracks = svgEl(documentRef, "g", { class: "xc-cc-cracks", fill: "none", stroke: "#221e29", "stroke-width": 4, "stroke-linejoin": "bevel" });
  for (const d of [
    "M184 164l-20 23 12 9-27 21 9 10-19 20 9 18-13 22",
    "M164 187l-14 3-13 16m21 21 14 6 6 15",
    "M431 157l-12 22 17 20-20 17 10 14-22 20 13 13-9 24",
    "M416 216l-12 13-17 1-10 15m27 5-9 18-21 8",
  ]) {
    cracks.appendChild(svgEl(documentRef, "path", { d, pathLength: 100, "stroke-dasharray": 100, "stroke-dashoffset": 100 }));
  }
  group.appendChild(cracks);
  const falling = svgEl(documentRef, "g", { class: "xc-cc-falling" });
  falling.addEventListener("animationend", (event) => {
    // Individual fragment animations bubble. Keep the others and dust
    // intact until the enclosing sequence itself has finished.
    if (event.target === falling.children[0] && event.animationName === "xc-cc-collapse-sequence") clearChildren(falling);
  });
  group.appendChild(falling);
  return { group, art, cracks, falling };
}

// Only the upper masonry breaks into five separately clipped pieces.
// The revealed ruin artwork and the ground anchor never move. Artwork
// definitions stay in a single hidden source, so no duplicate gradient IDs.
function mountCastleCollapse(documentRef, falling, oldArt, team) {
  clearChildren(falling);
  const scene = svgEl(documentRef, "g", { class: "xc-cc-collapse-sequence" });
  const definitions = svgEl(documentRef, "defs");
  const sourceId = `xc-cc-collapse-source-${team}`;
  oldArt.setAttribute("id", sourceId);
  definitions.appendChild(oldArt);
  scene.appendChild(definitions);
  const pieces = [
    { x: 0, width: 144, delay: 75, drop: 115, drift: -7, duration: 590 },
    { x: 144, width: 64, delay: 190, drop: 73, drift: -3, duration: 470 },
    { x: 208, width: 64, delay: 125, drop: 92, drift: 0, duration: 530 },
    { x: 272, width: 64, delay: 220, drop: 78, drift: 4, duration: 420 },
    { x: 336, width: 144, delay: 150, drop: 116, drift: 8, duration: 550 },
  ];
  for (const [index, piece] of pieces.entries()) {
    const clipId = `xc-cc-collapse-clip-${team}-${index}`;
    const clip = svgEl(documentRef, "clipPath", { id: clipId, clipPathUnits: "userSpaceOnUse" });
    clip.appendChild(rect(documentRef, piece.x, 0, piece.width, 240));
    definitions.appendChild(clip);
    const fragment = svgEl(documentRef, "g", {
      class: "xc-cc-collapse-fragment",
      style: `--xc-drop:${piece.drop}px;--xc-drift:${piece.drift}px;--xc-delay:${piece.delay}ms;--xc-duration:${piece.duration}ms`,
    });
    const bounded = svgEl(documentRef, "g", { "clip-path": `url(#${clipId})` });
    bounded.appendChild(svgEl(documentRef, "use", { href: `#${sourceId}` }));
    fragment.appendChild(bounded);
    scene.appendChild(fragment);
  }
  // Small loose blocks tumble down independently. A translucent dust bank
  // briefly conceals the transition, then fades to leave the static ruin.
  for (let index = 0; index < 9; index += 1) {
    const x = 26 + index * 52;
    const block = rect(documentRef, x, 161 + (index % 3) * 21, 10 + (index % 3) * 4, 8, {
      rx: 1, fill: index % 2 ? "#92918a" : "#6f7a85", stroke: "#374151", "stroke-width": 1.2,
      class: "xc-cc-collapse-block",
      style: `--xc-drop:${84 + (index % 4) * 15}px;--xc-drift:${(index % 3 - 1) * 13}px;--xc-delay:${145 + index * 31}ms;--xc-duration:450ms`,
    });
    scene.appendChild(block);
  }
  const dust = svgEl(documentRef, "g", { class: "xc-cc-collapse-dust" });
  for (let index = 0; index < 8; index += 1) {
    dust.appendChild(svgEl(documentRef, "ellipse", {
      cx: 28 + index * 61, cy: 244 + (index % 3) * 15, rx: 45 + (index % 3) * 8, ry: 28 + index % 3 * 5,
      fill: index % 2 ? "#d3c3a9" : "#b3a68f", opacity: .8,
      class: "xc-cc-collapse-dust-puff",
      style: `--xc-dust-delay:${60 + index * 24}ms`,
    }));
  }
  scene.appendChild(dust);
  falling.appendChild(scene);
}

function cannonArt(documentRef, team, x) {
  const mirrored = team === "red";
  const group = svgEl(documentRef, "g", {
    class: `xc-cc-cannon xc-cc-cannon--${team}`,
    transform: `translate(${x + (mirrored ? 100 : -100) * CANNON_SCALE} ${CANNON_GROUND_Y - 240 * CANNON_SCALE}) scale(${mirrored ? -CANNON_SCALE : CANNON_SCALE} ${CANNON_SCALE})`,
  });
  const recoil = svgEl(documentRef, "g", { class: "xc-cc-cannon-recoil" });
  mountFragment(documentRef, recoil, `cannon-base-${team}`);
  const barrel = svgEl(documentRef, "g", { class: "xc-cc-barrel", transform: `translate(${BARREL_PIVOT[0]} ${BARREL_PIVOT[1]}) rotate(${BARREL_RAISED}) translate(${-BARREL_PIVOT[0]} ${-BARREL_PIVOT[1]})` });
  mountFragment(documentRef, barrel, "cannon-barrel");
  recoil.appendChild(barrel);
  mountFragment(documentRef, recoil, "cannon-foreground");
  const smoke = mountFragment(documentRef, recoil, "smoke-puff", "xc-cc-cannon-smoke");
  setDisplay(smoke, "none");
  group.appendChild(recoil);
  const wreck = mountFragment(documentRef, group, `cannon-ruin-${team}`, "xc-cc-cannon-wreck");
  setDisplay(wreck, "none");
  return { group, recoil, barrel, smoke, wreck };
}

function debrisGroup(documentRef, x) {
  const group = svgEl(documentRef, "g", { class: "xc-cc-debris", transform: `translate(${x} 300)` });
  [[-46, 0, 7], [-18, -6, 9], [8, 2, 6], [34, -4, 8], [58, 4, 5]].forEach(([dx, dy, size], index) => {
    const piece = svgEl(documentRef, "rect", {
      x: dx, y: dy, width: size, height: size * 0.7, rx: 1.5,
      fill: index % 2 ? "#78716c" : "#a8a29e", stroke: "#57534e", "stroke-width": 1,
      class: "xc-cc-debris-piece",
    });
    piece.setAttribute("style", `--xc-debris-delay:${index * 45}ms`);
    group.appendChild(piece);
  });
  setDisplay(group, "none");
  return group;
}

function addLakeDetails(documentRef, svg) {
  const water = svgEl(documentRef, "g", { class: "xc-cc-lake-water", fill: "none", stroke: "#ffedbb", "stroke-linecap": "round", "stroke-width": 1.8 });
  ["M386 369h35m8 0h8M522 430h48", "M484 391h37m7 0h9M361 479h46", "M422 449h28m7 0h9M513 504h55"].forEach((d, index) => {
    water.appendChild(svgEl(documentRef, "path", { d, class: "xc-cc-ripple", style: `animation-delay:-${index * 2.4}s` }));
  });
  svg.appendChild(water);
  svg.appendChild(svgEl(documentRef, "path", {
    class: "xc-cc-gulls", d: "M390 248q7 -2 12 5q4 -8 12 -9M419 260q5 -2 9 4q4 -6 9 -6M399 269q4 -1 7 3q2 -5 7 -5",
    fill: "none", stroke: "#17243d", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.65,
  }));
}

function visitArt(documentRef, svg) {
  const miss = svgEl(documentRef, "g", { class: "xc-cc-miss", transform: "translate(480 424)" });
  miss.appendChild(svgEl(documentRef, "ellipse", { rx: 46, ry: 7, fill: "#3286a7", stroke: "#a5f3fc", "stroke-width": 2, class: "xc-cc-wake" }));
  miss.appendChild(svgEl(documentRef, "path", {
    class: "xc-cc-splash", fill: "#67e8f9", stroke: "#ecfeff", "stroke-width": 2,
    d: "M-34 0Q-35 -14 -49 -24Q-24 -22 -18 -9L-25 -37Q-8 -31 0 -12Q6 -29 25 -37L18 -9Q24 -22 49 -24Q35 -14 34 0Q0 9 -34 0ZM-39 -40a3 4 0 1 1 0 1M37 -46a3 4 0 1 1 0 1",
  }));
  miss.appendChild(textEl(documentRef, "PLATSCH! · 0", { y: -67, "text-anchor": "middle", class: "xc-cc-callout" }));
  setDisplay(miss, "none");
  svg.appendChild(miss);

  const fire = svgEl(documentRef, "g", { class: "xc-cc-fire", transform: "translate(480 351)" });
  fire.appendChild(rect(documentRef, -100, -23, 200, 46, { rx: 23, fill: "#481d1b", stroke: "#fbbf24", "stroke-width": 2 }));
  fire.appendChild(svgEl(documentRef, "path", {
    class: "xc-cc-flame", fill: "#fb923c", stroke: "#fde68a", "stroke-width": 2,
    d: "M-76 14Q-93 8 -83 -9L-79 -1Q-71 -9 -76 -19Q-54 -3 -65 10L-69 13Q-65 6 -73 1Q-78 7 -76 14Z",
  }));
  const label = textEl(documentRef, "", { x: 14, y: 8, "text-anchor": "middle", class: "xc-cc-callout" });
  fire.appendChild(label);
  setDisplay(fire, "none");
  svg.appendChild(fire);
  return { miss, fire, label };
}

export function renderVisitFeedback(overlay, darts) {
  const { fire, label } = overlay.elements.visitArt;

  // A streak belongs to the displayed visit, including the take-out wait.
  const streak = darts.length - 1 - darts.lastIndexOf(0);
  setDisplay(fire, streak >= 2 ? "inline" : "none");
  setText(label, streak >= 2 ? `ON FIRE ×${streak}` : "");
}

export function buildCannonClashOverlay(documentRef) {
  const root = documentRef.createElement("div");
  root.className = ROOT_CLASS;
  root.setAttribute("data-xc-party-game-art", "true");
  root.setAttribute("data-testid", "cannon-clash-overlay");

  const svg = svgEl(documentRef, "svg", {
    viewBox: "0 0 960 540",
    // Bottom-anchored: on wide viewports the slice crops the sky, never
    // the cannons and islands at the bottom of the scene.
    preserveAspectRatio: "xMidYMax slice",
    class: "xc-cc-scene",
    "aria-hidden": "true",
    "pointer-events": "none",
  });

  const defs = svgEl(documentRef, "defs");
  const addGradient = (id, type, attrs, stops) => {
    const gradient = svgEl(documentRef, type, { id, ...attrs });
    stops.forEach(([offset, color]) => {
      gradient.appendChild(svgEl(documentRef, "stop", { offset, "stop-color": color }));
    });
    defs.appendChild(gradient);
  };
  addGradient("xc-cc-ball", "radialGradient", { cx: 0.35, cy: 0.35, r: 0.9 }, [["0%", "#64748b"], ["45%", "#334155"], ["100%", "#0f172a"]]);
  addGradient("xc-cc-explosion", "radialGradient", {}, [["0%", "#fffbeb"], ["45%", "#fde68a"], ["80%", "#f59e0b"], ["100%", "#ea580c"]]);
  svg.appendChild(defs);

  // Arena backdrop (1600x900 artwork scaled to the 960x540 scene).
  const arena = svgEl(documentRef, "g", { class:"xc-cc-arena-background", transform: "scale(0.6)" });
  mountFragment(documentRef, arena, "arena-background");
  svg.appendChild(arena);

  // Drifting cloud layers (subtle ambient motion).
  [[60, 24, 0.9, "xc-cc-cloud--slow"], [560, 8, 1.1, "xc-cc-cloud--fast"]].forEach(([cx, cy, scale, cls]) => {
    const cloud = svgEl(documentRef, "g", { class: `xc-cc-cloud-layer ${cls}`, transform: `translate(${cx} ${cy}) scale(${scale})` });
    mountFragment(documentRef, cloud, "cloud-layer");
    svg.appendChild(cloud);
  });

  addLakeDetails(documentRef, svg);
  const castleBlue = castleArt(documentRef, "blue", 205);
  const castleRed = castleArt(documentRef, "red", 755);
  svg.appendChild(castleBlue.group);
  svg.appendChild(castleRed.group);

  const cannonBlue = cannonArt(documentRef, "blue", 205);
  const cannonRed = cannonArt(documentRef, "red", 755);
  svg.appendChild(cannonBlue.group);
  svg.appendChild(cannonRed.group);

  const debrisBlue = debrisGroup(documentRef, 205);
  const debrisRed = debrisGroup(documentRef, 755);
  svg.appendChild(debrisBlue);
  svg.appendChild(debrisRed);

  // XP bars, team labels, dart state and status live only in the bottom
  // HUD (index.js) — the scene keeps just the hit banner as transient feedback.
  // Keep the announcement independent of the bottom-anchored sky crop.
  const bannerLayer = svgEl(documentRef, "svg", { class: "xc-cc-banner-layer", viewBox: "0 0 760 88", "aria-hidden": "true" });
  const bannerPill = rect(documentRef, 100, 17, 560, 54, { rx: 27, fill: "rgba(15,23,42,0.55)" });
  setDisplay(bannerPill, "none");
  bannerLayer.appendChild(bannerPill);
  const banner = textEl(documentRef, "", { x: 380, y: 56, "text-anchor": "middle", class: "xc-cc-banner" });
  bannerLayer.appendChild(banner);

  const feedback = visitArt(documentRef, svg);
  const trail = [];
  for (let index = 0; index < 6; index += 1) {
    const ghost = svgEl(documentRef, "circle", { r: 5, fill: "#fde68a", class: "xc-cc-trail" });
    svg.appendChild(ghost);
    trail.push(ghost);
  }

  // Ember pool for the fire trail behind the ball (score >= 20).
  const embers = [];
  for (let index = 0; index < 18; index += 1) {
    const ember = svgEl(documentRef, "circle", { r: 3.5, fill: "#fb923c", class: "xc-cc-ember" });
    setDisplay(ember, "none");
    svg.appendChild(ember);
    embers.push(ember);
  }

  // A light smoke trail is reserved for the four BIG HIT segments.
  const flightSmoke = [];
  for (let index = 0; index < 7; index += 1) {
    const puff = svgEl(documentRef, "circle", { r: 5, fill: "#b7ad9c", class: "xc-cc-flight-smoke" });
    setDisplay(puff, "none");
    svg.appendChild(puff);
    flightSmoke.push(puff);
  }

  // Critical towers smoke higher; the spent ruin emits finite dying smoke near its surviving walls.
  const castleSmoke = (x, y, delay) => {
    const puff = svgEl(documentRef, "circle", {
      cx: x, cy: y, "data-critical-y": y, r: 11, fill: "#94a3b8", opacity: 0.4, class: "xc-cc-castle-smoke",
    });
    puff.setAttribute("style", `--xc-smoke-delay:${delay}ms`);
    setDisplay(puff, "none");
    svg.appendChild(puff);
    return puff;
  };
  const castleSmokeBlue = [castleSmoke(130, 268, 0), castleSmoke(280, 268, 900)];
  const castleSmokeRed = [castleSmoke(680, 268, 350), castleSmoke(830, 268, 1250)];

  const flightFlame = svgEl(documentRef, "g", { class: "xc-cc-flight-flame", "pointer-events": "none" });
  flightFlame.appendChild(svgEl(documentRef, "path", { d: "M5 0Q-5 -18 -29 -13L-20 -5L-51 -8L-35 2L-64 8Q-29 17 -8 12Z", fill: "#f97316", opacity: .8 }));
  flightFlame.appendChild(svgEl(documentRef, "path", { d: "M3 0Q-8 -10 -23 -8L-17 -2L-42 2L-31 6Q-13 12 3 0Z", fill: "#facc15" }));
  setDisplay(flightFlame, "none");
  svg.appendChild(flightFlame);
  const ball = svgEl(documentRef, "circle", { r: 8, fill: "url(#xc-cc-ball)", stroke: "#fbbf24", "stroke-width": 2.5, class: "xc-cc-ball" });
  svg.appendChild(ball);

  const explosion = svgEl(documentRef, "g", { class: "xc-cc-explosion" });
  const explosionInner = svgEl(documentRef, "g", { class: "xc-cc-explosion-inner" });
  explosionInner.appendChild(svgEl(documentRef, "circle", { r: 30, fill: "none", stroke: "#fffbeb", "stroke-width": 3, class: "xc-cc-explosion-ring" }));
  const shockwaveRing = svgEl(documentRef, "circle", { r: 30, fill: "none", stroke: "#fde68a", "stroke-width": 2, opacity: 0, class: "xc-cc-shockwave-ring" });
  explosionInner.appendChild(shockwaveRing);
  for (let index = 0; index < 12; index += 1) {
    const angle = (index / 12) * Math.PI * 2;
    explosionInner.appendChild(svgEl(documentRef, "line", {
      x1: Math.cos(angle) * 8, y1: Math.sin(angle) * 8,
      x2: Math.cos(angle) * 26, y2: Math.sin(angle) * 26,
      stroke: "#fde68a", "stroke-width": 4, "stroke-linecap": "round",
    }));
  }
  const explosionCore = svgEl(documentRef, "circle", { r: 14, fill: "url(#xc-cc-explosion)", opacity: 0.9, class: "xc-cc-explosion-core" });
  explosionInner.appendChild(explosionCore);
  explosion.appendChild(explosionInner);
  svg.appendChild(explosion);

  // Full-scene flash for big hits (score >= 50).
  const flash = svgEl(documentRef, "rect", { x: 0, y: 0, width: 960, height: 540, fill: "#fffbeb", opacity: 0, class: "xc-cc-flash", "pointer-events": "none" });
  setDisplay(flash, "none");
  svg.appendChild(flash);

  // Score-tier effects at the impact point.
  const hitEffect = svgEl(documentRef, "g", { class: "xc-cc-effect xc-cc-effect--hit", transform: "translate(-100 -100) scale(0.8)" });
  mountFragment(documentRef, hitEffect, "hit-effect");
  setDisplay(hitEffect, "none");
  svg.appendChild(hitEffect);
  const sparkEffect = svgEl(documentRef, "g", { class: "xc-cc-effect xc-cc-effect--spark", transform: "translate(-100 -100) scale(1)" });
  mountFragment(documentRef, sparkEffect, "spark-burst");
  setDisplay(sparkEffect, "none");
  svg.appendChild(sparkEffect);
  const damageNumber = textEl(documentRef, "", { x: -100, y: -100, "text-anchor": "middle", class: "xc-cc-damage-number" });
  setDisplay(damageNumber, "none");
  svg.appendChild(damageNumber);

  // Outcome emblems above the castles.
  const crown = nestedSvg(documentRef, 175, 190, 60, 50, "0 0 120 100", "xc-cc-outcome");
  mountFragment(documentRef, crown, "victory-crown");
  setDisplay(crown, "none");
  svg.appendChild(crown);
  // Centered on the red castle (755) with the same bottom as the crown.
  const defeat = nestedSvg(documentRef, 730, 190, 50, 50, "0 0 100 100", "xc-cc-outcome");
  mountFragment(documentRef, defeat, "defeat-emblem");
  setDisplay(defeat, "none");
  svg.appendChild(defeat);

  const sceneWrap = documentRef.createElement("div");
  sceneWrap.className = "xc-cc-scene-wrap";
  sceneWrap.appendChild(svg);
  sceneWrap.appendChild(bannerLayer);
  const bigBadge = documentRef.createElement("div");
  bigBadge.className = "xc-cc-big-hit";
  bigBadge.setAttribute("aria-hidden", "true");
  const bigTitle = documentRef.createElement("strong");
  bigTitle.textContent = "BIG HIT!";
  const bigDetail = documentRef.createElement("span");
  bigBadge.appendChild(bigTitle);
  bigBadge.appendChild(bigDetail);
  setDisplay(bigBadge, "none");
  sceneWrap.appendChild(bigBadge);
  root.appendChild(sceneWrap);

  const confetti = documentRef.createElement("div");
  confetti.className = "xc-cc-confetti";
  confetti.setAttribute("aria-hidden", "true");
  sceneWrap.appendChild(confetti);

  return {
    documentRef,
    root,
    elements: {
      banner,
      bannerPill,
      bigBadge, bigDetail,
      visitArt: feedback,
      castles: { blue: castleBlue, red: castleRed },
      scene: svg,
      trail,
      embers,
      flightSmoke, flightFlame,
      ball,
      explosion,
      explosionInner,
      explosionCore,
      shockwaveRing,
      flash,
      castleSmokeBlue,
      castleSmokeRed,
      hitEffect,
      sparkEffect,
      damageNumber,
      crown,
      defeat,
      confetti,
      castleBlue: castleBlue.group,
      castleBlueArt: castleBlue.art,
      castleRed: castleRed.group,
      castleRedArt: castleRed.art,
      debrisBlue,
      debrisRed,
      cannonBlue: cannonBlue.group,
      cannonRed: cannonRed.group,
      recoilBlue: cannonBlue.recoil,
      recoilRed: cannonRed.recoil,
      barrelBlue: cannonBlue.barrel,
      barrelRed: cannonRed.barrel,
      smokeBlue: cannonBlue.smoke,
      smokeRed: cannonRed.smoke,
      wreckBlue: cannonBlue.wreck,
      wreckRed: cannonRed.wreck,
    },
    lastStages: {},
  };
}

function setDisplay(node, display) {
  if (!node) {
    return;
  }
  if (node.style && typeof node.style.setProperty === "function") {
    node.style.setProperty("display", display);
  } else if (node.style && typeof node.style === "object") {
    node.style.display = display;
  } else {
    node.setAttribute("style", `display:${display}`);
  }
}

function setText(node, value) {
  if (node && node.textContent !== String(value)) {
    node.textContent = String(value);
  }
}

// Barrel angles animate like a crank: quick, with a slight overshoot past
// the target before settling. Reduced motion (or no frame source) jumps.
const barrelAngles = new WeakMap();

function barrelTransform(target) {
  return `translate(${BARREL_PIVOT[0]} ${BARREL_PIVOT[1]}) rotate(${target}) translate(${-BARREL_PIVOT[0]} ${-BARREL_PIVOT[1]})`;
}

function setBarrelAngle(barrel, target, reducedMotion) {
  if (!barrel) {
    return;
  }
  // Invalidate a pending crank even when undo goes straight back to
  // the last settled angle before its first frame ran.
  const generation = (barrel.__ccBarrelGeneration || 0) + 1;
  barrel.__ccBarrelGeneration = generation;
  const from = barrelAngles.get(barrel) ?? BARREL_RAISED;
  if (from === target || reducedMotion || typeof requestAnimationFrame !== "function") {
    barrelAngles.set(barrel, target);
    barrel.setAttribute("transform", barrelTransform(target));
    return;
  }
  const durationMs = 450;
  const startedAt = typeof performance !== "undefined" && Number.isFinite(performance.now?.()) ? performance.now() : 0;
  const tick = (timestamp) => {
    if (barrel.__ccBarrelGeneration !== generation) {
      return;
    }
    let now;
    if (Number.isFinite(timestamp)) { now = timestamp; }
    else { now = typeof performance !== "undefined" ? performance.now() : 0; }
    const progress = Math.max(0, Math.min(1, (now - startedAt) / durationMs));
    const c1 = 1.4;
    const c3 = c1 + 1;
    const eased = 1 + c3 * Math.pow(progress - 1, 3) + c1 * Math.pow(progress - 1, 2);
    const angle = from + (target - from) * eased;
    barrelAngles.set(barrel, angle);
    barrel.setAttribute("transform", barrelTransform(angle));
    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      barrelAngles.set(barrel, target);
    }
  };
  requestAnimationFrame(tick);
}

function restartClass(node, className) {
  if (!node?.classList) {
    return;
  }
  node.classList.remove(className);
  void node.getBoundingClientRect?.();
  node.classList.add(className);
}

function clearConfetti(container) {
  if (!container) {
    return;
  }
  [...(container.children || [])].forEach((child) => child.remove?.());
}

function renderConfetti(overlay, winner, delayMs = 0) {
  const container = overlay.elements?.confetti;
  if (!winner || container.children?.length > 0) {
    return;
  }
  const documentRef = overlay.documentRef;
  if (!documentRef) {
    return;
  }
  createConfettiPieces(28).forEach((piece) => {
    const node = documentRef.createElement("i");
    node.className = "xc-cc-confetti-piece";
    node.style.setProperty?.("left", `${piece.leftPercent}%`);
    node.style.setProperty?.("width", `${piece.widthPx}px`);
    node.style.setProperty?.("height", `${piece.heightPx}px`);
    node.style.setProperty?.("background-color", piece.color);
    node.style.setProperty?.("animation-delay", `${piece.delayMs + delayMs}ms`);
    node.style.setProperty?.("animation-duration", `${piece.durationMs}ms`);
    node.style.setProperty?.("transform", `rotate(${piece.rotationDeg}deg)`);
    container.appendChild(node);
  });
}

function removeShake(elements) {
  ["xc-cc-scene--shake", "xc-cc-scene--shake-light", "xc-cc-scene--shake-strong", "xc-cc-scene--big-hit"].forEach((cls) => elements.scene?.classList?.remove(cls));
  // Hit animation must target the inner art holder: a CSS transform on the
  // outer group would override its positioning attribute during animation.
  [elements.castleBlueArt, elements.castleRedArt].forEach((art) => art?.classList?.remove("xc-cc-castle--hit"));
}

export function renderOverlay(overlay, view = {}) {
  if (!overlay?.elements) {
    return;
  }
  const { elements } = overlay;
  const state = view.sceneState ?? view.state;
  const reducedMotion = Boolean(view.reducedMotion);
  if (overlay.reducedMotion !== reducedMotion) {
    overlay.root.classList.toggle("xc-cc-reduced", reducedMotion);
    overlay.reducedMotion = reducedMotion;
    if (reducedMotion) {
      for (const castle of Object.values(elements.castles)) clearChildren(castle.falling);
      for (const node of [...elements.castleSmokeBlue, ...elements.castleSmokeRed]) {
        if (node.classList.contains("xc-cc-castle-smoke--dying")) {
          node.classList.remove("xc-cc-castle-smoke--dying");
          setDisplay(node, "none");
        }
      }
      clearConfetti(elements.confetti);
      overlay.root.classList.remove("xc-cc-win-delayed");
    }
  }

  if (!state) {
    elements.explosionInner?.classList?.remove("xc-cc-explosion--bonus");
    setText(elements.banner, "");
    setDisplay(elements.bannerPill, "none");
    setDisplay(elements.bigBadge, "none");
    elements.flightSmoke?.forEach((puff) => setDisplay(puff, "none"));
    setDisplay(elements.flightFlame, "none");
    if (elements.ball) setDisplay(elements.ball, "none");
    if (elements.explosion) setDisplay(elements.explosion, "none");
    elements.explosionInner?.classList?.remove("xc-cc-explosion--active");
    elements.shockwaveRing?.classList?.remove("xc-cc-shockwave--active");
    setDisplay(elements.flash, "none");
    elements.trail?.forEach((ghost) => setDisplay(ghost, "none"));
    elements.embers?.forEach((ember) => setDisplay(ember, "none"));
    setDisplay(elements.hitEffect, "none");
    setDisplay(elements.sparkEffect, "none");
    setDisplay(elements.damageNumber, "none");
    setDisplay(elements.crown, "none");
    setDisplay(elements.defeat, "none");
    setDisplay(elements.debrisBlue, "none");
    setDisplay(elements.debrisRed, "none");
    elements.castleSmokeBlue?.forEach((node) => setDisplay(node, "none"));
    elements.castleSmokeRed?.forEach((node) => setDisplay(node, "none"));
    elements.castleBlueArt?.classList?.remove("xc-cc-castle--glowing");
    elements.castleRedArt?.classList?.remove("xc-cc-castle--glowing");
    removeShake(elements);
    elements.banner.classList?.remove("xc-cc-banner--hit", "xc-cc-banner--win");
    renderVisitFeedback(overlay, []);
    setDisplay(elements.visitArt.miss, "none");
    elements.visitArt.miss.classList.remove("xc-cc-miss--active");
    for (const { cracks, falling } of Object.values(elements.castles)) {
      clearChildren(falling);
      setDisplay(cracks, "none");
    }
    for (const [art, recoil, wreck] of [[elements.castleBlueArt, elements.recoilBlue, elements.wreckBlue], [elements.castleRedArt, elements.recoilRed, elements.wreckRed]]) {
      art.classList.remove("xc-cc-castle-art--defeated");
      setDisplay(recoil, "inline");
      setDisplay(wreck, "none");
    }
    overlay.lastFlightKey = null;
    overlay.lastRenderedState = null;
    overlay.lastStages = {};
    clearConfetti(elements.confetti);
    overlay.root.classList.remove("xc-cc-win-delayed");
    return;
  }

  const stateChanged = overlay.lastRenderedState !== state;
  if (stateChanged) {
    let collapsedThisRender = false;
    // XP values are displayed only in the HUD; here the XP fraction only
    // drives castle damage stages (and their debris / stage-change flair).
    const updateCastleStage = (team) => {
      const teamState = state.teams?.[team];
      if (!teamState) return;
      const fraction = teamState.maxXp > 0 ? Math.max(0, Math.min(1, teamState.xp / teamState.maxXp)) : 0;
      const { group: castle, art: castleArtHolder, cracks, falling } = elements.castles[team];
      const defeated = state.phase === "finished" && Boolean(state.winner) && state.winner !== team && fraction === 0;
      castleArtHolder.classList.toggle("xc-cc-castle-art--defeated", defeated);
      setDisplay(elements[team === "blue" ? "recoilBlue" : "recoilRed"], defeated ? "none" : "inline");
      setDisplay(elements[team === "blue" ? "wreckBlue" : "wreckRed"], defeated ? "inline" : "none");
      const prior = overlay.lastRenderedState?.teams?.[team];
      const animate = !reducedMotion && !view.undo && !view.effectsCancelled && prior?.maxXp === teamState.maxXp && prior.xp > teamState.xp;
      cracks.classList.toggle("xc-cc-cracks--growing", animate);
      setDisplay(cracks, fraction > 0 ? "inline" : "none");
      // Stagger the branches by actual XP lost, including partial stages.
      [...cracks.children].forEach((path, index) => {
        const length = Math.min(1, Math.max(0, (1 - fraction) * 2.5 - index * 0.5));
        path.setAttribute("stroke-dashoffset", String(100 * (1 - length)));
      });
      if (reducedMotion || fraction > 0) clearChildren(falling);
      const provisional = state.play?.finish==="fair"&&teamState.xp===0&&
        (state.phase!=="finished"||state.winner===team||state.draw);
      const stage = provisional?"damage-90":castleStage(teamState.xp, teamState.maxXp);
      const previous = overlay.lastStages?.[team];
      if (previous !== stage) {
        overlay.lastStages = { ...overlay.lastStages, [team]: stage };
        // Drop the previous masonry over the new ruin. The positioned
        // castle, hit shake and independently pivoted barrel stay untouched.
        const collapse = (animate||view.outcomeConfirmed&&!reducedMotion&&!view.undo) &&
          stage === "ruin" && state.phase === "finished" && state.winner && state.winner !== team;
        if (collapse && castleArtHolder.children.length) {
          mountCastleCollapse(overlay.documentRef, falling, castleArtHolder.children[0], team);
          collapsedThisRender = true;
        }
        clearChildren(castleArtHolder);
        mountFragment(overlay.documentRef, castleArtHolder, `castle-${team}-${stage}`);
        cracks.setAttribute("clip-path", `url(#xc-cc-art-castle-${team}-${stage}-damage)`);
        const debris = team === "blue" ? elements.debrisBlue : elements.debrisRed;
        const worsened = animate && STAGE_ORDER.indexOf(stage) > STAGE_ORDER.indexOf(previous);
        setDisplay(debris, "none");
        castle.classList.remove("xc-cc-castle--stage-change");
        if (worsened && !collapse) {
          restartClass(castle, "xc-cc-castle--stage-change");
          setDisplay(debris, "inline");
        }
        // Critical castles retain their glow. A defeated ruin is dark,
        // with only a short, low smoke tail and static scorched embers.
        const critical = stage === "damage-80" || stage === "damage-90";
        const dying = stage === "ruin" && animate && !reducedMotion;
        castleArtHolder?.classList?.toggle("xc-cc-castle--glowing", critical);
        const smokeNodes = team === "blue" ? elements.castleSmokeBlue : elements.castleSmokeRed;
        smokeNodes?.forEach((node) => {
          node.classList.remove("xc-cc-castle-smoke--puff", "xc-cc-castle-smoke--dying");
          node.setAttribute("cy", dying ? "345" : node.getAttribute("data-critical-y"));
          node.setAttribute("fill", dying ? "#706760" : "#94a3b8");
          setDisplay(node, critical || dying ? "inline" : "none");
          if (critical && !reducedMotion) restartClass(node, "xc-cc-castle-smoke--puff");
          if (dying) restartClass(node, "xc-cc-castle-smoke--dying");
        });
      }
    };
    updateCastleStage("blue");
    updateCastleStage("red");

    const visit = state.currentVisit;
    const activeTeamForCannon = state.winner || visit?.team || state.activeTeam;
    elements.cannonBlue?.classList?.toggle("xc-cc-cannon--active", activeTeamForCannon === "blue");
    elements.cannonRed?.classList?.toggle("xc-cc-cannon--active", activeTeamForCannon === "red");
    setBarrelAngle(elements.barrelBlue, activeTeamForCannon === "blue" ? BARREL_RAISED : BARREL_LOWERED, reducedMotion);
    setBarrelAngle(elements.barrelRed, activeTeamForCannon === "red" ? BARREL_RAISED : BARREL_LOWERED, reducedMotion);

    if (state.phase === "finished" && state.winner) {
      if (collapsedThisRender && !reducedMotion) overlay.root.classList.add("xc-cc-win-delayed");
      if (reducedMotion || view.effectsCancelled || view.undo) overlay.root.classList.remove("xc-cc-win-delayed");
      setText(elements.banner, state.winner === "blue" ? "🏆 TEAM BLAU GEWINNT!" : "🏆 TEAM ROT GEWINNT!");
      elements.banner.classList?.remove("xc-cc-banner--hit");
      elements.banner.classList?.toggle("xc-cc-banner--win", !reducedMotion);
      elements.crown.setAttribute("x", state.winner === "blue" ? "175" : "725");
      elements.defeat.setAttribute("x", state.winner === "blue" ? "730" : "180");
      setDisplay(elements.crown, "inline");
      setDisplay(elements.defeat, "inline");
      if (!reducedMotion) {
        renderConfetti(overlay, state.winner, overlay.root.classList.contains("xc-cc-win-delayed") ? CASTLE_COLLAPSE_MS : 0);
      } else {
        clearConfetti(elements.confetti);
      }
    } else {
      overlay.root.classList.remove("xc-cc-win-delayed");
      setDisplay(elements.crown, "none");
      setDisplay(elements.defeat, "none");
      if(state.draw&&state.phase==="finished"){
        setText(elements.banner,"UNENTSCHIEDEN · REMIS");
        elements.banner.classList.remove("xc-cc-banner--win","xc-cc-banner--hit");
        clearConfetti(elements.confetti);
      } else if (view.announcement) {
        // Take-out / next-player announcement in the hit-banner area.
        setText(elements.banner, view.announcement);
        elements.banner.classList?.remove("xc-cc-banner--win");
        elements.banner.classList?.toggle("xc-cc-banner--hit", !reducedMotion);
        clearConfetti(elements.confetti);
      } else if (visit) {
        setText(elements.banner, "");
        elements.banner.classList?.remove("xc-cc-banner--win");
        elements.banner.classList?.toggle("xc-cc-banner--hit", Boolean(view.explosion) && !reducedMotion);
        clearConfetti(elements.confetti);
      } else {
        setText(elements.banner, "");
        elements.banner.classList?.remove("xc-cc-banner--hit", "xc-cc-banner--win");
        clearConfetti(elements.confetti);
      }
    }
    overlay.lastRenderedState = state;
  }

  // Banner depends on the transient explosion/flight, not only on state:
  // an unchanged state must still show (or clear) the hit banner.
  if (state && state.phase !== "finished" && state.currentVisit) {
    if (view.explosion) {
      const bigHit = Boolean(bigHitSegment(view.explosion.score));
      if(view.explosion.bonus){
        setText(elements.banner,"ZIELBONUS +"+view.explosion.bonus+" · "+(view.explosion.segment??view.explosion.score));
      }else if(view.explosion.segment){
        setText(elements.banner, (bigHit?"BIG HIT · ":"TREFFER · ")+view.explosion.segment+" / "+view.explosion.score);
      }else{
        setText(elements.banner, bigHit ? `★ BIG HIT · ${view.explosion.score}! ★` : `TREFFER · ${view.explosion.score}`);
      }
    } else if(view.tieBreakScore){
      setText(elements.banner,"STECHEN · "+view.tieBreakScore.score+" PUNKTE");
    } else if (view.flight) {
      setText(elements.banner, "");
    }
  } else if (state && state.phase !== "finished") {
    setText(elements.banner, "");
  }
  // Notices are mirrored to the HUD's aria-live region by index.js.
  // The dark banner pill is only shown while banner text is visible.
  const dedicatedBigHit = state.phase !== "finished" && !view.explosion?.bonus && Boolean((view.explosion && bigHitSegment(view.explosion.score)) || elements.banner.textContent.includes("BIG HIT"));
  setDisplay(elements.banner, dedicatedBigHit ? "none" : "inline");
  setDisplay(elements.bannerPill, !dedicatedBigHit && elements.banner?.textContent ? "inline" : "none");

  if (!view.flight && !view.explosion && !view.splash) overlay.lastFlightKey = null;
  if (view.flight?.position) {
    const special = Boolean(bigHitSegment(view.flight.score));
    // Firing side-effects once per flight: recoil + muzzle smoke.
    const flightKey = `${view.flight.visitId}:${view.flight.dartIndex}:${view.flight.team}`;
    if (flightKey !== overlay.lastFlightKey) {
      overlay.lastFlightKey = flightKey;
      if (Number.isFinite(view.flight.progress) && view.flight.progress < 0.1) {
        const recoil = view.flight.team === "blue" ? elements.recoilBlue : elements.recoilRed;
        const smoke = view.flight.team === "blue" ? elements.smokeBlue : elements.smokeRed;
        if (!reducedMotion) {
          restartClass(recoil, "xc-cc-cannon--recoil");
          setDisplay(smoke, "inline");
          smoke.classList.toggle("xc-cc-smoke--big", special);
          restartClass(smoke, "xc-cc-smoke--puff");
        }
      }
    }
    setDisplay(elements.ball, "inline");
    elements.ball.setAttribute("cx", String(view.flight.position.x));
    elements.ball.setAttribute("cy", String(view.flight.position.y));
    elements.ball.setAttribute("r", String((6 + view.flight.score * 0.14) * (special ? 1.45 : 1)));
    elements.ball.classList.toggle("xc-cc-ball--big", special && !reducedMotion);
    if (!reducedMotion && Number.isFinite(view.flight.progress) && view.flight.from && view.flight.to) {
      elements.trail?.forEach((ghost, index) => {
        const ghostProgress = Math.max(0, view.flight.progress - (index + 1) * 0.045);
        if (ghostProgress <= 0) {
          setDisplay(ghost, "none");
          return;
        }
        const ghostPosition = ballPositionAt(view.flight.from, view.flight.to, ghostProgress, view.flight.lift ?? 120);
        setDisplay(ghost, "inline");
        ghost.setAttribute("cx", String(ghostPosition.x));
        ghost.setAttribute("cy", String(ghostPosition.y));
        ghost.setAttribute("r", String(Math.max(2, 5 - index * 0.55)));
        ghost.setAttribute("opacity", String(Math.max(0.08, 0.42 - index * 0.07)));
      });
      // Ember fire trail for medium/large darts, above the ghost trail.
      if (view.flight.score >= 20) {
        const emberTier = view.flight.score >= 40 ? "large" : "medium";
        elements.embers?.forEach((ember, index) => {
          if (!special && index >= 10) {
            setDisplay(ember, "none");
            return;
          }
          const emberProgress = Math.max(0, view.flight.progress - (index + 1) * (special ? 0.019 : 0.028));
          if (emberProgress <= 0) {
            setDisplay(ember, "none");
            return;
          }
          const emberPosition = ballPositionAt(view.flight.from, view.flight.to, emberProgress, view.flight.lift ?? 120);
          ember.setAttribute("cx", String(emberPosition.x));
          ember.setAttribute("cy", String(emberPosition.y));
          ember.setAttribute("r", String(Math.max(1.5, (special ? 5.2 : 3.6) - index * 0.19)));
          ember.setAttribute("opacity", String(Math.max(0.05, 0.85 - index * 0.08)));
          ember.classList?.remove("xc-cc-ember--large", "xc-cc-ember--medium");
          ember.classList?.add(`xc-cc-ember--${emberTier}`);
          setDisplay(ember, "inline");
        });
      } else {
        elements.embers?.forEach((ember) => setDisplay(ember, "none"));
      }
    } else {
      elements.trail?.forEach((ghost) => setDisplay(ghost, "none"));
      elements.embers?.forEach((ember) => setDisplay(ember, "none"));
    }
  } else {
    setDisplay(elements.ball, "none");
    elements.trail?.forEach((ghost) => setDisplay(ghost, "none"));
    elements.embers?.forEach((ember) => setDisplay(ember, "none"));
  }

  // Smoke follows the same fictional flight, never physical board coordinates.
  if (!reducedMotion && view.flight?.position && bigHitSegment(view.flight.score)) {
    const { x, y } = view.flight.position;
    const mirrored = view.flight.team === "red" ? -1 : 1;
    const before = ballPositionAt(view.flight.from, view.flight.to, Math.max(0, view.flight.progress - 0.015), view.flight.lift);
    const angle = view.flight.progress > 0 ? Math.atan2(y - before.y, Math.abs(x - before.x)) * 180 / Math.PI : -35;
    elements.flightFlame.setAttribute("transform", `translate(${x} ${y}) rotate(${angle * mirrored}) scale(${mirrored} 1)`);
    setDisplay(elements.flightFlame, "inline");
    elements.flightSmoke?.forEach((puff, index) => {
      const progress = view.flight.progress - (index + 1) * 0.065;
      if (progress <= 0) { setDisplay(puff, "none"); return; }
      const point = ballPositionAt(view.flight.from, view.flight.to, progress, view.flight.lift);
      puff.setAttribute("cx", String(point.x));
      puff.setAttribute("cy", String(point.y - index * 2));
      puff.setAttribute("r", String(5 + index * 1.7));
      puff.setAttribute("opacity", String(0.32 - index * 0.035));
      setDisplay(puff, "inline");
    });
  } else {
    elements.flightSmoke?.forEach((puff) => setDisplay(puff, "none"));
    setDisplay(elements.flightFlame, "none");
    elements.ball.classList.remove("xc-cc-ball--big");
  }

  const specialHit = view.explosion && !view.explosion.bonus && bigHitSegment(view.explosion.score);
  if (specialHit) {
    setText(elements.bigDetail, `${specialHit} · ${view.explosion.score} PUNKTE`);
    setDisplay(elements.bigBadge, "block");
    if (!reducedMotion) restartClass(elements.bigBadge, "xc-cc-big-hit--active");
    else elements.bigBadge.classList.remove("xc-cc-big-hit--active");
  } else if (view.explosion || view.splash || view.undo || view.effectsCancelled || stateChanged) {
    setDisplay(elements.bigBadge, "none");
    elements.bigBadge.classList.remove("xc-cc-big-hit--active");
  }

  if (view.undo || view.effectsCancelled) {
    overlay.root.classList.remove("xc-cc-win-delayed");
    for (const castle of Object.values(elements.castles)) clearChildren(castle.falling);
    clearConfetti(elements.confetti);
    for (const smoke of [elements.smokeBlue, elements.smokeRed]) {
      smoke.classList.remove("xc-cc-smoke--puff", "xc-cc-smoke--big");
      setDisplay(smoke, "none");
    }
    for (const recoil of [elements.recoilBlue, elements.recoilRed]) recoil.classList.remove("xc-cc-cannon--recoil");
  }

  const missArt = elements.visitArt.miss;
  if (view.splash) {
    const { x, y } = view.splash.to;
    missArt.setAttribute("transform", `translate(${x} ${y})`);
    setDisplay(missArt, "inline");
    if (!reducedMotion) restartClass(missArt, "xc-cc-miss--active");
    else missArt.classList.remove("xc-cc-miss--active");
  } else if (view.explosion || view.undo || view.effectsCancelled || stateChanged) {
    setDisplay(missArt, "none");
    missArt.classList.remove("xc-cc-miss--active");
  }

  if(!view.explosion)elements.explosionInner.classList.remove("xc-cc-explosion--bonus");
  if (view.explosion) {
    const position = ballPositionAt(view.explosion.from, view.explosion.to, 1, view.explosion.lift);
    setDisplay(elements.explosion, "inline");
    elements.explosion.setAttribute("transform", `translate(${position.x} ${position.y})`);
    elements.explosion.setAttribute("data-score", String(view.explosion.score ?? ""));
    if (elements.explosionCore) {
      elements.explosionCore.setAttribute("r", String(explosionRadiusForScore(view.explosion.score)));
    }
    let tier = "small";
    if (view.explosion.score >= 40) { tier = "large"; }
    else if (view.explosion.score >= 20) { tier = "medium"; }
    const tierScale = { large: 1.3, medium: 1, small: 0.75 };
    let effectScale;
    if (specialHit) { effectScale = 1.8; }
    else { effectScale = view.explosion.bonus ? 1.25 : tierScale[tier]; }
    elements.explosionInner.classList.toggle("xc-cc-explosion--bonus",Boolean(view.explosion.bonus));
    const placeEffect = (node, key, scale) => {
      if (!node) return;
      node.setAttribute("transform", `translate(${position.x - 80 * scale} ${position.y - 80 * scale}) scale(${scale})`);
      setDisplay(node, "inline");
      if (!reducedMotion) {
        restartClass(node, key);
      }
    };
    placeEffect(elements.hitEffect, "xc-cc-effect--pop", effectScale);
    if (tier !== "small") {
      placeEffect(elements.sparkEffect, "xc-cc-effect--pop", effectScale);
    } else {
      setDisplay(elements.sparkEffect, "none");
    }
    setDisplay(elements.damageNumber, "inline");
    elements.damageNumber.setAttribute("x", String(position.x));
    elements.damageNumber.setAttribute("y", String(position.y - 28));
    setText(elements.damageNumber, `-${view.explosion.appliedDamage ?? view.explosion.score}`);
    elements.damageNumber.classList?.remove("xc-cc-damage--small", "xc-cc-damage--medium", "xc-cc-damage--large", "xc-cc-damage--float");
    elements.damageNumber.classList?.add(`xc-cc-damage--${tier}`);
    if (!reducedMotion) {
      restartClass(elements.damageNumber, "xc-cc-damage--float");
    }
    // Big hits (score >= 50) add a shockwave ring and a scene flash.
    if (specialHit && !reducedMotion) {
      restartClass(elements.shockwaveRing, "xc-cc-shockwave--active");
      setDisplay(elements.flash, "inline");
      restartClass(elements.flash, "xc-cc-flash--active");
    } else {
      elements.shockwaveRing?.classList?.remove("xc-cc-shockwave--active");
      setDisplay(elements.flash, "none");
    }
    if (!reducedMotion) {
      restartClass(elements.explosionInner, "xc-cc-explosion--active");
      const shakeClass = shakeClassForScore(view.explosion.score);
      removeShake(elements);
      if (shakeClass) {
        elements.scene?.classList?.add(shakeClass);
        if (specialHit) elements.scene?.classList?.add("xc-cc-scene--big-hit");
      }
      const targetCastleArt = view.explosion.team === "blue" ? elements.castleRedArt : elements.castleBlueArt;
      restartClass(targetCastleArt, "xc-cc-castle--hit");
    } else {
      elements.explosionInner?.classList?.remove("xc-cc-explosion--active");
      removeShake(elements);
    }
  } else {
    elements.explosionInner?.classList?.remove("xc-cc-explosion--active");
    elements.shockwaveRing?.classList?.remove("xc-cc-shockwave--active");
    setDisplay(elements.flash, "none");
    setDisplay(elements.explosion, "none");
    setDisplay(elements.hitEffect, "none");
    setDisplay(elements.sparkEffect, "none");
    setDisplay(elements.damageNumber, "none");
    removeShake(elements);
  }
}
