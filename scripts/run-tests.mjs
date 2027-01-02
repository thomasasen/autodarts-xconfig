import { availableParallelism } from "node:os";
import { readdir } from "node:fs/promises";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, renameSync, unlinkSync, rmdirSync, existsSync, lstatSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const testsRoot = path.join(repoRoot, "tests");
const syntaxCheckScript = path.join(repoRoot, "scripts", "check-syntax.mjs");
const DEFAULT_MAX_CONCURRENCY = 4;
const DEFAULT_TEST_TIMEOUT_MS = 15 * 60 * 1000;
const MAX_TEST_TIMEOUT_MS = 30 * 60 * 1000;

async function collectTestFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectTestFiles(absolutePath)));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".test.js")) {
      files.push(absolutePath);
    }
  }

  return files;
}

function resolveTestConcurrency(rawValue = process.env.AD_TEST_CONCURRENCY) {
  const requested = Number.parseInt(String(rawValue || ""), 10);
  if (Number.isInteger(requested) && requested > 0) {
    return Math.min(requested, DEFAULT_MAX_CONCURRENCY);
  }

  return Math.max(1, Math.min(DEFAULT_MAX_CONCURRENCY, availableParallelism() - 1));
}

function buildNodeTestArguments(testFiles, concurrency = resolveTestConcurrency(), lcovPath = null) {
  return [
    "--test",
    `--test-concurrency=${concurrency}`,
    "--test-reporter=spec",
    ...(lcovPath ? [
      "--experimental-test-coverage",
      "--test-coverage-include=src/**",
      "--test-reporter=lcov",
      "--test-reporter-destination=stdout",
      `--test-reporter-destination=${lcovPath}`,
    ] : []),
    ...testFiles,
  ];
}

function resolveTestTimeout(rawValue = process.env.AD_TEST_TIMEOUT_MS) {
  const requested = Number.parseInt(String(rawValue || ""), 10);
  if (Number.isInteger(requested) && requested > 0) {
    return Math.min(requested, MAX_TEST_TIMEOUT_MS);
  }
  return DEFAULT_TEST_TIMEOUT_MS;
}

function runSyntaxGate() {
  const result = spawnSync(process.execPath, [syntaxCheckScript], {
    cwd: repoRoot,
    stdio: "inherit",
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error("Syntax check failed before running tests.");
  }
}

// SonarJS parses DA/BRDA counts as signed 32-bit integers. Cap only
// counts unsafe for that parser; zero/positive hit semantics remain exact.
const SONAR_MAX_HITS = 2147483647n;
const SONAR_EXCLUDED_LCOV_SOURCES = new Set([
  "src/vendors/anime.min.cjs",
  "src/vendors/canvas-confetti.browser.js",
  "src/vendors/countUp.min.js",
  "src/vendors/odometer.min.js",
]);

function boundedHitCount(raw, limit = SONAR_MAX_HITS) {
  const count = BigInt(raw);
  return count > limit ? String(limit) : raw;
}

// Node's native V8 LCOV reporter may emit an `undefined` source line for a
// branch whose range maps to no line. It counts every such empty range as
// covered. There is no legitimate source location to submit to SonarJS.
function omitUnmappedNativeBranches(lines) {
  const unmapped = /^BRDA:undefined,(\d+),0,(\d+)$/u;
  const omitted = lines.filter(line => unmapped.test(line)).length;
  if (!omitted) return { lines, omitted };
  const branch = /^BRDA:(?:[1-9]\d*|undefined),(\d+),0,(\d+)$/u;
  const blocks = new Set();
  let covered = 0;
  for (const line of lines) {
    if (!line.startsWith("BRDA:")) continue;
    const match = branch.exec(line);
    if (!match || blocks.has(BigInt(match[1]))) {
      throw new Error("Malformed or duplicate native LCOV branch coverage.");
    }
    blocks.add(BigInt(match[1]));
    if (unmapped.test(line) || BigInt(match[2]) > 0n) covered += 1;
  }
  const totals = lines.filter(line => line.startsWith("BRF:"));
  const hits = lines.filter(line => line.startsWith("BRH:"));
  if (totals.length !== 1 || hits.length !== 1 || totals[0] !== `BRF:${blocks.size}` || hits[0] !== `BRH:${covered}`) {
    throw new Error("Unmapped native LCOV branch summary does not reconcile.");
  }
  return {
    omitted,
    lines: lines.filter(line => !unmapped.test(line)).map(line => {
      if (line.startsWith("BRF:")) return `BRF:${blocks.size - omitted}`;
      if (line.startsWith("BRH:")) return `BRH:${covered - omitted}`;
      return line;
    }),
  };
}
function normalizeCoverageRecord(lines) {
  const branches = new Set();
  const coveredBranches = new Map();
  const statementLines = new Set();
  for (const line of lines) {
    if (!line.startsWith("BRDA:")) continue;
    const match = /^BRDA:([1-9]\d*),(\d+),(\d+),(\d+|-)$/u.exec(line);
    if (!match) throw new Error("Malformed LCOV branch coverage.");
    const [, number, block, branch, taken] = match;
    const key = `${number},${BigInt(block)},${BigInt(branch)}`;
    if (BigInt(number) > SONAR_MAX_HITS || branches.has(key)) {
      throw new Error("Invalid or duplicate LCOV branch coverage.");
    }
    branches.add(key);
    if (taken !== "-" && BigInt(taken) > 0n) {
      coveredBranches.set(number, (coveredBranches.get(number) || 0n) + 1n);
    }
  }
  return lines.map(line => {
    if (line.startsWith("BRDA:")) {
      const comma = line.lastIndexOf(",");
      const taken = line.slice(comma + 1);
      return taken === "-" ? line : `${line.slice(0, comma + 1)}${boundedHitCount(taken)}`;
    }
    if (!line.startsWith("DA:")) return line;
    const match = /^DA:([1-9]\d*),(\d+)$/u.exec(line);
    if (!match) throw new Error("Malformed LCOV line coverage.");
    const [, number, hits] = match;
    if (BigInt(number) > SONAR_MAX_HITS || statementLines.has(number)) {
      throw new Error("Invalid or duplicate LCOV line coverage.");
    }
    statementLines.add(number);
    // SonarJS adds covered branch counts to the DA value when saving.
    const limit = SONAR_MAX_HITS - (coveredBranches.get(number) || 0n);
    if (limit < 1n) throw new Error("LCOV line has too many branches.");
    return `DA:${number},${boundedHitCount(hits, limit)}`;
  });
}

function normalizeLcov(report, warn = console.warn) {
  const seen = new Set();
  const output = [];
  const unmappedSources = [];
  let record = null;
  let source = null;
  for (const line of report.replaceAll("\r\n", "\n").split("\n")) {
    if (line.startsWith("SF:")) {
      if (record) throw new Error("LCOV report is empty or incomplete.");
      source = line.slice(3).trim().replaceAll("\\", "/");
      if (!source.startsWith("src/") || source.split("/").some(part => part === ".." || part === "." || part === "") || !/\.(?:js|mjs|cjs|ts)$/.test(source)) {
        throw new Error("LCOV contains an unexpected source path.");
      }
      if (seen.has(source)) throw new Error("Duplicate LCOV source record.");
      seen.add(source);
      record = [`SF:${source}`];
    } else if (line === "end_of_record") {
      if (!record) throw new Error("LCOV report is empty or incomplete.");
      // Do not feed vendor files explicitly absent from the Sonar analysis.
      if (!SONAR_EXCLUDED_LCOV_SOURCES.has(source)) {
        const { lines, omitted } = omitUnmappedNativeBranches(record);
        output.push(...normalizeCoverageRecord(lines), line);
        if (omitted) unmappedSources.push(`${source}: ${omitted}`);
      }
      record = null;
    } else if (record) {
      record.push(line);
    } else if (line.startsWith("TN:") || line === "") {
      output.push(line);
    } else {
      throw new Error("LCOV report is empty or incomplete.");
    }
  }
  const normalized = output.join("\n");
  if (record || !/^SF:src\//m.test(normalized) || !/^DA:\d+,\d+/m.test(normalized)) {
    throw new Error("LCOV report is empty or incomplete.");
  }
  if (unmappedSources.length) warn(`LCOV omitted native V8 branches without a source line (${unmappedSources.join("; ")}); no line or hit count was fabricated.`);
  return normalized;
}
// A failed, interrupted or incomplete opt-in run must never leave prior report evidence.
function invalidateCoverageEvidence(coverageDir) {
  mkdirSync(coverageDir, { recursive: true });
  if (!lstatSync(coverageDir).isDirectory()) {
    throw new Error("Coverage output must be a real directory.");
  }
  for (const name of ["commit.txt", "SHA256SUMS", "lcov.info"]) {
    try {
      unlinkSync(path.join(coverageDir, name));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}

function runNodeTests(testFiles) {
  const concurrency = resolveTestConcurrency();
  const timeout = resolveTestTimeout();
  console.log(
    `Running ${testFiles.length} test file(s) with concurrency ${concurrency} ` +
      `and a ${Math.round(timeout / 1000)}s watchdog.`
  );
  const coverageEnabled = process.env.AD_TEST_LCOV === "1";
  const coverageDir = path.join(repoRoot, "coverage");
  let temporaryCoverageDir = null;
  let rawReport = null;
  if (coverageEnabled) {
    invalidateCoverageEvidence(coverageDir);
    temporaryCoverageDir = mkdtempSync(path.join(coverageDir, ".lcov-"));
    rawReport = path.join(temporaryCoverageDir, "raw.info");
  }
  try {
    const result = spawnSync(
      process.execPath,
      buildNodeTestArguments(testFiles, concurrency, rawReport),
      { cwd: repoRoot, stdio: "inherit", timeout }
    );

    if (result.error) {
      if (result.error.code === "ETIMEDOUT") {
        throw new Error(`Test runner exceeded the ${Math.round(timeout / 1000)}s watchdog.`);
      }
      throw result.error;
    }

    if (result.signal) {
      throw new Error(`Test runner terminated by signal ${result.signal}.`);
    }

    if (result.status !== 0) {
      throw new Error("One or more test files failed.");
    }
    if (coverageEnabled) {
      const normalizedReport = path.join(temporaryCoverageDir, "lcov.info");
      writeFileSync(normalizedReport, normalizeLcov(readFileSync(rawReport, "utf8")), { flag: "wx" });
      renameSync(normalizedReport, path.join(coverageDir, "lcov.info"));
      console.log("Generated runtime LCOV report: coverage/lcov.info");
    }
  } finally {
    if (temporaryCoverageDir) {
      for (const name of ["raw.info", "lcov.info"]) {
        const temporaryFile = path.join(temporaryCoverageDir, name);
        if (existsSync(temporaryFile)) unlinkSync(temporaryFile);
      }
      rmdirSync(temporaryCoverageDir);
    }
  }
}

async function main() {
  if (process.env.AD_TEST_LCOV === "1") {
    invalidateCoverageEvidence(path.join(repoRoot, "coverage"));
  }
  runSyntaxGate();

  const testFiles = (await collectTestFiles(testsRoot)).sort((left, right) =>
    left.localeCompare(right)
  );
  if (!testFiles.length) {
    throw new Error("No test files found.");
  }

  runNodeTests(testFiles);
}

const isMain = process.argv[1]
  ? import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
  : false;

if (isMain) {
  await main();
}

export {
  buildNodeTestArguments,
  collectTestFiles,
  resolveTestConcurrency,
  resolveTestTimeout,
  normalizeLcov,
  invalidateCoverageEvidence,
  runNodeTests,
  runSyntaxGate,
};
