import test from "node:test";
import assert from "node:assert/strict";
import { fitDirectionalFrames, spriteFacingScale } from "../../src/features/retro-combat/directional-motion.js";
import { INFERNO_UPPERCUT_FRAMES } from "../../src/features/retro-combat/uppercut-art.js";

test("independently authored both-side right-arm uppercut uses native facing, not mirrored art", () => {
  for (const player of [0, 1]) {
    const raw = INFERNO_UPPERCUT_FRAMES[player];
    assert.equal(new Set(raw.map(frame => frame.url)).size, 4);
    assert.ok(raw.every(frame => frame.facing === (player === 0 ? 1 : -1)));
    assert.ok(raw.every(frame => spriteFacingScale(player, frame) === 1));
    assert.ok(raw.every(frame => !INFERNO_UPPERCUT_FRAMES[1 - player].some(other => other.url === frame.url)));
  }
  assert.equal(spriteFacingScale(0, {}), 1);
  assert.equal(spriteFacingScale(1, {}), -1);
});

test("one uniform whole-body scale aligns contact without flattening low-to-high fist motion", () => {
  for (const raw of INFERNO_UPPERCUT_FRAMES) {
    for (const target of [130, 180, 230]) {
      const frames = fitDirectionalFrames(raw, target);
      const hand = frames.map(({asset, anchor}) => (1 - anchor[1]) * asset.h);
      assert.ok(Math.abs(hand[2] - target) < 1e-8);
      assert.ok(hand[0] < hand[1] && hand[1] < hand[2] && hand[2] < hand[3]);
      const factor = frames[0].asset.h / raw[0].h;
      for (let i = 0; i < frames.length; i++) {
        assert.ok(Math.abs(frames[i].asset.w / raw[i].w - factor) < 1e-8);
        assert.ok(Math.abs(frames[i].asset.h / raw[i].h - factor) < 1e-8);
        assert.equal(frames[i].asset.facing, raw[i].facing);
        assert.deepEqual(frames[i].anchor, raw[i].anchor);
      }
    }
  }
});

import { articulateRetroPunch } from "../../src/features/retro-combat/contact-geometry.js";
import { RETRO_SPRITES } from "../../src/features/retro-combat/assets.js";
test("Quake compact stance keeps exact articulated contact, reach and ground without changing upper body dimensions",()=>{
 const asset=RETRO_SPRITES.quake.highpunch;
 for(const progress of [.42,.74,1])for(const target of [240,270,300]){
  const base=articulateRetroPunch("quake","highpunch",asset,target,progress),compact=articulateRetroPunch("quake","highpunch",asset,target,progress,true);
  assert.ok(compact.legScale<=.88&&compact.legScale<=base.legScale);assert.deepEqual(compact.anchor,base.anchor);assert.equal(compact.angle,base.angle);assert.equal(compact.error,base.error);assert.equal(compact.asset.w,base.asset.w);assert.equal(compact.asset.h,base.asset.h);assert.equal(compact.sourceGroundOffset,base.sourceGroundOffset);
 }
});