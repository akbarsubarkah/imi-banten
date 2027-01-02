const { execFile } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

function runPowerShell(script) {
  return new Promise((resolve, reject) => {
    const encoded = Buffer.from(script, "utf16le").toString("base64");
    execFile(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded],
      { windowsHide: true, maxBuffer: 1024 * 1024 * 4 },
      (err, stdout, stderr) => {
        if (err) {
          reject(new Error((stderr || stdout || err.message).trim()));
          return;
        }
        resolve(stdout.trim());
      }
    );
  });
}

async function listPrinters() {
  const ps = `
    $ErrorActionPreference = 'Stop'
    $printers = Get-CimInstance -ClassName Win32_Printer | ForEach-Object {
      $statusText = switch ([int]$_.PrinterStatus) {
        1 { 'Other' }
        2 { 'Unknown' }
        3 { 'Ready' }
        4 { 'Printing' }
        5 { 'Warmup' }
        6 { 'Stopped' }
        7 { 'Offline' }
        default { 'Ready' }
      }
      if ($_.WorkOffline) { $statusText = 'Offline' }
      [PSCustomObject]@{
        name = $_.Name
        driverName = $_.DriverName
        portName = $_.PortName
        isDefault = [bool]$_.Default
        workOffline = [bool]$_.WorkOffline
        statusCode = [int]$_.PrinterStatus
        statusLabel = $statusText
        isPointman = ($_.Name -match 'Pointman|Nuvia|N15' -or $_.DriverName -match 'Pointman|Nuvia|N15')
      }
    }
    $printers | ConvertTo-Json -Compress
  `;
  const out = await runPowerShell(ps);
  if (!out) return [];
  const parsed = JSON.parse(out);
  return Array.isArray(parsed) ? parsed : [parsed];
}

function writeTempPng(dir, filename, dataUrl) {
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  const filePath = path.join(dir, filename);
  fs.writeFileSync(filePath, Buffer.from(base64, "base64"));
  return filePath;
}

function escPs(str) {
  return String(str).replace(/'/g, "''");
}

async function printKisJob({ printerName, mode, cropMarks, frontPngBase64, backPngBase64, pvcSideMode }) {
  if (!printerName) {
    throw new Error("Printer belum dipilih pada pengaturan.");
  }

  const printers = await listPrinters();
  const target = printers.find((p) => p.name === printerName);
  if (!target) {
    throw new Error(`Printer "${printerName}" tidak ditemukan di Windows.`);
  }
  if (target.workOffline) {
    throw new Error(`Printer "${printerName}" sedang Offline / tidak terhubung ke USB.`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "imi-kis-"));
  try {
    const frontPath = writeTempPng(tmpDir, "front.png", frontPngBase64);
    const backPath = writeTempPng(tmpDir, "back.png", backPngBase64);

    const sideMode = pvcSideMode || "duplex";
    const drawCrop = cropMarks ? "$true" : "$false";

    const ps = `
      $ErrorActionPreference = 'Stop'
      Add-Type -AssemblyName System.Drawing

      $printerName = '${escPs(printerName)}'
      $mode = '${escPs(mode)}'
      $sideMode = '${escPs(sideMode)}'
      $drawCrop = ${drawCrop}
      $frontPath = '${escPs(frontPath)}'
      $backPath = '${escPs(backPath)}'

      $frontImg = [System.Drawing.Image]::FromFile($frontPath)
      $backImg = [System.Drawing.Image]::FromFile($backPath)

      try {
        $doc = New-Object System.Drawing.Printing.PrintDocument
        $doc.PrinterSettings.PrinterName = $printerName
        if (-not $doc.PrinterSettings.IsValid) {
          throw "Printer '$printerName' tidak valid di Windows Print Spooler."
        }
        $doc.PrintController = New-Object System.Drawing.Printing.StandardPrintController
        $doc.OriginAtMargins = $false
        $doc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(0, 0, 0, 0)

        # Ukuran standar ISO/IEC 7810 ID-1 (CR80): 85.60 x 53.98 mm = 337 x 213 hundredths of inch
        $cardW = 337
        $cardH = 213

        if ($mode -eq 'pvc') {
          $doc.DefaultPageSettings.Landscape = $true
          $doc.DefaultPageSettings.PaperSize = New-Object System.Drawing.Printing.PaperSize('CR80', $cardW, $cardH)
        } else {
          $doc.DefaultPageSettings.Landscape = $false
          $doc.DefaultPageSettings.PaperSize = New-Object System.Drawing.Printing.PaperSize('A4', 827, 1169)
        }

        $script:pageIndex = 0

        $handler = [System.Drawing.Printing.PrintPageEventHandler]{
          param($sender, $e)
          $g = $e.Graphics
          $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
          $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
          $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

          if ($mode -eq 'pvc') {
            $bounds = $e.PageBounds
            $w = if ($bounds.Width -gt 0) { $bounds.Width } else { $cardW }
            $h = if ($bounds.Height -gt 0) { $bounds.Height } else { $cardH }

            if ($sideMode -eq 'back-only') {
              $g.DrawImage($backImg, 0, 0, $w, $h)
              $e.HasMorePages = $false
            } elseif ($sideMode -eq 'front-only') {
              $g.DrawImage($frontImg, 0, 0, $w, $h)
              $e.HasMorePages = $false
            } else {
              if ($script:pageIndex -eq 0) {
                $g.DrawImage($frontImg, 0, 0, $w, $h)
                $script:pageIndex++
                $e.HasMorePages = $true
              } else {
                $g.DrawImage($backImg, 0, 0, $w, $h)
                $e.HasMorePages = $false
              }
            }
          } elseif ($mode -eq 'fold') {
            $totalW = $cardW * 2
            $startX = [int]((827 - $totalW) / 2)
            $startY = 120
            $g.DrawImage($frontImg, $startX, $startY, $cardW, $cardH)
            $g.DrawImage($backImg, $startX + $cardW, $startY, $cardW, $cardH)

            $dashPen = New-Object System.Drawing.Pen([System.Drawing.Color]::Gray, 1)
            $dashPen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
            $g.DrawLine($dashPen, $startX + $cardW, $startY, $startX + $cardW, $startY + $cardH)
            $dashPen.Dispose()

            if ($drawCrop) {
              $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 1)
              $m = 14
              $g.DrawLine($pen, $startX - $m, $startY, $startX - 3, $startY)
              $g.DrawLine($pen, $startX, $startY - $m, $startX, $startY - 3)
              $g.DrawLine($pen, $startX + $totalW + 3, $startY, $startX + $totalW + $m, $startY)
              $g.DrawLine($pen, $startX + $totalW, $startY - $m, $startX + $totalW, $startY - 3)
              $g.DrawLine($pen, $startX - $m, $startY + $cardH, $startX - 3, $startY + $cardH)
              $g.DrawLine($pen, $startX, $startY + $cardH + 3, $startX, $startY + $cardH + $m)
              $g.DrawLine($pen, $startX + $totalW + 3, $startY + $cardH, $startX + $totalW + $m, $startY + $cardH)
              $g.DrawLine($pen, $startX + $totalW, $startY + $cardH + 3, $startX + $totalW, $startY + $cardH + $m)
              $pen.Dispose()
            }
            $e.HasMorePages = $false
          } else {
            $startX = [int]((827 - $cardW) / 2)
            $y1 = 120
            $y2 = $y1 + $cardH + 70
            $g.DrawImage($frontImg, $startX, $y1, $cardW, $cardH)
            $g.DrawImage($backImg, $startX, $y2, $cardW, $cardH)

            if ($drawCrop) {
              $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 1)
              $m = 14
              foreach ($y in @($y1, $y2)) {
                $g.DrawLine($pen, $startX - $m, $y, $startX - 3, $y)
                $g.DrawLine($pen, $startX, $y - $m, $startX, $y - 3)
                $g.DrawLine($pen, $startX + $cardW + 3, $y, $startX + $cardW + $m, $y)
                $g.DrawLine($pen, $startX + $cardW, $y - $m, $startX + $cardW, $y - 3)
                $g.DrawLine($pen, $startX - $m, $y + $cardH, $startX - 3, $y + $cardH)
                $g.DrawLine($pen, $startX, $y + $cardH + 3, $startX, $y + $cardH + $m)
                $g.DrawLine($pen, $startX + $cardW + 3, $y + $cardH, $startX + $cardW + $m, $y + $cardH)
                $g.DrawLine($pen, $startX + $cardW, $y + $cardH + 3, $startX + $cardW, $y + $cardH + $m)
              }
              $pen.Dispose()
            }
            $e.HasMorePages = $false
          }
        }

        $doc.add_PrintPage($handler)
        $doc.Print()
        $doc.remove_PrintPage($handler)
        $doc.Dispose()
      } finally {
        $frontImg.Dispose()
        $backImg.Dispose()
      }
    `;

    await runPowerShell(ps);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function printTestPage(printerName) {
  if (!printerName) {
    throw new Error("Printer belum dipilih pada pengaturan.");
  }
  const printers = await listPrinters();
  const target = printers.find((p) => p.name === printerName);
  if (!target) {
    throw new Error(`Printer "${printerName}" tidak ditemukan di Windows.`);
  }
  if (target.workOffline) {
    throw new Error(`Printer "${printerName}" sedang Offline.`);
  }

  const ps = `
    $ErrorActionPreference = 'Stop'
    Add-Type -AssemblyName System.Drawing
    $printerName = '${escPs(printerName)}'
    $doc = New-Object System.Drawing.Printing.PrintDocument
    $doc.PrinterSettings.PrinterName = $printerName
    $doc.PrintController = New-Object System.Drawing.Printing.StandardPrintController
    $doc.OriginAtMargins = $false
    $doc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(0, 0, 0, 0)
    $doc.DefaultPageSettings.Landscape = $true
    $doc.DefaultPageSettings.PaperSize = New-Object System.Drawing.Printing.PaperSize('CR80', 337, 213)

    $handler = [System.Drawing.Printing.PrintPageEventHandler]{
      param($sender, $e)
      $g = $e.Graphics
      $navy = [System.Drawing.Color]::FromArgb(12, 23, 71)
      $brushNavy = New-Object System.Drawing.SolidBrush($navy)
      $penNavy = New-Object System.Drawing.Pen($navy, 2)
      $g.FillRectangle($brushNavy, 0, 0, 337, 42)
      $g.DrawRectangle($penNavy, 4, 4, 329, 205)
      $fTitle = New-Object System.Drawing.Font('Segoe UI', 9, [System.Drawing.FontStyle]::Bold)
      $fBody = New-Object System.Drawing.Font('Segoe UI', 7.5, [System.Drawing.FontStyle]::Regular)
      $g.DrawString('IMI BANTEN PRINT SERVICE - TEST', $fTitle, [System.Drawing.Brushes]::White, 12, 12)
      $g.DrawString("Printer: $printerName", $fBody, $brushNavy, 14, 62)
      $g.DrawString("Ukuran: CR80 85.60 x 53.98 mm", $fBody, $brushNavy, 14, 84)
      $g.DrawString("Waktu: $(Get-Date -Format 'dd/MM/yyyy HH:mm:ss')", $fBody, $brushNavy, 14, 106)
      $fTitle.Dispose(); $fBody.Dispose(); $brushNavy.Dispose(); $penNavy.Dispose()
      $e.HasMorePages = $false
    }
    $doc.add_PrintPage($handler)
    $doc.Print()
    $doc.remove_PrintPage($handler)
    $doc.Dispose()
  `;
  await runPowerShell(ps);
}

module.exports = { listPrinters, printKisJob, printTestPage };
