import { formatTtl } from "@/lib/kis";

export type OneDayCardProps = {
  id: string;
  registrationNumber: string;
  fullName: string;
  nik: string;
  birthPlace?: string | null;
  birthDate?: string | null;
  gender?: string | null;
  bloodType?: string | null;
  address?: string | null;
  city?: string | null;
  institution: string;
  purpose: string;
  eventName: string;
  eventDate: string;
  eventEndDate?: string | null;
  eventLocation: string;
  issuedAt: string;
  officerName: string;
  orgName: string;
  photoUrl: string | null;
  qrSvg: string;
  status: string;
  printCount: number;
  cardSize?: "id1" | "idcard";
  dayNumber?: number;
  dayDate?: string;
};

function fmtDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function fmtDateRange(startIso: string, endIso?: string | null) {
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return startIso;
  if (!endIso) return fmtDate(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(end.getTime())) return fmtDate(startIso);

  const parts = (d: Date) => {
    const p = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(d);
    return {
      y: p.find((x) => x.type === "year")?.value ?? "",
      m: p.find((x) => x.type === "month")?.value ?? "",
      d: p.find((x) => x.type === "day")?.value ?? "",
    };
  };

  const s = parts(start);
  const e = parts(end);
  const sYmd = `${s.y}-${s.m}-${s.d}`;
  const eYmd = `${e.y}-${e.m}-${e.d}`;
  if (eYmd <= sYmd) return fmtDate(startIso);

  if (s.y === e.y && s.m === e.m) {
    const monthYear = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      month: "short",
      year: "numeric",
    }).format(start);
    return `${s.d}–${e.d} ${monthYear}`;
  }

  if (s.y === e.y) {
    const sDayMonth = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
    }).format(start);
    return `${sDayMonth}–${fmtDate(endIso)}`;
  }

  return `${fmtDate(startIso)}–${fmtDate(endIso)}`;
}

export function KisOneDayCard({
  card,
  widthMm = "210mm",
  heightMm = "148mm",
}: {
  card: OneDayCardProps;
  widthMm?: string;
  heightMm?: string;
}) {
  const issuedDate = new Date(card.issuedAt);
  const year = Number.isNaN(issuedDate.getTime()) ? new Date().getFullYear() : issuedDate.getFullYear();
  const fullAddress = [card.address?.trim(), card.city?.trim()].filter(Boolean).join(", ") || "—";

  return (
    <div
      className="oneday-card-print relative box-border flex shrink-0 flex-col overflow-hidden rounded-[4mm] border border-[#b9c6e2] bg-[#f4f7fc] text-[#0c1b52] shadow-sm print:shadow-none"
      style={{
        width: widthMm,
        height: heightMm,
        colorScheme: "light",
        backgroundImage:
          "repeating-linear-gradient(45deg, rgba(16, 36, 106, 0.03) 0, rgba(16, 36, 106, 0.03) 1px, transparent 1px, transparent 7px), linear-gradient(155deg, #ffffff 0%, #eff4fc 55%, #e1eaf8 100%)",
      }}
    >
      {/* Watermark logo di tengah */}
      <img
        src="/brand/imi-banten.png"
        alt=""
        aria-hidden="true"
        className="oneday-card-watermark pointer-events-none absolute left-0 right-0 top-[42mm] mx-auto h-[68mm] w-auto opacity-[0.065]"
      />

      {/* Header gaya KIS Tahunan */}
      <header className="oneday-card-header relative z-10 flex items-center gap-[4.5mm] border-b-[1.6mm] border-[#f2d600] bg-gradient-to-r from-[#0a1440] via-[#0c1b52] to-[#163172] px-[8mm] py-[3.6mm] text-white">
        <img src="/brand/imi-banten.png" alt="Logo IMI Banten" decoding="sync" className="h-[21mm] w-auto shrink-0 object-contain" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="whitespace-nowrap text-[3.2mm] font-bold uppercase tracking-[0.12em] text-sky-200">
            IKATAN MOTOR INDONESIA · PROVINSI BANTEN
          </p>
          <p className="mt-[1mm] whitespace-nowrap text-[5.2mm] font-black uppercase tracking-[0.03em] text-white">
            KARTU IZIN START (KIS) ONE DAY
          </p>
        </div>
        <div className="flex w-[48mm] shrink-0 flex-col items-center justify-center gap-[2.2mm]">
          <span className="oneday-card-badge-yellow inline-flex items-center justify-center whitespace-nowrap rounded-[1.5mm] bg-[#f2d600] px-[3.8mm] py-[1.5mm] text-center text-[3.4mm] font-black uppercase leading-none tracking-[0.07em] text-[#0a1440]">
            ONE DAY
          </span>
          <span className="w-full text-center text-[4mm] font-extrabold leading-none tracking-[0.08em] text-white/90">
            {year}
          </span>
        </div>
      </header>

      {/* Bar Nomor KIS */}
      <div className="oneday-card-nobar relative z-10 flex items-center gap-[4mm] border-b border-[#c5d1ea] bg-[#e4ebf8] px-[8mm] py-[2.8mm]">
        <span className="oneday-card-nolabel text-[3.5mm] font-extrabold uppercase tracking-[0.14em] text-[#3a4b7c]">NO. KIS</span>
        <span className="oneday-card-noval font-mono text-[5.3mm] font-extrabold tracking-[0.06em] text-[#0c1b52]">
          {card.registrationNumber}
        </span>
        <span className="oneday-card-badge-navy ml-auto inline-flex w-[48mm] shrink-0 items-center justify-center rounded-[1.2mm] bg-[#0c1b52] px-[3mm] py-[1.4mm] text-center text-[3.3mm] font-bold uppercase leading-none tracking-[0.06em] text-white">
          TERBIT: {fmtDate(card.issuedAt)}
        </span>
      </div>

      {/* Isi utama gaya KIS Tahunan: data kiri + QR & berlaku kanan */}
      <div className="relative z-10 flex min-h-0 flex-1 items-start gap-[5.5mm] px-[8mm] pt-[3.6mm] pb-[2.8mm]">
        <div className="min-w-0 flex-1">
          <p className="oneday-card-name truncate text-[7.2mm] font-black uppercase leading-tight tracking-[0.01em] text-[#0c1b52]">
            {card.fullName}
          </p>
          <dl className="oneday-card-dl mt-[2mm] space-y-[1.25mm] leading-[1.22]">
            <div className="grid grid-cols-[43mm_3mm_1fr] items-baseline gap-x-[1.5mm]">
              <dt className="whitespace-nowrap text-[3.95mm] font-bold uppercase tracking-[0.04em] text-[#52628e]">NIK</dt>
              <span className="text-[3.95mm] font-bold text-[#52628e]">:</span>
              <dd className="font-mono text-[4.45mm] font-bold text-[#0c1b52]">{card.nik}</dd>
            </div>
            <div className="grid grid-cols-[43mm_3mm_1fr] items-baseline gap-x-[1.5mm]">
              <dt className="whitespace-nowrap text-[3.95mm] font-bold uppercase tracking-[0.04em] text-[#52628e]">Tempat/Tgl Lahir</dt>
              <span className="text-[3.95mm] font-bold text-[#52628e]">:</span>
              <dd className="truncate text-[4.45mm] font-semibold text-[#1b2954]">{formatTtl(card.birthPlace, card.birthDate)}</dd>
            </div>
            <div className="grid grid-cols-[43mm_3mm_1fr] items-baseline gap-x-[1.5mm]">
              <dt className="whitespace-nowrap text-[3.95mm] font-bold uppercase tracking-[0.04em] text-[#52628e]">Jenis Kelamin</dt>
              <span className="text-[3.95mm] font-bold text-[#52628e]">:</span>
              <dd className="text-[4.45mm] font-semibold text-[#1b2954]">{card.gender || "—"}</dd>
            </div>
            <div className="grid grid-cols-[43mm_3mm_1fr] items-baseline gap-x-[1.5mm]">
              <dt className="whitespace-nowrap text-[3.95mm] font-bold uppercase tracking-[0.04em] text-[#52628e]">Golongan Darah</dt>
              <span className="text-[3.95mm] font-bold text-[#52628e]">:</span>
              <dd className="text-[4.45mm] font-semibold text-[#1b2954]">{card.bloodType || "—"}</dd>
            </div>
            <div className="grid grid-cols-[43mm_3mm_1fr] items-baseline gap-x-[1.5mm]">
              <dt className="whitespace-nowrap text-[3.95mm] font-bold uppercase tracking-[0.04em] text-[#52628e]">Alamat</dt>
              <span className="text-[3.95mm] font-bold text-[#52628e]">:</span>
              <dd className="whitespace-normal break-words text-[4.45mm] font-semibold leading-[1.22] text-[#1b2954]">{fullAddress}</dd>
            </div>
            <div className="grid grid-cols-[43mm_3mm_1fr] items-baseline gap-x-[1.5mm]">
              <dt className="whitespace-nowrap text-[3.95mm] font-bold uppercase tracking-[0.04em] text-[#52628e]">Klub</dt>
              <span className="text-[3.95mm] font-bold text-[#52628e]">:</span>
              <dd className="whitespace-normal break-words text-[4.45mm] font-semibold leading-[1.22] text-[#1b2954]">{card.institution}</dd>
            </div>
            <div className="grid grid-cols-[43mm_3mm_1fr] items-baseline gap-x-[1.5mm]">
              <dt className="whitespace-nowrap text-[3.95mm] font-bold uppercase tracking-[0.04em] text-[#52628e]">Event</dt>
              <span className="text-[3.95mm] font-bold text-[#52628e]">:</span>
              <dd className="whitespace-normal break-words text-[4.45mm] font-bold leading-[1.22] text-[#10246a]">{card.eventName}</dd>
            </div>
            <div className="grid grid-cols-[43mm_3mm_1fr] items-baseline gap-x-[1.5mm]">
              <dt className="whitespace-nowrap text-[3.95mm] font-bold uppercase tracking-[0.04em] text-[#52628e]">Tanggal Event</dt>
              <span className="text-[3.95mm] font-bold text-[#52628e]">:</span>
              <dd className="text-[4.45mm] font-semibold text-[#1b2954]">{fmtDateRange(card.dayDate ?? card.eventDate, card.eventEndDate)}</dd>
            </div>
            <div className="grid grid-cols-[43mm_3mm_1fr] items-baseline gap-x-[1.5mm]">
              <dt className="whitespace-nowrap text-[3.95mm] font-bold uppercase tracking-[0.04em] text-[#52628e]">Lokasi Event</dt>
              <span className="text-[3.95mm] font-bold text-[#52628e]">:</span>
              <dd className="whitespace-normal break-words text-[4.45mm] font-semibold leading-[1.22] text-[#1b2954]">{card.eventLocation}</dd>
            </div>
          </dl>
        </div>

        {/* Kolom Kanan: QR Code + Kotak Berlaku gaya KIS Tahunan */}
        <div className="flex w-[48mm] shrink-0 flex-col items-center gap-[3mm]">
          {card.photoUrl && (
            <img
              src={card.photoUrl}
              alt={card.fullName}
              className="h-[34mm] w-[26mm] rounded-[2mm] border-[0.8mm] border-[#0c1b52] object-cover object-top"
            />
          )}
          <div className="oneday-card-qrbox flex flex-col items-center rounded-[2.5mm] border border-[#c5d1ea] bg-white p-[2.4mm] shadow-xs">
            <div
              className={
                card.photoUrl
                  ? "h-[32mm] w-[32mm] [&>svg]:h-full [&>svg]:w-full"
                  : "h-[42mm] w-[42mm] [&>svg]:h-full [&>svg]:w-full"
              }
              dangerouslySetInnerHTML={{ __html: card.qrSvg }}
            />
            <span className="oneday-card-qrlabel mt-[1.4mm] text-[2.9mm] font-extrabold uppercase tracking-[0.14em] text-[#52628e]">
              SCAN VERIFIKASI
            </span>
          </div>

          <div className="oneday-card-badge-navy w-full rounded-[1.8mm] border border-[#0c1b52] bg-[#0c1b52] px-[3mm] py-[2mm] text-center text-white">
            <span className="oneday-card-accent block text-[2.7mm] font-bold uppercase tracking-[0.14em] text-[#f2d600]">
              BERLAKU EVENT
            </span>
            <strong className="mt-[0.5mm] block text-[3.6mm] font-extrabold uppercase tracking-[0.04em]">
              {fmtDateRange(card.dayDate ?? card.eventDate, card.eventEndDate)}
            </strong>
          </div>
        </div>
      </div>

      {/* Footer logo afiliasi internasional: UIM - FIM - FIA + SAH UNTUK EVENT TERTERA */}
      <footer className="oneday-card-footer relative z-10 flex items-center justify-between bg-[#0a1440] px-[8mm] py-[2mm] text-[3.5mm] font-bold uppercase tracking-[0.12em] text-white/90">
        <div className="oneday-card-footer-logos inline-flex items-center gap-[5mm] rounded-[1.5mm] bg-white px-[4.2mm] py-[1.1mm]">
          <img src="/brand/uim.png" alt="UIM" decoding="sync" className="h-[5.4mm] w-auto object-contain" />
          <img src="/brand/fim.png" alt="FIM" decoding="sync" className="h-[4.6mm] w-auto object-contain" />
          <img src="/brand/fia.png" alt="FIA" decoding="sync" className="h-[5.6mm] w-auto object-contain" />
        </div>
        <span className="oneday-card-accent text-[#f2d600]">SAH UNTUK EVENT TERTERA</span>
      </footer>
    </div>
  );
}
