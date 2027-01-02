# Shared connection resolution; never log credential values.
function Get-CodexConfigPaths {
  $paths = @()
  if ($env:CODEX_HOME) { $paths += Join-Path $env:CODEX_HOME "config.toml" }
  if ($env:USERPROFILE) { $paths += Join-Path $env:USERPROFILE ".codex\config.toml" }
  $paths | Select-Object -Unique
}

function ConvertFrom-TomlInlineString {
  param([string]$Value)
  return $Value `
    -replace '\\n', "`n" `
    -replace '\\r', "`r" `
    -replace '\\t', "`t" `
    -replace '\\"', '"' `
    -replace '\\\\', '\'
}

function Read-CodexSonarQubeEnv {
  foreach ($path in Get-CodexConfigPaths) {
    if (-not (Test-Path -LiteralPath $path)) { continue }
    $content = Get-Content -LiteralPath $path -Raw
    $sectionMatch = [regex]::Match($content, '(?ms)^\[mcp_servers\.sonarqube\]\s*(?<section>.*?)(?=^\[|\z)')
    $envMatch = [regex]::Match($sectionMatch.Groups["section"].Value, 'env\s*=\s*\{(?<body>[^}]*)\}')
    if (-not $envMatch.Success) {
      $envMatch = [regex]::Match($content, '(?ms)^\[mcp_servers\.sonarqube\.env\]\s*(?<body>.*?)(?=^\[|\z)')
    }
    if (-not $envMatch.Success) { continue }

    $result = @{}
    foreach ($match in [regex]::Matches($envMatch.Groups["body"].Value, '([A-Za-z_][A-Za-z0-9_]*)\s*=\s*"((?:\\.|[^"\\])*)"')) {
      $result[$match.Groups[1].Value] = ConvertFrom-TomlInlineString $match.Groups[2].Value
    }
    if ($result.Count -gt 0) { return $result }
  }
  return @{}
}

function Get-SonarCredentialPair {
  param([string]$Url, [string]$Token, [string]$Source)
  if (-not $Url -and -not $Token) { return $null }
  if (-not $Url -or -not $Token) {
    throw "Incomplete SonarQube URL/token pair in $Source. Supply both from the same source."
  }
  return @{ Url = $Url; Token = $Token }
}

function Test-PrivateHttpHost {
  param([uri]$Uri)
  if ($Uri.DnsSafeHost -eq "localhost") { return $true }
  $ip = $null
  if (-not [Net.IPAddress]::TryParse($Uri.DnsSafeHost, [ref]$ip)) { return $false }
  if ([Net.IPAddress]::IsLoopback($ip)) { return $true }
  $bytes = $ip.GetAddressBytes()
  if ($ip.AddressFamily -eq [Net.Sockets.AddressFamily]::InterNetwork) {
    return ($bytes[0] -eq 10 -or
      ($bytes[0] -eq 172 -and $bytes[1] -ge 16 -and $bytes[1] -le 31) -or
      ($bytes[0] -eq 192 -and $bytes[1] -eq 168))
  }
  return ($ip.AddressFamily -eq [Net.Sockets.AddressFamily]::InterNetworkV6 -and
    ($bytes[0] -band 254) -eq 252)
}

function Resolve-SonarConnection {
  param([string]$Url, [string]$Token, [switch]$ExplicitConnection, [switch]$AllowTrustedHttp)

  # Never combine a caller-provided host or credential with an unrelated source.
  $pair = $null
  if ($ExplicitConnection -or $Url -or $Token) {
    if (-not $Url -or -not $Token) { throw "Explicit SonarQube URL and token must be supplied together." }
    $pair = Get-SonarCredentialPair -Url $Url -Token $Token -Source "explicit parameters"
  } else {
    $pair = Get-SonarCredentialPair -Url $env:SONARQUBE_URL -Token $env:SONARQUBE_TOKEN -Source "SONARQUBE environment"
    if (-not $pair) {
      $pair = Get-SonarCredentialPair -Url $env:SONAR_HOST_URL -Token $env:SONAR_TOKEN -Source "SONAR scanner environment"
    }
    if (-not $pair) {
      $config = Read-CodexSonarQubeEnv
      $pair = Get-SonarCredentialPair -Url $config["SONARQUBE_URL"] -Token $config["SONARQUBE_TOKEN"] -Source "local Codex SONARQUBE configuration"
      if (-not $pair) {
        $pair = Get-SonarCredentialPair -Url $config["SONAR_HOST_URL"] -Token $config["SONAR_TOKEN"] -Source "local Codex SONAR configuration"
      }
    }
  }
  if (-not $pair) { throw "SonarQube URL/token pair is missing; configure it privately." }
  $uri = $null
  if (-not [uri]::TryCreate($pair.Url, [UriKind]::Absolute, [ref]$uri) -or
      $uri.Scheme -notin @("http", "https") -or $uri.UserInfo -or $uri.Query -or $uri.Fragment) {
    throw "Invalid SonarQube base URL: use an HTTP(S) URL without credentials, query or fragment."
  }
  if ($uri.Scheme -eq "http" -and
      (-not ($AllowTrustedHttp -or $env:SONARQUBE_ALLOW_TRUSTED_HTTP -eq "1") -or
       -not (Test-PrivateHttpHost -Uri $uri))) {
    throw "Plain HTTP is blocked. Use HTTPS, or explicitly opt in for a trusted private-address server."
  }
  return @{ Url = $pair.Url.TrimEnd("/"); Token = $pair.Token }
}

function Assert-SonarProjectKey {
  param([string]$Key)
  if ($Key -notmatch '^[A-Za-z0-9._:-]+$' -or $Key -notmatch '[A-Za-z._:-]') {
    throw "Invalid SonarQube project key."
  }
}
