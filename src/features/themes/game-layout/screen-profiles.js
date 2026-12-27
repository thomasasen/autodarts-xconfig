import { findBoardPresentationSurface } from "../../../shared/board-presentation-surface.js";
import { normalizePresentationLayout, resolveScreenProfile } from "../../../shared/presentation-config.js";
import { readModernCricketGrid } from "../../cricket-surface/modern-grid.js";
import {
  GAME_LAYOUT_INACTIVE_SCALE,
  GAME_LAYOUT_PLAYER_GAP,
  GAME_LAYOUT_PLAYER_MAX_HEIGHT,
  resolveGameLayoutPlayerOrder,
  resolveLegStarterSeat,
} from "./logic.js";
import { createGameLayoutPlayerTransitionController } from "./player-transition.js";
import { resolveModernX01GameLayoutSurface } from "./surface.js";
import { readCricketPlayerStatistics } from "../../cricket-surface/player-statistics.js";

export const SCREEN_STYLE_ID = "ad-xconfig-screen-profile-style";
const ROOT = "data-adx-screen-profile";
const PART = "data-adx-screen-part";
const PROFILE_PLAYER_MIN_HEIGHT = 56;
const PROFILE_PLAYER_SCALE_FLOOR = 0.35;
const PROFILE_TURN_HEIGHT = 104;
const PROFILE_TURN_HEIGHT_TV = 130;

function branch(parent, node) {
  let current = node;
  while (current?.parentElement && current.parentElement !== parent) current = current.parentElement;
  return current?.parentElement === parent ? current : null;
}

function resolveCompactCardParts(cardNode) {
  if (!cardNode?.querySelector) return null;
  const scoreNode = cardNode.querySelector(".font-number.overflow-hidden, .ad-ext-player-score");
  if (!scoreNode) return null;
  const body = branch(cardNode, scoreNode);
  if (!body) return null;
  const content = branch(body, scoreNode);
  if (!content) return null;
  const scoreRegion = branch(content, scoreNode);
  if (!scoreRegion) return null;
  const nameNode = cardNode.querySelector(".font-display, .ad-ext-player-name");
  const nameRegion = nameNode ? branch(content, nameNode) : null;
  const nameContainer = nameNode && nameRegion ? branch(nameRegion, nameNode) : null;
  const namePlate = nameNode?.parentElement || null;
  const legsNode = Array.from(scoreRegion.children || []).find((child) =>
    child !== scoreNode &&
    !child.contains?.(scoreNode) &&
    !scoreNode.contains?.(child) &&
    /^\d+$/.test(String(child.textContent || "").trim())
  ) || null;
  const statRegions = Array.from(content.children || []).filter(
    (child) => child !== nameRegion && child !== scoreRegion
  );
  const checkoutRail = Array.from(cardNode.children || []).find(
    (child) => child !== body && child.querySelector?.(".text-checkout-suggestion,.text-checkout-setup")
  ) || null;
  return {
    cardNode,
    body,
    content,
    nameRegion,
    nameContainer,
    namePlate,
    scoreRegion,
    scoreNode,
    legsNode,
    statRegions,
    checkoutRail,
  };
}

export function resolveScreenSurface(documentRef) {
  const board = findBoardPresentationSurface(documentRef);
  if (!board) return null;
  const cricketGrid = readModernCricketGrid(documentRef);
  const grid = cricketGrid?.root;
  const x01Surface = resolveModernX01GameLayoutSurface(documentRef);
  const players = Array.from(documentRef.querySelectorAll("main .overflow-clip, .ad-ext-player"))
    .filter((node) => node.querySelector?.(".font-display, .ad-ext-player-name"));
  const panels = grid ? [grid] : players;
  for (let root = board.host.parentElement; root && root !== documentRef.body; root = root.parentElement) {
    const boardPart = branch(root, board.host);
    const parts = panels.map((node) => branch(root, node));
    if (boardPart && parts.length && parts.every((part) => part && part !== boardPart)) {
      const playerItems = grid ? [] : players.map((card, index) =>
        parts[index] === card ? card : branch(parts[index], card));
      // A shared wrapper cannot represent several independent grid rows. Leave
      // unfamiliar structures native rather than flattening their contents.
      if (!grid && (playerItems.some((item) => !item) || new Set(playerItems).size !== players.length)) return null;
      return { root, board, boardPart, panels: [...new Set(parts)], players, playerItems, x01Surface, cricketGrid, cricket: Boolean(grid) };
    }
  }
  return null;
}

export function buildScreenProfileStyle() {
  return `
[${ROOT}] {
  --ad-game-layout-player-height:160px;
  --ad-game-layout-player-scale:1;
  --ad-game-layout-card-height:var(--ad-game-layout-player-height);
  --ad-game-layout-name-height:calc(52px * var(--ad-game-layout-player-scale));
  display:grid!important;
  grid-template-columns:minmax(0,calc(100% - var(--adx-board-share) - 16px)) minmax(0,var(--adx-board-share))!important;
  grid-template-rows:var(--adx-player-rows-template,minmax(0,1fr))!important;
  column-gap:16px!important;
  row-gap:${GAME_LAYOUT_PLAYER_GAP}px!important;
  min-height:0!important;
  height:auto!important;
  max-block-size:none!important;
  overflow:auto!important;
  align-items:stretch!important;
}
[${ROOT}]>[${PART}="board"] {grid-column:2!important;grid-row:1 / -1!important;min-width:0!important;min-height:0!important;max-width:100%!important;height:100%!important;align-self:stretch!important}
[${ROOT}] [data-adx-screen-stage="true"] {display:contents!important}
[${ROOT}] [${PART}="turn"] {grid-column:1!important;grid-row:1!important;width:100%!important;min-width:0!important;height:var(--adx-turn-height,104px)!important;max-height:var(--adx-turn-height,104px)!important;min-height:0!important;overflow:hidden!important;box-sizing:border-box!important}
[${ROOT}] [${PART}="turn"]>* {height:100%!important;width:100%!important;min-width:0!important;box-sizing:border-box!important}
[${ROOT}] [data-adx-screen-board-slot="true"] {grid-column:2!important;grid-row:1 / -1!important;container-type:size!important;display:grid!important;place-items:center!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;padding:16px!important;box-sizing:border-box!important;overflow:visible!important}
[${ROOT}] [data-adx-screen-board-frame] {width:min(100cqw,100cqh)!important;height:min(100cqw,100cqh)!important;max-width:100%!important;max-height:100%!important;aspect-ratio:1!important;justify-self:center!important;align-self:center!important}
[${ROOT}] [${PART}="controls"] {grid-column:2!important;grid-row:1 / -1!important;z-index:40!important;display:flex!important;justify-content:flex-end!important;align-items:flex-end!important;width:100%!important;min-width:0!important;height:100%!important;min-height:0!important;padding:0 12px 12px!important;box-sizing:border-box!important;pointer-events:none!important;overflow:visible!important}
[${ROOT}] [${PART}="controls"]>* {pointer-events:auto!important;max-width:calc(100% - 12px)!important;box-sizing:border-box!important}
[${ROOT}="portrait"] {position:relative!important}
[${ROOT}="portrait"] [${PART}="turn"] {grid-column:1!important;grid-row:auto!important;order:0!important}
[${ROOT}="portrait"] [data-adx-screen-board-slot="true"] {grid-column:1!important;grid-row:auto!important;order:2!important;height:auto!important;aspect-ratio:1!important}
[${ROOT}="portrait"] [${PART}="controls"] {grid-column:1!important;grid-row:auto!important;order:3!important;width:100%!important;height:auto!important;min-height:0!important;padding:0!important}
[${ROOT}="portrait"]>[${PART}="board"] {grid-column:1!important;grid-row:auto!important;order:2!important;height:auto!important}
[${ROOT}] [data-adx-screen-frame] {width:100%!important;height:auto!important;aspect-ratio:1;box-sizing:border-box;min-height:0!important}
[${ROOT}]>[${PART}="column"] {display:contents!important}
[${ROOT}] [${PART}="player"] {grid-column:1!important;grid-row:var(--adx-player-row)!important;height:var(--ad-game-layout-card-height,var(--ad-game-layout-player-height))!important;min-height:0!important;max-height:none!important;min-width:0!important;order:var(--adx-player-row)!important;box-sizing:border-box!important}
[${ROOT}] [${PART}="player"]>[class*="rounded"] {width:100%!important;height:100%!important;border-radius:16px!important;overflow:hidden!important}
[${ROOT}]>[${PART}="players"] {grid-column:1!important;min-width:0!important;max-height:none!important;overflow:visible!important}
[${ROOT}="portrait"] {grid-template-columns:minmax(0,1fr)!important;grid-template-rows:none!important}
[${ROOT}="portrait"]>[${PART}="board"] {grid-column:1!important;grid-row:auto!important;order:2!important;height:auto!important}
[${ROOT}="portrait"]>[${PART}="players"] {grid-column:1!important;order:1!important}
[${ROOT}="portrait"] [data-adx-screen-frame] {max-inline-size:calc(100dvh * var(--adx-board-share-ratio));margin-inline:auto}
main [${ROOT}] .grid[data-ad-cricket-layout="true"] [data-ad-cricket-name="true"] {font-size:calc(var(--ad-cricket-name-size) * var(--adx-text-scale))!important}
main [${ROOT}] .grid[data-ad-cricket-layout="true"] [data-ad-cricket-score="true"] {font-size:calc(var(--ad-cricket-score-size) * var(--adx-text-scale))!important}
[${ROOT}] [data-adx-leg-starter="true"]::before {content:"START";font-size:10px;position:absolute;inset:2px auto auto 2px;z-index:2}
[data-adx-variant="true"] {display:none!important}
[${ROOT}] :is(.font-display,.ad-ext-player-name) {font-size:calc(1.25rem * var(--adx-text-scale))!important;overflow-wrap:anywhere}
[${ROOT}] :is(.font-number.overflow-hidden,.ad-ext-player-score) {font-size:calc(var(--ad-ext-theme-remaining-score-font-size,3.5rem) * var(--adx-text-scale))!important;max-width:100%;overflow-wrap:anywhere}
[${ROOT}][data-adx-show-averages="false"] [data-adx-stat="average"],
[${ROOT}][data-adx-show-statistics="false"] [data-adx-stat="secondary"] {display:none!important}
[${ROOT}] [data-adx-player-card] {width:100%!important;height:100%!important;min-height:0!important;flex:none!important;border-radius:16px!important;box-sizing:border-box!important}
[${ROOT}] [data-adx-player-checkout-rail] {display:none!important}
[${ROOT}] [data-adx-player-body] {width:100%!important;height:100%!important;min-height:0!important;padding:calc(10px * var(--ad-game-layout-player-scale)) calc(14px * var(--ad-game-layout-player-scale))!important;gap:0!important;box-sizing:border-box!important;display:flex!important;align-items:stretch!important;justify-content:stretch!important}
[${ROOT}] [data-adx-player-content] {width:100%!important;height:100%!important;min-height:0!important;display:grid!important;grid-template-columns:minmax(0,1fr) minmax(calc(150px * var(--ad-game-layout-player-scale)),max-content) auto!important;grid-template-rows:minmax(0,1fr) auto!important;align-items:center!important;column-gap:calc(10px * var(--ad-game-layout-player-scale))!important;row-gap:2px!important;flex:none!important;box-sizing:border-box!important}
[${ROOT}] [data-adx-player-content]>* {min-width:0!important;margin:0!important}
[${ROOT}] [data-adx-player-name-region] {grid-column:1!important;grid-row:1!important;justify-self:stretch!important;justify-content:flex-start!important;align-items:center!important;min-height:var(--ad-game-layout-name-height)!important;overflow:visible!important}
[${ROOT}] [data-adx-player-name-container] {flex:1 1 auto!important;width:auto!important;min-width:0!important;max-width:100%!important}
[${ROOT}] [data-adx-player-name-container]>* {width:100%!important;max-width:100%!important;height:var(--ad-game-layout-name-height)!important;min-height:0!important;flex:none!important;flex-direction:row!important}
[${ROOT}] [data-adx-player-name-container]>*>:first-child:not([data-adx-player-name-plate]),
[${ROOT}] [data-adx-player-name-plate]>:not(.font-display) {zoom:var(--ad-game-layout-player-scale)}
[${ROOT}] [data-adx-player-name-container]>*>:first-child:not([data-adx-player-name-plate]) {width:min(42px,calc(var(--ad-game-layout-name-height) / var(--ad-game-layout-player-scale)))!important;height:min(42px,calc(var(--ad-game-layout-name-height) / var(--ad-game-layout-player-scale)))!important}
[${ROOT}] [data-adx-player-name-container]>*>:first-child:not([data-adx-player-name-plate])>* {width:100%!important;height:100%!important}
[${ROOT}] [data-adx-player-name-plate] {flex:1 1 auto!important;width:auto!important;min-width:0!important;max-width:100%!important;height:var(--ad-game-layout-name-height)!important;min-height:var(--ad-game-layout-name-height)!important;box-sizing:border-box!important;align-items:center!important;padding-top:0!important;padding-bottom:0!important}
[${ROOT}] [data-adx-player-name-region] .font-display {flex:1 1 auto!important;min-width:0!important;max-width:100%!important;height:auto!important;line-height:1!important;font-size:min(calc(1.75rem * var(--ad-game-layout-player-scale)),calc(1.25rem * var(--adx-text-scale,1)))!important;font-weight:700!important;text-align:left!important}
[${ROOT}] [data-adx-player-score-region] {display:contents!important}
[${ROOT}] [data-adx-player-score] {grid-column:2!important;grid-row:1 / span 2!important;align-self:end!important;justify-self:end!important;height:calc(var(--ad-game-layout-card-height,var(--ad-game-layout-player-height)) * .55)!important;display:flex!important;align-items:flex-end!important;justify-content:flex-end!important;max-width:100%!important;overflow:visible!important;line-height:.84!important;font-size:min(calc(var(--ad-ext-theme-remaining-score-font-size,3.5rem) * var(--adx-text-scale,1)),calc(var(--ad-game-layout-player-height) * 1.25))!important}
[${ROOT}] [data-adx-player-stat] {font-size:calc(1rem * var(--ad-game-layout-player-scale) * var(--adx-text-scale,1))!important}
[${ROOT}] [data-adx-player-stat="0"] {grid-column:1!important;grid-row:2!important;align-self:start!important;justify-self:stretch!important;justify-content:flex-start!important;padding-top:min(calc(10px * var(--ad-game-layout-player-scale)),max(0px,calc(var(--ad-game-layout-card-height,var(--ad-game-layout-player-height)) - 140px)))!important;box-sizing:border-box!important}
[${ROOT}] [data-adx-player-stat="0"] :is(span,strong) {font-size:calc(1.375rem * var(--ad-game-layout-player-scale) * var(--adx-text-scale,1))!important;line-height:1!important}
[${ROOT}] [data-adx-player-stat="0"]>* {line-height:1!important}
[${ROOT}] [data-adx-player-stat="1"] {grid-column:3!important;grid-row:1!important;align-self:center!important;justify-self:center!important}
[${ROOT}] [data-adx-player-stat="1"] svg {width:calc(24px * var(--ad-game-layout-player-scale))!important;height:auto!important;max-height:calc(24px * var(--ad-game-layout-player-scale))!important}
[${ROOT}] [data-adx-player-legs] {grid-column:3!important;grid-row:2!important;align-self:end!important;justify-self:center!important;font-size:calc(1.5rem * var(--ad-game-layout-player-scale) * var(--adx-text-scale,1))!important}
[${ROOT}] [data-adx-player-legs]>div {width:calc(32px * var(--ad-game-layout-player-scale))!important;height:calc(32px * var(--ad-game-layout-player-scale))!important}
[${ROOT}] [data-adx-player-legs] .font-number {font-size:calc(1.5rem * var(--ad-game-layout-player-scale) * var(--adx-text-scale,1))!important}
[${ROOT}] [data-adx-player-card][data-adx-player-active="false"] [data-adx-player-content] {filter:grayscale(1)!important;opacity:.55!important;width:100%!important;height:100%!important;grid-template-columns:minmax(0,1fr) minmax(calc(110px * var(--ad-game-layout-player-scale)),.35fr) calc(34px * var(--ad-game-layout-player-scale))!important;column-gap:calc(6px * var(--ad-game-layout-player-scale))!important;row-gap:1px!important;transform:none!important}
[${ROOT}] [data-adx-player-card][data-adx-player-active="false"][data-ad-ext-x01-remaining-score-bar-stack="modern"] {padding-bottom:calc(6px + .45rem + 1px)!important}
[${ROOT}] [data-adx-player-card][data-adx-player-active="true"][data-ad-ext-x01-remaining-score-bar-stack="modern"] {padding-bottom:calc(28px + .45rem + 1px)!important}
[${ROOT}] [data-adx-player-card][data-adx-player-active="false"] [data-adx-player-body] {padding:calc(6px * var(--ad-game-layout-player-scale)) calc(10px * var(--ad-game-layout-player-scale))!important}
[${ROOT}] [data-adx-player-card][data-adx-player-active="false"] [data-adx-player-stat="0"]>* {text-align:left!important}
[${ROOT}] [data-adx-player-card][data-adx-player-active="false"] [data-adx-player-name-region] {zoom:.84}
[${ROOT}] [data-adx-player-card][data-adx-player-active="false"] [data-adx-player-stat="0"],
[${ROOT}] [data-adx-player-card][data-adx-player-active="false"] [data-adx-player-stat="1"],
[${ROOT}] [data-adx-player-card][data-adx-player-active="false"] [data-adx-player-legs] {zoom:.6}
`;
}

function restoreProperty(node, key, value) {
  if (key.startsWith("--")) {
    if (value) node.style.setProperty(key, value); else node.style.removeProperty(key);
  } else if (value === null) node.removeAttribute(key); else node.setAttribute(key, value);
}

export function createScreenProfileController(context) {
  const { documentRef, windowRef, domGuards } = context;
  let nodes = [];
  let root = null;
  let flattenedStage = false;
  let flattenedSlots = null;
  let resizeObserver = null;
  let lastActive = null;
  const transition = createGameLayoutPlayerTransitionController({ windowRef });
  const restore = new Map();
  const expected = new Map();
  function mark(node, key, value) {
    if (!restore.has(node)) restore.set(node, new Map());
    const previous = restore.get(node);
    if (!expected.has(node)) expected.set(node, new Map());
    expected.get(node).set(key, value);
    if (!previous.has(key)) previous.set(key, key.startsWith("--") ? node.style.getPropertyValue(key) : node.getAttribute(key));
    if (key.startsWith("--")) {
      if (node.style.getPropertyValue(key) !== value) node.style.setProperty(key, value);
    } else if (node.getAttribute(key) !== value) node.setAttribute(key, value);
  }
  function clear() {
    resizeObserver?.disconnect();
    resizeObserver = null;
    transition.cancel();
    lastActive = null;
    for (const [node, properties] of restore) for (const [key, value] of properties) {
      restoreProperty(node, key, value);
    }
    restore.clear();
    expected.clear();
    nodes = [];
    root = null;
    flattenedStage = false;
    flattenedSlots = null;
    domGuards.removeNodeById(SCREEN_STYLE_ID);
  }
  function bindSurface(surface) {
    const structure = [surface.root, surface.board.host, surface.boardPart, ...surface.panels, ...surface.players, ...surface.playerItems];
    if (structure.length !== nodes.length || structure.some((node, i) => node !== nodes[i])) clear();
    expected.clear();
    nodes = structure;
    root = surface.root;
    if (!resizeObserver && windowRef?.ResizeObserver && context.schedule) {
      resizeObserver = new windowRef.ResizeObserver(() => context.schedule());
      resizeObserver.observe(root);
    }
  }
  function markScreenSurface(surface, settings) {
    const rect = root.getBoundingClientRect();
    const profile = resolveScreenProfile(settings.screenProfile, rect.width || windowRef.innerWidth, windowRef.innerHeight);
    mark(root, ROOT, profile);
    mark(root, "--adx-board-share", `${settings.boardShare}%`);
    mark(root, "--adx-board-share-ratio", String(settings.boardShare / 100));
    mark(root, "--adx-text-scale", String(settings.textScale / 100 * (profile === "tv" ? 1.25 : 1)));
    mark(root, "data-adx-show-averages", String(settings.showAverages));
    mark(root, "data-adx-show-statistics", String(settings.showStatistics));
    // Flatten the native stage only for a validated X01 surface: its turn,
    // board and controls slots become direct grid items of the root, so the
    // board column spans the full height instead of the middle stage row.
    // Once validated, keep the slots while they stay connected: our own CSS
    // hides the variant header, which would otherwise make later X01
    // re-discovery fail and unflatten the stage again.
    const resolvedSlots = surface.x01Surface?.turnSlot && surface.x01Surface?.boardSlot && surface.x01Surface?.controlsSlot
      ? { turnSlot: surface.x01Surface.turnSlot, boardSlot: surface.x01Surface.boardSlot, controlsSlot: surface.x01Surface.controlsSlot, boardFrame: surface.x01Surface.boardFrame || null }
      : null;
    const cachedSlots = flattenedSlots && flattenedSlots.turnSlot.isConnected && flattenedSlots.boardSlot.isConnected && flattenedSlots.controlsSlot.isConnected &&
      flattenedSlots.turnSlot.parentElement === surface.boardPart &&
      flattenedSlots.boardSlot.parentElement === surface.boardPart &&
      flattenedSlots.controlsSlot.parentElement === surface.boardPart
      ? flattenedSlots : null;
    const slots = resolvedSlots || cachedSlots;
    flattenedStage = Boolean(slots);
    if (flattenedStage) {
      flattenedSlots = slots;
      mark(surface.boardPart, "data-adx-screen-stage", "true");
      mark(slots.turnSlot, PART, "turn");
      mark(slots.boardSlot, "data-adx-screen-board-slot", "true");
      if (slots.boardFrame) mark(slots.boardFrame, "data-adx-screen-board-frame", "true");
      mark(slots.controlsSlot, PART, "controls");
      mark(root, "--adx-turn-height", `${profile === "tv" ? PROFILE_TURN_HEIGHT_TV : PROFILE_TURN_HEIGHT}px`);
    } else {
      flattenedSlots = null;
      mark(surface.boardPart, PART, "board");
    }
    if (surface.board.frame) mark(surface.board.frame, "data-adx-screen-frame", "true");
    const variantNode = documentRef.querySelector?.("main .flex-wrap, main .flex-nowrap");
    if (variantNode) mark(variantNode, "data-adx-variant", "true");
    surface.panels.filter((node) => surface.cricket || !surface.playerItems.includes(node))
      .forEach((node) => mark(node, PART, surface.cricket ? "players" : "column"));
    for (const header of surface.cricketGrid?.headers || []) {
      for (const mpr of readCricketPlayerStatistics(header).mprNodes) mark(mpr, "data-adx-stat", "average");
    }
  }
  function markPlayerRows(surface, raw) {
    const players = surface.players.map((card, index) => ({
      cardNode: card, item: surface.playerItems[index],
      active: card.classList.contains("bg-raspberry-slush-diagonal") || card.classList.contains("bg-grey-slush-diagonal") || card.classList.contains("ad-ext-player-active"),
      seatIndex: index,
    })).filter((player) => player.item);
    const snapshot = context.gameState?.getSnapshot?.();
    const variant = String(snapshot?.variant || snapshot?.match?.variant || snapshot?.match?.settings?.variant || "");
    const x01 = variant ? /^(?:x01|\d+01)$/i.test(variant) : Boolean(surface.x01Surface);
    const ordered = resolveGameLayoutPlayerOrder(players, x01 ? raw.playerOrder : "fixed");
    const active = players.findIndex((player) => player.active);
    const before = x01 && raw.playerOrder === "active-first" && lastActive !== null && active !== lastActive
      ? transition.capture(root, players) : null;
    const parsePx = (value) => {
      const parsed = Number.parseFloat(value);
      return Number.isFinite(parsed) ? parsed : 0;
    };
    const rootRect = root.getBoundingClientRect?.() || {};
    const rootStyle = windowRef?.getComputedStyle?.(root) || {};
    const rootHeight = Number(rootRect.height) || Number(windowRef?.innerHeight) || 0;
    const turnHeight = flattenedStage ? (root.getAttribute(ROOT) === "tv" ? PROFILE_TURN_HEIGHT_TV : PROFILE_TURN_HEIGHT) : 0;
    const availableHeight = Math.max(0, rootHeight - parsePx(rootStyle.paddingTop) - parsePx(rootStyle.paddingBottom) - turnHeight - (turnHeight ? GAME_LAYOUT_PLAYER_GAP : 0));
    const displayScale = root.getAttribute(ROOT) === "tv" ? 1.25 : 1;
    const maxPlayerHeight = GAME_LAYOUT_PLAYER_MAX_HEIGHT * displayScale;
    const hasUniqueActive = players.filter((player) => player.active).length === 1;
    const gapTotal = GAME_LAYOUT_PLAYER_GAP * players.length;
    const units = hasUniqueActive
      ? 1 + GAME_LAYOUT_INACTIVE_SCALE * Math.max(0, players.length - 1)
      : Math.max(1, players.length);
    const fittedHeight = availableHeight > 0 ? (availableHeight - gapTotal) / units : maxPlayerHeight;
    const activeHeight = Math.max(PROFILE_PLAYER_MIN_HEIGHT, Math.min(maxPlayerHeight, fittedHeight));
    const inactiveHeight = hasUniqueActive ? activeHeight * GAME_LAYOUT_INACTIVE_SCALE : activeHeight;
    const playerScale = Math.max(
      PROFILE_PLAYER_SCALE_FLOOR,
      activeHeight / GAME_LAYOUT_PLAYER_MAX_HEIGHT
    );
    const round = (value) => Math.round(value * 100) / 100;
    const rowHeights = ordered.map((player) =>
      hasUniqueActive && !player.active ? inactiveHeight : activeHeight
    );
    ordered.forEach((player, index) => {
      const isActive = hasUniqueActive ? player.active : true;
      const cardHeight = rowHeights[index] ?? activeHeight;
      mark(player.item, PART, "player");
      mark(player.item, "--adx-player-row", String(index + 1 + (turnHeight ? 1 : 0)));
      mark(player.item, "--ad-game-layout-card-height", `${round(cardHeight)}px`);
      mark(player.item, "data-adx-player-active", String(isActive));
      const parts = resolveCompactCardParts(player.cardNode);
      if (!parts) return;
      mark(parts.cardNode, "data-adx-player-card", "true");
      mark(parts.cardNode, "data-adx-player-active", String(isActive));
      mark(parts.body, "data-adx-player-body", "true");
      mark(parts.content, "data-adx-player-content", "true");
      if (parts.nameRegion) mark(parts.nameRegion, "data-adx-player-name-region", "true");
      if (parts.nameContainer) mark(parts.nameContainer, "data-adx-player-name-container", "true");
      if (parts.namePlate) mark(parts.namePlate, "data-adx-player-name-plate", "true");
      mark(parts.scoreRegion, "data-adx-player-score-region", "true");
      mark(parts.scoreNode, "data-adx-player-score", "true");
      if (parts.legsNode) mark(parts.legsNode, "data-adx-player-legs", "true");
      if (parts.checkoutRail) mark(parts.checkoutRail, "data-adx-player-checkout-rail", "true");
      parts.statRegions.forEach((node, statIndex) =>
        mark(node, "data-adx-player-stat", String(statIndex))
      );
    });
    const names = players.map((player) => player.cardNode.querySelector(".font-display,.ad-ext-player-name")?.textContent || "");
    const starter = x01 && raw.showLegStarter ? resolveLegStarterSeat(snapshot, players.length, names) : null;
    players.forEach((player, index) => mark(player.cardNode, "data-adx-leg-starter", String(index === starter)));
    mark(root, "--adx-player-rows", String(Math.max(1, players.length)));
    mark(root, "--adx-player-rows-template", [...(turnHeight ? [`${turnHeight}px`] : []), ...rowHeights.map((height) => `${round(height)}px`), "minmax(0,1fr)"].join(" "));
    mark(root, "--ad-game-layout-player-height", `${round(activeHeight)}px`);
    mark(root, "--ad-game-layout-player-scale", String(round(playerScale)));
    if (before) transition.animate({ root, players, before, effect: raw.playerTransitionEffect });
    lastActive = active;
    for (const player of surface.x01Surface?.players || []) {
      if (player.statRegions?.[0]) mark(player.statRegions[0], "data-adx-stat", "average");
    }
  }
  function markSemanticStatistics() {
    // Label statistics semantically; never classify a score or target by its value.
    for (const label of root.querySelectorAll("[data-stat], [aria-label], .text-xs, .text-sm")) {
      const text = `${label.getAttribute("data-stat") || ""} ${label.getAttribute("aria-label") || ""} ${label.textContent || ""}`.trim();
      if (/^(?:AVG|MPR|Average)\b/i.test(text)) mark(label, "data-adx-stat", "average");
      else if (/^(?:First 9|F9|Checkout %|Doubles %)\b/i.test(text)) mark(label, "data-adx-stat", "secondary");
    }
  }
  function restoreUnusedProperties() {
    // Statistics and inner board wrappers can be replaced without changing the
    // player/root identity. Stop monitoring removed or no-longer-used output.
    for (const [node, properties] of restore) {
      for (const [key, value] of properties) if (!expected.get(node)?.has(key)) {
        restoreProperty(node, key, value);
        properties.delete(key);
      }
      if (!properties.size) restore.delete(node);
    }
  }
  function update(raw) {
    const settings = normalizePresentationLayout(raw);
    if (settings.screenProfile === "legacy") { clear(); return false; }
    const surface = resolveScreenSurface(documentRef);
    if (!surface) { clear(); return true; }
    bindSurface(surface);
    markScreenSurface(surface, settings);
    if (!surface.cricket) markPlayerRows(surface, raw);
    markSemanticStatistics();
    restoreUnusedProperties();
    domGuards.ensureStyle(SCREEN_STYLE_ID, buildScreenProfileStyle());
    return true;
  }
  return { update, clear, checkHealth: () => !root || (root.isConnected && Boolean(documentRef.getElementById(SCREEN_STYLE_ID)) && [...expected].every(([node, properties]) => node.isConnected && [...properties].every(([key, value]) => (key.startsWith("--") ? node.style.getPropertyValue(key) : node.getAttribute(key)) === value))) };
}
