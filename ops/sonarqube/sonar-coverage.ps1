# Only import a verified LCOV report from the exact clean checked-out revision.
$script:SonarLcovReport = "coverage/lcov.info"
$script:SonarLcovAbsentReport = "coverage/.sonar-no-verified-report.lcov"

function Get-SonarCoveragePaths {
  param([string]$RepoRoot)

  return @{
    Directory = Join-Path $RepoRoot "coverage"
    Report = Join-Path $RepoRoot $script:SonarLcovReport
    AbsentReport = Join-Path $RepoRoot $script:SonarLcovAbsentReport
    Commit = Join-Path $RepoRoot "coverage/commit.txt"
    Hash = Join-Path $RepoRoot "coverage/SHA256SUMS"
  }
}

function Assert-PlainCoveragePath {
  param([string]$Path, [switch]$File)

  $item = Get-Item -LiteralPath $Path -Force -ErrorAction Stop
  if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
      ($File -and ($item.PSIsContainer -or $item.Length -eq 0)) -or
      (-not $File -and -not $item.PSIsContainer)) {
    throw "Coverage evidence must use nonempty regular files, not links."
  }
}

function Assert-SonarCoverageProvenance {
  param([string]$RepoRoot, [hashtable]$Paths)

  foreach ($path in @($Paths.Report, $Paths.Commit, $Paths.Hash)) {
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
      throw "Coverage evidence is incomplete: report, commit.txt and SHA256SUMS are required."
    }
    Assert-PlainCoveragePath -Path $path -File
  }

  $head = (& git -C $RepoRoot rev-parse --verify HEAD | Out-String).Trim()
  if ($LASTEXITCODE -ne 0 -or $head -notmatch '^(?:[0-9a-f]{40}|[0-9a-f]{64})$') {
    throw "Cannot verify the checked-out Git revision for coverage."
  }

  $commit = (Get-Content -LiteralPath $Paths.Commit -Raw).Trim()
  if ($commit -ne $head) {
    throw "Coverage artifact belongs to a different Git revision."
  }

  # Full clean tracked/nonignored tree covers src, tests, scripts, loader,
  # package/lockfile, configuration and CI inputs without maintaining a fragile list.
  $status = @(& git -C $RepoRoot status --porcelain=v1 --untracked-files=all)
  if ($LASTEXITCODE -ne 0 -or $status.Count -ne 0) {
    throw "Coverage artifact requires a clean checkout of its exact revision."
  }

  $manifest = (Get-Content -LiteralPath $Paths.Hash -Raw).Trim()
  $entry = [regex]::Match($manifest, '^(?<sha>[0-9A-Fa-f]{64}) [ *]coverage/lcov\.info$')
  if (-not $entry.Success) {
    throw "Coverage SHA256SUMS must identify exactly coverage/lcov.info."
  }
  $algorithm = [Security.Cryptography.SHA256]::Create()
  $stream = [IO.File]::OpenRead($Paths.Report)
  try {
    $actual = [BitConverter]::ToString($algorithm.ComputeHash($stream)).Replace("-", "")
  } finally {
    $stream.Dispose()
    $algorithm.Dispose()
  }
  if ($entry.Groups["sha"].Value -ne $actual) {
    throw "Coverage report SHA-256 does not match its manifest."
  }

  $content = Get-Content -LiteralPath $Paths.Report -Raw -Encoding UTF8
  $sources = [regex]::Matches($content, '(?m)^SF:(?<path>[^\r\n]+)\r?$')
  $endings = [regex]::Matches($content, '(?m)^end_of_record\r?$')
  if ($sources.Count -eq 0 -or $endings.Count -ne $sources.Count -or
      $content -notmatch '(?m)^DA:\d+,\d+') {
    throw "Coverage report is empty or incomplete."
  }
  $seen = @{}
  foreach ($source in $sources) {
    $sourcePath = $source.Groups["path"].Value
    if ($sourcePath -notmatch '^src/[^\\]+\.(?:js|mjs|cjs|ts)$' -or
        $sourcePath.Split("/") -contains ".." -or $sourcePath.Split("/") -contains "." -or
        $sourcePath.Split("/") -contains "" -or $seen.ContainsKey($sourcePath) -or
        -not (Test-Path -LiteralPath (Join-Path $RepoRoot $sourcePath) -PathType Leaf)) {
      throw "Coverage report contains an unexpected, duplicate or unresolved source path."
    }
    $seen[$sourcePath] = $true
  }
}

function Resolve-SonarCoverageArgs {
  param([string]$RepoRoot, [switch]$RequireCoverage, [switch]$VerifiedCoverageArtifact)

  $paths = Get-SonarCoveragePaths -RepoRoot $RepoRoot
  if (Test-Path -LiteralPath $paths.Directory) {
    Assert-PlainCoveragePath -Path $paths.Directory
  }

  $hasReport = Test-Path -LiteralPath $paths.Report
  if ($hasReport) {
    # Never allow an unverified default LCOV file to be picked up implicitly.
    if (-not $VerifiedCoverageArtifact) {
      throw "Coverage report exists but its trusted artifact source is unverified. Move it out of the default path or verify its provenance."
    }
    Assert-SonarCoverageProvenance -RepoRoot $RepoRoot -Paths $paths
    Write-Host "Verified exact-revision LCOV report will be imported."
    $reportPath = $script:SonarLcovReport
  } else {
    if ($RequireCoverage -or $VerifiedCoverageArtifact) {
      throw "Required verified coverage/lcov.info is missing."
    }
    if (Test-Path -LiteralPath $paths.AbsentReport) {
      throw "Reserved no-coverage path unexpectedly exists; refusing analysis."
    }
    Write-Host "No verified LCOV report present. Analysis will not import coverage."
    $reportPath = $script:SonarLcovAbsentReport
  }

  # SonarJS merges the deprecated TS alias with the JS setting.
  # Explicitly override both to prevent inherited settings importing unrelated reports.
  return @("-Dsonar.javascript.lcov.reportPaths=$reportPath", "-Dsonar.typescript.lcov.reportPaths=$reportPath")
}
