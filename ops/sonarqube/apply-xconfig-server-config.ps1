param(
  [string]$SonarQubeUrl,

  [string]$SonarQubeToken,

  [switch]$AllowTrustedHttp,
  [string]$ProjectKey = "autodarts-xconfig",
  [string]$JsProfileName = "autodarts-xconfig JS",
  [string]$QualityGateName = "autodarts-xconfig",
  [switch]$ConfirmSharedConfig,
  [switch]$RequireCoverage,
  [switch]$VerifiedCoverageArtifact,
  [switch]$RunAnalysis
)

$ErrorActionPreference = "Stop"

if (-not $ConfirmSharedConfig) {
  throw "Explicit -ConfirmSharedConfig is required: this script changes shared quality profiles and gates."
}

. (Join-Path $PSScriptRoot "sonar-connection.ps1")
. (Join-Path $PSScriptRoot "sonar-coverage.ps1")
Assert-SonarProjectKey -Key $ProjectKey
if (-not $RunAnalysis -and ($RequireCoverage -or $VerifiedCoverageArtifact)) {
  throw "Coverage validation requires RunAnalysis."
}
if ($RunAnalysis) {
  $repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
  Resolve-SonarCoverageArgs -RepoRoot $repoRoot -RequireCoverage:$RequireCoverage -VerifiedCoverageArtifact:$VerifiedCoverageArtifact | Out-Null
}


function New-AuthHeader {
  param([string]$Token)

  $pair = "${Token}:"
  $base64 = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes($pair))
  return @{ Authorization = "Basic $base64" }
}

function Invoke-SonarPost {
  param(
    [hashtable]$Headers,
    [string]$BaseUrl,
    [string]$Path,
    [hashtable]$Body
  )

  Invoke-RestMethod -Headers $Headers -Method Post -Uri "$BaseUrl$Path" -Body $Body | Out-Null
}

function Invoke-SonarGet {
  param(
    [hashtable]$Headers,
    [string]$BaseUrl,
    [string]$Path
  )

  Invoke-RestMethod -Headers $Headers -Uri "$BaseUrl$Path"
}

function Set-SonarMultiValue {
  param(
    [hashtable]$Headers,
    [string]$BaseUrl,
    [string]$Project,
    [string]$SettingKey,
    [string[]]$Values
  )

  $parts = @(
    "component=$([uri]::EscapeDataString($Project))",
    "key=$([uri]::EscapeDataString($SettingKey))"
  )

  foreach ($value in $Values) {
    $parts += "values=$([uri]::EscapeDataString($value))"
  }

  $body = [string]::Join("&", $parts)

  Invoke-RestMethod `
    -Headers $Headers `
    -Method Post `
    -ContentType "application/x-www-form-urlencoded" `
    -Uri "$BaseUrl/api/settings/set" `
    -Body $body | Out-Null
}

function Set-SonarGateCondition {
  param(
    [hashtable]$Headers,
    [string]$BaseUrl,
    [string]$GateName,
    [string]$Metric,
    [string]$Op,
    [string]$ErrorThreshold
  )

  $gate = Invoke-SonarGet `
    -Headers $Headers `
    -BaseUrl $BaseUrl `
    -Path "/api/qualitygates/show?name=$([uri]::EscapeDataString($GateName))"

  $existing = @($gate.conditions) | Where-Object { $_.metric -eq $Metric } | Select-Object -First 1

  if ($existing) {
    if ($existing.op -ne $Op -or [string]$existing.error -ne $ErrorThreshold) {
      Invoke-SonarPost -Headers $Headers -BaseUrl $BaseUrl -Path "/api/qualitygates/update_condition" -Body @{
        id = $existing.id
        metric = $Metric
        op = $Op
        error = $ErrorThreshold
      }
    }

    return
  }

  Invoke-SonarPost -Headers $Headers -BaseUrl $BaseUrl -Path "/api/qualitygates/create_condition" -Body @{
    gateName = $GateName
    metric = $Metric
    op = $Op
    error = $ErrorThreshold
  }
}

function Remove-SonarGateConditionsExcept {
  param(
    [hashtable]$Headers,
    [string]$BaseUrl,
    [string]$GateName,
    [string[]]$Metrics
  )

  $gate = Invoke-SonarGet `
    -Headers $Headers `
    -BaseUrl $BaseUrl `
    -Path "/api/qualitygates/show?name=$([uri]::EscapeDataString($GateName))"

  foreach ($condition in @($gate.conditions)) {
    if ($Metrics -contains $condition.metric) {
      continue
    }

    Invoke-SonarPost -Headers $Headers -BaseUrl $BaseUrl -Path "/api/qualitygates/delete_condition" -Body @{
      id = $condition.id
    }
  }
}

$explicitConnection = $PSBoundParameters.ContainsKey("SonarQubeUrl") -or $PSBoundParameters.ContainsKey("SonarQubeToken")
$connection = Resolve-SonarConnection -Url $SonarQubeUrl -Token $SonarQubeToken -ExplicitConnection:$explicitConnection -AllowTrustedHttp:$AllowTrustedHttp
$baseUrl = $connection.Url
$encodedProjectKey = [uri]::EscapeDataString($ProjectKey)
$headers = New-AuthHeader -Token $connection.Token

$profiles = Invoke-SonarGet -Headers $headers -BaseUrl $baseUrl -Path "/api/qualityprofiles/search?project=$encodedProjectKey"
$jsProfile = $profiles.profiles | Where-Object { $_.language -eq "js" -and $_.name -eq $JsProfileName } | Select-Object -First 1

if (-not $jsProfile) {
  throw "JS quality profile '$JsProfileName' for project '$ProjectKey' was not found."
}

$profileKey = $jsProfile.key

Set-SonarMultiValue -Headers $headers -BaseUrl $baseUrl -Project $ProjectKey -SettingKey "sonar.exclusions" -Values @(
  "dist/**",
  "src/legacy-backups/**",
  "src/vendors/anime.min.cjs",
  "src/vendors/canvas-confetti.browser.js",
  "src/vendors/countUp.min.js",
  "src/vendors/odometer.min.js"
)

Set-SonarMultiValue -Headers $headers -BaseUrl $baseUrl -Project $ProjectKey -SettingKey "sonar.cpd.exclusions" -Values @(
  "src/vendors/**",
  "src/legacy-backups/**"
)

Set-SonarMultiValue -Headers $headers -BaseUrl $baseUrl -Project $ProjectKey -SettingKey "sonar.coverage.exclusions" -Values @(
  "loader/**",
  "scripts/**",
  "src/vendors/**",
  "src/legacy-backups/**"
)

$deactivateRules = @(
  "javascript:S2486",
  "javascript:S7764",
  "javascript:S7785",
  "javascript:S7761",
  "javascript:S1940",
  "javascript:S7735"
)

foreach ($rule in $deactivateRules) {
  Invoke-SonarPost -Headers $headers -BaseUrl $baseUrl -Path "/api/qualityprofiles/deactivate_rule" -Body @{
    key = $profileKey
    rule = $rule
  }
}

Invoke-SonarPost -Headers $headers -BaseUrl $baseUrl -Path "/api/qualityprofiles/activate_rule" -Body @{
  key = $profileKey
  rule = "javascript:S1128"
}

Invoke-SonarPost -Headers $headers -BaseUrl $baseUrl -Path "/api/qualityprofiles/activate_rule" -Body @{
  key = $profileKey
  rule = "javascript:S125"
}

Invoke-SonarPost -Headers $headers -BaseUrl $baseUrl -Path "/api/qualityprofiles/activate_rule" -Body @{
  key = $profileKey
  rule = "javascript:S3776"
  severity = "MAJOR"
  params = "threshold=25"
}

Invoke-SonarPost -Headers $headers -BaseUrl $baseUrl -Path "/api/qualityprofiles/activate_rule" -Body @{
  key = $profileKey
  rule = "javascript:S2004"
  severity = "MAJOR"
  params = "max=4"
}

Invoke-SonarPost -Headers $headers -BaseUrl $baseUrl -Path "/api/qualityprofiles/activate_rule" -Body @{
  key = $profileKey
  rule = "javascript:S6582"
  severity = "MINOR"
}

$gate = $null

try {
  $gate = Invoke-SonarGet `
    -Headers $headers `
    -BaseUrl $baseUrl `
    -Path "/api/qualitygates/show?name=$([uri]::EscapeDataString($QualityGateName))"
} catch {
  $gate = $null
}

if (-not $gate) {
  Invoke-SonarPost -Headers $headers -BaseUrl $baseUrl -Path "/api/qualitygates/create" -Body @{
    name = $QualityGateName
  }
}

Invoke-SonarPost -Headers $headers -BaseUrl $baseUrl -Path "/api/qualitygates/select" -Body @{
  projectKey = $ProjectKey
  gateName = $QualityGateName
}

$gateMetrics = @(
  "new_reliability_rating",
  "new_security_rating",
  "new_security_review_rating",
  "new_maintainability_rating",
  "new_duplicated_lines_density",
  "new_blocker_violations",
  "new_critical_violations"
)

Set-SonarGateCondition -Headers $headers -BaseUrl $baseUrl -GateName $QualityGateName -Metric "new_reliability_rating" -Op "GT" -ErrorThreshold "1"
Set-SonarGateCondition -Headers $headers -BaseUrl $baseUrl -GateName $QualityGateName -Metric "new_security_rating" -Op "GT" -ErrorThreshold "1"
Set-SonarGateCondition -Headers $headers -BaseUrl $baseUrl -GateName $QualityGateName -Metric "new_security_review_rating" -Op "GT" -ErrorThreshold "1"
Set-SonarGateCondition -Headers $headers -BaseUrl $baseUrl -GateName $QualityGateName -Metric "new_maintainability_rating" -Op "GT" -ErrorThreshold "1"
Set-SonarGateCondition -Headers $headers -BaseUrl $baseUrl -GateName $QualityGateName -Metric "new_duplicated_lines_density" -Op "GT" -ErrorThreshold "3"
Set-SonarGateCondition -Headers $headers -BaseUrl $baseUrl -GateName $QualityGateName -Metric "new_blocker_violations" -Op "GT" -ErrorThreshold "0"
Set-SonarGateCondition -Headers $headers -BaseUrl $baseUrl -GateName $QualityGateName -Metric "new_critical_violations" -Op "GT" -ErrorThreshold "0"
Remove-SonarGateConditionsExcept -Headers $headers -BaseUrl $baseUrl -GateName $QualityGateName -Metrics $gateMetrics

if ($RunAnalysis) {
  & (Join-Path $PSScriptRoot "run-xconfig-sonarqube.ps1") `
    -SonarQubeUrl $baseUrl `
    -SonarQubeToken $connection.Token `
    -ProjectKey $ProjectKey -AllowTrustedHttp:$AllowTrustedHttp -RequireCoverage:$RequireCoverage -VerifiedCoverageArtifact:$VerifiedCoverageArtifact
}

$summary = [ordered]@{
  project = $ProjectKey
  jsProfile = $JsProfileName
  qualityGate = $QualityGateName
  activeRuleCount = (Invoke-SonarGet -Headers $headers -BaseUrl $baseUrl -Path "/api/qualityprofiles/search?project=$encodedProjectKey").profiles |
    Where-Object { $_.language -eq "js" -and $_.name -eq $JsProfileName } |
    Select-Object -ExpandProperty activeRuleCount
  settings = Invoke-SonarGet -Headers $headers -BaseUrl $baseUrl -Path "/api/settings/values?component=$encodedProjectKey&keys=sonar.exclusions,sonar.cpd.exclusions,sonar.coverage.exclusions"
  gate = Invoke-SonarGet -Headers $headers -BaseUrl $baseUrl -Path "/api/qualitygates/show?name=$([uri]::EscapeDataString($QualityGateName))"
}

$summary | ConvertTo-Json -Depth 8
