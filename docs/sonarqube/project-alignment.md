# SonarQube project alignment

The permanent analysis key is `autodarts-xconfig`. The legacy `xConfig` project
must remain intact until the new project and its quality gate have been verified
and deletion has been separately approved. The server URL and token are private;
do not put them in the repository or CLI arguments.

## Normal local analysis

Set `SONARQUBE_URL` and `SONARQUBE_TOKEN` (or `SONAR_HOST_URL` and `SONAR_TOKEN`)
in the current environment, or supply them privately in the existing local Codex
SonarQube MCP configuration. Supply complete URL/token pairs from the same source:
explicit parameters (both or neither), the SONARQUBE environment pair, the SONAR
scanner environment pair, then a complete local Codex pair. Incomplete pairs are
rejected rather than mixed. Use a project-scoped analysis token. HTTPS is required
by default. For an explicitly trusted private-address/loopback HTTP server
only, set `SONARQUBE_ALLOW_TRUSTED_HTTP=1` privately or pass `-AllowTrustedHttp`;
this acknowledges that HTTP transmits credentials without TLS. Public HTTP or
HTTP hostnames other than localhost are rejected even with the opt-in. The supported
normal entrypoint is:

```powershell
npm run sonar
# Explicit alternate project for controlled diagnostics:
npm run sonar -- -ProjectKey example-project
```

All three scanner backends are given the same explicit project key and wait for
the quality gate. Normal analysis does not apply or change server configuration.
The legacy `-SkipServerConfig` flag remains accepted; default is now already skip.
The PATH scanner is preferred, followed by a locally provisioned Docker image
(`sonarsource/sonar-scanner-cli`), then a locally installed npm scanner.
Provision and review scanner versions separately; the script never pulls an
image or installs an npm package while a token is present.

To retrieve current open issues without changing them:

```powershell
.\scripts\fetch-sonar-issues.ps1
```

## Verified runtime coverage

The CI runtime tests can publish the separate artifact
`runtime-coverage-<exact commit SHA>`. Verify it comes from the successful
trusted release workflow run for the checked-out commit, then extract the
three files into `coverage/`: `lcov.info`, `commit.txt`, `SHA256SUMS`.
The digest and commit prove consistency, not origin: verify the source
workflow/run before using the explicit attestation flag. An equivalent local
full-suite report may be used only with independently verified exact-revision
provenance and the same three files. A smoke/subset report is not equivalent.

```powershell
npm run sonar -- -VerifiedCoverageArtifact -RequireCoverage
```

The runner validates the exact Git HEAD, clean tracked/nonignored working tree
(including source, tests, tooling and package/lockfile inputs), manifest path,
SHA-256 and LCOV file mapping before starting a scanner or optional admin
operation. The verified relative report path is passed explicitly to every
backend, including Docker; the deprecated TypeScript alias is also overridden
to prevent merging with inherited reports.

If no report is present, normal analysis proceeds without importing coverage,
using an explicitly absent reserved report path. `-RequireCoverage` fails if
the report is absent. If the default report file exists but provenance is
missing, unverified or inconsistent, even a normal scan stops rather than
risking stale import (move the report out of the default path without deleting
it, or supply valid verified evidence). Do not concurrently change the checkout
or artifact while analysis is running. No coverage exclusions or gate
thresholds are changed by this option. Sonar's reported coverage is authoritative
after the analysis; a subset smoke or domain floor is not total-project coverage.

## Explicit shared administration

The older administrative helper adjusts shared quality-profile rules and quality
gate conditions, which may affect other projects using those objects (including
the retained legacy project). Do not run it during a normal scan or migration.
Review assignments, current rules/gate and all users of the shared objects first.
Only with separate approval and an appropriate admin token, use
`-ApplyServerConfig` on the scanner runner or `-ConfirmSharedConfig` on the
administrative helper. Its optional `-RunAnalysis` forwards the same project key
to the normal scanner. Do not silently relax quality gates or rules.

## VS Code

The committed SonarQube for IDE connection ID is `autodarts-sonarqube`, project
key `autodarts-xconfig`. In your local VS Code SonarQube for IDE settings,
create/rename the connection with that ID and privately enter the verified server
URL and an appropriate token. Existing workstation-local connections need the
new binding; do not commit their LAN address or credential. Verify that the
connection resolves to the new project.

## GitHub CI (coverage artifact, no server access)

The GitHub-hosted release validation workflow produces the commit-bound LCOV artifact described above. It does not run the private-network SonarQube scanner or receive its credentials.
A private-network scanner can be integrated only after a trusted dedicated
runner is verified and approved. Restrict its use to trusted protected-branch
code or explicitly approved internal jobs; never expose it or the token to
fork/PR code. Use a project-scoped token and privately configured URL in scoped
GitHub secrets; never print them. The current local pre-tag gate remains
mandatory and no CI gate is bypassed.