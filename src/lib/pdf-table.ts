// Generator PDF 1.4 murni (A4 Landscape) untuk ekspor tabel rekap resmi IMI Provinsi Banten.
// Menggunakan font standar Type1 Helvetica/Helvetica-Bold agar ringan, cepat, dan kompatibel di semua viewer PDF.

export type PdfColumn = {
  label: string;
  weight: number; // proporsi lebar kolom
};

export type PdfSummaryItem = {
  label: string;
  value: string;
};

type PdfTableOptions = {
  title: string;
  subtitle?: string;
  columns: PdfColumn[];
  rows: string[][];
  summary?: PdfSummaryItem[];
};

const PAGE_W = 841.89; // A4 landscape width (pt)
const PAGE_H = 595.28; // A4 landscape height (pt)
const MARGIN_X = 28;
const MARGIN_TOP = 28;
const MARGIN_BOTTOM = 34;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function sanitizeWinAnsi(input: string): string {
  return input
    .replace(/\r?\n/g, " ")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00D7/g, "x")
    .replace(/\u2026/g, "...")
    .replace(/\u00B7/g, "|")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function pdfEscape(str: string): string {
  return sanitizeWinAnsi(str)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

// Perkiraan lebar karakter Helvetica dalam unit em
function charWidthFactor(ch: string): number {
  if ("ilI1.,;:'|! ".includes(ch)) return 0.28;
  if ("fjrt()-/".includes(ch)) return 0.36;
  if ("mwMW@%".includes(ch)) return 0.82;
  if (ch >= "A" && ch <= "Z") return 0.67;
  return 0.54;
}

function measureText(text: string, fontSize: number): number {
  let sum = 0;
  for (let i = 0; i < text.length; i++) {
    sum += charWidthFactor(text[i]);
  }
  return sum * fontSize;
}

function wrapText(raw: string, maxWidth: number, fontSize: number, maxLines = 4): string[] {
  const clean = sanitizeWinAnsi(raw);
  if (!clean) return ["-"];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  const pushWordBroken = (word: string) => {
    let chunk = "";
    for (const ch of word) {
      if (measureText(chunk + ch, fontSize) > maxWidth && chunk) {
        lines.push(chunk);
        chunk = ch;
        if (lines.length >= maxLines) return "";
      } else {
        chunk += ch;
      }
    }
    return chunk;
  };

  for (const word of words) {
    if (lines.length >= maxLines) break;
    const candidate = current ? `${current} ${word}` : word;
    if (measureText(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else if (!current) {
      current = pushWordBroken(word);
    } else {
      lines.push(current);
      if (lines.length >= maxLines) {
        current = "";
        break;
      }
      if (measureText(word, fontSize) <= maxWidth) {
        current = word;
      } else {
        current = pushWordBroken(word);
      }
    }
  }
  if (current && lines.length < maxLines) lines.push(current);

  if (lines.length === 0) return ["-"];
  // Jika masih ada sisa teks terpotong di baris terakhir, rapikan dengan "..."
  const joined = lines.join(" ");
  if (joined.length < clean.length && lines.length === maxLines) {
    let last = lines[lines.length - 1];
    while (last.length > 3 && measureText(last + "...", fontSize) > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[lines.length - 1] = last.trimEnd() + "...";
  }
  return lines;
}

export function buildPdfTable(opts: PdfTableOptions): Buffer {
  const totalWeight = opts.columns.reduce((sum, c) => sum + c.weight, 0) || 1;
  const colWidths = opts.columns.map((c) => (c.weight / totalWeight) * CONTENT_W);

  const fontSize = 7.6;
  const lineH = 9.8;
  const padX = 4.5;
  const padY = 4.5;
  const headerRowH = 22;

  const pages: string[][] = [];
  let ops: string[] = [];
  let y = PAGE_H - MARGIN_TOP;

  const drawTopBanner = (isFirst: boolean) => {
    if (isFirst) {
      // Header bar navy + aksen merah
      const bannerH = 44;
      const by = PAGE_H - MARGIN_TOP - bannerH;
      ops.push(`0.047 0.090 0.278 rg ${MARGIN_X} ${by} ${CONTENT_W} ${bannerH} re f`);
      ops.push(`0.882 0.024 0.000 rg ${MARGIN_X} ${by} ${CONTENT_W} 3.2 re f`);
      ops.push(`0.961 0.784 0.000 rg ${MARGIN_X} ${by + 3.2} ${CONTENT_W} 1.4 re f`);

      ops.push(`1 1 1 rg BT /F2 8 Tf ${MARGIN_X + 12} ${by + 29} Td (${pdfEscape("IKATAN MOTOR INDONESIA - PROVINSI BANTEN")}) Tj ET`);
      ops.push(`1 1 1 rg BT /F2 13 Tf ${MARGIN_X + 12} ${by + 13} Td (${pdfEscape(opts.title.toUpperCase())}) Tj ET`);

      if (opts.subtitle) {
        const subText = sanitizeWinAnsi(opts.subtitle);
        const subW = measureText(subText, 8);
        ops.push(`0.85 0.89 0.96 rg BT /F1 8 Tf ${(MARGIN_X + CONTENT_W - 12 - subW).toFixed(2)} ${by + 16} Td (${pdfEscape(subText)}) Tj ET`);
      }

      y = by - 10;
    } else {
      ops.push(`0.047 0.090 0.278 rg BT /F2 9 Tf ${MARGIN_X} ${PAGE_H - MARGIN_TOP - 10} Td (${pdfEscape(opts.title.toUpperCase())} (Lanjutan)) Tj ET`);
      y = PAGE_H - MARGIN_TOP - 20;
    }
  };

  const drawTableHeader = () => {
    const rowTop = y;
    const rowBottom = rowTop - headerRowH;
    ops.push(`0.047 0.090 0.278 rg ${MARGIN_X} ${rowBottom} ${CONTENT_W} ${headerRowH} re f`);
    ops.push(`0.882 0.024 0.000 rg ${MARGIN_X} ${rowBottom} ${CONTENT_W} 1.4 re f`);

    let x = MARGIN_X;
    for (let i = 0; i < opts.columns.length; i++) {
      const w = colWidths[i];
      const lines = wrapText(opts.columns[i].label.toUpperCase(), w - padX * 2, 7.2, 2);
      const startY = lines.length === 1 ? rowBottom + 8.5 : rowBottom + 12.5;
      ops.push(`1 1 1 rg`);
      lines.forEach((line, li) => {
        ops.push(`BT /F2 7.2 Tf ${(x + padX).toFixed(2)} ${(startY - li * 8.2).toFixed(2)} Td (${pdfEscape(line)}) Tj ET`);
      });
      if (i > 0) {
        ops.push(`0.22 0.28 0.48 RG 0.4 w ${x.toFixed(2)} ${rowBottom} m ${x.toFixed(2)} ${rowTop} l S`);
      }
      x += w;
    }
    y = rowBottom;
  };

  const startNewPage = (isFirst: boolean) => {
    if (!isFirst) pages.push(ops);
    ops = [];
    drawTopBanner(isFirst);
    drawTableHeader();
  };

  startNewPage(true);

  if (opts.rows.length === 0) {
    const emptyH = 28;
    const rowBottom = y - emptyH;
    ops.push(`0.97 0.98 0.99 rg ${MARGIN_X} ${rowBottom} ${CONTENT_W} ${emptyH} re f`);
    ops.push(`0.82 0.85 0.90 RG 0.5 w ${MARGIN_X} ${rowBottom} ${CONTENT_W} ${emptyH} re S`);
    ops.push(`0.4 0.45 0.52 rg BT /F1 8.5 Tf ${MARGIN_X + 12} ${rowBottom + 10.5} Td (${pdfEscape("Tidak ada data pendaftar pada filter ini.")}) Tj ET`);
  } else {
    for (let rIdx = 0; rIdx < opts.rows.length; rIdx++) {
      const row = opts.rows[rIdx];
      const wrappedCells = opts.columns.map((_, ci) =>
        wrapText(row[ci] ?? "", colWidths[ci] - padX * 2, fontSize, 4)
      );
      const maxLines = Math.max(1, ...wrappedCells.map((c) => c.length));
      const rowH = Math.max(18, maxLines * lineH + padY * 2);

      if (y - rowH < MARGIN_BOTTOM) {
        startNewPage(false);
      }

      const rowTop = y;
      const rowBottom = rowTop - rowH;

      // Zebra shading
      if (rIdx % 2 === 1) {
        ops.push(`0.965 0.973 0.988 rg ${MARGIN_X} ${rowBottom} ${CONTENT_W} ${rowH} re f`);
      } else {
        ops.push(`1 1 1 rg ${MARGIN_X} ${rowBottom} ${CONTENT_W} ${rowH} re f`);
      }

      // Garis border baris
      ops.push(`0.83 0.86 0.91 RG 0.4 w ${MARGIN_X} ${rowBottom} ${CONTENT_W} ${rowH} re S`);

      let x = MARGIN_X;
      for (let ci = 0; ci < opts.columns.length; ci++) {
        const w = colWidths[ci];
        const lines = wrappedCells[ci];
        if (ci > 0) {
          ops.push(`0.87 0.89 0.93 RG 0.35 w ${x.toFixed(2)} ${rowBottom} m ${x.toFixed(2)} ${rowTop} l S`);
        }
        ops.push(`0.08 0.11 0.18 rg`);
        lines.forEach((line, li) => {
          const ty = rowTop - padY - fontSize - li * lineH + 1;
          ops.push(`BT /F1 ${fontSize} Tf ${(x + padX).toFixed(2)} ${ty.toFixed(2)} Td (${pdfEscape(line)}) Tj ET`);
        });
        x += w;
      }

      y = rowBottom;
    }
  }

  if (opts.summary && opts.summary.length > 0) {
    const summaryH = 34;
    if (y - summaryH - 8 < MARGIN_BOTTOM) {
      startNewPage(false);
    }
    const boxTop = y - 8;
    const boxBottom = boxTop - summaryH;
    ops.push(`0.945 0.960 0.985 rg ${MARGIN_X} ${boxBottom} ${CONTENT_W} ${summaryH} re f`);
    ops.push(`0.047 0.090 0.278 RG 0.8 w ${MARGIN_X} ${boxBottom} ${CONTENT_W} ${summaryH} re S`);
    ops.push(`0.882 0.024 0.000 rg ${MARGIN_X} ${boxBottom} 3.2 ${summaryH} re f`);

    const count = opts.summary.length;
    const colW = (CONTENT_W - 14) / count;
    opts.summary.forEach((item, idx) => {
      const sx = MARGIN_X + 12 + idx * colW;
      ops.push(`0.35 0.40 0.50 rg BT /F2 6.8 Tf ${sx.toFixed(2)} ${(boxTop - 12).toFixed(2)} Td (${pdfEscape(item.label.toUpperCase())}) Tj ET`);
      ops.push(`0.047 0.090 0.278 rg BT /F2 9.5 Tf ${sx.toFixed(2)} ${(boxTop - 25).toFixed(2)} Td (${pdfEscape(item.value)}) Tj ET`);
    });
    y = boxBottom;
  }

  pages.push(ops);

  // Tambahkan footer nomor halaman pada setiap halaman
  const totalPages = pages.length;
  const printedAt = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const pageStreams = pages.map((pOps, idx) => {
    const leftFoot = `IMI Provinsi Banten - Diekspor ${printedAt} WIB - Total ${opts.rows.length} data`;
    const rightFoot = `Halaman ${idx + 1} / ${totalPages}`;
    const rightW = measureText(rightFoot, 7.5);
    const footerOps = [
      `0.82 0.85 0.90 RG 0.5 w ${MARGIN_X} ${MARGIN_BOTTOM - 8} m ${MARGIN_X + CONTENT_W} ${MARGIN_BOTTOM - 8} l S`,
      `0.42 0.46 0.54 rg BT /F1 7.5 Tf ${MARGIN_X} ${MARGIN_BOTTOM - 19} Td (${pdfEscape(leftFoot)}) Tj ET`,
      `0.42 0.46 0.54 rg BT /F2 7.5 Tf ${(MARGIN_X + CONTENT_W - rightW).toFixed(2)} ${MARGIN_BOTTOM - 19} Td (${pdfEscape(rightFoot)}) Tj ET`,
    ];
    return [...pOps, ...footerOps].join("\n");
  });

  // Susun objek PDF 1.4:
  // 1: Catalog, 2: Pages, 3: Font F1 (Helvetica), 4: Font F2 (Helvetica-Bold),
  // 5..: pasangan [PageObj, ContentStreamObj] untuk tiap halaman
  const objects: string[] = [];
  const pageObjIds: number[] = [];
  const baseObjId = 5;

  for (let i = 0; i < pageStreams.length; i++) {
    pageObjIds.push(baseObjId + i * 2);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>\nendobj\n`
  );
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`);
  objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`);

  for (let i = 0; i < pageStreams.length; i++) {
    const pageId = baseObjId + i * 2;
    const contentId = pageId + 1;
    const stream = pageStreams[i];
    const streamLen = Buffer.byteLength(stream, "latin1");
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamLen} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  }

  // Rakit file PDF + hitung byte offset tabel xref secara akurat
  const chunks: string[] = ["%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"];
  const offsets: number[] = [0];
  let bytePos = Buffer.byteLength(chunks[0], "latin1");

  for (const obj of objects) {
    offsets.push(bytePos);
    chunks.push(obj);
    bytePos += Buffer.byteLength(obj, "latin1");
  }

  const xrefPos = bytePos;
  let xref = `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  chunks.push(xref, trailer);
  return Buffer.from(chunks.join(""), "latin1");
}
