"use client";

import type { KisCardData } from "./kis-card";
import { findKisCategory, formatNik, formatTtl, getKisActiveYear, getKisValidUntilYear, splitKisCategory } from "@/lib/kis";
import { formatDate } from "@/lib/utils";

// ISO/IEC 7810 ID-1 (CR80): 85.60 × 53.98 mm @ 300 DPI logical = 1011 × 638, rendered at 2x (600 DPI = 2022 × 1276 px)
const W = 1011;
const H = 638;
const SCALE = 2;
const R = 38; // ~3.18 mm corner radius

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSecurityBg(ctx: CanvasRenderingContext2D, logoImg: HTMLImageElement | null) {
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#f8fafd");
  grad.addColorStop(0.55, "#edf2fa");
  grad.addColorStop(1, "#e3ebf7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Diagonal micro security pattern
  ctx.save();
  ctx.strokeStyle = "rgba(12, 23, 71, 0.045)";
  ctx.lineWidth = 1.4;
  for (let x = -H; x < W + H; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + H, H);
    ctx.stroke();
  }
  ctx.restore();

  // Watermark
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.07;
    const wmH = 330;
    const wmW = (logoImg.width / logoImg.height) * wmH;
    ctx.drawImage(logoImg, (W - wmW) / 2, (H - wmH) / 2 + 24, wmW, wmH);
    ctx.restore();
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = word;
      if (lines.length === maxLines) break;
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

export async function renderKisFrontPng(data: KisCardData): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(SCALE, SCALE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  let logoImg: HTMLImageElement | null = null;
  try {
    logoImg = await loadImage("/brand/imi-banten.png");
  } catch {
    logoImg = null;
  }

  const [qrImg, photoImg] = await Promise.all([
    data.qrDataUrl ? loadImage(data.qrDataUrl).catch(() => null) : Promise.resolve(null),
    data.photo ? loadImage(data.photo).catch(() => null) : Promise.resolve(null),
  ]);

  const cat = data.category ? findKisCategory(data.category) : undefined;
  const { code: catCode } = splitKisCategory(data.category);
  const issuedAt = data.issuedAt ? new Date(data.issuedAt) : new Date();
  const activeYear = data.issuedAt ? getKisActiveYear(issuedAt) : getKisActiveYear();
  const validUntil = data.validUntil ? new Date(data.validUntil) : new Date(getKisValidUntilYear(issuedAt), 11, 31);
  const group = cat?.group ?? (data.category?.startsWith("C") ? "Motor" : "Mobil");

  ctx.save();
  roundRectPath(ctx, 0, 0, W, H, R);
  ctx.clip();

  drawSecurityBg(ctx, logoImg);

  // Header
  const headerGrad = ctx.createLinearGradient(0, 0, W, 0);
  headerGrad.addColorStop(0, "#0a1440");
  headerGrad.addColorStop(1, "#132263");
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, 128);
  ctx.fillStyle = "#f5e400";
  ctx.fillRect(0, 128, W, 8);

  if (logoImg) {
    const lh = 120;
    const lw = (logoImg.width / logoImg.height) * lh;
    ctx.drawImage(logoImg, 34, (128 - lh) / 2, lw, lh);
  }

  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("IKATAN MOTOR INDONESIA · PROVINSI BANTEN", 142, 54);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("KARTU IZIN START (KIS)", 142, 100);

  // Category code pill (presisi di tengah kolom pas foto: pw = 224, right = W - 34)
  const photoW = 224;
  const photoCenterX = W - 34 - photoW / 2;
  const pillW = 144;
  const pillH = 68;
  const pillY = (128 - pillH) / 2;
  ctx.fillStyle = group === "Motor" ? "#f5e400" : "#f5c800";
  roundRectPath(ctx, photoCenterX - pillW / 2, pillY, pillW, pillH, 12);
  ctx.fill();
  ctx.fillStyle = "#0c1747";
  ctx.font = "900 42px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(catCode, photoCenterX, 64);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  // No KIS strip
  ctx.fillStyle = "rgba(12, 23, 71, 0.08)";
  ctx.fillRect(0, 141, W, 56);
  ctx.fillStyle = "#4b5563";
  ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("NO. KIS", 34, 177);

  ctx.fillStyle = "#0c1747";
  ctx.font = "900 28px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(data.kisNumber || "BELUM TERBIT", 136, 179);

  // Left QR box on front card (vertically aligned with photo)
  const qrSize = 212;
  const qrX = 32;
  const qrY = 252;
  ctx.fillStyle = "#ffffff";
  roundRectPath(ctx, qrX, qrY, qrSize, qrSize, 12);
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.stroke();
  if (qrImg) {
    ctx.drawImage(qrImg, qrX + 10, qrY + 10, qrSize - 20, qrSize - 20);
  }

  // Middle participant info (values only, no labels or colons)
  const dataX = qrX + qrSize + 24;
  const dataMaxW = W - 34 - 224 - 22 - dataX;
  ctx.fillStyle = "#08102e";
  ctx.font = "900 33px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText((data.name?.trim().replace(/\s+/g, " ") || "NAMA PEMEGANG").toUpperCase(), dataX, 246, dataMaxW);

  const values: Array<{ text: string; mono?: boolean; isAddress?: boolean }> = [
    { text: formatNik(data.nik), mono: true },
    { text: data.ktaNumber?.trim() || "—", mono: true },
    { text: formatTtl(data.birthPlace, data.birthDate) },
    { text: data.gender || "—" },
    { text: [data.address?.trim(), data.city?.trim()].filter(Boolean).join(", ") || "—", isAddress: true },
    { text: data.club?.trim() || "Independen / Umum" },
    { text: data.bloodType || "—" },
  ];

  let y = 282;
  const stepY = 39;
  for (const item of values) {
    ctx.fillStyle = "#0f172a";
    ctx.font = item.mono ? "800 26px 'Consolas', monospace" : "700 26px 'Segoe UI', Arial, sans-serif";
    if (item.isAddress) {
      const lines = wrapLines(ctx, item.text, dataMaxW, 2);
      lines.forEach((line, idx) => ctx.fillText(line, dataX, y + idx * 30, dataMaxW));
      y += lines.length > 1 ? 64 : stepY;
    } else {
      ctx.fillText(item.text, dataX, y, dataMaxW);
      y += stepY;
    }
  }

  // Right photo box (3x4 ratio: 224 x 286 px)
  const pw = 224;
  const ph = 286;
  const px = W - 34 - pw;
  const py = 216;
  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, 12);
  ctx.fillStyle = "#d9e1ef";
  ctx.fill();
  ctx.clip();
  if (photoImg) {
    const scale = Math.max(pw / photoImg.width, ph / photoImg.height);
    const dw = photoImg.width * scale;
    const dh = photoImg.height * scale;
    ctx.drawImage(photoImg, px + (pw - dw) / 2, py, dw, dh);
  } else {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PAS FOTO 3×4", px + pw / 2, py + ph / 2);
    ctx.textAlign = "left";
  }
  ctx.restore();

  roundRectPath(ctx, px, py, pw, ph, 12);
  ctx.strokeStyle = "#0c1747";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Valid until
  ctx.textAlign = "center";
  ctx.fillStyle = "#525d73";
  ctx.font = "700 16px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("BERLAKU S.D.", px + pw / 2, py + ph + 28);
  ctx.fillStyle = "#181058";
  ctx.font = "900 24px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(formatDate(validUntil, { short: true }).toUpperCase(), px + pw / 2, py + ph + 56);
  ctx.textAlign = "left";

  // Footer bar
  const footerH = 48;
  ctx.fillStyle = "#0c1747";
  ctx.fillRect(0, H - footerH, W, footerH);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 24px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(data.officeContact || "imibanten.com", W / 2, H - 15);
  ctx.textAlign = "left";

  ctx.restore();

  // Outer hairline border
  roundRectPath(ctx, 1, 1, W - 2, H - 2, R);
  ctx.strokeStyle = "rgba(12, 23, 71, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  return canvas.toDataURL("image/png");
}

export async function renderKisBackPng(data: KisCardData): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(SCALE, SCALE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  let logoImg: HTMLImageElement | null = null;
  try {
    logoImg = await loadImage("/brand/imi-banten.png");
  } catch {
    logoImg = null;
  }

  let sigImg: HTMLImageElement | null = null;
  try {
    sigImg = await loadImage("/brand/kis-signature.png?v=2");
  } catch {
    sigImg = null;
  }

  const [uimImg, fimImg, fiaImg] = await Promise.all([
    loadImage("/brand/uim.png").catch(() => null),
    loadImage("/brand/fim.png").catch(() => null),
    loadImage("/brand/fia.png").catch(() => null),
  ]);

  const issuedAt = data.issuedAt ? new Date(data.issuedAt) : new Date();

  ctx.save();
  roundRectPath(ctx, 0, 0, W, H, R);
  ctx.clip();

  drawSecurityBg(ctx, logoImg);

  // Header
  ctx.fillStyle = "#0c1747";
  ctx.fillRect(0, 0, W, 76);
  ctx.fillStyle = "#f5e400";
  ctx.fillRect(0, 76, W, 6);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("KETENTUAN & VERIFIKASI KARTU IZIN START", 34, 48);
  ctx.textAlign = "right";
  ctx.fillStyle = "#f5e400";
  ctx.fillText("IMI BANTEN", W - 34, 48);
  ctx.textAlign = "left";

  // Rules (aligned hanging numbers + justified text across full width)
  const officeAddr = data.officeAddress || "Jl. Saribanon Cluster De'Casa Blok A, Kota Serang, Banten";
  const rules = [
    {
      no: "1.",
      text: "Kartu Izin Start ini merupakan izin resmi dari Ikatan Motor Indonesia Banten (IMI Banten) untuk mengikuti Kejuaraan Olahraga Bermotor.",
    },
    {
      no: "2.",
      text: "Pemegang Kartu Izin Start wajib mengikuti Peraturan Nasional Olahraga Kendaraan Bermotor (PNOKB) dan Peraturan Pelengkap Perlombaan.",
    },
    {
      no: "3.",
      text: "Bersifat pribadi, tidak dapat dipindahtangankan, dan wajib ditunjukkan saat pendaftaran serta scrutineering.",
    },
    {
      no: "4.",
      text: `Bila menemukan kartu ini, mohon mengembalikan ke Sekretariat Pengprov IMI Banten yang beralamat di ${officeAddr}.`,
    },
  ];

  const numX = 34;
  const textX = 64;
  const textMaxW = W - 34 - textX;
  ctx.fillStyle = "#1e293b";
  ctx.font = "600 22.5px 'Segoe UI', Arial, sans-serif";
  let ry = 114;
  const lineStep = 28;
  for (const rule of rules) {
    const lines = wrapLines(ctx, rule.text, textMaxW, 4);
    ctx.fillText(rule.no, numX, ry);
    lines.forEach((line, idx) => {
      const isLastLine = idx === lines.length - 1;
      const words = line.trim().split(/\s+/);
      if (!isLastLine && words.length > 1) {
        const wordsW = words.reduce((acc, w) => acc + ctx.measureText(w).width, 0);
        const spaceW = (textMaxW - wordsW) / (words.length - 1);
        if (spaceW > 0 && spaceW <= 22) {
          let wx = textX;
          for (const w of words) {
            ctx.fillText(w, wx, ry);
            wx += ctx.measureText(w).width + spaceW;
          }
        } else {
          ctx.fillText(line, textX, ry);
        }
      } else {
        ctx.fillText(line, textX, ry);
      }
      ry += lineStep;
    });
    ry += 9;
  }

  // Signature block (rata tengah presisi sesuai panjang nama & garis tipis)
  const signerTitle = (data.signerTitle || "Ketua IMI Banten").toUpperCase();
  const signerName = data.signerName || "TB. Roy Fachroji Basuni";
  const dateText = `Serang, ${formatDate(issuedAt)}`;

  ctx.font = "800 21px 'Segoe UI', Arial, sans-serif";
  const nameW = ctx.measureText(signerName).width;
  ctx.font = "700 18px 'Segoe UI', Arial, sans-serif";
  const titleW = ctx.measureText(signerTitle).width;
  const lineW = Math.max(nameW, titleW, 220) + 32;
  const centerX = 34 + lineW / 2;

  ctx.textAlign = "center";
  ctx.fillStyle = "#475569";
  ctx.font = "600 18px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(dateText, centerX, 398);
  ctx.fillStyle = "#0c1747";
  ctx.font = "700 18px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(signerTitle, centerX, 424);

  // Signature image
  if (sigImg) {
    const sh = 70;
    const sw = (sigImg.width / sigImg.height) * sh;
    ctx.drawImage(sigImg, centerX - sw / 2, 434, sw, sh);
  }

  ctx.fillStyle = "#08102e";
  ctx.font = "800 21px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(signerName, centerX, 538);
  ctx.textAlign = "left";

  // Bottom-right UIM - FIM - FIA white panel
  const logoSpecs: Array<{ img: HTMLImageElement | null; h: number }> = [
    { img: uimImg, h: 32 },
    { img: fimImg, h: 27 },
    { img: fiaImg, h: 33 },
  ];
  const gap = 26;
  const items = logoSpecs
    .filter((s): s is { img: HTMLImageElement; h: number } => Boolean(s.img))
    .map((s) => ({ img: s.img, h: s.h, w: (s.img.width / s.img.height) * s.h }));

  if (items.length > 0) {
    const totalW = items.reduce((sum, it) => sum + it.w, 0) + gap * (items.length - 1);
    const pillPadX = 24;
    const pillW = totalW + pillPadX * 2;
    const pillH = 54;
    const pillX = W - 34 - pillW;
    const pillY = H - 46 - 24 - pillH;

    ctx.fillStyle = "#ffffff";
    roundRectPath(ctx, pillX, pillY, pillW, pillH, 10);
    ctx.fill();
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.stroke();

    let lx = pillX + pillPadX;
    for (const it of items) {
      const ly = pillY + (pillH - it.h) / 2;
      ctx.drawImage(it.img, lx, ly, it.w, it.h);
      lx += it.w + gap;
    }
  }

  // Footer
  ctx.fillStyle = "#dce4f2";
  ctx.fillRect(0, H - 46, W, 46);
  ctx.fillStyle = "#c5d0e3";
  ctx.fillRect(0, H - 46, W, 2);
  ctx.fillStyle = "#1e293b";
  ctx.font = "800 23px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(data.officeContact || "imibanten.com", W / 2, H - 14);
  ctx.textAlign = "left";

  ctx.restore();

  roundRectPath(ctx, 1, 1, W - 2, H - 2, R);
  ctx.strokeStyle = "rgba(12, 23, 71, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  return canvas.toDataURL("image/png");
}
