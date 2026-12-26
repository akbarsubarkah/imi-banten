"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Printer, CheckCircle2, FileDown, RotateCcw, Grid2x2 } from "lucide-react";
import { completeKisOneDayAction, recordKisOneDayPrintAction } from "@/app/admin/actions-kis-oneday";
import { KisOneDayCard, type OneDayCardProps } from "./kis-oneday-card";

export type { OneDayCardProps };

export function KisOneDayPrintStudio({
  card,
  justIssued,
}: {
  card: OneDayCardProps;
  justIssued: boolean;
}) {
  const [printing, setPrinting] = useState(false);

  // Ukuran resmi KIS One Day: 21 × 14,8 cm (210 × 148 mm)
  const widthMm = "210mm";
  const heightMm = "148mm";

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
              @page { size: 210mm 297mm; margin: 0; }
              html, body {
                width: 210mm;
                height: 297mm;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
              }
              .no-print { display: none !important; }
              .oneday-a4-single {
                width: 210mm !important;
                height: 297mm !important;
                margin: 0 !important;
                padding: 0 !important;
                box-shadow: none !important;
              }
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
              <p className="font-mono text-[12px] font-700 text-red">{card.registrationNumber}</p>
              <p className="text-[12px] text-white/60">
                {card.fullName} · Dicetak {card.printCount}x
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="border border-white/15 bg-white/5 px-3 py-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.12em] text-white/75">
              Ukuran: 21 × 14,8 cm (210 × 148 mm)
            </span>

            <Link
              href={`/admin/kis-oneday/cetak-massal?selected=${card.id}`}
              className="btn btn-outline !px-3.5 !py-2 text-[11px]"
            >
              <Grid2x2 className="h-3.5 w-3.5" /> Cetak Massal A4
            </Link>

            <button
              type="button"
              onClick={() => void handlePrint("pdf")}
              disabled={printing}
              className="btn btn-outline !px-3.5 !py-2 text-[11px]"
            >
              <FileDown className="h-3.5 w-3.5" /> Download PDF
            </button>

            <button
              type="button"
              onClick={() => void handlePrint("cetak")}
              disabled={printing}
              className="btn !px-4 !py-2 text-[11px]"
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

      <div className="mx-auto max-w-5xl px-6 py-8 print:max-w-none print:p-0">
        {justIssued && (
          <div className="no-print mb-6 flex items-center gap-2 border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-[12.5px] text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Pendaftaran disetujui dan nomor registrasi <strong>{card.registrationNumber}</strong> berhasil diterbitkan. Silakan cetak kartu pada kertas A4 (skala 100%) lalu klik &ldquo;Tandai Selesai Diserahkan&rdquo;.
          </div>
        )}

        {/* Lembar A4 Portrait (210 × 297 mm) — Mode Cetak Satu Kartu di Tengah Halaman */}
        <div className="overflow-x-auto print:overflow-visible">
          <div
            className="oneday-a4-single relative mx-auto flex flex-col items-center justify-center bg-white shadow-2xl print:shadow-none"
            style={{ width: "210mm", height: "297mm" }}
          >
            <p className="no-print absolute top-5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-slate-400">
              Preview A4 Portrait (210 × 297 mm) · Kartu 21 × 14,8 cm ({widthMm} × {heightMm})
            </p>

            {/* Garis potong horizontal tipis atas & bawah */}
            <div className="relative border-y border-dashed border-slate-400 py-[0.5mm]">
              <KisOneDayCard card={card} widthMm={widthMm} heightMm={heightMm} />
            </div>

            <p className="absolute bottom-6 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-slate-400">
              Halaman 1 dari 1 · Skala 100% (21 × 14,8 cm / {widthMm} × {heightMm})
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
