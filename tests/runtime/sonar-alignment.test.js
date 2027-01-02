import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const read = (file) => readFileSync(new URL("../../" + file, import.meta.url), "utf8");

test("permanent project key and private IDE binding agree", () => {
  assert.match(read("sonar-project.properties"), /^sonar\.projectKey=autodarts-xconfig$/m);
  const ide = JSON.parse(read(".vscode/settings.json"));
  assert.deepEqual(ide["sonarlint.connectedMode.project"], {
    connectionId: "autodarts-sonarqube",
    projectKey: "autodarts-xconfig",
  });
  for (const file of [
    "ops/sonarqube/run-xconfig-sonarqube.ps1",
    "ops/sonarqube/apply-xconfig-server-config.ps1",
    "scripts/fetch-sonar-issues.ps1",
  ]) {
    assert.match(read(file), /\$ProjectKey = "autodarts-xconfig"/);
    assert.doesNotMatch(read(file), /192\.168\.|-e "SONAR_TOKEN=/);
  }
  assert.doesNotMatch(read("AGENTS.md"), /192\.168\./);
});

test("scanner is default non-administrative and all backend invocations forward the key", () => {
  const script = read("ops/sonarqube/run-xconfig-sonarqube.ps1");
  assert.match(script, /if \(\$ApplyServerConfig\) \{\s*&/);
  assert.doesNotMatch(script, /if \(-not \$SkipServerConfig\)/);
  assert.match(script, /-Dsonar\.projectKey=\$Key/);
  assert.match(script, /-Dsonar\.qualitygate\.wait=true/);
  assert.match(script, /\$scanner\.Source @scannerArgs/);
  assert.match(script, /sonarsource\/sonar-scanner-cli `\s*@scannerArgs/);
  assert.match(script, /--no-install sonarqube-scanner @scannerArgs/);
  assert.match(script, /-e SONAR_TOKEN/);
  assert.doesNotMatch(script, /--pull=always|--yes sonarqube-scanner/);
  const apply = read("ops/sonarqube/apply-xconfig-server-config.ps1");
  assert.match(apply, /if \(-not \$ConfirmSharedConfig\) \{\s*throw/);
  assert.match(apply, /if \(\$RunAnalysis\) \{\s*&[^]*?-ProjectKey \$ProjectKey/);
});

test("offline PowerShell scanner and API fixture", (t) => {
  const fixture = fileURLToPath(new URL("../fixtures/sonar-alignment-fixture.ps1", import.meta.url));
  const shell = process.platform === "win32" ? "powershell.exe" : "pwsh";
  const result = spawnSync(shell, ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", fixture], {
    encoding: "utf8",
    timeout: 30000,
  });
  if (result.error?.code === "ENOENT" && process.platform !== "win32") {
    t.skip("PowerShell unavailable on this non-Windows runner; static checks still executed");
    return;
  }
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /Sonar fixture: all assertions passed/);
  assert.doesNotMatch(result.stdout + result.stderr, /fixture-token-only/);
});
