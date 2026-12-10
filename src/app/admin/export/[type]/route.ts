import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canView } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { kisTotal, PAYMENT_STATUS_LABEL, rupiah } from "@/lib/kis";
import { buildPdfTable, type PdfColumn } from "@/lib/pdf-table";

export const dynamic = "force-dynamic";

type ExportType = "pendaftaran" | "kis" | "mitra" | "pesan";

const ALLOWED: ExportType[] = ["pendaftaran", "kis", "mitra", "pesan"];

function fmtDate(d?: Date | string | null) {
  if (!d) return "";
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dt);
}

// Hindari eksekusi formula Excel saat sel diawali =, +, -, @
function safeCell(val: unknown) {
  const s = val == null ? "" : String(val);
  if (/^[=+\-@\t\r]/.test(s)) return `'${s}`;
  return s;
}

type SummaryItem = { label: string; value: string | number };

function toCsv(headers: string[], rows: unknown[][], summary: SummaryItem[] = []) {
  const escape = (v: unknown) => {
    const s = safeCell(v);
    if (/[",\n\r;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))];
  if (summary.length > 0) {
    lines.push("");
    for (const item of summary) {
      lines.push([escape(item.label), escape(item.value)].join(","));
    }
  }
  // UTF-8 BOM agar Excel langsung membaca karakter Indonesia dengan benar
  return "\uFEFF" + lines.join("\r\n");
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toExcelHtml(
  title: string,
  headers: string[],
  rows: unknown[][],
  textCols: Set<number>,
  summary: SummaryItem[] = []
) {
  const ths = headers
    .map(
      (h) =>
        `<th style="background:#0c1747;color:#ffffff;font-weight:bold;padding:8px 10px;border:1px solid #cbd5e1;text-align:left;white-space:nowrap;">${escapeHtml(h)}</th>`
    )
    .join("");

  const trs = rows
    .map((r, idx) => {
      const bg = idx % 2 === 1 ? "#f8fafc" : "#ffffff";
      const tds = r
        .map((cell, ci) => {
          const val = escapeHtml(safeCell(cell));
          // Format teks (@) untuk NIK, nomor telepon, kode agar tidak diubah jadi notasi ilmiah oleh Excel
          const numFmt = textCols.has(ci) ? "mso-number-format:'\\@';" : "";
          return `<td style="background:${bg};padding:6px 10px;border:1px solid #e2e8f0;vertical-align:top;${numFmt}">${val}</td>`;
        })
        .join("");
      return `<tr>${tds}</tr>`;
    })
    .join("");

  const summaryHtml =
    summary.length > 0
      ? `<br/><table border="1" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-family:Segoe UI,Arial,sans-serif;font-size:11pt;">
<thead><tr><th colspan="2" style="background:#0c1747;color:#ffffff;font-weight:bold;padding:8px 10px;border:1px solid #cbd5e1;text-align:left;">RINGKASAN TRANSAKSI</th></tr></thead>
<tbody>${summary
          .map(
            (s) =>
              `<tr><td style="background:#f1f5f9;font-weight:bold;padding:6px 12px;border:1px solid #cbd5e1;">${escapeHtml(s.label)}</td><td style="background:#ffffff;font-weight:bold;color:#0c1747;padding:6px 12px;border:1px solid #cbd5e1;">${escapeHtml(safeCell(s.value))}</td></tr>`
          )
          .join("")}</tbody></table>`
      : "";

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>${escapeHtml(title.slice(0, 31))}</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
</head>
<body>
<table border="1" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-family:Segoe UI,Arial,sans-serif;font-size:11pt;">
<thead><tr>${ths}</tr></thead>
<tbody>${trs}</tbody>
</table>
${summaryHtml}
</body>
</html>`;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
  const { type: rawType } = await context.params;
  if (!ALLOWED.includes(rawType as ExportType)) {
    return NextResponse.json({ error: "Jenis ekspor tidak dikenal" }, { status: 404 });
  }
  const type = rawType as ExportType;

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Harus masuk terlebih dahulu" }, { status: 401 });
  }
  if (!canView(user.role, type)) {
    return NextResponse.json({ error: "Tidak memiliki izin mengekspor data ini" }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const rawFormat = sp.get("format");
  const format = rawFormat === "csv" ? "csv" : rawFormat === "pdf" ? "pdf" : "excel";
  const status = sp.get("status")?.trim() ?? "";
  const q = sp.get("q")?.trim() ?? "";

  let title = "";
  let headers: string[] = [];
  let rows: unknown[][] = [];
  let textCols = new Set<number>();
  let pdfCols: PdfColumn[] = [];
  let pdfRows: string[][] = [];
  let summary: SummaryItem[] = [];

  if (type === "kis") {
    const isKis = { OR: [{ type: "kis" }, { code: { startsWith: "KIS-" } }] };
    const where = {
      AND: [
        isKis,
        ...(status ? [{ paymentStatus: status }] : []),
        ...(q
          ? [
              {
                OR: [
                  { code: { contains: q } },
                  { name: { contains: q } },
                  { email: { contains: q } },
                  { nik: { contains: q } },
                  { kisNumber: { contains: q } },
                ],
              },
            ]
          : []),
      ],
    };
    const data = await prisma.registration.findMany({ where, orderBy: { createdAt: "desc" } });
    title = "Data Pengajuan KIS IMI Banten";
    headers = [
      "Kode Pengajuan",
      "Nomor KIS Terbit",
      "Status Pengajuan",
      "Status Pembayaran",
      "Nama Lengkap",
      "NIK",
      "Tempat Lahir",
      "Tanggal Lahir",
      "Jenis Kelamin",
      "Gol. Darah",
      "Alamat",
      "Kabupaten/Kota",
      "Klub / Tim",
      "Jenis KIS",
      "Biaya Dasar",
      "Kode Unik",
      "Total Transfer",
      "Email",
      "WhatsApp",
      "Tanggal Verifikasi Bayar",
      "Tanggal Daftar",
    ];
    textCols = new Set([0, 1, 5, 15, 18]);
    rows = data.map((r) => [
      r.code,
      r.kisNumber ?? "",
      r.status,
      PAYMENT_STATUS_LABEL[r.paymentStatus] ?? r.paymentStatus,
      r.name,
      r.nik ?? "",
      r.birthPlace ?? "",
      r.birthDate ?? "",
      r.gender ?? "",
      r.bloodType ?? "",
      r.address ?? "",
      r.city ?? "",
      r.club ?? "",
      r.category ?? "",
      r.amount ?? 0,
      r.paymentCode ?? "",
      kisTotal(r.amount ?? 0, r.paymentCode),
      r.email,
      r.phone,
      fmtDate(r.paidAt),
      fmtDate(r.createdAt),
    ]);
    pdfCols = [
      { label: "No", weight: 0.45 },
      { label: "Kode / No. KIS", weight: 1.6 },
      { label: "Nama & NIK", weight: 1.9 },
      { label: "TTL / Gol. Darah", weight: 1.45 },
      { label: "Alamat / Kota", weight: 1.8 },
      { label: "Jenis KIS & Klub", weight: 1.55 },
      { label: "Total & Bayar", weight: 1.25 },
      { label: "Kontak WA", weight: 1.2 },
    ];
    pdfRows = data.map((r, i) => [
      String(i + 1),
      `${r.code}${r.kisNumber ? ` | ${r.kisNumber}` : ""}`,
      `${r.name}${r.nik ? ` | NIK ${r.nik}` : ""}`,
      `${[r.birthPlace, r.birthDate].filter(Boolean).join(", ") || "-"}${r.bloodType ? ` (${r.bloodType})` : ""}`,
      [r.address, r.city].filter(Boolean).join(", ") || "-",
      `${r.category ?? "-"}${r.club ? ` | ${r.club}` : ""}`,
      `${rupiah(kisTotal(r.amount ?? 0, r.paymentCode))} | ${PAYMENT_STATUS_LABEL[r.paymentStatus] ?? r.paymentStatus}`,
      r.phone,
    ]);
    const totalAll = data.reduce((sum, r) => sum + kisTotal(r.amount ?? 0, r.paymentCode), 0);
    const verifiedRows = data.filter((r) => r.paymentStatus === "terverifikasi");
    const totalVerified = verifiedRows.reduce((sum, r) => sum + kisTotal(r.amount ?? 0, r.paymentCode), 0);
    summary = [
      { label: "Jumlah Transaksi", value: `${data.length} transaksi` },
      { label: "Transaksi Terverifikasi", value: `${verifiedRows.length} transaksi` },
      { label: "Total Nominal Semua", value: rupiah(totalAll) },
      { label: "Total Nominal Terverifikasi", value: rupiah(totalVerified) },
    ];
  } else if (type === "pendaftaran") {
    const where: Record<string, unknown> = { type: "event" };
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { code: { contains: q } },
        { name: { contains: q } },
        { email: { contains: q } },
        { club: { contains: q } },
        { category: { contains: q } },
      ];
    }
    const data = await prisma.registration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { event: { select: { title: true, registrationFee: true } } },
    });
    title = "Data Pendaftaran Event IMI Banten";
    headers = [
      "Kode",
      "Status",
      "Nama Peserta",
      "Email",
      "WhatsApp",
      "Klub / Tim",
      "Agenda / Event",
      "Kelas / Kategori",
      "Biaya Pendaftaran",
      "No. KIS / Lisensi",
      "Status Bayar",
      "Bukti Transfer",
      "Catatan",
      "Tanggal Daftar",
    ];
    textCols = new Set([0, 4, 9]);
    rows = data.map((r) => [
      r.code,
      r.status,
      r.name,
      r.email,
      r.phone,
      r.club ?? "",
      r.event?.title ?? "",
      r.category ?? "",
      r.event?.registrationFee ?? 0,
      r.licenseNo ?? "",
      PAYMENT_STATUS_LABEL[r.paymentStatus] ?? r.paymentStatus,
      r.paymentProof ? "Sudah diunggah" : "Belum",
      r.notes ?? "",
      fmtDate(r.createdAt),
    ]);
    pdfCols = [
      { label: "No", weight: 0.4 },
      { label: "Kode", weight: 1.15 },
      { label: "Nama Peserta", weight: 1.5 },
      { label: "WhatsApp / Email", weight: 1.55 },
      { label: "Agenda Event", weight: 1.75 },
      { label: "Kelas & Klub", weight: 1.5 },
      { label: "Biaya & Bukti", weight: 1.3 },
      { label: "Status", weight: 0.85 },
      { label: "Tgl Daftar", weight: 1.0 },
    ];
    pdfRows = data.map((r, i) => [
      String(i + 1),
      r.code,
      r.name,
      `${r.phone} | ${r.email}`,
      r.event?.title ?? "-",
      [r.category, r.club].filter(Boolean).join(" | ") || "-",
      `${r.event?.registrationFee ? rupiah(r.event.registrationFee) : "Gratis"} | ${r.paymentProof ? PAYMENT_STATUS_LABEL[r.paymentStatus] ?? "Diunggah" : "Belum"}`,
      r.status.toUpperCase(),
      fmtDate(r.createdAt),
    ]);
    const totalFee = data.reduce((sum, r) => sum + (r.event?.registrationFee ?? 0), 0);
    const approvedRows = data.filter((r) => r.status === "disetujui" || r.paymentStatus === "terverifikasi");
    const totalApprovedFee = approvedRows.reduce((sum, r) => sum + (r.event?.registrationFee ?? 0), 0);
    summary = [
      { label: "Jumlah Transaksi", value: `${data.length} transaksi` },
      { label: "Transaksi Disetujui", value: `${approvedRows.length} transaksi` },
      { label: "Total Biaya Terdaftar", value: rupiah(totalFee) },
      { label: "Total Biaya Disetujui", value: rupiah(totalApprovedFee) },
    ];
  } else if (type === "mitra") {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { code: { contains: q } },
        { businessName: { contains: q } },
        { contactName: { contains: q } },
        { category: { contains: q } },
        { city: { contains: q } },
      ];
    }
    const data = await prisma.partnerApplication.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { event: { select: { title: true } } },
    });
    title = "Data Open Sponsor & UMKM IMI Banten";
    headers = [
      "Kode",
      "Program",
      "Status Kurasi",
      "Tampil Publik",
      "Nama Brand / UMKM",
      "Nama PIC / Pemilik",
      "WhatsApp",
      "Email",
      "Domisili",
      "Kategori",
      "Paket / Booth",
      "Agenda Target",
      "Instagram / Website",
      "Deskripsi",
      "Tanggal Daftar",
    ];
    textCols = new Set([0, 6]);
    rows = data.map((p) => [
      p.code,
      p.type === "sponsor" ? "Open Sponsor" : "Tenant UMKM",
      p.status,
      p.published ? "Ya" : "Tidak",
      p.businessName,
      p.contactName,
      p.phone,
      p.email,
      p.city ?? "",
      p.category,
      p.packageTier ?? "",
      p.event?.title ?? "Seluruh musim 2026",
      p.instagram ?? "",
      p.description,
      fmtDate(p.createdAt),
    ]);
    pdfCols = [
      { label: "No", weight: 0.45 },
      { label: "Kode", weight: 1.2 },
      { label: "Program", weight: 1.0 },
      { label: "Brand / UMKM", weight: 1.7 },
      { label: "PIC & WhatsApp", weight: 1.6 },
      { label: "Kategori & Paket", weight: 1.75 },
      { label: "Domisili", weight: 1.1 },
      { label: "Status", weight: 0.9 },
      { label: "Tgl Daftar", weight: 1.1 },
    ];
    pdfRows = data.map((p, i) => [
      String(i + 1),
      p.code,
      p.type === "sponsor" ? "Open Sponsor" : "Tenant UMKM",
      p.businessName,
      `${p.contactName} | ${p.phone}`,
      [p.category, p.packageTier].filter(Boolean).join(" - "),
      p.city ?? "-",
      p.status.toUpperCase(),
      fmtDate(p.createdAt),
    ]);
    summary = [
      { label: "Jumlah Pengajuan Mitra", value: `${data.length} data` },
      { label: "Sponsor", value: `${data.filter((p) => p.type === "sponsor").length} data` },
      { label: "UMKM", value: `${data.filter((p) => p.type === "umkm").length} data` },
      { label: "Disetujui", value: `${data.filter((p) => p.status === "disetujui").length} data` },
    ];
  } else {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { subject: { contains: q } },
        { email: { contains: q } },
        { body: { contains: q } },
      ];
    }
    const data = await prisma.message.findMany({ where, orderBy: { createdAt: "desc" } });
    title = "Data Pesan Masuk IMI Banten";
    headers = ["Nama", "Email", "Telepon", "Subjek", "Isi Pesan", "Status", "Tanggal Masuk"];
    textCols = new Set([2]);
    rows = data.map((m) => [m.name, m.email, m.phone ?? "", m.subject, m.body, m.status, fmtDate(m.createdAt)]);
    pdfCols = [
      { label: "No", weight: 0.45 },
      { label: "Pengirim", weight: 1.4 },
      { label: "Kontak", weight: 1.6 },
      { label: "Subjek", weight: 1.5 },
      { label: "Isi Pesan", weight: 3.1 },
      { label: "Status", weight: 0.85 },
      { label: "Tanggal", weight: 1.1 },
    ];
    pdfRows = data.map((m, i) => [
      String(i + 1),
      m.name,
      [m.phone, m.email].filter(Boolean).join(" | "),
      m.subject,
      m.body,
      m.status.toUpperCase(),
      fmtDate(m.createdAt),
    ]);
    summary = [{ label: "Jumlah Pesan", value: `${data.length} pesan` }];
  }

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "export",
    entity: type,
    detail: `Mengekspor ${rows.length} data ${type} (${format.toUpperCase()})`,
  });

  const stamp = new Date().toISOString().slice(0, 10);
  const ext = format === "csv" ? "csv" : format === "pdf" ? "pdf" : "xls";
  const filename = `imi-banten-${type}-${stamp}.${ext}`;

  if (format === "pdf") {
    const filterInfo = [
      status ? `Filter: ${status}` : "Semua status",
      q ? `Cari: "${q}"` : "",
      `${rows.length} data`,
    ]
      .filter(Boolean)
      .join(" | ");
    const pdfBuffer = buildPdfTable({
      title,
      subtitle: filterInfo,
      columns: pdfCols,
      rows: pdfRows,
      summary: summary.map((s) => ({ label: s.label, value: String(s.value) })),
    });
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (format === "csv") {
    const body = toCsv(headers, rows, summary);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const html = toExcelHtml(title, headers, rows, textCols, summary);
  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.ms-excel; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
