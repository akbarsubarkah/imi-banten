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
  widthMm = "210mm",
  heightMm = "148mm",
}: {
  card: OneDayCardProps;
  widthMm?: string;
  heightMm?: string;
}) {
  return (
    <div
      className="oneday-card-print relative box-border flex shrink-0 flex-col overflow-hidden rounded-[4mm] border border-slate-300 bg-gradient-to-br from-[#f8fafd] via-[#edf2fa] to-[#e3ebf7] text-slate-900 shadow-sm print:shadow-none"
      style={{ width: widthMm, height: heightMm }}
    >
      {/* Watermark halus di tengah */}
      <img
        src="/brand/imi-banten.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[55%] h-[64mm] w-auto -translate-x-1/2 -translate-y-1/2 opacity-[0.06]"
      />

      {/* Header Biru Modern */}
      <header className="relative z-10 flex items-center gap-[5mm] border-b-[1.5mm] border-[#f5e400] bg-gradient-to-r from-[#0a1440] to-[#163172] px-[8mm] py-[5mm] text-white">
        <img src="/brand/imi-banten.png" alt="Logo" className="h-[18mm] w-[18mm] shrink-0 object-contain" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[3.8mm] font-semibold uppercase tracking-[0.14em] text-sky-200">
            {card.orgName}
          </p>
          <p className="mt-[0.8mm] text-[6.2mm] font-black uppercase tracking-wide text-white">
            KARTU IZIN START (KIS) ONE DAY
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center justify-center rounded-[1.5mm] bg-[#f5e400] px-[4.2mm] py-[1.8mm] text-[3.8mm] font-extrabold uppercase leading-none tracking-wider text-[#0a1440]">
          ONE DAY
        </span>
      </header>

      {/* Strip Nomor KIS */}
      <div className="relative z-10 flex items-center gap-[4mm] border-b border-slate-300/70 bg-[#e2e8f4] px-[8mm] py-[2.8mm]">
        <span className="text-[3.6mm] font-bold uppercase tracking-wider text-slate-600">NO. KIS</span>
        <span className="font-mono text-[5.2mm] font-extrabold tracking-wide text-[#0a1440]">
          {card.registrationNumber}
        </span>
        <span className="ml-auto rounded-[1.2mm] bg-[#0a1440] px-[3.6mm] py-[1.3mm] text-[3.4mm] font-bold uppercase leading-none tracking-wider text-white">
          TERBIT: {fmtDate(card.issuedAt)}
        </span>
      </div>

      {/* Isi Kartu */}
      <div className="relative z-10 flex min-h-0 flex-1 items-start gap-[7mm] px-[8mm] pt-[6mm] pb-[5mm]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[6.8mm] font-extrabold uppercase tracking-tight text-[#0a1440]">
            {card.fullName}
          </p>
          <div className="mt-[3.5mm] grid grid-cols-[36mm_5mm_1fr] items-baseline gap-y-[2.4mm] text-[4.2mm] leading-[1.3]">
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
        <div className="flex w-[48mm] shrink-0 flex-col items-center justify-center gap-[3mm]">
          {card.photoUrl ? (
            <>
              <img
                src={card.photoUrl}
                alt={card.fullName}
                className="h-[36mm] w-[28mm] rounded-[2mm] border border-[#0a1440] object-cover object-top"
              />
              <div
                className="h-[36mm] w-[36mm] rounded-[2mm] border border-slate-300 bg-white p-[1.8mm] [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: card.qrSvg }}
              />
            </>
          ) : (
            <div className="flex flex-col items-center gap-[2mm]">
              <div
                className="h-[46mm] w-[46mm] rounded-[2.5mm] border border-slate-300 bg-white p-[2.2mm] shadow-xs [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: card.qrSvg }}
              />
              <span className="text-[3.2mm] font-bold uppercase tracking-[0.12em] text-slate-500">
                SCAN VERIFIKASI
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 flex items-center justify-between bg-[#0a1440] px-[8mm] py-[2.8mm] text-[3.5mm] font-semibold text-white/85">
        <span>Sekretariat IMI Provinsi Banten</span>
        <span className="text-[#f5e400]">SAH UNTUK EVENT TERTERA</span>
      </footer>
    </div>
  );
}
