/* global document */
import assert from "node:assert/strict";

// The canvas may be ready one frame before the last public target changes.
// Wait for the settled, authoritative presentation, not a negative list of transient labels.
export async function awaitGolfSettled(page) {
  await page.waitForFunction(()=>document.querySelector(".mg-game canvas[role=img]")?.dataset.mgPhase==="ready"&&document.querySelector(".mg-aim")?.dataset.targetKind!=="actual",null,{timeout:10000});
}

export async function assertGolfHole(page, strokes, total) {
  await awaitGolfSettled(page);
  await page.waitForFunction(()=>/^(LOCH GESCHAFFT|HOLE IN ONE!).*PFEILE ENTNEHMEN/.test(document.querySelector(".mg-status-message")?.textContent??""),null,{timeout:10000});
  const player=page.locator('.mg-player[data-active="true"]');
  assert.equal(await player.getAttribute("data-done"),"true");
  assert.equal(await player.locator(".mg-player-sub").textContent(),"\u2713 \u00b7 Gesamt "+total);
  assert.equal(await player.locator(".mg-player-number").textContent(),String(strokes));
  assert.match(await page.locator(".mg-strokes").textContent(),new RegExp("BAHN "+strokes+"/9"));
  assert.match(await page.locator(".mg-darts").textContent(),new RegExp("PFEILE "+((strokes-1)%3+1)+"/3"));
  assert.equal(await page.locator('[data-mg="takeout"]').isEnabled(),true);
  assert.equal(await page.locator('[data-mg="fire"]').isEnabled(),false);
  assert.equal(await page.locator(".mg-status-message").evaluate(el=>el.parentElement.getAttribute("aria-live")),"polite");
  assert.ok(await page.locator(".mg-status-message small").isVisible());
}