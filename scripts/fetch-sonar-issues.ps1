param(
  [string]$SonarQubeUrl,
  [string]$SonarQubeToken,
  [switch]$AllowTrustedHttp,
  [string]$ProjectKey = "autodarts-xconfig"
)

$ErrorActionPreference = "Stop"
. (Join-Path $PSScriptRoot "..\ops\sonarqube\sonar-connection.ps1")
Assert-SonarProjectKey -Key $ProjectKey
$explicitConnection = $PSBoundParameters.ContainsKey("SonarQubeUrl") -or $PSBoundParameters.ContainsKey("SonarQubeToken")
$connection = Resolve-SonarConnection -Url $SonarQubeUrl -Token $SonarQubeToken -ExplicitConnection:$explicitConnection -AllowTrustedHttp:$AllowTrustedHttp
$headers = @{ Authorization = "Bearer $($connection.Token)" }
$encodedKey = [uri]::EscapeDataString($ProjectKey)
$issuesUrl = "$($connection.Url)/api/issues/search?projects=$encodedKey&resolved=false&ps=500"
$issues = Invoke-RestMethod -Uri $issuesUrl -Headers $headers -Method Get

Write-Host "Total open issues: $($issues.total)"
foreach ($issue in $issues.issues) {
  Write-Host "[$($issue.severity)] $($issue.type): $($issue.message) | $($issue.component)@$($issue.line)"
}
