import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, existsSync, rmSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  buildNodeTestArguments,
  resolveTestConcurrency,
  resolveTestTimeout,
  normalizeLcov,
  invalidateCoverageEvidence,
} from "../../scripts/run-tests.mjs";

const runTestsScriptPath = path.resolve(process.cwd(), "scripts", "run-tests.mjs");
const packageJsonPath = path.resolve(process.cwd(), "package.json");
const releaseWorkflowPath = path.resolve(process.cwd(), ".github", "workflows", "release.yml");
const mutationConfigPath = path.resolve(process.cwd(), "stryker.config.mjs");

test("run-tests script executes a syntax gate before test files", () => {
  const scriptText = readFileSync(runTestsScriptPath, "utf8");

  assert.match(scriptText, /check-syntax\.mjs/);
  assert.match(scriptText, /function runSyntaxGate\(\)/);
  assert.match(scriptText, /runSyntaxGate\(\);[\s\S]*runNodeTests\(testFiles\);/);
});

test("run-tests script aggregates files in one bounded parallel Node invocation", () => {
  assert.equal(resolveTestConcurrency("2"), 2);
  assert.equal(resolveTestConcurrency("999"), 4);
  assert.ok(resolveTestConcurrency("invalid") >= 1);
  assert.equal(resolveTestTimeout("120000"), 120000);
  assert.equal(resolveTestTimeout("999999999"), 30 * 60 * 1000);
  assert.equal(resolveTestTimeout("invalid"), 15 * 60 * 1000);

  const args = buildNodeTestArguments(["first.test.js", "second.test.js"], 3);
  assert.deepEqual(args, [
    "--test",
    "--test-concurrency=3",
    "--test-reporter=spec",
    "first.test.js",
    "second.test.js",
  ]);
});

test("test entry points delegate syntax validation to run-tests", () => {
  const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8"));
  const releaseWorkflow = readFileSync(releaseWorkflowPath, "utf8");

  assert.equal(packageJson.scripts["test:local"], "node ./scripts/run-tests.mjs");
  assert.equal(
    packageJson.scripts["test:coverage:domain"],
    "node ./scripts/check-domain-coverage.mjs"
  );
  assert.equal(packageJson.scripts["test:mutation:domain"], "stryker run");
  assert.match(readFileSync(mutationConfigPath, "utf8"), /src\/domain\/x01-rules\.js/);
  assert.match(readFileSync(mutationConfigPath, "utf8"), /src\/domain\/cricket-rules\.js/);
  assert.doesNotMatch(releaseWorkflow, /run:\s+npm run check:syntax/);
  assert.match(releaseWorkflow, /run:\s+npm run test:local/);
});


test("optional native LCOV is produced alongside the existing spec reporter", () => {
  const args = buildNodeTestArguments(["one.test.js"], 2, "coverage/raw.info");
  assert.deepEqual(args, [
    "--test", "--test-concurrency=2", "--test-reporter=spec",
    "--experimental-test-coverage", "--test-coverage-include=src/**",
    "--test-reporter=lcov", "--test-reporter-destination=stdout",
    "--test-reporter-destination=coverage/raw.info", "one.test.js",
  ]);
  assert.equal(normalizeLcov("TN:\nSF:src\\domain\\x01-rules.js\nDA:1,2\nLF:1\nLH:1\nend_of_record\n"),
    "TN:\nSF:src/domain/x01-rules.js\nDA:1,2\nLF:1\nLH:1\nend_of_record\n");
  assert.throws(() => normalizeLcov("SF:../private.js\nDA:1,2\nend_of_record\n"), /unexpected source path/);
  assert.throws(() => normalizeLcov("SF:src/a.js\n"), /empty or incomplete/);
  const workflow = readFileSync(releaseWorkflowPath, "utf8");
  assert.match(workflow, /AD_TEST_LCOV: "1"/);
  assert.match(workflow, /runtime-coverage-\$\{\{ github.sha \}\}/);
  assert.match(workflow, /coverage\/commit.txt/);
  assert.match(workflow, /sha256sum coverage\/lcov.info/);
});

test("opt-in coverage invalidation removes only the old report and attestation", () => {
  const directory = mkdtempSync(path.join(tmpdir(), "xconfig-lcov-stale-"));
  try {
    for (const name of ["commit.txt", "SHA256SUMS", "lcov.info", "unrelated.txt"]) {
      writeFileSync(path.join(directory, name), "old");
    }
    invalidateCoverageEvidence(directory);
    for (const name of ["commit.txt", "SHA256SUMS", "lcov.info"]) {
      assert.equal(existsSync(path.join(directory, name)), false);
    }
    assert.equal(readFileSync(path.join(directory, "unrelated.txt"), "utf8"), "old");
    assert.doesNotThrow(() => invalidateCoverageEvidence(directory));
    const script = readFileSync(runTestsScriptPath, "utf8");
    assert.match(script, /if \(process\.env\.AD_TEST_LCOV === "1"\) \{\s*invalidateCoverageEvidence[\s\S]*?\}\s*runSyntaxGate\(\);/);
    assert.match(script, /if \(coverageEnabled\) \{\s*invalidateCoverageEvidence\(coverageDir\);/);
  } finally {
    for (const name of ["commit.txt", "SHA256SUMS", "lcov.info", "unrelated.txt"]) rmSync(path.join(directory, name), { force: true });
    rmdirSync(directory);
  }
});