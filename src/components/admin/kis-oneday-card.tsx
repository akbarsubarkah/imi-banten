export type OneDayCardProps = {
  id: string;
  registrationNumber: string;
  fullName: string;
  nik: string;
  institution: string;
  purpose: string;
  eventName: string;
  eventDate: string;
  eventLocation: string;
  issuedAt: string;
  officerName: string;
  orgName: string;
  photoUrl: string | null;
  qrSvg: string;
  status: string;
  printCount: number;
  cardSize?: "id1" | "idcard";
};

function fmtDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function KisOneDayCard({
  card,
  widthMm = "86mm",
  heightMm = "54mm",
}: {
  card: OneDayCardProps;
  widthMm?: string;
  heightMm?: string;
}) {
  return (
    <div
      className="oneday-card-print relative box-border flex shrink-0 flex-col overflow-hidden rounded-[3mm] border border-slate-300 bg-gradient-to-br from-[#f8fafd] via-[#edf2fa] to-[#e3ebf7] text-slate-900 shadow-sm print:shadow-none"
      style={{ width: widthMm, height: heightMm }}
    >
      {/* Watermark halus di tengah */}
      <img
        src="/brand/imi-banten.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[55%] h-[24mm] w-auto -translate-x-1/2 -translate-y-1/2 opacity-[0.06]"
      />

      {/* Header Biru Modern */}
      <header className="relative z-10 flex items-center gap-[2.2mm] border-b-[0.7mm] border-[#f5e400] bg-gradient-to-r from-[#0a1440] to-[#163172] px-[3mm] py-[1.9mm] text-white">
        <img src="/brand/imi-banten.png" alt="Logo" className="h-[7.2mm] w-[7.2mm] shrink-0 object-contain" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[1.5mm] font-semibold uppercase tracking-[0.12em] text-sky-200">
            {card.orgName}
          </p>
          <p className="text-[2.45mm] font-black uppercase tracking-wide text-white">
            KARTU IZIN START (KIS) ONE DAY
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center justify-center rounded-[0.6mm] bg-[#f5e400] px-[1.6mm] py-[0.65mm] text-[1.55mm] font-extrabold uppercase leading-none tracking-wider text-[#0a1440]">
          ONE DAY
        </span>
      </header>

      {/* Strip Nomor KIS */}
      <div className="relative z-10 flex items-center gap-[1.8mm] border-b border-slate-300/70 bg-[#e2e8f4] px-[3mm] py-[1.05mm]">
        <span className="text-[1.5mm] font-bold uppercase tracking-wider text-slate-600">NO. KIS</span>
        <span className="font-mono text-[2.15mm] font-extrabold tracking-wide text-[#0a1440]">
          {card.registrationNumber}
        </span>
        <span className="ml-auto rounded-[0.5mm] bg-[#0a1440] px-[1.5mm] py-[0.45mm] text-[1.4mm] font-bold uppercase leading-none tracking-wider text-white">
          TERBIT: {fmtDate(card.issuedAt)}
        </span>
      </div>

      {/* Isi Kartu */}
      <div className="relative z-10 flex min-h-0 flex-1 items-start gap-[2.6mm] px-[3mm] pt-[1.8mm] pb-[1.5mm]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[2.65mm] font-extrabold uppercase tracking-tight text-[#0a1440]">
            {card.fullName}
          </p>
          <div className="mt-[1.2mm] grid grid-cols-[14.5mm_2.2mm_1fr] items-baseline gap-y-[0.85mm] text-[1.72mm] leading-[1.22]">
            <span className="font-semibold text-slate-500">NIK</span>
            <span className="font-semibold text-slate-400">:</span>
            <span className="font-mono font-bold text-slate-900">{card.nik}</span>

            <span className="font-semibold text-slate-500">Instansi</span>
            <span className="font-semibold text-slate-400">:</span>
            <span className="truncate font-semibold text-slate-800">{card.institution}</span>

            <span className="font-semibold text-slate-500">Event</span>
            <span className="font-semibold text-slate-400">:</span>
            <span className="truncate font-bold text-[#163172]">{card.eventName}</span>

            <span className="font-semibold text-slate-500">Tgl / Lokasi</span>
            <span className="font-semibold text-slate-400">:</span>
            <span className="truncate text-slate-700">
              {fmtDate(card.eventDate)} · {card.eventLocation}
            </span>

            <span className="font-semibold text-slate-500">Keperluan</span>
            <span className="font-semibold text-slate-400">:</span>
            <span className="line-clamp-2 text-slate-700">{card.purpose}</span>
          </div>
        </div>

        {/* Kolom Kanan: Foto (jika ada) + QR Code */}
        <div className="flex w-[19mm] shrink-0 flex-col items-center justify-center gap-[1.2mm]">
          {card.photoUrl ? (
            <>
              <img
                src={card.photoUrl}
                alt={card.fullName}
                className="h-[14mm] w-[11.2mm] rounded-[0.8mm] border border-[#0a1440] object-cover object-top"
              />
              <div
                className="h-[14.5mm] w-[14.5mm] rounded-[0.9mm] border border-slate-300 bg-white p-[0.7mm] [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: card.qrSvg }}
              />
            </>
          ) : (
            <div className="flex flex-col items-center gap-[0.8mm]">
              <div
                className="h-[18.5mm] w-[18.5mm] rounded-[1mm] border border-slate-300 bg-white p-[0.9mm] shadow-xs [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: card.qrSvg }}
              />
              <span className="text-[1.3mm] font-bold uppercase tracking-[0.1em] text-slate-500">
                SCAN VERIFIKASI
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 flex items-center justify-between bg-[#0a1440] px-[3mm] py-[1mm] text-[1.42mm] font-semibold text-white/85">
        <span>Sekretariat IMI Provinsi Banten</span>
        <span className="text-[#f5e400]">SAH UNTUK EVENT TERTERA</span>
      </footer>
    </div>
  );
}
