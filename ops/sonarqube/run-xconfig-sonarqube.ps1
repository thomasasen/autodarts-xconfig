param(
  [string]$SonarQubeUrl,
  [string]$SonarQubeToken,
  [switch]$AllowTrustedHttp,
  [string]$ProjectKey = "autodarts-xconfig",
  [switch]$ApplyServerConfig,
  [switch]$SkipServerConfig,
  [switch]$RequireCoverage,
  [switch]$VerifiedCoverageArtifact,
  [switch]$SkipAnalysis
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "sonar-connection.ps1")
. (Join-Path $PSScriptRoot "sonar-coverage.ps1")
Assert-SonarProjectKey -Key $ProjectKey
if ($ApplyServerConfig -and $SkipServerConfig) {
  throw "ApplyServerConfig and SkipServerConfig cannot be combined."
}
if ($SkipAnalysis -and ($RequireCoverage -or $VerifiedCoverageArtifact)) {
  throw "Coverage validation requires an analysis; SkipAnalysis is incompatible."
}
if ($SkipAnalysis -and -not $ApplyServerConfig) {
  Write-Host "No analysis or server configuration requested."
  return
}

function Invoke-Scanner {
  param(
    [string]$BaseUrl,
    [string]$Token,
    [string]$Key,
    [string[]]$CoverageArgs
  )

  $repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
  $previousHostUrl = $env:SONAR_HOST_URL
  $previousToken = $env:SONAR_TOKEN
  $scannerArgs = @("-Dsonar.projectKey=$Key", "-Dsonar.qualitygate.wait=true") + $CoverageArgs

  Push-Location -LiteralPath $repoRoot
  try {
    $env:SONAR_HOST_URL = $BaseUrl
    $env:SONAR_TOKEN = $Token

    $scanner = Get-Command sonar-scanner -CommandType Application -ErrorAction SilentlyContinue
    if ($scanner) {
      Write-Host "Running SonarQube analysis with sonar-scanner on PATH."
      & $scanner.Source @scannerArgs
      if ($LASTEXITCODE -ne 0) {
        throw "SonarQube scanner failed with exit code $LASTEXITCODE."
      }
      return
    }

    $docker = Get-Command docker -CommandType Application -ErrorAction SilentlyContinue
    if ($docker) {
      Write-Host "Running SonarQube analysis with a preinstalled Docker scanner."
      & $docker.Source run --rm --pull=never `
        -e SONAR_HOST_URL `
        -e SONAR_TOKEN `
        -v "$($repoRoot):/usr/src" `
        sonarsource/sonar-scanner-cli `
        @scannerArgs
      if ($LASTEXITCODE -ne 0) {
        throw "SonarQube Docker scanner failed with exit code $LASTEXITCODE."
      }
      return
    }

    # Prefer the Windows command shim; never install a new package with credentials loaded.
    $npx = Get-Command npx.cmd -CommandType Application -ErrorAction SilentlyContinue
    if (-not $npx) {
      $npx = Get-Command npx -CommandType Application -ErrorAction SilentlyContinue
    }
    if ($npx) {
      Write-Host "Running SonarQube analysis with preinstalled npx sonarqube-scanner."
      & ($npx.Source) --no-install sonarqube-scanner @scannerArgs
      if ($LASTEXITCODE -ne 0) {
        throw "SonarQube npx scanner failed with exit code $LASTEXITCODE."
      }
      return
    }

    throw "No preinstalled SonarQube scanner runner is available. Provision a trusted scanner first."
  } finally {
    $env:SONAR_HOST_URL = $previousHostUrl
    $env:SONAR_TOKEN = $previousToken
    Pop-Location
  }
}

$coverageArgs = @()
if (-not $SkipAnalysis) {
  $repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
  $coverageArgs = @(Resolve-SonarCoverageArgs -RepoRoot $repoRoot -RequireCoverage:$RequireCoverage -VerifiedCoverageArtifact:$VerifiedCoverageArtifact)
}
$explicitConnection = $PSBoundParameters.ContainsKey("SonarQubeUrl") -or $PSBoundParameters.ContainsKey("SonarQubeToken")
$connection = Resolve-SonarConnection -Url $SonarQubeUrl -Token $SonarQubeToken -ExplicitConnection:$explicitConnection -AllowTrustedHttp:$AllowTrustedHttp
Write-Host "Using privately configured SonarQube server for project '$ProjectKey'."
if ($ApplyServerConfig) {
  & (Join-Path $PSScriptRoot "apply-xconfig-server-config.ps1") `
    -SonarQubeUrl $connection.Url `
    -SonarQubeToken $connection.Token `
    -ProjectKey $ProjectKey `
    -ConfirmSharedConfig -AllowTrustedHttp:$AllowTrustedHttp | Out-Host
}

if (-not $SkipAnalysis) {
  Invoke-Scanner -BaseUrl $connection.Url -Token $connection.Token -Key $ProjectKey -CoverageArgs $coverageArgs
}
