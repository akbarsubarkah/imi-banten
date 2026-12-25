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
      className="oneday-card-print relative box-border flex shrink-0 flex-col overflow-hidden rounded-[3mm] border border-slate-300 bg-gradient-to-br from-slate-50 via-blue-50/70 to-slate-100 text-slate-900 shadow-sm print:shadow-none"
      style={{ width: widthMm, height: heightMm }}
    >
      {/* Header Biru Modern */}
      <header className="flex items-center gap-2 border-b-[0.7mm] border-[#f5e400] bg-gradient-to-r from-[#0a1440] to-[#163172] px-[3mm] py-[1.8mm] text-white">
        <img src="/brand/imi-banten.png" alt="Logo" className="h-[7mm] w-[7mm] shrink-0 object-contain" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[1.5mm] font-semibold uppercase tracking-[0.12em] text-sky-200">
            {card.orgName}
          </p>
          <p className="text-[2.45mm] font-black uppercase tracking-wide text-white">
            KARTU IZIN START (KIS) ONE DAY
          </p>
        </div>
        <span className="shrink-0 rounded-[0.6mm] bg-[#f5e400] px-[1.4mm] py-[0.5mm] text-[1.5mm] font-extrabold uppercase tracking-wider text-[#0a1440]">
          ONE DAY
        </span>
      </header>

      {/* Strip Nomor Registrasi */}
      <div className="flex items-center justify-between border-b border-slate-300/70 bg-slate-200/70 px-[3mm] py-[1mm]">
        <span className="text-[1.5mm] font-bold uppercase tracking-wider text-slate-600">NO. REG</span>
        <span className="font-mono text-[2.2mm] font-extrabold tracking-wide text-[#0a1440]">
          {card.registrationNumber}
        </span>
        <span className="text-[1.45mm] font-bold uppercase text-sky-800">
          TERBIT: {fmtDate(card.issuedAt)}
        </span>
      </div>

      {/* Isi Kartu */}
      <div className="flex min-h-0 flex-1 gap-[2.2mm] px-[3mm] py-[1.8mm]">
        <div className="min-w-0 flex-1 space-y-[0.7mm] text-[1.65mm] leading-tight">
          <p className="truncate text-[2.5mm] font-extrabold uppercase text-[#0a1440]">{card.fullName}</p>
          <div className="grid grid-cols-[15mm_1fr] gap-y-[0.5mm]">
            <span className="font-semibold text-slate-500">NIK</span>
            <span className="font-mono font-bold text-slate-800">: {card.nik}</span>

            <span className="font-semibold text-slate-500">Instansi</span>
            <span className="truncate font-semibold text-slate-800">: {card.institution}</span>

            <span className="font-semibold text-slate-500">Event</span>
            <span className="truncate font-bold text-[#163172]">: {card.eventName}</span>

            <span className="font-semibold text-slate-500">Tgl / Lokasi</span>
            <span className="truncate text-slate-700">: {fmtDate(card.eventDate)} · {card.eventLocation}</span>

            <span className="font-semibold text-slate-500">Keperluan</span>
            <span className="line-clamp-2 text-slate-700">: {card.purpose}</span>
          </div>
        </div>

        {/* Kolom Kanan: Foto + QR Code */}
        <div className="flex w-[16mm] shrink-0 flex-col items-center justify-between gap-[1mm]">
          {card.photoUrl ? (
            <img
              src={card.photoUrl}
              alt={card.fullName}
              className="h-[13.5mm] w-[11mm] rounded-[0.8mm] border border-[#0a1440] object-cover object-top"
            />
          ) : null}
          <div
            className="h-[14mm] w-[14mm] rounded-[0.8mm] border border-slate-300 bg-white p-[0.7mm] [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: card.qrSvg }}
          />
        </div>
      </div>

      {/* Footer */}
      <footer className="flex items-center justify-between bg-[#0a1440] px-[3mm] py-[0.9mm] text-[1.4mm] font-semibold text-white/85">
        <span>Petugas Penerbit: {card.officerName}</span>
        <span className="text-[#f5e400]">SAH UNTUK EVENT TERTERA</span>
      </footer>
    </div>
  );
}
