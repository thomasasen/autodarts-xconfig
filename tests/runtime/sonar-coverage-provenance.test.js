import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const helper = fileURLToPath(new URL("../../ops/sonarqube/sonar-coverage.ps1", import.meta.url));
const fixture = fileURLToPath(new URL("../fixtures/sonar-coverage-fixture.ps1", import.meta.url));
const report = "TN:\nSF:src/a.js\nDA:1,1\nLF:1\nLH:1\nend_of_record\n";
const shell = process.platform === "win32" ? "powershell.exe" : "pwsh";
const skipArgs = /sonar\.javascript\.lcov\.reportPaths=coverage\/\.sonar-no-verified-report\.lcov/;
const verifiedArgs = /sonar\.javascript\.lcov\.reportPaths=coverage\/lcov\.info/;

test("coverage runner explicitly overrides both report properties and validates before credentials", () => {
  const script = readFileSync(new URL("../../ops/sonarqube/run-xconfig-sonarqube.ps1", import.meta.url), "utf8");
  const coverage = readFileSync(helper, "utf8");
  const apply = readFileSync(new URL("../../ops/sonarqube/apply-xconfig-server-config.ps1", import.meta.url), "utf8");
  assert.match(script, /\+ \$CoverageArgs/);
  assert.match(script, /Resolve-SonarCoverageArgs[^]*Resolve-SonarConnection/);
  assert.match(script, /-CoverageArgs \$coverageArgs/);
  assert.match(apply, /Resolve-SonarCoverageArgs[^]*Resolve-SonarConnection/);
  assert.match(apply, /-RequireCoverage:\$RequireCoverage -VerifiedCoverageArtifact:\$VerifiedCoverageArtifact/);
  assert.match(coverage, /sonar\.javascript\.lcov\.reportPaths=\$reportPath/);
  assert.match(coverage, /sonar\.typescript\.lcov\.reportPaths=\$reportPath/);
});

test("offline Git and LCOV provenance fixture rejects stale, missing, modified and untracked evidence", (t) => {
  const probe = spawnSync(shell, ["-NoProfile", "-Command", "exit 0"], { encoding: "utf8" });
  if (probe.error?.code === "ENOENT" && process.platform !== "win32") {
    t.skip("PowerShell unavailable on this non-Windows runner");
    return;
  }
  assert.ifError(probe.error);
  assert.equal(probe.status, 0);
  const tempBase = resolve(tmpdir());
  const root = mkdtempSync(join(tempBase, "xconfig-sonar-cov-fixture-"));
  assert.ok(resolve(root).startsWith(tempBase + sep + "xconfig-sonar-cov-fixture-"));
  const file = (name) => join(root, name);
  try {
    mkdirSync(file("src"));
    mkdirSync(file("coverage"));
    writeFileSync(file("src/a.js"), "export const a = 1;\n");
    writeFileSync(file("package.json"), '{"name":"synthetic-only"}\n');
    writeFileSync(file(".gitignore"), "/coverage/\n");
    writeFileSync(file("coverage/empty-git-config"), "");
    const cleanEnv = { ...process.env, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: file("coverage/empty-git-config") };
    for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OBJECT_DIRECTORY", "GIT_COMMON_DIR"]) delete cleanEnv[key];
    const git = (...args) => {
      const result = spawnSync("git", ["-C", root, ...args], { encoding: "utf8", env: cleanEnv });
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr);
      return result.stdout.trim();
    };
    git("init", "-q");
    git("add", "src/a.js", "package.json", ".gitignore");
    git("-c", "user.name=Coverage Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "Synthetic fixture only");
    const head = git("rev-parse", "HEAD");
    const invoke = (...flags) => {
      const result = spawnSync(shell, ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", fixture,
        "-RepoRoot", root, "-HelperPath", helper, ...flags], { encoding: "utf8", env: cleanEnv, timeout: 15000 });
      assert.ifError(result.error);
      return { status: result.status, output: result.stdout + result.stderr };
    };
    const accepted = (expected, ...flags) => {
      const result = invoke(...flags);
      assert.equal(result.status, 0, result.output);
      assert.match(result.output, expected);
      assert.match(result.output, /sonar\.typescript\.lcov\.reportPaths=/);
    };
    const rejected = (expected, ...flags) => {
      const result = invoke(...flags);
      assert.notEqual(result.status, 0, result.output);
      assert.match(result.output, expected);
      assert.equal(result.output.includes(String.fromCharCode(27)), false, "rejection diagnostic must not use terminal formatting");
      assert.equal(result.output.trim().split(/\r?\n/).length, 1, "rejection diagnostic must be one raw line");
      assert.doesNotMatch(result.output, verifiedArgs);
    };
    const bundle = (contents = report, revision = head, manifestPath = "coverage/lcov.info") => {
      writeFileSync(file("coverage/lcov.info"), contents);
      writeFileSync(file("coverage/commit.txt"), revision + "\n");
      writeFileSync(file("coverage/SHA256SUMS"), createHash("sha256").update(contents).digest("hex") + "  " + manifestPath + "\n");
    };
    const flags = ["-VerifiedCoverageArtifact", "-RequireCoverage"];
    accepted(skipArgs);
    rejected(/missing/i, "-RequireCoverage");
    bundle();
    rejected(/artifact source is unverified/i);
    accepted(verifiedArgs, ...flags);
    unlinkSync(file("coverage/commit.txt"));
    rejected(/incomplete/i, ...flags);
    bundle(report, "0".repeat(40));
    rejected(/different Git revision/i, ...flags);
    bundle();
    writeFileSync(file("coverage/lcov.info"), report + "tampered\n");
    rejected(/SHA-256 does not match/i, ...flags);
    bundle(report, head, "other.info");
    rejected(/identify exactly/i, ...flags);
    bundle(report.replace("src/a.js", "src/missing.js"));
    rejected(/unresolved source path/i, ...flags);
    bundle(report + report);
    rejected(/duplicate/i, ...flags);
    bundle();
    writeFileSync(file("src/a.js"), "export const a = 2;\n");
    rejected(/clean checkout/i, ...flags);
    writeFileSync(file("src/a.js"), "export const a = 1;\n");
    writeFileSync(file("package.json"), '{"name":"changed"}\n');
    rejected(/clean checkout/i, ...flags);
    writeFileSync(file("package.json"), '{"name":"synthetic-only"}\n');
    writeFileSync(file("src/untracked.js"), "export const b = 2;\n");
    rejected(/clean checkout/i, ...flags);
    unlinkSync(file("src/untracked.js"));
    accepted(verifiedArgs, ...flags);
    unlinkSync(file("coverage/lcov.info"));
    writeFileSync(file("coverage/.sonar-no-verified-report.lcov"), "unexpected\n");
    rejected(/reserved no-coverage path/i);
  } finally {
    if (existsSync(root) && resolve(root).startsWith(tempBase + sep + "xconfig-sonar-cov-fixture-")) {
      rmSync(root, { recursive: true, force: true });
    }
  }
});
