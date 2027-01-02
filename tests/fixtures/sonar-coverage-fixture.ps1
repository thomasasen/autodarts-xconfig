param(
  [string]$RepoRoot,
  [string]$HelperPath,
  [switch]$RequireCoverage,
  [switch]$VerifiedCoverageArtifact
)
$ErrorActionPreference = 'Stop'
. $HelperPath
try {
  Resolve-SonarCoverageArgs -RepoRoot $RepoRoot -RequireCoverage:$RequireCoverage -VerifiedCoverageArtifact:$VerifiedCoverageArtifact
} catch {
  # Stable fixture protocol: no host-specific ANSI color, line wrapping or error view.
  [Console]::Error.WriteLine($_.Exception.Message)
  exit 1
}
