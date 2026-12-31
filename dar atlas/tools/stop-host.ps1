$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$stopped = $false
$listeners = Get-NetTCPConnection -LocalPort 14000 -State Listen -ErrorAction SilentlyContinue
foreach ($procId in ($listeners | Select-Object -ExpandProperty OwningProcess -Unique)) {
  taskkill /PID $procId /T /F | Out-Null
  $stopped = $true
}
if ($stopped) { Write-Host 'Serveur arrete.' } else { Write-Host 'Serveur deja arrete.' }

$tunnels = Get-CimInstance Win32_Process -Filter "Name = 'cloudflared.exe'"
foreach ($tunnel in $tunnels) {
  Stop-Process -Id $tunnel.ProcessId -Force -ErrorAction SilentlyContinue
  Write-Host 'Tunnel arrete.'
}
