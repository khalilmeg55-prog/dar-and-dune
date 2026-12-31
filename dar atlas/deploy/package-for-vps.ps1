param(
  [string]$OutFile = 'dar-and-dune-site.tar.gz'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$staging = Join-Path ([System.IO.Path]::GetTempPath()) ("dar-and-dune-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $staging | Out-Null
$target = Join-Path $root $OutFile
if (Test-Path $target) { Remove-Item -LiteralPath $target -Force }

try {
  robocopy $root $staging /E /NFL /NDL /NJH /NJS /NP `
    /XD 'node_modules' '.next' '.git' `
    /XF '.env' '.env.local' '.env.production' '.env.production.local' '*.log' '*.log.old' '*.pid' '*.zip' '*.tar.gz' '*.tgz' 'tsconfig.tsbuildinfo' 'dev.db' 'dev.db-journal' 'cloudflared.exe' '.watchdog.state' 'lien-public.txt' | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "Robocopy a echoue (code $LASTEXITCODE)." }

  Get-ChildItem -LiteralPath $staging -File -Force |
    Where-Object { $_.Name -match '\.(zip|tar\.gz|tgz)$' } |
    Remove-Item -Force

  $uploads = Join-Path $staging 'public\uploads'
  if (Test-Path $uploads) {
    Get-ChildItem -LiteralPath $uploads -Force | Where-Object { $_.Name -ne '.gitkeep' } |
      Remove-Item -Recurse -Force
  }

  & tar.exe -czf $target -C $staging .
  if ($LASTEXITCODE -ne 0) { throw "tar a echoue (code $LASTEXITCODE)." }
  Write-Host "Archive prete : $target"
  Write-Host "Envoi sur le VPS : scp `"$target`" root@IP_DU_VPS:/root/"
} finally {
  Remove-Item -LiteralPath $staging -Recurse -Force -ErrorAction SilentlyContinue
}
