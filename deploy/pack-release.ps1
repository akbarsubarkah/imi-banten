$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$stage = Join-Path $env:TEMP ("imi-banten-stage-" + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds())
$outZip = Join-Path $PSScriptRoot "imi-banten-release.zip"

New-Item -ItemType Directory -Path $stage -Force | Out-Null

$topFiles = @(
  "package.json",
  "server.js",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "next.config.ts",
  "next-env.d.ts",
  "tsconfig.json",
  "postcss.config.mjs",
  "eslint.config.mjs",
  "README.md"
)

foreach ($f in $topFiles) {
  $src = Join-Path $root $f
  if (Test-Path $src) { Copy-Item $src -Destination $stage -Force }
}

# Salin folder kode & konfigurasi
Copy-Item (Join-Path $root "src") -Destination (Join-Path $stage "src") -Recurse -Force
Copy-Item (Join-Path $root "scripts") -Destination (Join-Path $stage "scripts") -Recurse -Force
Copy-Item (Join-Path $root "deploy") -Destination (Join-Path $stage "deploy") -Recurse -Force
Remove-Item (Join-Path $stage "deploy\imi-banten-release.zip") -ErrorAction SilentlyContinue

# Salin prisma (tanpa dev.db agar tidak menimpa prod.db di server)
New-Item -ItemType Directory -Path (Join-Path $stage "prisma") -Force | Out-Null
Copy-Item (Join-Path $root "prisma\schema.prisma") -Destination (Join-Path $stage "prisma\schema.prisma") -Force
Copy-Item (Join-Path $root "prisma\seed.ts") -Destination (Join-Path $stage "prisma\seed.ts") -Force

# Salin public (tanpa uploads agar tidak menimpa unggahan produksi di server)
New-Item -ItemType Directory -Path (Join-Path $stage "public") -Force | Out-Null
Get-ChildItem -Path (Join-Path $root "public") | Where-Object { $_.Name -ne "uploads" } | ForEach-Object {
  Copy-Item $_.FullName -Destination (Join-Path $stage "public") -Recurse -Force
}

# Konversi update-server.sh ke LF agar mulus di Linux Ubuntu
$shPath = Join-Path $stage "deploy\update-server.sh"
if (Test-Path $shPath) {
  $lf = (Get-Content -Raw $shPath) -replace "`r`n", "`n"
  [System.IO.File]::WriteAllText($shPath, $lf, [System.Text.UTF8Encoding]::new($false))
}

if (Test-Path $outZip) { Remove-Item $outZip -Force }
Compress-Archive -Path (Join-Path $stage "*") -DestinationPath $outZip -CompressionLevel Optimal
Remove-Item $stage -Recurse -Force

$info = Get-Item $outZip
Write-Output ("Release zip siap: " + $info.FullName + " (" + [math]::Round($info.Length / 1MB, 2) + " MB)")
