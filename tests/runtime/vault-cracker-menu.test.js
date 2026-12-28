import test from "node:test";
import assert from "node:assert/strict";
import { FakeDocument, createFakeWindow } from "./fake-dom.js";
import { createVaultCrackerTileReplacer, findVaultCrackerTileButton, VAULT_TILE_ATTRIBUTE, VAULT_TILE_STYLE } from "../../src/features/vault-cracker/tile-replacer.js";
import { VAULT_TILE_ART } from "../../src/features/vault-cracker/tile-art.js";
import { defaultConfig } from "../../src/config/default-config.js";
import { featureCatalog } from "../../src/shared/feature-catalog.js";
import { defaultFeatureDefinitions } from "../../src/features/feature-registry.js";
import { mountVaultCracker } from "../../src/features/vault-cracker/index.js";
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

test("Vault Cracker is an opt-in independent party-game setting with its own descriptor", () => {
  const entry = featureCatalog.find((feature) => feature.featureKey === "vault-cracker");
  assert.equal(entry?.configKey, "vaultCracker");
  const definition = defaultFeatureDefinitions.find((feature) => feature.featureKey === "vault-cracker");
  assert.equal(definition?.mount, mountVaultCracker);
  assert.equal(defaultConfig.featureToggles.vaultCracker, false);
  assert.deepEqual(defaultConfig.features.vaultCracker, { enabled: false, debug: false });
  assert.equal(getXConfigDescriptor("vault-cracker")?.readmeAnchor, "vault-cracker-lokal");
  assert.equal(getXConfigSectionMeta("vault-cracker").sectionId, "party-games");
});

test("local vault tile coexists with the original, preserves host grid and opens once", () => {
  const documentRef = new FakeDocument();
  const windowRef = createFakeWindow({ documentRef });
  const wrong = hostTile(documentRef, "Vault Cracker", "https://example.invalid/other/cover.jpg");
  const original = hostTile(documentRef, "Vault Cracker", "https://experiences.autodarts.com/public/vault-cracker/example/media/cover.jpg");
  const cannon = hostTile(documentRef, "Cannon Clash", "https://experiences.autodarts.com/public/cannon-clash/example/media/cover.jpg");
  assert.equal(findVaultCrackerTileButton(documentRef), original);
  let opens = 0;
  const controller = createVaultCrackerTileReplacer({ documentRef, windowRef, onOpen: () => { opens += 1; } });
  controller.start();
  controller.apply();
  const selector = `[${VAULT_TILE_ATTRIBUTE}="true"]`;
  const tiles = documentRef.querySelectorAll(selector);
  assert.equal(tiles.length, 1);
  const tile = tiles[0];
  assert.equal(tile.nextElementSibling, original);
  assert.match(tile.getAttribute("class"), /host-grid-tile/);
  assert.equal(tile.getAttribute("aria-label"), "Vault Cracker (Lokal) öffnen");
  assert.equal(tile.children[0].getAttribute("viewBox"), "0 0 1600 900");
  assert.equal(tile.children[0].getAttribute("preserveAspectRatio"), "xMidYMid meet");
  assert.equal(tile.children.length, 1);
  tile.click();
  assert.equal(opens, 1);
  controller.disconnect();
  assert.equal(documentRef.querySelectorAll(selector).length, 0);
  assert.equal(original.parentNode, documentRef.body);
  assert.equal(wrong.parentNode, documentRef.body);
  assert.equal(cannon.parentNode, documentRef.body);
  assert.equal(original.style.getPropertyValue("display"), "");
  assert.equal(documentRef.getElementById("xc-vc-local-tile-style"), null);
});

test("no local tile is injected without the exact native title and cover slug", () => {
  const documentRef = new FakeDocument();
  hostTile(documentRef, "Vault Cracker", "https://example.invalid/other/cover.jpg");
  hostTile(documentRef, "Other Game", "https://example.invalid/vault-cracker/cover.jpg");
  const controller = createVaultCrackerTileReplacer({ documentRef });
  controller.apply();
  assert.equal(documentRef.querySelectorAll(`[${VAULT_TILE_ATTRIBUTE}="true"]`).length, 0);
});

test("approved open vault artwork shows title, subtitle and single local badge", () => {
  assert.match(VAULT_TILE_ART, />KNACK DEN TRESOR<\/text>/);
  assert.match(VAULT_TILE_ART, /vc-goldglow/);
  assert.match(VAULT_TILE_ART, />VAULT CRACKER<\/text>/);
  assert.equal([...VAULT_TILE_ART.matchAll(/>LOKAL<\/text>/g)].length, 1);
  assert.doesNotMatch(VAULT_TILE_ART.replaceAll('xmlns="http://www.w3.org/2000/svg"', ""), /https?:|<script|<foreignObject|\bon\w+\s*=|(?:href|src)\s*=/i);
  assert.match(VAULT_TILE_STYLE, /aspect-ratio:16\/9/);
  assert.match(VAULT_TILE_STYLE, /:focus-visible/);
});
