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

test("LCOV excludes only the four explicitly excluded vendor sources", () => {
  const properties = readFileSync(path.resolve(process.cwd(), "sonar-project.properties"), "utf8");
  const excluded = properties.match(/^sonar\.exclusions=(.*)$/m)[1].trim().split(",")
    .filter(value => value.startsWith("src/vendors/"));
  assert.equal(excluded.length, 4);
  const record = source => `SF:${source}\nDA:1,0\nLF:1\nLH:0\nend_of_record\n`;
  const retained = record("src/vendors/index.js") + record("src/domain/mini-golf-physics.js");
  assert.equal(normalizeLcov("TN:\n" + excluded.map(record).join("") + retained), "TN:\n" + retained);
  assert.throws(() => normalizeLcov(excluded.map(record).join("")), /empty or incomplete/);
});

test("LCOV safely normalizes exact decimal counts and reserves Sonar branch headroom", () => {
  const source = "SF:src/domain/mini-golf-physics.js\n";
  const rest = "\nLF:5\nLH:4\nBRF:4\nBRH:2\nend_of_record\n";
  const data = [
    "DA:1,0", "DA:2,2147483646", "DA:3,2147483647", "DA:4,2147483648", "DA:5,999999999999999999999999999999",
    "BRDA:3,0,0,0", "BRDA:3,0,1,-", "BRDA:5,0,0,2147483648", "BRDA:5,0,1,1",
  ];
  const expected = [...data];
  expected[3] = "DA:4,2147483647";
  expected[4] = "DA:5,2147483645";
  expected[7] = "BRDA:5,0,0,2147483647";
  const result = normalizeLcov(source + data.join("\n") + rest);
  assert.equal(result, source + expected.join("\n") + rest);
  assert.equal(normalizeLcov(result), result);
});

test("LCOV fails closed on malformed, duplicate or incomplete coverage instead of fabricating hits", () => {
  const source = "SF:src/domain/mini-golf-physics.js\n";
  const end = "end_of_record\n";
  for (const data of ["DA:1,-1", "DA:1,1e9", "DA:1,1.2", "DA:0,1", "DA:2147483648,1", "DA:1,", "DA:1,1,checksum", "DA:1,0\nDA:1,1", "BRDA:1,0,0,-1", "BRDA:1,0,0,1.2", "BRDA:1,0,0,0\nBRDA:1,00,00,1"]) {
    assert.throws(() => normalizeLcov(source + "DA:2,0\n" + data + "\n" + end), /Malformed|Invalid or duplicate/);
  }
  assert.throws(() => normalizeLcov(source + "DA:1,1\n" + end + source + "DA:1,0\n" + end), /Duplicate LCOV source/);
  assert.throws(() => normalizeLcov(source + "DA:1,1\n" + source + "DA:1,0\n" + end), /empty or incomplete/);
});
test("LCOV removes only the native V8 unmapped branch form and reconciles its summaries", () => {
  const source = "SF:src/features/cricket-grid-status-effects/logic.js\n";
  const head = "BRDA:3,0,0,12\nBRDA:undefined,1,0,4077\nBRDA:4,2,0,0\nBRDA:undefined,3,0,0\n";
  const tail = "DA:3,12\nDA:4,0\nLF:2\nLH:1\nend_of_record\n";
  const warnings = [];
  const result = normalizeLcov(source + head + "BRF:4\nBRH:3\n" + tail, message => warnings.push(message));
  assert.equal(result, source + "BRDA:3,0,0,12\nBRDA:4,2,0,0\nBRF:2\nBRH:1\n" + tail);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /without a source line.*logic\.js: 2.*no line or hit count was fabricated/);
  assert.equal(normalizeLcov(result, () => assert.fail("already normalized")), result);
  for (const invalid of [
    head + "BRF:3\nBRH:3\n", head + "BRF:4\nBRH:2\n", head + "BRF:4\nBRF:4\nBRH:3\n",
    head.replace("undefined,1,0,4077", "undefined,0,0,4077") + "BRF:4\nBRH:3\n",
    head.replace("undefined,1,0,4077", "undefined,1,1,4077") + "BRF:4\nBRH:3\n",
    head.replace("undefined,1,0,4077", "undefined,1,0,-1") + "BRF:4\nBRH:3\n",
    head.replace("undefined,1,0,4077", "null,1,0,4077") + "BRF:4\nBRH:3\n",
  ]) {
    assert.throws(() => normalizeLcov(source + invalid + tail), /Malformed|does not reconcile/);
  }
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