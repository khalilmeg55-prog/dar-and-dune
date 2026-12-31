$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$statePath = Join-Path $root '.watchdog.state'
$logPath = Join-Path $root '.watchdog.log'
$linkPath = Join-Path $root 'lien-public.txt'
$desktopLink = Join-Path ([Environment]::GetFolderPath('Desktop')) 'dar-and-dune-lien-public.txt'
$envPath = Join-Path $root '.env'
$startScript = Join-Path $PSScriptRoot 'start-host.ps1'
$stopScript = Join-Path $PSScriptRoot 'stop-host.ps1'

$mutex = New-Object System.Threading.Mutex($false, 'Local\DarAndDuneWatchdog')
if (-not $mutex.WaitOne(0)) { Write-Host 'Watchdog deja actif.'; exit }

$failures = 0
if (Test-Path $statePath) { $failures = [int](Get-Content $statePath -Raw) }

function Log($message) {
  "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $message" | Add-Content -Path $logPath -Encoding UTF8
}

function Get-PublicUrl {
  if (-not (Test-Path $envPath)) { return $null }
  $match = Select-String -Path $envPath -Pattern 'NEXT_PUBLIC_SITE_URL="([^"]+)"' | Select-Object -Last 1
  if ($match) { return $match.Matches[0].Groups[1].Value }
  return $null
}

function Write-Link($url) {
  $content = @(
    'Dar & Dune - lien public',
    '',
    $url,
    '',
    "Mis a jour le $(Get-Date -Format 'dd/MM/yyyy HH:mm').",
    "Ce lien change si le tunnel redemarre ; ce fichier est mis a jour automatiquement.",
    "Le PC hote doit rester allume et connecte."
  ) -join "`r`n"
  Set-Content -Path $linkPath -Value $content -Encoding UTF8
  Set-Content -Path $desktopLink -Value $content -Encoding UTF8
}

function Test-Local {
  try {
    $response = Invoke-WebRequest -Uri 'http://localhost:14000/api/health' -UseBasicParsing -TimeoutSec 5
    return $response.StatusCode -eq 200
  } catch {
    return $false
  }
}

function Test-Public($url) {
  if (-not $url) { return $false }
  try {
    $code = & curl.exe -s -o NUL -w '%{http_code}' --max-time 20 "$url/api/health"
    return ($code -eq '200')
  } catch {
    return $false
  }
}

Log 'Watchdog demarre.'
while ($true) {
  try {
    if (-not (Test-Local)) {
      Log 'Serveur local injoignable: demarrage.'
      & powershell -NoProfile -ExecutionPolicy Bypass -File $startScript *>> $logPath
    }

    $url = Get-PublicUrl
    if (Test-Public $url) {
      if ($failures -ne 0) { Log "Lien retabli: $url" }
      $failures = 0
      Write-Link $url
      Log "OK $url"
    } else {
      $failures++
      Log "Echec public ($failures/3) url=$url"
      $tunnelAlive = (Get-Process cloudflared -ErrorAction SilentlyContinue) -ne $null
      if (-not $tunnelAlive -or $failures -ge 3) {
        Log 'Relance du tunnel.'
        & powershell -NoProfile -ExecutionPolicy Bypass -File $stopScript *>> $logPath
        Start-Sleep -Seconds 3
        & powershell -NoProfile -ExecutionPolicy Bypass -File $startScript *>> $logPath
        $url = Get-PublicUrl
        if ($url) { Write-Link $url }
        $failures = 0
      }
    }
    Set-Content -Path $statePath -Value $failures -Encoding ASCII
  } catch {
    Log "Erreur watchdog: $($_.Exception.Message)"
  }
  Start-Sleep -Seconds 60
}
