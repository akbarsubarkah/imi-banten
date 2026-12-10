"use client";

import type { KisCardData } from "./kis-card";
import { findKisCategory, formatNik, formatTtl } from "@/lib/kis";
import { formatDate } from "@/lib/utils";

// ISO/IEC 7810 ID-1 (CR80): 85.6 × 54 mm @ 300 DPI = 1011 × 638 px
const W = 1011;
const H = 638;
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
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  let logoImg: HTMLImageElement | null = null;
  try {
    logoImg = await loadImage("/brand/imi-banten.png");
  } catch {
    logoImg = null;
  }

  let photoImg: HTMLImageElement | null = null;
  if (data.photo) {
    try {
      photoImg = await loadImage(data.photo);
    } catch {
      photoImg = null;
    }
  }

  const cat = data.category ? findKisCategory(data.category) : undefined;
  const issuedAt = data.issuedAt ? new Date(data.issuedAt) : new Date();
  const validUntil = data.validUntil ? new Date(data.validUntil) : new Date(issuedAt.getFullYear(), 11, 31);
  const group = cat?.group ?? (data.category?.startsWith("C") ? "Motor" : "Mobil");

  ctx.save();
  roundRectPath(ctx, 0, 0, W, H, R);
  ctx.clip();

  drawSecurityBg(ctx, logoImg);

  // Header
  ctx.fillStyle = "#0c1747";
  ctx.fillRect(0, 0, W, 126);
  ctx.fillStyle = "#f5c800";
  ctx.fillRect(0, 126, W, 7);
  ctx.fillStyle = "#e10600";
  ctx.fillRect(0, 133, W, 8);

  if (logoImg) {
    const lh = 94;
    const lw = (logoImg.width / logoImg.height) * lh;
    ctx.drawImage(logoImg, 34, 16, lw, lh);
  }

  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("IKATAN MOTOR INDONESIA · PROVINSI BANTEN", 142, 54);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("KARTU IZIN START (KIS)", 142, 100);

  // Group pill
  ctx.fillStyle = group === "Motor" ? "#e10600" : "#f5c800";
  roundRectPath(ctx, W - 166, 26, 132, 42, 8);
  ctx.fill();
  ctx.fillStyle = group === "Motor" ? "#ffffff" : "#0c1747";
  ctx.font = "800 22px 'Segoe UI', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(group.toUpperCase(), W - 100, 55);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "700 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(String(validUntil.getFullYear()), W - 100, 104);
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

  // Category pill on strip
  const catText = (cat?.label ?? data.category ?? "KIS").toUpperCase();
  ctx.font = "800 18px 'Segoe UI', Arial, sans-serif";
  const catW = Math.min(340, ctx.measureText(catText).width + 32);
  ctx.fillStyle = "#e10600";
  roundRectPath(ctx, W - 34 - catW, 152, catW, 34, 6);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText(catText, W - 34 - catW / 2, 175);
  ctx.textAlign = "left";

  // Left biodata
  ctx.fillStyle = "#0a0f24";
  ctx.font = "900 34px 'Segoe UI', Arial, sans-serif";
  ctx.fillText((data.name || "NAMA PEMEGANG").toUpperCase(), 34, 246, 680);

  const rows: [string, string][] = [
    ["NIK", formatNik(data.nik)],
    ["Tempat/Tgl Lahir", formatTtl(data.birthPlace, data.birthDate)],
    ["J. Kel / Gol. Darah", `${data.gender || "—"}${data.bloodType ? `   ·   GOL. DARAH ${data.bloodType}` : ""}`],
    ["Alamat", [data.address?.trim(), data.city?.trim()].filter(Boolean).join(", ") || "—"],
    ["Klub / Tim", data.club?.trim() || "Independen / Umum"],
  ];

  let y = 294;
  for (const [label, value] of rows) {
    ctx.fillStyle = "#525d73";
    ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(label, 34, y);
    ctx.fillText(":", 224, y);

    ctx.fillStyle = "#0f172a";
    ctx.font = label === "NIK" ? "800 23px 'Consolas', monospace" : "700 22px 'Segoe UI', Arial, sans-serif";
    if (label === "Alamat") {
      const lines = wrapLines(ctx, value, 470, 2);
      lines.forEach((line, idx) => ctx.fillText(line, 242, y + idx * 28, 470));
      y += lines.length > 1 ? 66 : 44;
    } else {
      ctx.fillText(value, 242, y, 470);
      y += 44;
    }
  }

  // Right photo box (3x4 ratio: 224 x 288 px)
  const px = W - 260;
  const py = 216;
  const pw = 224;
  const ph = 286;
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
  ctx.fillStyle = "#e10600";
  ctx.font = "900 24px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(formatDate(validUntil, { short: true }).toUpperCase(), px + pw / 2, py + ph + 56);
  ctx.textAlign = "left";

  // Footer
  ctx.fillStyle = "#0c1747";
  ctx.fillRect(0, H - 42, W, 42);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "700 17px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("PENGURUS PROVINSI IMI BANTEN", 34, H - 15);
  ctx.textAlign = "center";
  ctx.fillText(`KODE: ${data.code}`, W / 2, H - 15);
  ctx.textAlign = "right";
  ctx.fillText("STANDAR ID-1 (CR80)", W - 34, H - 15);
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
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  let logoImg: HTMLImageElement | null = null;
  try {
    logoImg = await loadImage("/brand/imi-banten.png");
  } catch {
    logoImg = null;
  }

  let qrImg: HTMLImageElement | null = null;
  if (data.qrDataUrl) {
    try {
      qrImg = await loadImage(data.qrDataUrl);
    } catch {
      qrImg = null;
    }
  }

  const issuedAt = data.issuedAt ? new Date(data.issuedAt) : new Date();
  const host = (data.siteHost || "imibanten.brfx.my.id").replace(/^https?:\/\//, "");

  ctx.save();
  roundRectPath(ctx, 0, 0, W, H, R);
  ctx.clip();

  drawSecurityBg(ctx, logoImg);

  // Header
  ctx.fillStyle = "#0c1747";
  ctx.fillRect(0, 0, W, 76);
  ctx.fillStyle = "#e10600";
  ctx.fillRect(0, 76, W, 6);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("KETENTUAN & VERIFIKASI KARTU IZIN START", 34, 48);
  ctx.textAlign = "right";
  ctx.fillStyle = "#f5c800";
  ctx.fillText("IMI BANTEN", W - 34, 48);
  ctx.textAlign = "left";

  // Rules
  const rules = [
    "1. Kartu Izin Start (KIS) ini merupakan izin resmi mengikuti kejuaraan otomotif di bawah naungan IMI.",
    "2. Bersifat pribadi, tidak dapat dipindahtangankan, dan wajib ditunjukkan saat pendaftaran serta scrutineering.",
    "3. Pemegang kartu wajib mematuhi peraturan olahraga otomotif & keselamatan lintasan yang berlaku.",
    "4. Bila menemukan kartu ini, mohon mengembalikan ke Sekretariat Pengprov IMI Banten.",
  ];

  ctx.fillStyle = "#1e293b";
  ctx.font = "600 19px 'Segoe UI', Arial, sans-serif";
  let ry = 128;
  for (const rule of rules) {
    const lines = wrapLines(ctx, rule, 640, 2);
    lines.forEach((l) => {
      ctx.fillText(l, 34, ry);
      ry += 27;
    });
    ry += 10;
  }

  // Signature block
  ctx.fillStyle = "#475569";
  ctx.font = "600 19px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`Serang, ${formatDate(issuedAt)}`, 34, 412);
  ctx.fillStyle = "#0c1747";
  ctx.font = "700 19px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(data.signerTitle || "Pengurus Provinsi IMI Banten", 34, 440);

  // Signature line & stamp
  ctx.strokeStyle = "#0c1747";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 512);
  ctx.bezierCurveTo(75, 456, 118, 466, 128, 498);
  ctx.bezierCurveTo(142, 520, 178, 472, 212, 488);
  ctx.bezierCurveTo(240, 500, 265, 470, 305, 484);
  ctx.stroke();

  ctx.strokeStyle = "rgba(225, 6, 0, 0.55)";
  ctx.lineWidth = 2;
  roundRectPath(ctx, 224, 466, 168, 36, 6);
  ctx.stroke();
  ctx.fillStyle = "rgba(225, 6, 0, 0.72)";
  ctx.font = "800 15px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("IMI BANTEN · SAH", 238, 490);

  ctx.fillStyle = "#0a0f24";
  ctx.font = "800 22px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(data.signerName || "Ketua Umum IMI Provinsi Banten", 34, 554);

  // Right QR column
  const qx = W - 266;
  const qy = 122;
  const qs = 228;
  ctx.fillStyle = "#ffffff";
  roundRectPath(ctx, qx, qy, qs, qs, 14);
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.stroke();
  if (qrImg) {
    ctx.drawImage(qrImg, qx + 12, qy + 12, qs - 24, qs - 24);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#0c1747";
  ctx.font = "800 18px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("PINDAI VERIFIKASI", qx + qs / 2, qy + qs + 34);
  ctx.fillStyle = "#475569";
  ctx.font = "700 19px 'Consolas', monospace";
  ctx.fillText(data.code, qx + qs / 2, qy + qs + 64);
  if (data.kisNumber) {
    ctx.fillStyle = "#e10600";
    ctx.font = "800 18px 'Consolas', monospace";
    ctx.fillText(data.kisNumber, qx + qs / 2, qy + qs + 94);
  }
  ctx.textAlign = "left";

  // Footer
  ctx.fillStyle = "#dde5f2";
  ctx.fillRect(0, H - 46, W, 46);
  ctx.fillStyle = "#334155";
  ctx.font = "700 17px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`Verifikasi online: ${host}/lacak`, 34, H - 16);
  ctx.textAlign = "right";
  ctx.fillText(data.officeContact || "Sekretariat IMI Provinsi Banten", W - 34, H - 16);
  ctx.textAlign = "left";

  ctx.restore();

  roundRectPath(ctx, 1, 1, W - 2, H - 2, R);
  ctx.strokeStyle = "rgba(12, 23, 71, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();

  return canvas.toDataURL("image/png");
}
