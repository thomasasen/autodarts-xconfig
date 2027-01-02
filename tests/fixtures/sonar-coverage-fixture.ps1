param(
  [string]$RepoRoot,
  [string]$HelperPath,
  [switch]$RequireCoverage,
  [switch]$VerifiedCoverageArtifact
)
$ErrorActionPreference = 'Stop'
. $HelperPath
Resolve-SonarCoverageArgs -RepoRoot $RepoRoot -RequireCoverage:$RequireCoverage -VerifiedCoverageArtifact:$VerifiedCoverageArtifact
