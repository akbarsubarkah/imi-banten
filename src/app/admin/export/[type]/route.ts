import { NextResponse, type NextRequest } from "next/server";
import { ciContains, prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can, canView } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { getKisGroup, kisGroupWhere, kisTotal, PAYMENT_STATUS_LABEL, rupiah } from "@/lib/kis";
import { buildPdfTable, type PdfColumn } from "@/lib/pdf-table";

export const dynamic = "force-dynamic";

type ExportType = "kis" | "mitra" | "pesan" | "persuratan" | "kis-oneday" | "gate-checkin" | "petugas";

const ALLOWED: ExportType[] = ["kis", "mitra", "pesan", "persuratan", "kis-oneday", "gate-checkin", "petugas"];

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
  const allowed =
    type === "persuratan"
      ? can(user.role, "letters.write")
      : type === "kis-oneday"
      ? can(user.role, "kis_oneday.manage") || can(user.role, "kis_oneday.serve")
      : type === "gate-checkin"
      ? can(user.role, "kis_oneday.checkin_monitor")
      : type === "petugas"
      ? can(user.role, "officers.manage")
      : canView(user.role, type);
  if (!allowed) {
    return NextResponse.json({ error: "Tidak memiliki izin mengekspor data ini" }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const rawFormat = sp.get("format");
  const format = rawFormat === "csv" ? "csv" : rawFormat === "pdf" ? "pdf" : "excel";
  const status = sp.get("status")?.trim() ?? "";
  const group = sp.get("group")?.trim() ?? "";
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
    const groupFilter = kisGroupWhere(group);
    const where = {
      AND: [
        isKis,
        ...(status ? [{ paymentStatus: status }] : []),
        ...(groupFilter ? [groupFilter] : []),
        ...(q
          ? [
              {
                OR: [
                  { code: ciContains(q) },
                  { name: ciContains(q) },
                  { email: ciContains(q) },
                  { nik: ciContains(q) },
                  { kisNumber: ciContains(q) },
                ],
              },
            ]
          : []),
      ],
    };
    const data = await prisma.registration.findMany({ where, orderBy: { createdAt: "desc" } });
    title =
      group === "Motor"
        ? "Data Pengajuan KIS Motor IMI Banten"
        : group === "Mobil"
          ? "Data Pengajuan KIS Mobil IMI Banten"
          : "Data Pengajuan KIS IMI Banten";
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
    const motorRows = data.filter((r) => getKisGroup(r.category) === "Motor");
    const mobilRows = data.filter((r) => getKisGroup(r.category) === "Mobil");
    const totalMotor = motorRows.reduce((sum, r) => sum + kisTotal(r.amount ?? 0, r.paymentCode), 0);
    const totalMobil = mobilRows.reduce((sum, r) => sum + kisTotal(r.amount ?? 0, r.paymentCode), 0);
    summary = [
      { label: "Jumlah Transaksi", value: `${data.length} transaksi` },
      { label: "KIS Motor", value: `${motorRows.length} pengajuan (${rupiah(totalMotor)})` },
      { label: "KIS Mobil", value: `${mobilRows.length} pengajuan (${rupiah(totalMobil)})` },
      { label: "Transaksi Terverifikasi", value: `${verifiedRows.length} transaksi` },
      { label: "Total Nominal Semua", value: rupiah(totalAll) },
      { label: "Total Nominal Terverifikasi", value: rupiah(totalVerified) },
    ];
  } else if (type === "mitra") {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { code: ciContains(q) },
        { businessName: ciContains(q) },
        { contactName: ciContains(q) },
        { category: ciContains(q) },
        { city: ciContains(q) },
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
  } else if (type === "persuratan") {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { letterNumber: ciContains(q) },
        { subject: ciContains(q) },
        { sender: ciContains(q) },
        { recipient: ciContains(q) },
        { category: ciContains(q) },
      ];
    }
    const data = await prisma.letter.findMany({ where, orderBy: { letterDate: "desc" } });
    title = "Rekap Persuratan IMI Banten";
    headers = [
      "No. Surat",
      "Jenis",
      "Kategori",
      "Perihal",
      "Pengirim",
      "Penerima",
      "Tanggal Surat",
      "Tanggal Diterima/Dikirim",
      "Status",
      "Ringkasan",
    ];
    textCols = new Set([0]);
    rows = data.map((l) => [
      l.letterNumber,
      l.type === "masuk" ? "Surat Masuk" : "Surat Keluar",
      l.category,
      l.subject,
      l.sender,
      l.recipient,
      fmtDate(l.letterDate),
      fmtDate(l.receivedAt),
      l.status,
      l.summary ?? "",
    ]);
    pdfCols = [
      { label: "No", weight: 0.4 },
      { label: "No. Surat", weight: 1.4 },
      { label: "Jenis", weight: 0.8 },
      { label: "Kategori", weight: 0.9 },
      { label: "Perihal", weight: 2.2 },
      { label: "Pengirim", weight: 1.4 },
      { label: "Penerima", weight: 1.4 },
      { label: "Tgl Surat", weight: 1.0 },
      { label: "Status", weight: 0.85 },
    ];
    pdfRows = data.map((l, i) => [
      String(i + 1),
      l.letterNumber,
      l.type === "masuk" ? "Masuk" : "Keluar",
      l.category,
      l.subject,
      l.sender,
      l.recipient,
      fmtDate(l.letterDate),
      l.status.toUpperCase(),
    ]);
    summary = [
      { label: "Jumlah Surat", value: `${data.length} surat` },
      { label: "Surat Masuk", value: `${data.filter((l) => l.type === "masuk").length} surat` },
      { label: "Surat Keluar", value: `${data.filter((l) => l.type === "keluar").length} surat` },
    ];
  } else if (type === "kis-oneday") {
    const eventId = sp.get("eventId")?.trim() ?? "";
    const officerId = sp.get("officerId")?.trim() ?? "";
    const date = sp.get("date")?.trim() ?? "";
    const month = sp.get("month")?.trim() ?? "";

    const ands: Record<string, unknown>[] = [];
    if (!can(user.role, "kis_oneday.manage")) {
      ands.push({ registeredById: user.id });
    }
    if (status) ands.push({ status });
    if (eventId) ands.push({ eventId });
    if (officerId) ands.push({ registeredById: officerId });
    if (date) {
      const start = new Date(`${date}T00:00:00+07:00`);
      const end = new Date(`${date}T23:59:59.999+07:00`);
      if (!Number.isNaN(start.getTime())) ands.push({ createdAt: { gte: start, lte: end } });
    } else if (month && /^\d{4}-\d{2}$/.test(month)) {
      const [y, m] = month.split("-").map(Number);
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0, 23, 59, 59, 999);
      ands.push({ createdAt: { gte: start, lte: end } });
    }
    if (q) {
      ands.push({
        OR: [
          { registrationNumber: ciContains(q) },
          { fullName: ciContains(q) },
          { nik: ciContains(q) },
          { institution: ciContains(q) },
          { eventName: ciContains(q) },
        ],
      });
    }

    const data = await prisma.kisOneDay.findMany({
      where: ands.length ? { AND: ands } : {},
      orderBy: { createdAt: "desc" },
      include: { registeredBy: { select: { name: true } } },
    });

    title = "Laporan KIS One Day IMI Banten";
    headers = [
      "No. Registrasi",
      "Nama Lengkap",
      "NIK",
      "Telepon",
      "Instansi/Perusahaan",
      "Keperluan",
      "Nama Event",
      "Tanggal Event",
      "Lokasi Event",
      "Petugas",
      "Status",
      "Jml Cetak",
      "Tgl Daftar",
    ];
    textCols = new Set([0, 2, 3]);
    rows = data.map((r) => [
      r.registrationNumber ?? "DRAFT",
      r.fullName,
      r.nik,
      r.phone,
      r.institution,
      r.purpose,
      r.eventName,
      fmtDate(r.eventDate),
      r.eventLocation,
      r.registeredBy.name,
      r.status.toUpperCase(),
      r.printCount,
      fmtDate(r.createdAt),
    ]);
    pdfCols = [
      { label: "No", weight: 0.4 },
      { label: "No. Reg", weight: 1.5 },
      { label: "Nama Peserta", weight: 1.7 },
      { label: "NIK", weight: 1.45 },
      { label: "Instansi", weight: 1.3 },
      { label: "Event", weight: 1.8 },
      { label: "Petugas", weight: 1.1 },
      { label: "Status", weight: 0.85 },
      { label: "Cetak", weight: 0.55 },
    ];
    pdfRows = data.map((r, i) => [
      String(i + 1),
      r.registrationNumber ?? "DRAFT",
      r.fullName,
      r.nik,
      r.institution,
      r.eventName,
      r.registeredBy.name,
      r.status.toUpperCase(),
      `${r.printCount}x`,
    ]);
    summary = [
      { label: "Total Peserta", value: `${data.length} peserta` },
      { label: "Disetujui / Terbit", value: `${data.filter((r) => r.status === "disetujui" || r.status === "selesai").length} kartu` },
      { label: "Selesai Dicetak", value: `${data.filter((r) => r.status === "selesai").length} kartu` },
    ];
  } else if (type === "gate-checkin") {
    const eventId = sp.get("eventId")?.trim() ?? "";
    const dayNumber = Number(sp.get("dayNumber") ?? "") || 0;
    const where: Record<string, unknown> = {};
    if (status) where.checkinStatus = status;
    if (eventId) where.eventId = eventId;
    if (dayNumber > 0) where.dayNumber = dayNumber;
    if (q) {
      where.OR = [
        { registrationNumber: ciContains(q) },
        { participantName: ciContains(q) },
        { eventName: ciContains(q) },
        { scannerName: ciContains(q) },
      ];
    }
    const data = await prisma.kisCheckin.findMany({
      where,
      orderBy: { checkinTime: "desc" },
    });
    title = dayNumber > 0 ? `Laporan Scan KIS One Day (Hari ke-${dayNumber})` : "Laporan Scan KIS One Day";
    headers = ["Waktu Check-In", "No. KIS", "Nama Peserta", "Event", "Hari", "Petugas Scan", "Status", "Keterangan"];
    textCols = new Set([1]);
    rows = data.map((c) => [
      fmtDate(c.checkinTime),
      c.registrationNumber,
      c.participantName,
      c.eventName,
      `Hari ke-${c.dayNumber ?? 1}`,
      c.scannerName,
      c.checkinStatus.toUpperCase(),
      c.reason ?? "",
    ]);
    pdfCols = [
      { label: "No", weight: 0.4 },
      { label: "Waktu", weight: 1.15 },
      { label: "No. KIS", weight: 1.4 },
      { label: "Peserta", weight: 1.5 },
      { label: "Event", weight: 1.55 },
      { label: "Hari", weight: 0.7 },
      { label: "Petugas", weight: 1.1 },
      { label: "Status", weight: 0.9 },
      { label: "Keterangan", weight: 1.65 },
    ];
    pdfRows = data.map((c, i) => [
      String(i + 1),
      fmtDate(c.checkinTime),
      c.registrationNumber,
      c.participantName,
      c.eventName,
      `Hari ke-${c.dayNumber ?? 1}`,
      c.scannerName,
      c.checkinStatus.toUpperCase(),
      c.reason ?? "-",
    ]);
    summary = [
      { label: "Total Scan", value: `${data.length} aktivitas` },
      { label: "Valid (Masuk)", value: `${data.filter((c) => c.checkinStatus === "valid").length} peserta` },
      { label: "Sudah Check-In", value: `${data.filter((c) => c.checkinStatus === "sudah-checkin").length} kali` },
      { label: "Ditolak", value: `${data.filter((c) => c.checkinStatus === "ditolak").length} kali` },
    ];
  } else if (type === "petugas") {
    const cardType = sp.get("type")?.trim() ?? "";
    const officerId = sp.get("officerId")?.trim() ?? "";
    const result = sp.get("result")?.trim() ?? "";

    const kisWhere: Record<string, unknown> = {};
    if (officerId) kisWhere.officerId = officerId;
    if (result) {
      if (result === "sudah") kisWhere.result = "sudah-diperiksa";
      else kisWhere.result = result;
    }
    if (q) {
      kisWhere.OR = [
        { kisNumber: ciContains(q) },
        { participantName: ciContains(q) },
        { eventName: ciContains(q) },
        { officerName: ciContains(q) },
        { officerUsername: ciContains(q) },
      ];
    }

    const oneDayWhere: Record<string, unknown> = {};
    if (officerId) oneDayWhere.scannerUserId = officerId;
    if (result) {
      if (result === "sudah") oneDayWhere.checkinStatus = "sudah-checkin";
      else oneDayWhere.checkinStatus = result;
    }
    if (q) {
      oneDayWhere.OR = [
        { registrationNumber: ciContains(q) },
        { participantName: ciContains(q) },
        { eventName: ciContains(q) },
        { scannerName: ciContains(q) },
      ];
    }

    const [kisData, oneDayData] = await Promise.all([
      cardType === "oneday"
        ? Promise.resolve([])
        : prisma.kisScanLog.findMany({ where: kisWhere, orderBy: { scannedAt: "desc" } }),
      cardType === "kis"
        ? Promise.resolve([])
        : prisma.kisCheckin.findMany({ where: oneDayWhere, orderBy: { checkinTime: "desc" } }),
    ]);

    const combined = [
      ...kisData.map((l) => ({
        jenis: "KIS Tahunan",
        scannedAt: l.scannedAt,
        officerLabel: `${l.officerName} (@${l.officerUsername})`,
        officerName: l.officerName,
        officerUsername: l.officerUsername,
        kisNumber: l.kisNumber,
        participantName: l.participantName,
        eventName: l.eventName,
        result: l.result,
        notes: l.notes ?? "",
      })),
      ...oneDayData.map((c) => ({
        jenis: "KIS One Day",
        scannedAt: c.checkinTime,
        officerLabel: c.scannerName,
        officerName: c.scannerName,
        officerUsername: "",
        kisNumber: c.registrationNumber,
        participantName: c.participantName,
        eventName: c.eventName,
        result: c.checkinStatus,
        notes: c.reason ?? "",
      })),
    ].sort((a, b) => b.scannedAt.getTime() - a.scannedAt.getTime());

    title =
      cardType === "oneday"
        ? "Laporan Riwayat Pemeriksaan Petugas (KIS One Day)"
        : cardType === "kis"
          ? "Laporan Riwayat Pemeriksaan Petugas (KIS Tahunan)"
          : "Laporan Riwayat Pemeriksaan Petugas KIS";
    headers = ["Tanggal & Jam", "Jenis", "Petugas", "Username", "No. Kartu", "Peserta", "Event", "Hasil", "Keterangan"];
    textCols = new Set([4]);
    rows = combined.map((l) => [
      fmtDate(l.scannedAt),
      l.jenis,
      l.officerName,
      l.officerUsername,
      l.kisNumber,
      l.participantName,
      l.eventName,
      l.result.toUpperCase(),
      l.notes,
    ]);
    pdfCols = [
      { label: "No", weight: 0.4 },
      { label: "Tanggal & Jam", weight: 1.15 },
      { label: "Jenis", weight: 0.85 },
      { label: "Petugas", weight: 1.2 },
      { label: "No. Kartu", weight: 1.35 },
      { label: "Peserta", weight: 1.35 },
      { label: "Event", weight: 1.4 },
      { label: "Hasil", weight: 0.85 },
      { label: "Keterangan", weight: 1.45 },
    ];
    pdfRows = combined.map((l, i) => [
      String(i + 1),
      fmtDate(l.scannedAt),
      l.jenis,
      l.officerLabel,
      l.kisNumber,
      l.participantName,
      l.eventName,
      l.result.toUpperCase(),
      l.notes || "-",
    ]);
    summary = [
      { label: "Total Pemeriksaan", value: `${combined.length} aktivitas` },
      { label: "Valid", value: `${combined.filter((l) => l.result === "valid").length} kartu` },
      {
        label: "Sudah Diperiksa / Check-In",
        value: `${combined.filter((l) => l.result === "sudah-diperiksa" || l.result === "sudah-checkin").length} kali`,
      },
      { label: "Ditolak", value: `${combined.filter((l) => l.result === "ditolak").length} kali` },
    ];
  } else {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { name: ciContains(q) },
        { subject: ciContains(q) },
        { email: ciContains(q) },
        { body: ciContains(q) },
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
      group ? `Jenis: ${group}` : "",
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
