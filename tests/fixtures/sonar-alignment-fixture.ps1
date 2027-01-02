# Offline fixture: mock scanner discovery and HTTP. Never reads real credentials or network.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$runner = Join-Path $root 'ops\sonarqube\run-xconfig-sonarqube.ps1'
$apply = Join-Path $root 'ops\sonarqube\apply-xconfig-server-config.ps1'
$fetch = Join-Path $root 'scripts\fetch-sonar-issues.ps1'
$fixtureUrl = 'https://sonar.invalid'
$fixtureToken = 'fixture-token-only'
$env:SONAR_HOST_URL = 'unchanged-host'
$env:SONAR_TOKEN = 'unchanged-token'
$global:fixtureBackend = ''
$global:fixtureScannerCalls = @()
$global:fixtureHttpCalls = @()

function Assert-Fixture {
  param([bool]$Condition, [string]$Message)
  if (-not $Condition) { throw $Message }
}

function global:Get-Command {
  param([string]$Name, $CommandType, $ErrorAction)
  $selected = switch ($global:fixtureBackend) {
    'path' { 'sonar-scanner' }
    'docker' { 'docker' }
    'npx' { 'npx.cmd' }
  }
  if ($Name -eq $selected) { return [pscustomobject]@{ Source = 'Invoke-FixtureScanner' } }
}

function global:Invoke-FixtureScanner {
  $global:fixtureScannerCalls += ,@($args)
  Assert-Fixture ($env:SONAR_HOST_URL -eq $fixtureUrl) 'Scanner URL not passed by environment'
  Assert-Fixture ($env:SONAR_TOKEN -eq $fixtureToken) 'Scanner token not passed by environment'
  Assert-Fixture ((Get-Location).Path -eq $root) 'Scanner did not use repository root'
  $global:LASTEXITCODE = 0
}

function global:Invoke-RestMethod {
  param($Headers, [string]$Method = 'Get', [string]$Uri, $Body, $ContentType)
  Assert-Fixture ($Uri.StartsWith($fixtureUrl)) 'Unexpected URI (network prohibited in fixture)'
  $global:fixtureHttpCalls += [pscustomobject]@{ Method = $Method; Uri = $Uri; Body = $Body }
  if ($Uri.Contains('/api/qualityprofiles/search')) {
    return @{ profiles = @([pscustomobject]@{ language = 'js'; name = 'autodarts-xconfig JS'; key = 'fixture-profile'; activeRuleCount = 1 }) }
  }
  if ($Uri.Contains('/api/qualitygates/show')) { return @{ conditions = @() } }
  if ($Uri.Contains('/api/issues/search')) { return @{ total = 0; issues = @() } }
  return @{}
}

foreach ($backend in @('path', 'docker', 'npx')) {
  $global:fixtureBackend = $backend
  foreach ($project in @('autodarts-xconfig', 'fixture:other-project')) {
    $global:fixtureScannerCalls = @()
    $global:fixtureHttpCalls = @()
    if ($project -eq 'autodarts-xconfig') {
      & $runner -SonarQubeUrl $fixtureUrl -SonarQubeToken $fixtureToken
    } else {
      & $runner -SonarQubeUrl $fixtureUrl -SonarQubeToken $fixtureToken -ProjectKey $project
    }
    Assert-Fixture ($global:fixtureScannerCalls.Count -eq 1) "Expected one scanner call for $backend"
    $actual = @($global:fixtureScannerCalls[0])
    Assert-Fixture (@($actual | Where-Object { $_ -eq "-Dsonar.projectKey=$project" }).Count -eq 1) 'Project key not forwarded exactly once'
    Assert-Fixture ($actual -contains '-Dsonar.qualitygate.wait=true') 'Quality gate wait missing'
    Assert-Fixture ($actual -contains '-Dsonar.javascript.lcov.reportPaths=coverage/.sonar-no-verified-report.lcov') 'Missing safe JS coverage override'
    Assert-Fixture ($actual -contains '-Dsonar.typescript.lcov.reportPaths=coverage/.sonar-no-verified-report.lcov') 'Missing safe TS alias override'
    Assert-Fixture ($global:fixtureHttpCalls.Count -eq 0) 'Normal scan attempted admin HTTP'
    Assert-Fixture (-not ($actual -join ' ').Contains($fixtureToken)) 'Token leaked into scanner arguments'
    if ($backend -eq 'docker') {
      Assert-Fixture ($actual -contains 'SONAR_TOKEN') 'Docker did not inherit token by name'
      Assert-Fixture ($actual -contains 'SONAR_HOST_URL') 'Docker did not inherit URL by name'
      Assert-Fixture ($actual -contains '--pull=never') 'Docker is allowed to pull with credentials'
    }
    if ($backend -eq 'npx') { Assert-Fixture ($actual -contains '--no-install') 'npx is allowed to install with credentials' }
    Assert-Fixture ($env:SONAR_HOST_URL -eq 'unchanged-host') 'Host environment not restored'
    Assert-Fixture ($env:SONAR_TOKEN -eq 'unchanged-token') 'Token environment not restored'
  }
}

$global:fixtureBackend = 'path'
$global:fixtureHttpCalls = @()
$global:fixtureScannerCalls = @()
$blocked = $false
try { & $apply -SonarQubeUrl $fixtureUrl -SonarQubeToken $fixtureToken } catch { $blocked = $_.Exception.Message -like '*ConfirmSharedConfig*' }
Assert-Fixture $blocked 'Direct administrative apply lacked explicit opt-in guard'
Assert-Fixture ($global:fixtureHttpCalls.Count -eq 0) 'Guard allowed unauthorized requests'

& $apply -SonarQubeUrl $fixtureUrl -SonarQubeToken $fixtureToken -ProjectKey 'fixture:other-project' -ConfirmSharedConfig -RunAnalysis | Out-Null
Assert-Fixture ($global:fixtureScannerCalls.Count -eq 1) 'Apply -RunAnalysis failed to delegate scanner'
Assert-Fixture ($global:fixtureScannerCalls[0] -contains '-Dsonar.projectKey=fixture:other-project') 'Apply -RunAnalysis used wrong project'
Assert-Fixture (@($global:fixtureHttpCalls | Where-Object { $_.Method -eq 'Post' }).Count -gt 0) 'Fixture did not exercise explicit admin path'
Assert-Fixture (@($global:fixtureHttpCalls | Where-Object { $_.Uri -like '*project=fixture%3Aother-project*' }).Count -gt 0) 'Profile lookup did not encode project key'

$global:fixtureHttpCalls = @()
$global:fixtureScannerCalls = @()
& $runner -SonarQubeUrl $fixtureUrl -SonarQubeToken $fixtureToken -ProjectKey 'fixture:other-project' -ApplyServerConfig -SkipAnalysis
Assert-Fixture ($global:fixtureScannerCalls.Count -eq 0) 'SkipAnalysis unexpectedly ran scanner'
Assert-Fixture (@($global:fixtureHttpCalls | Where-Object { $_.Method -eq 'Post' }).Count -gt 0) 'Explicit runner admin apply did not run'

$global:fixtureHttpCalls = @()
& $fetch -SonarQubeUrl $fixtureUrl -SonarQubeToken $fixtureToken -ProjectKey 'fixture:other-project'
Assert-Fixture ($global:fixtureHttpCalls.Count -eq 1) 'Issue fetch must make one read request'
Assert-Fixture ($global:fixtureHttpCalls[0].Method -eq 'Get') 'Issue fetch used mutation'
Assert-Fixture ($global:fixtureHttpCalls[0].Uri.Contains('projects=fixture%3Aother-project')) 'Issue fetch wrong project'

$blocked = $false
try { & $runner -SonarQubeUrl $fixtureUrl -SonarQubeToken $fixtureToken -ProjectKey 'bad key' } catch { $blocked = $_.Exception.Message -like '*Invalid SonarQube project key*' }
Assert-Fixture $blocked 'Invalid project key not rejected'
$blocked = $false
try { & $runner -SonarQubeUrl $fixtureUrl -SonarQubeToken $fixtureToken -ApplyServerConfig -SkipServerConfig } catch { $blocked = $_.Exception.Message -like '*cannot be combined*' }
Assert-Fixture $blocked 'Conflicting admin flags not rejected'
# Credentials must remain paired; these synthetic values never reach network.
. (Join-Path $root 'ops\sonarqube\sonar-connection.ps1')
$env:SONARQUBE_ALLOW_TRUSTED_HTTP = $null
$env:SONARQUBE_URL = $fixtureUrl
$env:SONARQUBE_TOKEN = $fixtureToken
$env:SONAR_HOST_URL = 'https://other.invalid'
$env:SONAR_TOKEN = 'other-fixture-token'
$global:fixtureHttpCalls = @()
$global:fixtureScannerCalls = @()
foreach ($entry in @($runner, $fetch, $apply)) {
  $params = @{ SonarQubeUrl = 'https://other.invalid' }
  if ($entry -eq $apply) { $params.ConfirmSharedConfig = $true }
  $blocked = $false
  try { & $entry @params } catch { $blocked = $_.Exception.Message -like '*must be supplied together*' }
  Assert-Fixture $blocked 'Alternate explicit host reused a configured credential'
  $params = @{ SonarQubeToken = 'other-fixture-token' }
  if ($entry -eq $apply) { $params.ConfirmSharedConfig = $true }
  $blocked = $false
  try { & $entry @params } catch { $blocked = $_.Exception.Message -like '*must be supplied together*' }
  Assert-Fixture $blocked 'Explicit token reused a configured host'

  $params = @{ SonarQubeUrl = 'http://127.0.0.1'; SonarQubeToken = $fixtureToken }
  if ($entry -eq $apply) { $params.ConfirmSharedConfig = $true }
  $blocked = $false
  try { & $entry @params } catch { $blocked = $_.Exception.Message -like '*Plain HTTP is blocked*' }
  Assert-Fixture $blocked 'Entry point accepted HTTP without explicit opt-in'
}
Assert-Fixture ($global:fixtureHttpCalls.Count -eq 0 -and $global:fixtureScannerCalls.Count -eq 0) 'Credential rejection happened after an outbound call'

$pair = Resolve-SonarConnection
Assert-Fixture ($pair.Url -eq $fixtureUrl -and $pair.Token -eq $fixtureToken) 'Canonical environment pair not preserved'
$env:SONARQUBE_TOKEN = $null
$blocked = $false
try { Resolve-SonarConnection | Out-Null } catch { $blocked = $_.Exception.Message -like '*Incomplete*pair*' }
Assert-Fixture $blocked 'Incomplete environment pair was mixed with another source'
$env:SONARQUBE_URL = $null
$pair = Resolve-SonarConnection
Assert-Fixture ($pair.Url -eq 'https://other.invalid' -and $pair.Token -eq 'other-fixture-token') 'Scanner environment pair not preserved'

$env:SONAR_HOST_URL = $null
$env:SONAR_TOKEN = $null
$global:fixtureConfig = @{ SONARQUBE_URL = $fixtureUrl; SONARQUBE_TOKEN = $fixtureToken }
function global:Read-CodexSonarQubeEnv { return $global:fixtureConfig }
$pair = Resolve-SonarConnection
Assert-Fixture ($pair.Url -eq $fixtureUrl -and $pair.Token -eq $fixtureToken) 'Local Codex pair not preserved'
$global:fixtureConfig = @{ SONARQUBE_URL = $fixtureUrl; SONAR_TOKEN = $fixtureToken }
$blocked = $false
try { Resolve-SonarConnection | Out-Null } catch { $blocked = $_.Exception.Message -like '*Incomplete*pair*' }
Assert-Fixture $blocked 'Incomplete Codex pair was mixed with different credential fields'

$pair = Resolve-SonarConnection -Url 'http://127.0.0.1' -Token $fixtureToken -AllowTrustedHttp
Assert-Fixture ($pair.Url -eq 'http://127.0.0.1') 'Trusted loopback opt-in rejected'
$env:SONARQUBE_ALLOW_TRUSTED_HTTP = '1'
$pair = Resolve-SonarConnection -Url 'http://192.168.10.10' -Token $fixtureToken
Assert-Fixture ($pair.Url -eq 'http://192.168.10.10') 'Trusted private environment opt-in rejected'
foreach ($badUrl in @('http://8.8.8.8','http://untrusted.invalid')) {
  $blocked = $false
  try { Resolve-SonarConnection -Url $badUrl -Token $fixtureToken -AllowTrustedHttp | Out-Null } catch { $blocked = $_.Exception.Message -like '*Plain HTTP is blocked*' }
  Assert-Fixture $blocked 'Opt-in accepted publicly addressed or unverified HTTP host'
}

Write-Output 'Sonar fixture: all assertions passed'
