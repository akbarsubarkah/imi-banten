param([switch]$IncludeMedia)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$stage = Join-Path $env:TEMP ("imi-banten-cpanel-update-" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds())
$outZip = Join-Path $PSScriptRoot "imi-banten-cpanel-update.zip"

Push-Location $root
try {
  $env:CPANEL = "1"
  Write-Host "[1/3] Building Next.js for cPanel (CPANEL=1)..."
  npx next build
  if ($LASTEXITCODE -ne 0) { throw "next build failed" }

  Write-Host "[2/3] Staging update files (preserving prod.db & public/uploads)..."
  New-Item -ItemType Directory -Path $stage -Force | Out-Null

  $topFiles = @("package.json", "server.js", "next.config.ts", "next-env.d.ts", "tsconfig.json", "postcss.config.mjs")
  foreach ($f in $topFiles) {
    $src = Join-Path $root $f
    if (Test-Path $src) { Copy-Item $src -Destination $stage -Force }
  }

  Copy-Item (Join-Path $root "src") -Destination (Join-Path $stage "src") -Recurse -Force

  $nextDst = Join-Path $stage ".next"
  New-Item -ItemType Directory -Path $nextDst -Force | Out-Null
  Get-ChildItem -Path (Join-Path $root ".next") | Where-Object { $_.Name -ne "cache" } | ForEach-Object {
    Copy-Item $_.FullName -Destination $nextDst -Recurse -Force
  }

  New-Item -ItemType Directory -Path (Join-Path $stage "prisma") -Force | Out-Null
  Copy-Item (Join-Path $root "prisma\schema.prisma") -Destination (Join-Path $stage "prisma\schema.prisma") -Force
  Copy-Item (Join-Path $root "prisma\seed.ts") -Destination (Join-Path $stage "prisma\seed.ts") -Force

  New-Item -ItemType Directory -Path (Join-Path $stage "public") -Force | Out-Null
  Get-ChildItem -Path (Join-Path $root "public") | Where-Object {
    $_.Name -ne "uploads" -and ($IncludeMedia -or ($_.Name -ne "img" -and $_.Name -ne "video"))
  } | ForEach-Object {
    Copy-Item $_.FullName -Destination (Join-Path $stage "public") -Recurse -Force
  }

  Write-Host "[3/3] Compressing $outZip..."
  if (Test-Path $outZip) { Remove-Item $outZip -Force }
  Compress-Archive -Path (Join-Path $stage "*") -DestinationPath $outZip -CompressionLevel Optimal
  Remove-Item $stage -Recurse -Force

  $sizeMb = [math]::Round((Get-Item $outZip).Length / 1MB, 2)
  Write-Host "Update zip siap: $outZip ($sizeMb MB)"
} finally {
  Pop-Location
}
