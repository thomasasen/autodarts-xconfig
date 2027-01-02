import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// These fingerprints pin the reviewed deterministic traces, not measured player
// performance. Change them only with an intentional, independently checked
// change to the simulation model or its output schema.
const expected = [
  ["balance", 60, "4b63ad2c3cca2c356159f181125efdb0268750dfcd37541200a9e263ba414f84"],
  ["duration", 36, "ed9ea570aeb3cd414e08fc9805999c561becc03009f6ce53156cc95e0f0d0bdd"],
  ["fairness", 616, "a7da23a84ffc2225190b3471eb5400e0467790c3b7f830121a83e8d32ae0c148"],
];

for (const [name, cases, sha256] of expected) {
  test(`Cannon synthetic ${name} trace remains deterministic`, () => {
    const script = fileURLToPath(new URL(`../../scripts/simulate-cannon-clash-${name}.mjs`, import.meta.url));
    const result = spawnSync(process.execPath, [script], {
      maxBuffer: 8 * 1024 * 1024,
      timeout: 30000,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr.toString());
    const normalized = result.stdout.toString("utf8").replace(/\r\n/g, "\n");
    assert.equal(JSON.parse(normalized).cases.length, cases);
    assert.equal(createHash("sha256").update(normalized).digest("hex"), sha256);
  });
}
