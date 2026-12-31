$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$port = 14000
$npm = (Get-Command npm.cmd).Source
$cloudflared = Join-Path $PSScriptRoot 'cloudflared.exe'
$serverLog = Join-Path $root '.dev-server.log'
$serverErr = Join-Path $root '.dev-server.err.log'
$tunnelLog = Join-Path $root '.tunnel.log'
$tunnelErr = Join-Path $root '.tunnel.err.log'
$envPath = Join-Path $root '.env'

if (-not (Test-Path $cloudflared)) { throw "cloudflared.exe introuvable dans tools/." }

$tunnel = Get-CimInstance Win32_Process -Filter "Name = 'cloudflared.exe'" |
  Where-Object { $_.CommandLine -like "*--url*$port*" } |
  Select-Object -First 1

if (-not $tunnel) {
  if (Test-Path $tunnelLog) { Move-Item -Force $tunnelLog "$tunnelLog.old" }
  if (Test-Path $tunnelErr) { Move-Item -Force $tunnelErr "$tunnelErr.old" }
  Start-Process -FilePath $cloudflared -ArgumentList @(
    'tunnel', '--url', "http://localhost:$port", '--no-autoupdate'
  ) -RedirectStandardOutput $tunnelLog -RedirectStandardError $tunnelErr -WindowStyle Hidden
  Write-Host 'Demarrage du tunnel Cloudflare...'
}

$url = $null
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep -Seconds 2
  $raw = ''
  foreach ($file in @($tunnelLog, $tunnelErr)) {
    if (Test-Path $file) { $raw += Get-Content $file -Raw -ErrorAction SilentlyContinue }
  }
  $match = [regex]::Match($raw, 'https://[a-z0-9-]+\.trycloudflare\.com')
  if ($match.Success) { $url = $match.Value; break }
}
if (-not $url) { throw "URL du tunnel introuvable. Consultez $tunnelLog." }
Write-Host "URL publique : $url"

$envChanged = $false
if (Test-Path $envPath) {
  $content = Get-Content $envPath -Raw
  if ($content -match '(?m)^NEXT_PUBLIC_SITE_URL=') {
    $updated = [regex]::Replace($content, '(?m)^NEXT_PUBLIC_SITE_URL=.*$', "NEXT_PUBLIC_SITE_URL=`"$url`"")
  } else {
    $updated = $content.TrimEnd() + "`r`nNEXT_PUBLIC_SITE_URL=`"$url`"`r`n"
  }
  if ($updated -ne $content) {
    [System.IO.File]::WriteAllText($envPath, $updated, (New-Object System.Text.UTF8Encoding($false)))
    $envChanged = $true
    Write-Host 'NEXT_PUBLIC_SITE_URL mis a jour dans .env'
  }
}

$listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener -and $envChanged) {
  Write-Host 'Redemarrage du serveur pour recharger .env...'
  taskkill /PID $listener.OwningProcess /T /F | Out-Null
  Start-Sleep -Seconds 2
  $listener = $null
}

if (-not $listener) {
  Start-Process -FilePath $npm -ArgumentList @('run', 'start', '--', '-p', "$port") -WorkingDirectory $root `
    -RedirectStandardOutput $serverLog -RedirectStandardError $serverErr -WindowStyle Hidden
  Write-Host 'Demarrage du serveur Next.js...'
}

$ready = $false
for ($i = 0; $i -lt 45; $i++) {
  Start-Sleep -Seconds 1
  try {
    $response = Invoke-WebRequest -Uri "http://localhost:$port/api/health" -UseBasicParsing -TimeoutSec 2
    if ($response.StatusCode -eq 200) { $ready = $true; break }
  } catch {}
}
if (-not $ready) { throw "Le serveur ne repond pas. Consultez $serverErr." }

Write-Host ''
Write-Host "Site local  : http://localhost:$port"
Write-Host "Site public : $url"
