// Native Autodarts match presentation. Keep host markup out of checkout rules.
export const MODERN_TURN_SELECTOR = "main .bg-surface-surface";
export const MODERN_PLAYER_SELECTOR = "main .overflow-clip";
export const MODERN_PLAYER_SCORE_SELECTOR = ".font-number.overflow-hidden";
export const MODERN_PLAYER_SURFACE_SELECTOR =
  `${MODERN_PLAYER_SELECTOR}:has(${MODERN_PLAYER_SCORE_SELECTOR})`;
export const MODERN_VARIANT_SELECTOR = "main .flex-wrap, main .flex-nowrap";
export const MODERN_CHECKOUT_HINT_SELECTOR = ".text-checkout-suggestion, .text-checkout-setup";
export const MODERN_ACTIVE_PLAYER_BACKGROUND_CLASSES = Object.freeze([
  "bg-raspberry-slush-diagonal",
  "bg-grey-slush-diagonal",
]);
export const MODERN_ACTIVE_PLAYER_SURFACE_SELECTORS = Object.freeze(
  MODERN_ACTIVE_PLAYER_BACKGROUND_CLASSES.map(
    (className) => `${MODERN_PLAYER_SELECTOR}.${className}:has(${MODERN_PLAYER_SCORE_SELECTOR})`
  )
);

const MODERN_INACTIVE_PLAYER_BACKGROUND_CLASS = "bg-black-80";
const MODERN_LEGACY_ACTIVE_PLAYER_MARKER_SELECTOR = ".bg-mono-white.rounded-full";

export function isModernCheckoutHint(node) {
  return Boolean(node?.classList?.contains("text-checkout-suggestion") ||
    node?.classList?.contains("text-checkout-setup"));
}
export const MODERN_MATCH_SEMANTIC_SELECTORS = Object.freeze([
  MODERN_TURN_SELECTOR,
  MODERN_PLAYER_SELECTOR,
  MODERN_VARIANT_SELECTOR,
]);

function text(node) {
  return String(node?.textContent || "").replaceAll(/\s+/g, " ").trim();
}

function all(root, selector) {
  return Array.from(root?.querySelectorAll?.(selector) || []);
}

export function isMatchNodeVisible(node, windowRef) {
  if (!node || node.isConnected === false) return false;
  const rect = node.getBoundingClientRect?.();
  if (!(rect?.width > 0 && rect?.height > 0)) return false;
  for (let current = node; current; current = current.parentElement) {
    const style = windowRef?.getComputedStyle?.(current);
    if (current.hidden || current.getAttribute?.("aria-hidden") === "true" ||
        style?.display === "none" || style?.visibility === "hidden" || style?.opacity === "0") {
      return false;
    }
  }
  return true;
}

export function findModernTurnSurface(documentRef, windowRef = documentRef?.defaultView) {
  for (const root of all(documentRef, MODERN_TURN_SELECTOR)) {
    const children = Array.from(root.children || []);
    if (children.length !== 2 || !isMatchNodeVisible(root, windowRef)) continue;
    const [slots, total] = children;
    const rows = Array.from(slots.children || []);
    if (rows.length !== 3 || !total.classList?.contains("font-number") ||
        !rows.every((row) => row.classList?.contains("font-number"))) continue;
    return { turnContainer: root, throwRows: rows, turnScoreNode: total, turnScoreToken: text(total) };
  }
  return null;
}

function isModernPlayerSurfaceActive(cardNode, windowRef) {
  if (MODERN_ACTIVE_PLAYER_BACKGROUND_CLASSES.some((className) =>
    cardNode?.classList?.contains(className))) {
    return true;
  }
  if (cardNode?.classList?.contains(MODERN_INACTIVE_PLAYER_BACKGROUND_CLASS)) {
    return false;
  }
  return all(cardNode, MODERN_LEGACY_ACTIVE_PLAYER_MARKER_SELECTOR).some((marker) =>
    isMatchNodeVisible(marker, windowRef));
}

// Live surface (Dec 2026): the base-score / in-out pills live either in the
// in-main bar (`.flex-nowrap`, absolutely positioned under the gameplay bar)
// or in the "Spielstatistik" drawer (role="dialog", `.flex-wrap`), whose
// header starts with a heading child ("X01") followed by the pills. A
// container is accepted when it holds both a numeric base pill and an in-out
// mode pill, regardless of position or sibling shape.
const MODERN_MODE_PILL_PATTERN = /^(SI|DI|MI)-(SO|DO|MO)$/;

const KNOWN_NON_X01_VARIANT_LABELS = new Set([
  "Cricket", "Tactics", "Gotcha", "Bermuda", "Killer", "Shanghai", "RTW",
  "121", "Segment Training", "Bob's 27", "99 Darts",
]);

function findModernVariantHeader(documentRef, windowRef) {
  const containers = all(documentRef, ".flex-wrap, .flex-nowrap").filter((node) =>
    isMatchNodeVisible(node, windowRef));
  for (const node of containers) {
    const texts = Array.from(node.children || []).map(text);
    const variantText = texts.find((value) => /^\d+$/.test(value) && Number(value) >= 2);
    const mode = texts.find((value) => MODERN_MODE_PILL_PATTERN.test(value)) || "";
    if (variantText && mode) {
      return { header: node, variantText, mode };
    }
  }
  // Explicit non-X01 header (e.g. the variant pills replaced by "Cricket")
  // must still be visible so consumers can deactivate X01-only surfaces.
  for (const node of containers) {
    const children = Array.from(node.children || []);
    if (children.length < 2 || !children.every((child) => child.classList?.contains("rounded-full"))) {
      continue;
    }
    const firstText = text(children[0]);
    if (KNOWN_NON_X01_VARIANT_LABELS.has(firstText) || /^\d+$/.test(firstText)) {
      return { header: node, variantText: firstText, mode: "" };
    }
  }
  return null;
}

export function readModernMatchSurface(documentRef, windowRef = documentRef?.defaultView) {
  const turn = findModernTurnSurface(documentRef, windowRef);
  const variantHeader = findModernVariantHeader(documentRef, windowRef);
  const header = variantHeader?.header || null;
  const variantText = variantHeader?.variantText || "";
  const mode = variantHeader?.mode || "";
  const variant = variantHeader?.mode ? "X01" : variantText;
  const outMode = ({ SO: "Straight Out", DO: "Double Out", MO: "Master Out" })[mode.slice(-2)] || "";
  const players = readModernPlayerSurfaces(documentRef, windowRef);
  const cards = players.map((player) => player.cardNode);
  const activeCards = players.filter((player) => player.active).map((player) => player.cardNode);
  // Ambiguous players must never fall back to a random score on the page.
  const card = activeCards.length === 1 ? activeCards[0] : null;
  const scoreNode = players.find((player) => player.cardNode === card)?.scoreNode || null;
  return {
    ...turn,
    variantNode: header || null,
    startScore: variant === "X01" && /^\d+$/.test(variantText) ? Number(variantText) : null,
    players,
    variant,
    outMode,
    playerCard: card,
    playerKey: card ? `${cards.indexOf(card)}:${text(card.querySelector('[role="button"]'))}` : "",
    scoreNode,
    activeScore: scoreNode ? Number(text(scoreNode)) : Number.NaN,
  };
}

export function readModernPlayerSurfaces(documentRef, windowRef = documentRef?.defaultView) {
  return all(documentRef, MODERN_PLAYER_SELECTOR).filter((node) => {
    if (!isMatchNodeVisible(node, windowRef)) return false;
    const scores = all(node, MODERN_PLAYER_SCORE_SELECTOR).filter((scoreNode) =>
      /^\d+$/.test(text(scoreNode)) && isMatchNodeVisible(scoreNode, windowRef));
    return scores.length === 1;
  }).map((cardNode) => {
    const scores = all(cardNode, MODERN_PLAYER_SCORE_SELECTOR).filter((node) =>
      /^\d+$/.test(text(node)) && isMatchNodeVisible(node, windowRef));
    return {
      cardNode,
      scoreNode: scores.length === 1 ? scores[0] : null,
      active: isModernPlayerSurfaceActive(cardNode, windowRef),
    };
  });
}

export function readModernThrows(surface, x01Rules) {
  const throws = [];
  for (const row of surface?.throwRows || []) {
    if (isModernCheckoutHint(row)) break;
    // The hidden placeholder icon is not a throw; only read its visible text sibling.
    const label = Array.from(row.children || []).find((node) =>
      node.getAttribute?.("aria-hidden") !== "true" && text(node));
    const token = text(label).replaceAll(" ", "").toUpperCase();
    if (!token) break;
    const normalized = x01Rules?.normalizeSegmentName?.(token) || token;
    const parsed = x01Rules?.parseSegment?.(normalized);
    if (!parsed && token !== "0" && token !== "MISS") return null;
    throws.push({ segment: { name: parsed ? normalized : "MISS" }, score: parsed?.score || 0 });
  }
  return throws;
}
