import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { resolveTrustedExecutable, verifyInstalledExecutable } from "../../scripts/resolve-trusted-executable.mjs";

const executableName = (name) => process.platform === "win32" ? `${name}.exe` : name;
const installedEnvironment = { ...process.env, XCONFIG_GIT_EXE: "", XCONFIG_FFMPEG_EXE: "" };

function temporaryDirectory(t) {
  const directory = mkdtempSync(path.join(tmpdir(), "xconfig-trusted-tools-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test("trusted resolver ignores PATH and rejects unsupported tool names", (t) => {
  const directory = temporaryDirectory(t);
  const counterfeit = path.join(directory, executableName("git"));
  writeFileSync(counterfeit, "this is not Git", { mode: 0o700 });
  const actual = resolveTrustedExecutable("git", installedEnvironment);
  assert.ok(path.isAbsolute(actual));
  assert.notEqual(actual, realpathSync(counterfeit));
  assert.equal(resolveTrustedExecutable("git", { ...installedEnvironment, PATH: directory, ProgramFiles: directory, LOCALAPPDATA: directory }), actual);
  assert.throws(() => resolveTrustedExecutable("constructor", installedEnvironment), /Unsupported executable/);
});

test("operator override must be absolute, existing, correct tool, and not a directory", (t) => {
  const directory = temporaryDirectory(t);
  const executable = path.join(directory, executableName("ffmpeg"));
  writeFileSync(executable, "fixture only, never executed", { mode: 0o700 });
  assert.equal(resolveTrustedExecutable("ffmpeg", { XCONFIG_FFMPEG_EXE: executable }), realpathSync(executable));
  for (const invalid of [executableName("ffmpeg"), path.join(directory, executableName("git")), directory]) {
    assert.throws(() => resolveTrustedExecutable("ffmpeg", { XCONFIG_FFMPEG_EXE: invalid }), /trusted absolute executable/);
  }
  assert.throws(() => resolveTrustedExecutable("git", { ...installedEnvironment, XCONFIG_GIT_EXE: executable }), /trusted absolute executable/);
});

test("changelog check still succeeds with an untrusted executable on PATH", (t) => {
  const directory = temporaryDirectory(t);
  writeFileSync(path.join(directory, executableName("git")), "not a Git binary", { mode: 0o700 });
  const script = fileURLToPath(new URL("../../scripts/check-changelog-consistency.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [script], { cwd: directory, encoding: "utf8", env: { ...installedEnvironment, PATH: directory } });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /Changelog check passed: package=\d+\.\d+\.\d+, head=\d+\.\d+\.\d+/);
});

test("default executable containment rejects a redirected installation directory", (t) => {
  const directory = temporaryDirectory(t);
  const installed = path.join(directory, "installed");
  const outside = path.join(directory, "outside");
  mkdirSync(installed);
  mkdirSync(outside);
  const real = path.join(outside, executableName("git"));
  writeFileSync(real, "fixture only", { mode: 0o700 });
  // Windows junctions do not require developer-mode file symlink permission.
  const link = path.join(installed, "redirected");
  symlinkSync(outside, link, process.platform === "win32" ? "junction" : "dir");
  const redirected = path.join(link, executableName("git"));
  assert.equal(verifyInstalledExecutable(redirected, "git", [installed]), null);
  assert.equal(verifyInstalledExecutable(redirected, "git", [outside]), realpathSync(real));
});
