"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Printer, CheckCircle2, FileDown, RotateCcw } from "lucide-react";
import { completeKisOneDayAction, recordKisOneDayPrintAction } from "@/app/admin/actions-kis-oneday";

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
  cardSize: "id1" | "idcard";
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

export function KisOneDayPrintStudio({
  card,
  justIssued,
}: {
  card: OneDayCardProps;
  justIssued: boolean;
}) {
  const [size, setSize] = useState<"id1" | "idcard">(card.cardSize);
  const [printing, setPrinting] = useState(false);

  const widthMm = size === "idcard" ? "90mm" : "85.6mm";
  const heightMm = size === "idcard" ? "60mm" : "54mm";

  const handlePrint = async (mode: "cetak" | "pdf") => {
    setPrinting(true);
    try {
      await recordKisOneDayPrintAction(card.id, mode);
    } catch {
      // tetap lanjutkan dialog cetak jika pencatatan terlambat
    } finally {
      setPrinting(false);
    }
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#0a0b0d] text-white print:bg-white print:text-slate-900">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              @page { size: A4 portrait; margin: 12mm; }
              .no-print { display: none !important; }
              .oneday-card-print {
                box-shadow: none !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                break-inside: avoid;
              }
            }
          `,
        }}
      />

      {/* Toolbar */}
      <div className="no-print border-b border-white/10 bg-[#0e1014] px-6 py-4">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/admin/kis-oneday?tab=data" className="btn btn-outline !px-3 !py-2 text-[11px]">
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali
            </Link>
            <div>
              <p className="font-mono text-[12px] font-700 text-sky-300">{card.registrationNumber}</p>
              <p className="text-[12px] text-white/60">
                {card.fullName} · Dicetak {card.printCount}x
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={size}
              onChange={(e) => setSize(e.target.value === "idcard" ? "idcard" : "id1")}
              className="admin-input w-auto !py-2 text-[11px]"
              aria-label="Ukuran kartu"
            >
              <option value="id1">Ukuran KTP (85,6 × 54 mm)</option>
              <option value="idcard">Ukuran ID Card (90 × 60 mm)</option>
            </select>

            <button
              type="button"
              onClick={() => void handlePrint("pdf")}
              disabled={printing}
              className="btn btn-outline !px-3.5 !py-2 text-[11px]"
            >
              <FileDown className="h-3.5 w-3.5" /> Simpan PDF
            </button>

            <button
              type="button"
              onClick={() => void handlePrint("cetak")}
              disabled={printing}
              className="btn !bg-sky-500 !text-white hover:!bg-sky-400 !px-4 !py-2 text-[11px]"
            >
              {card.printCount > 0 ? <RotateCcw className="h-3.5 w-3.5" /> : <Printer className="h-3.5 w-3.5" />}
              {card.printCount > 0 ? "CETAK ULANG" : "CETAK KARTU"}
            </button>

            {card.status === "disetujui" && (
              <form action={completeKisOneDayAction}>
                <input type="hidden" name="id" value={card.id} />
                <input type="hidden" name="backTo" value={`/admin/kis-oneday/cetak/${card.id}`} />
                <button
                  type="submit"
                  className="btn !bg-emerald-500 !text-white hover:!bg-emerald-400 !px-4 !py-2 text-[11px]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Tandai Selesai Diserahkan
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-8 print:p-0">
        {justIssued && (
          <div className="no-print mb-6 flex items-center gap-2 border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-[12.5px] text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Pendaftaran disetujui dan nomor registrasi <strong>{card.registrationNumber}</strong> berhasil diterbitkan. Silakan cetak kartu dan klik &ldquo;Tandai Selesai Diserahkan&rdquo;.
          </div>
        )}

        <div className="flex flex-col items-center justify-center rounded-sm bg-white p-8 shadow-2xl print:bg-transparent print:p-0 print:shadow-none">
          <p className="no-print mb-4 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-slate-400">
            Pratinjau Kartu KIS One Day ({widthMm} × {heightMm})
          </p>

          {/* KARTU KIS ONE DAY */}
          <div
            className="oneday-card-print relative flex flex-col overflow-hidden rounded-[3mm] border border-slate-300 bg-gradient-to-br from-slate-50 via-blue-50/70 to-slate-100 text-slate-900 shadow-lg"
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
            <div className="flex flex-1 gap-[2.2mm] px-[3mm] py-[1.8mm] min-h-0">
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
        </div>
      </div>
    </div>
  );
}
