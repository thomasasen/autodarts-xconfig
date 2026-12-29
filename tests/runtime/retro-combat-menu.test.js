import test from "node:test";
import assert from "node:assert/strict";
import { FakeDocument, createFakeWindow } from "./fake-dom.js";
import { createRetroCombatTileReplacer, findRetroCombatTileButton, RETRO_TILE_ATTRIBUTE, RETRO_TILE_STYLE } from "../../src/features/retro-combat/tile-replacer.js";
import { RETRO_TILE_ART } from "../../src/features/retro-combat/tile-art.js";
import { defaultConfig } from "../../src/config/default-config.js";
import { featureCatalog } from "../../src/shared/feature-catalog.js";
import { defaultFeatureDefinitions } from "../../src/features/feature-registry.js";
import { mountRetroCombat } from "../../src/features/retro-combat/index.js";
import { getXConfigDescriptor } from "../../src/features/xconfig-ui/descriptors.js";
import { getXConfigSectionMeta } from "../../src/features/xconfig-ui/sections.js";

function hostTile(documentRef, alt, src) {
  const button = documentRef.createElement("button");
  button.setAttribute("class", "host-grid-tile");
  const img = documentRef.createElement("img");
  img.setAttribute("alt", alt);
  img.setAttribute("src", src);
  button.appendChild(img);
  documentRef.body.appendChild(button);
  return button;
}

test("Retro Combat is opt-in and has an independent party-game descriptor", () => {
  const entry = featureCatalog.find(feature => feature.featureKey === "retro-combat");
  assert.equal(entry?.configKey, "retroCombat");
  assert.equal(defaultFeatureDefinitions.find(feature => feature.featureKey === "retro-combat")?.mount, mountRetroCombat);
  assert.equal(defaultConfig.featureToggles.retroCombat, false);
  assert.deepEqual(defaultConfig.features.retroCombat, { enabled: false, debug: false });
  assert.equal(getXConfigDescriptor("retro-combat")?.readmeAnchor, "retro-combat-lokal");
  assert.equal(getXConfigSectionMeta("retro-combat").sectionId, "party-games");
});

test("Retro Combat tile preserves native original and existing party games; exact native target preferred", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow({ documentRef });
  const unrelated = hostTile(documentRef, "Retro Combat", "https://example.invalid/other/cover.jpg");
  const vault = hostTile(documentRef, "Vault Cracker", "https://experiences.autodarts.com/public/vault-cracker/fixture/media/cover.jpg");
  const cannon = hostTile(documentRef, "Cannon Clash", "https://experiences.autodarts.com/public/cannon-clash/fixture/media/cover.jpg");
  assert.equal(findRetroCombatTileButton(documentRef), vault);
  const original = hostTile(documentRef, "Retro Combat", "https://experiences.autodarts.com/public/retro-combat/fixture/media/cover.jpg");
  assert.equal(findRetroCombatTileButton(documentRef), original);
  let opens = 0;
  const controller = createRetroCombatTileReplacer({ documentRef, windowRef, onOpen: () => { opens++; } });
  controller.start();
  controller.apply();
  const selector = `[${RETRO_TILE_ATTRIBUTE}="true"]`;
  const tiles = documentRef.querySelectorAll(selector);
  assert.equal(tiles.length, 1);
  const tile = tiles[0];
  assert.equal(tile.nextElementSibling, original);
  assert.match(tile.getAttribute("class"), /host-grid-tile/);
  assert.equal(tile.getAttribute("aria-label"), "Retro Combat (Lokal) öffnen");
  assert.equal(tile.children[0].getAttribute("viewBox"), "0 0 1600 900");
  tile.click();
  assert.equal(opens, 1);
  controller.disconnect();
  assert.equal(documentRef.querySelectorAll(selector).length, 0);
  for (const native of [original, unrelated, vault, cannon]) {
    assert.equal(native.parentNode, documentRef.body);
    assert.equal(native.style.getPropertyValue("display"), "");
  }
});

test("does not inject on unrecognized host routes or unrelated lookalikes", () => {
  const documentRef = new FakeDocument();
  hostTile(documentRef, "Retro Combat", "https://example.invalid/unrelated/cover.jpg");
  hostTile(documentRef, "Other", "https://example.invalid/retro-combat/cover.jpg");
  const controller = createRetroCombatTileReplacer({ documentRef });
  controller.apply();
  assert.equal(documentRef.querySelectorAll(`[${RETRO_TILE_ATTRIBUTE}="true"]`).length, 0);
});

test("original arcade versus SVG is responsive, self-contained, and has exactly one local badge", () => {
  assert.match(RETRO_TILE_ART, />RETRO COMBAT<\/text>/);
  assert.equal([...RETRO_TILE_ART.matchAll(/>LOKAL<\/text>/g)].length, 1);
  const images = [...RETRO_TILE_ART.matchAll(/<image href="([^"]+)"/g)];
  assert.equal(images.length, 3);
  for (const [, uri] of images) assert.match(uri, /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/);
  assert.doesNotMatch(RETRO_TILE_ART.replace(/href="data:image\/webp;base64,[A-Za-z0-9+/=]+"/g, ""), /https?:|<script|<foreignObject|\bon\w+\s*=|(?:href|src)\s*=/i);
  assert.match(RETRO_TILE_STYLE, /aspect-ratio:16\/9/);
  assert.match(RETRO_TILE_STYLE, /:focus-visible/);
});
