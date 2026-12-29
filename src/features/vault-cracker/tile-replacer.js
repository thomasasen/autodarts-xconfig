import { VAULT_TILE_ART } from "./tile-art.js";

export const VAULT_TILE_ATTRIBUTE = "data-xc-vc-local-tile";
const STYLE_ID = "xc-vc-local-tile-style";
export const VAULT_TILE_STYLE = `.xc-vc-local-tile{position:relative;overflow:hidden;border:0;padding:0;width:100%;aspect-ratio:16/9;background:#0b1528;cursor:pointer;font:inherit;text-align:left}.xc-vc-local-tile svg{position:absolute;inset:0;display:block;width:100%;height:100%;transition:filter .25s ease}.xc-vc-local-tile:hover svg{filter:brightness(1.08)}.xc-vc-local-tile:focus-visible{outline:2px solid #ffbb70;outline-offset:3px}@media (prefers-reduced-motion:reduce){.xc-vc-local-tile svg{transition:none}}`;

export function findVaultCrackerTileButton(documentRef) {
  for (const img of documentRef.querySelectorAll?.("img") || []) {
    if (img.getAttribute?.("alt") !== "Vault Cracker") continue;
    if (!(img.getAttribute?.("src") || "").includes("/vault-cracker/")) continue;
    const button = img.closest?.("button");
    if (button) return button;
  }
  return null;
}

export function buildVaultCrackerTile(documentRef, onOpen) {
  const button = documentRef.createElement("button");
  button.type = "button";
  button.className = "xc-vc-local-tile";
  button.setAttribute("data-xc-party-game-art", "true");
  button.setAttribute(VAULT_TILE_ATTRIBUTE, "true");
  button.setAttribute("aria-label", "Vault Cracker (Lokal) öffnen");
  const svg = documentRef.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 1600 900");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("aria-hidden", "true");
  // Inline SVG ids are document-global. Isolate the menu gradients and clips
  // so hiding the host menu cannot break the actual game's vault artwork.
  svg.innerHTML = VAULT_TILE_ART.replace(/\bid="([^"]+)"/g, 'id="xc-vc-menu-$1"')
    .replace(/url\(#([^)]*)\)/g, "url(#xc-vc-menu-$1)");
  button.appendChild(svg);
  button.addEventListener("click", (event) => {
    event.preventDefault?.();
    event.stopPropagation?.();
    onOpen();
  });
  return button;
}

export function createVaultCrackerTileReplacer({ documentRef, windowRef = null, onOpen = () => {} } = {}) {
  const selector = `[${VAULT_TILE_ATTRIBUTE}="true"]`;
  let observer = null;
  let style = null;
  let applying = false;
  function apply() {
    if (applying || !documentRef?.body) return;
    applying = true;
    try {
      if ((documentRef.querySelectorAll?.(selector) || []).length) return;
      const original = findVaultCrackerTileButton(documentRef);
      if (!original?.parentNode) return;
      const tile = buildVaultCrackerTile(documentRef, onOpen);
      const originalClass = original.getAttribute?.("class") || "";
      if (originalClass) tile.setAttribute("class", `${originalClass} xc-vc-local-tile`);
      original.parentNode.insertBefore(tile, original);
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
      style.textContent = VAULT_TILE_STYLE;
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
