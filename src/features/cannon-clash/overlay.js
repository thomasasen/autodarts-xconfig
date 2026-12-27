import { ballPositionAt, createConfettiPieces, explosionRadiusForScore, shakeClassForScore } from "./logic.js";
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

function lineEl(documentRef, x1, y1, x2, y2, attrs = {}) {
  return svgEl(documentRef, "line", { x1, y1, x2, y2, ...attrs });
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

function castleStage(fraction) {
  if (fraction <= 0) return "ruin";
  if (fraction <= 0.25) return "critical";
  if (fraction <= 0.5) return "medium";
  if (fraction <= 0.75) return "light";
  return "intact";
}

const STAGE_ORDER = ["intact", "light", "medium", "critical", "ruin"];

function castleArt(documentRef, team, x) {
  const group = svgEl(documentRef, "g", {
    class: `xc-cc-castle xc-cc-castle--${team}`,
    transform: `translate(${x - 240 * CASTLE_SCALE} ${GROUND_Y - 322 * CASTLE_SCALE}) scale(${CASTLE_SCALE})`,
  });
  const art = svgEl(documentRef, "g", { class: "xc-cc-castle-art" });
  group.appendChild(art);
  mountFragment(documentRef, art, `castle-${team}-intact`);
  return { group, art };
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
  return { group, recoil, barrel, smoke };
}

function xpBar(documentRef, team, x, y) {
  const group = svgEl(documentRef, "g", { class: `xc-cc-xp xc-cc-xp--${team}` });
  group.appendChild(rect(documentRef, x, y, 300, 22, { rx: 11, fill: "rgba(15,23,42,0.82)", stroke: "rgba(255,255,255,0.6)", "stroke-width": 1.5 }));
  group.appendChild(rect(documentRef, x + 5, y + 5, 290, 12, { rx: 6, fill: "rgba(255,255,255,0.14)" }));
  const fill = rect(documentRef, x + 5, y + 5, 290, 12, { rx: 6, fill: `url(#xc-cc-xp-${team})` });
  group.appendChild(fill);
  [x + 77.5, x + 150, x + 222.5].forEach((tickX) => {
    group.appendChild(lineEl(documentRef, tickX, y + 3, tickX, y + 19, { stroke: "rgba(255,255,255,0.35)", "stroke-width": 1.5 }));
  });
  group.appendChild(rect(documentRef, x + 105, y + 3, 90, 16, { rx: 8, fill: "rgba(15,23,42,0.55)" }));
  const label = textEl(documentRef, "", { x: x + 150, y: y + 15.5, "text-anchor": "middle", class: "xc-cc-xp-text" });
  group.appendChild(label);
  return { group, fill, label };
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

export function buildCannonClashOverlay(documentRef) {
  const root = documentRef.createElement("div");
  root.className = ROOT_CLASS;
  root.setAttribute("data-testid", "cannon-clash-overlay");

  const svg = svgEl(documentRef, "svg", {
    viewBox: "0 0 960 540",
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
  addGradient("xc-cc-xp-blue", "linearGradient", { x1: 0, y1: 0, x2: 1, y2: 0 }, [["0%", "#67e8f9"], ["50%", "#38bdf8"], ["100%", "#2563eb"]]);
  addGradient("xc-cc-xp-red", "linearGradient", { x1: 0, y1: 0, x2: 1, y2: 0 }, [["0%", "#fde68a"], ["45%", "#fb923c"], ["100%", "#dc2626"]]);
  addGradient("xc-cc-ball", "radialGradient", { cx: 0.35, cy: 0.35, r: 0.9 }, [["0%", "#64748b"], ["45%", "#334155"], ["100%", "#0f172a"]]);
  addGradient("xc-cc-explosion", "radialGradient", {}, [["0%", "#fffbeb"], ["45%", "#fde68a"], ["80%", "#f59e0b"], ["100%", "#ea580c"]]);
  svg.appendChild(defs);

  // Arena backdrop (1600x900 artwork scaled to the 960x540 scene).
  const arena = svgEl(documentRef, "g", { transform: "scale(0.6)" });
  mountFragment(documentRef, arena, "arena-background");
  svg.appendChild(arena);

  // Drifting cloud layers (subtle ambient motion).
  [[60, 24, 0.9, "xc-cc-cloud--slow"], [560, 8, 1.1, "xc-cc-cloud--fast"]].forEach(([cx, cy, scale, cls]) => {
    const cloud = svgEl(documentRef, "g", { class: `xc-cc-cloud-layer ${cls}`, transform: `translate(${cx} ${cy}) scale(${scale})` });
    mountFragment(documentRef, cloud, "cloud-layer");
    svg.appendChild(cloud);
  });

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

  const blueXp = xpBar(documentRef, "blue", 30, 24);
  const redXp = xpBar(documentRef, "red", 630, 24);
  svg.appendChild(blueXp.group);
  svg.appendChild(redXp.group);
  svg.appendChild(rect(documentRef, 90, 54, 180, 30, { rx: 15, fill: "rgba(15,23,42,0.45)", stroke: "rgba(255,255,255,0.35)", "stroke-width": 1 }));
  svg.appendChild(rect(documentRef, 690, 54, 180, 30, { rx: 15, fill: "rgba(15,23,42,0.45)", stroke: "rgba(255,255,255,0.35)", "stroke-width": 1 }));
  const crestBlue = nestedSvg(documentRef, 98, 58, 22, 22, "0 0 96 96", "xc-cc-crest");
  mountFragment(documentRef, crestBlue, "crest-blue");
  const crestRed = nestedSvg(documentRef, 698, 58, 22, 22, "0 0 96 96", "xc-cc-crest");
  mountFragment(documentRef, crestRed, "crest-red");
  svg.appendChild(crestBlue);
  svg.appendChild(crestRed);
  // Team labels are centered in the space right of the crest so the
  // shield never overlaps the text (crest ends at 120 / 720).
  svg.appendChild(textEl(documentRef, "TEAM BLAU", { x: 194, y: 76, "text-anchor": "middle", class: "xc-cc-team-label xc-cc-team-label--blue" }));
  svg.appendChild(textEl(documentRef, "TEAM ROT", { x: 794, y: 76, "text-anchor": "middle", class: "xc-cc-team-label xc-cc-team-label--red" }));

  const bannerPill = rect(documentRef, 270, 122, 420, 40, { rx: 20, fill: "rgba(15,23,42,0.55)" });
  setDisplay(bannerPill, "none");
  svg.appendChild(bannerPill);
  const banner = textEl(documentRef, "", { x: 480, y: 152, "text-anchor": "middle", class: "xc-cc-banner" });
  svg.appendChild(banner);

  svg.appendChild(rect(documentRef, 270, 448, 420, 28, { rx: 14, fill: "rgba(15,23,42,0.55)" }));
  const activeText = textEl(documentRef, "", { x: 480, y: 468, "text-anchor": "middle", class: "xc-cc-active" });
  svg.appendChild(activeText);

  const dartIcons = [];
  for (let index = 0; index < 3; index += 1) {
    const icon = nestedSvg(documentRef, 429 + index * 36, 475, 30, 30, "0 0 64 64", "xc-cc-dart-icon");
    mountFragment(documentRef, icon, "dart-ready");
    icon.setAttribute("data-art-key", "dart-ready");
    svg.appendChild(icon);
    dartIcons.push(icon);
  }

  svg.appendChild(rect(documentRef, 300, 506, 360, 24, { rx: 12, fill: "rgba(15,23,42,0.55)" }));
  const statusText = textEl(documentRef, "Demo – kein Live-Spiel", { x: 480, y: 523, "text-anchor": "middle", class: "xc-cc-status" });
  svg.appendChild(statusText);

  const trail = [];
  for (let index = 0; index < 6; index += 1) {
    const ghost = svgEl(documentRef, "circle", { r: 5, fill: "#fde68a", class: "xc-cc-trail" });
    svg.appendChild(ghost);
    trail.push(ghost);
  }

  const ball = svgEl(documentRef, "circle", { r: 8, fill: "url(#xc-cc-ball)", stroke: "#fbbf24", "stroke-width": 2.5, class: "xc-cc-ball" });
  svg.appendChild(ball);

  const explosion = svgEl(documentRef, "g", { class: "xc-cc-explosion" });
  const explosionInner = svgEl(documentRef, "g", { class: "xc-cc-explosion-inner" });
  explosionInner.appendChild(svgEl(documentRef, "circle", { r: 30, fill: "none", stroke: "#fffbeb", "stroke-width": 3, class: "xc-cc-explosion-ring" }));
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
  root.appendChild(sceneWrap);

  const confetti = documentRef.createElement("div");
  confetti.className = "xc-cc-confetti";
  confetti.setAttribute("aria-hidden", "true");
  sceneWrap.appendChild(confetti);

  return {
    documentRef,
    root,
    elements: {
      blueXpFill: blueXp.fill,
      blueXpLabel: blueXp.label,
      redXpFill: redXp.fill,
      redXpLabel: redXp.label,
      banner,
      bannerPill,
      statusText,
      activeText,
      dartIcons,
      scene: svg,
      trail,
      ball,
      explosion,
      explosionInner,
      explosionCore,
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
  const from = barrelAngles.get(barrel) ?? BARREL_RAISED;
  if (from === target || reducedMotion || typeof requestAnimationFrame !== "function") {
    barrelAngles.set(barrel, target);
    barrel.setAttribute("transform", barrelTransform(target));
    return;
  }
  const generation = (barrel.__ccBarrelGeneration || 0) + 1;
  barrel.__ccBarrelGeneration = generation;
  const durationMs = 450;
  const startedAt = typeof performance !== "undefined" && Number.isFinite(performance.now?.()) ? performance.now() : 0;
  const tick = (timestamp) => {
    if (barrel.__ccBarrelGeneration !== generation) {
      return;
    }
    const now = Number.isFinite(timestamp) ? timestamp : (typeof performance !== "undefined" ? performance.now() : 0);
    const progress = Math.max(0, Math.min(1, (now - startedAt) / durationMs));
    const c1 = 1.4;
    const c3 = c1 + 1;
    const eased = 1 + c3 * Math.pow(progress - 1, 3) + c1 * Math.pow(progress - 1, 2);
    barrel.setAttribute("transform", barrelTransform(from + (target - from) * eased));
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

function renderConfetti(overlay, winner) {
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
    node.style.setProperty?.("animation-delay", `${piece.delayMs}ms`);
    node.style.setProperty?.("animation-duration", `${piece.durationMs}ms`);
    node.style.setProperty?.("transform", `rotate(${piece.rotationDeg}deg)`);
    container.appendChild(node);
  });
}

function removeShake(elements) {
  ["xc-cc-scene--shake", "xc-cc-scene--shake-light", "xc-cc-scene--shake-strong"].forEach((cls) => elements.scene?.classList?.remove(cls));
  // Hit animation must target the inner art holder: a CSS transform on the
  // outer group would override its positioning attribute during animation.
  [elements.castleBlueArt, elements.castleRedArt].forEach((art) => art?.classList?.remove("xc-cc-castle--hit"));
}

function setDartIcon(overlay, icon, key) {
  if (!icon || icon.getAttribute?.("data-art-key") === key) {
    return;
  }
  icon.setAttribute("data-art-key", key);
  clearChildren(icon);
  mountFragment(overlay.documentRef, icon, key);
}

export function renderOverlay(overlay, view = {}) {
  if (!overlay?.elements) {
    return;
  }
  const { elements } = overlay;
  const state = view.state;

  if (!state) {
    setText(elements.banner, "");
    setDisplay(elements.bannerPill, "none");
    setText(elements.activeText, "");
    setText(elements.statusText, "Demo – kein Live-Spiel");
    elements.dartIcons?.forEach((icon) => setDartIcon(overlay, icon, "dart-ready"));
    if (elements.ball) setDisplay(elements.ball, "none");
    if (elements.explosion) setDisplay(elements.explosion, "none");
    elements.explosionInner?.classList?.remove("xc-cc-explosion--active");
    elements.trail?.forEach((ghost) => setDisplay(ghost, "none"));
    setDisplay(elements.hitEffect, "none");
    setDisplay(elements.sparkEffect, "none");
    setDisplay(elements.damageNumber, "none");
    setDisplay(elements.crown, "none");
    setDisplay(elements.defeat, "none");
    setDisplay(elements.debrisBlue, "none");
    setDisplay(elements.debrisRed, "none");
    removeShake(elements);
    elements.banner.classList?.remove("xc-cc-banner--hit", "xc-cc-banner--win");
    elements.blueXpFill?.classList?.remove("xc-cc-xp--flash", "xc-cc-xp--critical");
    elements.redXpFill?.classList?.remove("xc-cc-xp--flash", "xc-cc-xp--critical");
    overlay.lastRenderedState = null;
    overlay.lastStages = {};
    clearConfetti(elements.confetti);
    return;
  }

  const reducedMotion = Boolean(view.reducedMotion);
  const stateChanged = overlay.lastRenderedState !== state;
  if (stateChanged) {
    const updateXp = (team, fill, label) => {
      const teamState = state.teams?.[team];
      if (!teamState) return;
      const fraction = teamState.maxXp > 0 ? Math.max(0, Math.min(1, teamState.xp / teamState.maxXp)) : 0;
      fill.setAttribute("width", String(290 * fraction));
      setText(label, `${teamState.xp} / ${teamState.maxXp} XP`);
      fill.classList?.toggle("xc-cc-xp--critical", castleStage(fraction) === "critical");
      const castle = team === "blue" ? elements.castleBlue : elements.castleRed;
      const castleArtHolder = team === "blue" ? elements.castleBlueArt : elements.castleRedArt;
      const stage = castleStage(fraction);
      const previous = overlay.lastStages?.[team];
      if (previous !== stage) {
        overlay.lastStages = { ...(overlay.lastStages || {}), [team]: stage };
        if (castleArtHolder) {
          clearChildren(castleArtHolder);
          mountFragment(overlay.documentRef, castleArtHolder, `castle-${team}-${stage}`);
        }
        const worsened = previous !== undefined && STAGE_ORDER.indexOf(stage) > STAGE_ORDER.indexOf(previous);
        if (worsened && !reducedMotion) {
          const debris = team === "blue" ? elements.debrisBlue : elements.debrisRed;
          setDisplay(debris, "inline");
          restartClass(castle, "xc-cc-castle--stage-change");
        }
      }
    };
    updateXp("blue", elements.blueXpFill, elements.blueXpLabel);
    updateXp("red", elements.redXpFill, elements.redXpLabel);

    const visit = state.currentVisit;
    elements.dartIcons?.forEach((icon, index) => {
      const dart = visit?.darts?.[index];
      const key = dart === undefined ? "dart-ready" : (dart === 0 ? "dart-miss" : "dart-used");
      setDartIcon(overlay, icon, key);
    });

    const activeTeamForCannon = visit?.team || state.activeTeam;
    elements.cannonBlue?.classList?.toggle("xc-cc-cannon--active", activeTeamForCannon === "blue");
    elements.cannonRed?.classList?.toggle("xc-cc-cannon--active", activeTeamForCannon === "red");
    setBarrelAngle(elements.barrelBlue, activeTeamForCannon === "blue" ? BARREL_RAISED : BARREL_LOWERED, reducedMotion);
    setBarrelAngle(elements.barrelRed, activeTeamForCannon === "red" ? BARREL_RAISED : BARREL_LOWERED, reducedMotion);

    if (state.phase === "finished" && state.winner) {
      setText(elements.banner, state.winner === "blue" ? "🏆 TEAM BLAU GEWINNT!" : "🏆 TEAM ROT GEWINNT!");
      setText(elements.activeText, "");
      setText(elements.statusText, "Spiel beendet – Reset für eine neue Partie");
      elements.banner.classList?.remove("xc-cc-banner--hit");
      elements.banner.classList?.toggle("xc-cc-banner--win", !reducedMotion);
      setDisplay(elements.crown, state.winner === "blue" ? "inline" : "none");
      setDisplay(elements.defeat, state.winner === "blue" ? "inline" : "none");
      if (!reducedMotion) {
        renderConfetti(overlay, state.winner);
      } else {
        clearConfetti(elements.confetti);
      }
    } else {
      setDisplay(elements.crown, "none");
      setDisplay(elements.defeat, "none");
      if (visit) {
        const player = state.players?.find((entry) => entry.id === visit.playerId);
        setText(elements.activeText, `${player?.name ?? visit.playerId} · Team ${visit.team === "blue" ? "Blau" : "Rot"} · Dart ${visit.darts.length + 1} von ${state.dartsPerVisit}`);
        const lastDart = visit.darts.at(-1);
        setText(elements.banner, view.explosion ? `TREFFER · ${view.explosion.score}` : (lastDart === 0 ? "0 · Kein Treffer" : ""));
        setText(elements.statusText, "Demo – kein Live-Spiel · Wurf läuft");
        elements.banner.classList?.remove("xc-cc-banner--win");
        elements.banner.classList?.toggle("xc-cc-banner--hit", Boolean(view.explosion) && !reducedMotion);
        clearConfetti(elements.confetti);
      } else {
        setText(elements.banner, "");
        if (state.phase === "lobby") {
          setText(elements.activeText, "Ziel: Gegner-XP auf 0 · Dartwert = Schaden");
        } else {
          const nextTeam = state.activeTeam || "blue";
          const nextTeamState = state.teams?.[nextTeam];
          const nextPlayerId = nextTeamState?.playerIds?.[nextTeamState.nextPlayerIndex];
          const nextPlayer = state.players?.find((entry) => entry.id === nextPlayerId);
          setText(elements.activeText, `Nächster Wurf: Team ${nextTeam === "blue" ? "Blau" : "Rot"}${nextPlayer ? ` · ${nextPlayer.name}` : ""}`);
        }
        const anyCritical = ["blue", "red"].some((team) => overlay.lastStages?.[team] === "critical");
        setText(elements.statusText, anyCritical ? "⚠ Burg kritisch!" : "Demo – kein Live-Spiel");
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
      const bigHit = view.explosion.score >= 50;
      setText(elements.banner, bigHit ? `★ BIG HIT · ${view.explosion.score}! ★` : `TREFFER · ${view.explosion.score}`);
    } else if (view.flight) {
      setText(elements.banner, "");
    }
  } else if (state && state.phase !== "finished") {
    setText(elements.banner, "");
  }
  if (view.notice) {
    setText(elements.statusText, view.notice);
  }
  // The dark banner pill is only shown while banner text is visible.
  setDisplay(elements.bannerPill, elements.banner?.textContent ? "inline" : "none");

  if (view.flight?.position) {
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
          restartClass(smoke, "xc-cc-smoke--puff");
        }
      }
    }
    setDisplay(elements.ball, "inline");
    elements.ball.setAttribute("cx", String(view.flight.position.x));
    elements.ball.setAttribute("cy", String(view.flight.position.y));
    elements.ball.setAttribute("r", String(6 + view.flight.score * 0.14));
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
    } else {
      elements.trail?.forEach((ghost) => setDisplay(ghost, "none"));
    }
  } else {
    setDisplay(elements.ball, "none");
    elements.trail?.forEach((ghost) => setDisplay(ghost, "none"));
  }

  if (view.explosion) {
    const position = ballPositionAt(view.explosion.from, view.explosion.to, 1, view.explosion.lift);
    setDisplay(elements.explosion, "inline");
    elements.explosion.setAttribute("transform", `translate(${position.x} ${position.y})`);
    elements.explosion.setAttribute("data-score", String(view.explosion.score ?? ""));
    if (elements.explosionCore) {
      elements.explosionCore.setAttribute("r", String(explosionRadiusForScore(view.explosion.score)));
    }
    const tier = view.explosion.score >= 40 ? "large" : view.explosion.score >= 20 ? "medium" : "small";
    const effectScale = tier === "large" ? 1.3 : tier === "medium" ? 1 : 0.75;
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
    setText(elements.damageNumber, `-${view.explosion.score}`);
    elements.damageNumber.classList?.remove("xc-cc-damage--small", "xc-cc-damage--medium", "xc-cc-damage--large", "xc-cc-damage--float");
    elements.damageNumber.classList?.add(`xc-cc-damage--${tier}`);
    if (!reducedMotion) {
      restartClass(elements.damageNumber, "xc-cc-damage--float");
    }
    if (!reducedMotion) {
      restartClass(elements.explosionInner, "xc-cc-explosion--active");
      const shakeClass = shakeClassForScore(view.explosion.score);
      removeShake(elements);
      if (shakeClass) {
        elements.scene?.classList?.add(shakeClass);
      }
      const targetCastleArt = view.explosion.team === "blue" ? elements.castleRedArt : elements.castleBlueArt;
      restartClass(targetCastleArt, "xc-cc-castle--hit");
      const targetFill = view.explosion.team === "blue" ? elements.redXpFill : elements.blueXpFill;
      targetFill?.classList?.add("xc-cc-xp--flash");
    } else {
      elements.explosionInner?.classList?.remove("xc-cc-explosion--active");
      removeShake(elements);
      elements.blueXpFill?.classList?.remove("xc-cc-xp--flash");
      elements.redXpFill?.classList?.remove("xc-cc-xp--flash");
    }
  } else {
    elements.explosionInner?.classList?.remove("xc-cc-explosion--active");
    setDisplay(elements.explosion, "none");
    setDisplay(elements.hitEffect, "none");
    setDisplay(elements.sparkEffect, "none");
    setDisplay(elements.damageNumber, "none");
    removeShake(elements);
    elements.blueXpFill?.classList?.remove("xc-cc-xp--flash");
    elements.redXpFill?.classList?.remove("xc-cc-xp--flash");
  }
}
