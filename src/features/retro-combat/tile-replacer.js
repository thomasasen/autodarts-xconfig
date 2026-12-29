import { RETRO_TILE_ART } from "./tile-art.js";

export const RETRO_TILE_ATTRIBUTE = "data-xc-rc-local-tile";
const STYLE_ID = "xc-rc-local-tile-style";
export const RETRO_TILE_STYLE = `.xc-rc-local-tile{position:relative;overflow:hidden;border:0;padding:0;width:100%;aspect-ratio:16/9;background:#0b1528;cursor:pointer;font:inherit;text-align:left}.xc-rc-local-tile svg{position:absolute;inset:0;display:block;width:100%;height:100%;transition:filter .25s ease}.xc-rc-local-tile:hover svg{filter:brightness(1.08)}.xc-rc-local-tile:focus-visible{outline:2px solid #ffbb70;outline-offset:3px}@media (prefers-reduced-motion:reduce){.xc-rc-local-tile svg{transition:none}}`;

export function findRetroCombatTileButton(documentRef) {
  // Prefer the exact native Retro tile. The known party-game covers
  // are safe fallback anchors if the host has not exposed that tile.
  const nativeGames = [["Retro Combat", "/retro-combat/"], ["Vault Cracker", "/vault-cracker/"], ["Cannon Clash", "/cannon-clash/"]];
  const images = [...(documentRef.querySelectorAll?.("img") || [])];
  for (const [title, slug] of nativeGames) {
    for (const img of images) {
      if (img.getAttribute?.("alt") !== title || !(img.getAttribute?.("src") || "").includes(slug)) continue;
      const button = img.closest?.("button");
      if (button) return button;
    }
  }
  return null;
}

export function buildRetroCombatTile(documentRef, onOpen) {
  const button = documentRef.createElement("button");
  button.type = "button";
  button.className = "xc-rc-local-tile";
  button.setAttribute("data-xc-party-game-art", "true");
  button.setAttribute(RETRO_TILE_ATTRIBUTE, "true");
  button.setAttribute("aria-label", "Retro Combat (Lokal) öffnen");
  const svg = documentRef.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 1600 900");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = RETRO_TILE_ART;
  button.appendChild(svg);
  button.addEventListener("click", (event) => {
    event.preventDefault?.();
    event.stopPropagation?.();
    onOpen();
  });
  return button;
}

export function createRetroCombatTileReplacer({ documentRef, windowRef = null, onOpen = () => {} } = {}) {
  const selector = `[${RETRO_TILE_ATTRIBUTE}="true"]`;
  let observer = null;
  let style = null;
  let applying = false;
  function apply() {
    if (applying || !documentRef?.body) return;
    applying = true;
    try {
      const existing=(documentRef.querySelectorAll?.(selector)||[])[0];
      const original=findRetroCombatTileButton(documentRef);
      if(!original?.parentNode){existing?.remove?.();return;}
      if(existing?.parentNode===original.parentNode&&existing.nextElementSibling===original)return;
      const tile=existing||buildRetroCombatTile(documentRef,onOpen);
      const originalClass=original.getAttribute?.("class")||"";
      tile.setAttribute("class",`${originalClass} xc-rc-local-tile`.trim());
      original.parentNode.insertBefore(tile,original);
    } finally {
      applying = false;
    }
  }
  function restore() {
    for (const tile of documentRef.querySelectorAll?.(selector) || []) tile.remove?.();
  }
  function start() {
    if (!style) {
      style = documentRef.createElement("style");
      style.id = STYLE_ID;
      style.textContent = RETRO_TILE_STYLE;
      (documentRef.head || documentRef.body).appendChild(style);
    }
    apply();
    const Observer = windowRef?.MutationObserver || globalThis.MutationObserver;
    if (typeof Observer === "function" && documentRef.body) {
      observer?.disconnect();
      observer = new Observer(apply);
      observer.observe(documentRef.body, { childList: true, subtree: true });
    }
  }
  function disconnect() {
    observer?.disconnect();
    observer = null;
    restore();
    style?.remove?.();
    style = null;
  }
  return { apply, restore, start, disconnect };
}
