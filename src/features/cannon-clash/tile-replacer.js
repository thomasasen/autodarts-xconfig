import { mountArtFragment } from "./overlay.js";

export const DEMO_TILE_ATTRIBUTE = "data-xc-cc-demo-tile";
export const ORIGINAL_HIDDEN_ATTRIBUTE = "data-xc-cc-original-hidden";

function svgEl(documentRef, tagName, attrs = {}) {
  const node = documentRef.createElementNS("http://www.w3.org/2000/svg", tagName);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
  return node;
}

function setDisplay(node, display) {
  if (!node?.style) {
    return;
  }
  if (typeof node.style.setProperty === "function") {
    node.style.setProperty("display", display);
  } else {
    node.style.display = display;
  }
}

function hideOriginal(original) {
  original.setAttribute(ORIGINAL_HIDDEN_ATTRIBUTE, "true");
  setDisplay(original, "none");
}

function showOriginal(original) {
  original.removeAttribute?.(ORIGINAL_HIDDEN_ATTRIBUTE);
  setDisplay(original, "");
}

// The native tile is a <button> wrapping <img alt="Cannon Clash"> whose
// cover URL carries the /cannon-clash/ slug. Require both so other games
// (or unrelated images with a similar alt) are never touched.
export function findCannonClashTileButton(documentRef) {
  // Scan all images and filter by attribute: keeps this working where
  // selector engines split attribute values containing spaces.
  const images = documentRef.querySelectorAll?.("img") || [];
  for (const img of images) {
    if (img.getAttribute?.("alt") !== "Cannon Clash") {
      continue;
    }
    const src = img.getAttribute?.("src") || "";
    if (!src.includes("/cannon-clash/")) {
      continue;
    }
    const button = img.closest?.("button");
    if (button) {
      return button;
    }
  }
  return null;
}

function tileText(documentRef, value, attrs = {}) {
  const node = svgEl(documentRef, "text", {
    "font-family": "system-ui, sans-serif",
    "font-weight": "900",
    "text-anchor": "middle",
    ...attrs,
  });
  node.textContent = value;
  return node;
}

function mountTileArt(documentRef, parent, key, transform) {
  const holder = svgEl(documentRef, "g", transform ? { transform } : {});
  parent.appendChild(holder);
  mountArtFragment(documentRef, holder, key);
  return holder;
}

// Cannon in the same three layers as the scene: base, raised barrel,
// foreground. Mirrored for the red side (negative x scale).
function tileCannon(documentRef, parent, team, x, y, scale) {
  const mirrored = team === "red";
  const group = svgEl(documentRef, "g", {
    transform: `translate(${x} ${y}) scale(${mirrored ? -scale : scale} ${scale})`,
  });
  parent.appendChild(group);
  mountTileArt(documentRef, group, `cannon-base-${team}`);
  const barrel = svgEl(documentRef, "g", {
    transform: "translate(116 125) rotate(-35) translate(-116 -125)",
  });
  group.appendChild(barrel);
  mountArtFragment(documentRef, barrel, "cannon-barrel");
  mountTileArt(documentRef, group, "cannon-foreground");
  return group;
}

export function buildDemoTile(documentRef, onOpen) {
  const button = documentRef.createElement("button");
  button.type = "button";
  button.className = "xc-cc-demo-tile";
  button.setAttribute(DEMO_TILE_ATTRIBUTE, "true");
  button.setAttribute("aria-label", "Cannon Clash (Demo) öffnen");

  const art = svgEl(documentRef, "svg", {
    class: "xc-cc-demo-tile-art",
    viewBox: "0 0 1600 900",
    preserveAspectRatio: "xMidYMid slice",
    width: "100%",
    height: "100%",
    "aria-hidden": "true",
  });
  // Cover composition like the real game: arena, castles, cannons, header.
  mountArtFragment(documentRef, art, "arena-background");
  mountTileArt(documentRef, art, "cloud-layer", "translate(110 36) scale(1.5)");
  mountTileArt(documentRef, art, "cloud-layer", "translate(1040 22) scale(1.15)");
  mountTileArt(documentRef, art, "castle-blue-intact", "translate(24 264) scale(1.28)");
  mountTileArt(documentRef, art, "castle-red-intact", "translate(1000 264) scale(1.28)");
  tileCannon(documentRef, art, "blue", 150, 546, 1.15);
  tileCannon(documentRef, art, "red", 1450, 546, 1.15);

  const headerPill = svgEl(documentRef, "rect", {
    x: 430, y: 34, width: 740, height: 86, rx: 43,
    fill: "rgba(15,23,42,0.78)",
    stroke: "#fbbf24", "stroke-width": 3,
  });
  art.appendChild(headerPill);
  art.appendChild(tileText(documentRef, "CANNON CLASH", {
    x: 800, y: 96, "font-size": "54", fill: "#fde68a",
    stroke: "#451a03", "stroke-width": "5", "paint-order": "stroke",
    "letter-spacing": "2",
  }));
  art.appendChild(tileText(documentRef, "TWO CASTLES · THREE DARTS · ONE BATTLE", {
    x: 800, y: 148, "font-size": "22", fill: "#f8fafc",
    stroke: "rgba(15,23,42,0.8)", "stroke-width": "3", "paint-order": "stroke",
    "letter-spacing": "4",
  }));
  button.appendChild(art);

  const badge = documentRef.createElement("span");
  badge.className = "xc-cc-demo-tile__badge";
  badge.textContent = "DEMO";
  button.appendChild(badge);

  button.addEventListener("click", (event) => {
    event.preventDefault?.();
    event.stopPropagation?.();
    onOpen();
  });
  return button;
}

export function createCannonClashTileReplacer({ documentRef, windowRef = null, onOpen = () => {} } = {}) {
  const entries = [];
  let observer = null;
  let applying = false;

  function demoTileAlreadyPresent() {
    const existing = documentRef.querySelectorAll?.(`[${DEMO_TILE_ATTRIBUTE}="true"]`) || [];
    return existing.length > 0;
  }

  function apply() {
    if (applying || !documentRef?.body) {
      return;
    }
    applying = true;
    try {
      if (demoTileAlreadyPresent()) {
        return;
      }
      const original = findCannonClashTileButton(documentRef);
      if (!original || !original.parentNode) {
        return;
      }
      const demoTile = buildDemoTile(documentRef, onOpen);
      // Keep the host grid sizing from the original tile's classes.
      const originalClass = original.getAttribute?.("class") || "";
      if (originalClass) {
        demoTile.setAttribute("class", `${originalClass} xc-cc-demo-tile`);
      }
      original.parentNode.insertBefore(demoTile, original);
      hideOriginal(original);
      entries.push({ original, demoTile });
    } finally {
      applying = false;
    }
  }

  function restore() {
    entries.splice(0).forEach(({ original, demoTile }) => {
      demoTile?.remove?.();
      if (original?.parentNode) {
        showOriginal(original);
      }
    });
    // Safety net for tiles inserted after the last apply pass.
    (documentRef.querySelectorAll?.(`[${DEMO_TILE_ATTRIBUTE}="true"]`) || []).forEach((tile) => {
      tile.remove?.();
    });
  }

  function start() {
    apply();
    const Observer = windowRef?.MutationObserver || globalThis.MutationObserver;
    if (typeof Observer === "function" && documentRef.body) {
      observer?.disconnect();
      observer = new Observer(() => apply());
      observer.observe(documentRef.body, { childList: true, subtree: true });
    }
  }

  function disconnect() {
    observer?.disconnect();
    observer = null;
    restore();
  }

  return { apply, restore, start, disconnect };
}
