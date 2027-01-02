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

// Normalize only the reporter's source path spelling, never coverage values.
function normalizeLcov(report) {
  let records = 0;
  let endings = 0;
  const normalized = report.replace(/^SF:(.+)$/gm, (_, rawPath) => {
    const sourcePath = rawPath.trim().replaceAll("\\", "/");
    if (!sourcePath.startsWith("src/") || sourcePath.split("/").some(part => part === ".." || part === "") || !/\.(?:js|mjs|cjs|ts)$/.test(sourcePath)) {
      throw new Error("LCOV contains an unexpected source path.");
    }
    records += 1;
    return `SF:${sourcePath}`;
  }).replace(/^end_of_record\r?$/gm, (line) => { endings += 1; return line; });
  if (!records || endings !== records || !/^DA:\d+,\d+/m.test(normalized)) {
    throw new Error("LCOV report is empty or incomplete.");
  }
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
