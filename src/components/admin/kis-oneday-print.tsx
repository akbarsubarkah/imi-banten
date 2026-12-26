"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Printer, CheckCircle2, FileDown, RotateCcw, Grid2x2 } from "lucide-react";
import { completeKisOneDayAction, recordKisOneDayPrintAction } from "@/app/admin/actions-kis-oneday";
import { KisOneDayCard, type OneDayCardProps } from "./kis-oneday-card";

export type { OneDayCardProps };

export function KisOneDayPrintStudio({
  recordId,
  cards,
  justIssued,
}: {
  recordId: string;
  cards: OneDayCardProps[];
  justIssued: boolean;
}) {
  const [selectedDay, setSelectedDay] = useState<number | "all">(cards.length > 1 ? "all" : (cards[0]?.dayNumber ?? 1));
  const [printing, setPrinting] = useState(false);

  const primary = cards[0];
  const widthMm = "210mm";
  const heightMm = "148mm";

  const visibleCards = useMemo(() => {
    if (selectedDay === "all") return cards;
    return cards.filter((c) => (c.dayNumber ?? 1) === selectedDay);
  }, [cards, selectedDay]);

  const pages = useMemo(() => {
    const chunks: OneDayCardProps[][] = [];
    for (let i = 0; i < visibleCards.length; i += 2) {
      chunks.push(visibleCards.slice(i, i + 2));
    }
    return chunks;
  }, [visibleCards]);

  const handlePrint = async (mode: "cetak" | "pdf") => {
    setPrinting(true);
    try {
      await recordKisOneDayPrintAction(recordId, mode);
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
                page-break-after: always;
                break-after: page;
              }
              .oneday-a4-single:last-child {
                page-break-after: auto;
                break-after: auto;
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
              <p className="font-[family-name:var(--font-cond)] text-[12px] font-700 text-red">{primary.registrationNumber}</p>
              <p className="text-[12px] text-white/60">
                {primary.fullName} · {cards.length} Hari · Dicetak {primary.printCount}x
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {cards.length > 1 && (
              <select
                value={String(selectedDay)}
                onChange={(e) => setSelectedDay(e.target.value === "all" ? "all" : Number(e.target.value))}
                className="admin-input w-auto !py-2 text-[11px]"
                aria-label="Pilih hari cetak"
              >
                <option value="all">Semua Hari ({cards.length} Kartu)</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.dayNumber ?? 1}>
                    Cetak Hari ke-{c.dayNumber ?? 1}
                  </option>
                ))}
              </select>
            )}

            <span className="border border-white/15 bg-white/5 px-3 py-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.12em] text-white/75">
              21 × 14,8 cm (A5 Landscape)
            </span>

            <Link
              href={`/admin/kis-oneday/cetak-massal?selected=${recordId}`}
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
              {primary.printCount > 0 ? <RotateCcw className="h-3.5 w-3.5" /> : <Printer className="h-3.5 w-3.5" />}
              {primary.printCount > 0 ? "CETAK ULANG" : "CETAK KARTU"}
            </button>

            {primary.status === "disetujui" && (
              <form action={completeKisOneDayAction}>
                <input type="hidden" name="id" value={recordId} />
                <input type="hidden" name="backTo" value={`/admin/kis-oneday/cetak/${recordId}`} />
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

      <div className="mx-auto max-w-5xl space-y-8 px-6 py-8 print:max-w-none print:space-y-0 print:p-0">
        {justIssued && (
          <div className="no-print flex items-center gap-2 border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-[12.5px] text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Pendaftaran disetujui dan {cards.length} kartu KIS One Day ({cards.map((c) => `Hari ke-${c.dayNumber ?? 1}`).join(", ")}) berhasil diterbitkan.
          </div>
        )}

        {pages.map((pageCards, pageIndex) => (
          <div key={pageIndex} className="overflow-x-auto print:overflow-visible">
            <div
              className={`oneday-a4-single relative mx-auto flex flex-col bg-white shadow-2xl print:shadow-none ${
                pageCards.length === 1 ? "items-center justify-center" : "justify-start"
              }`}
              style={{ width: "210mm", height: "297mm" }}
            >
              {pageCards.length === 1 ? (
                <div className="relative border-y border-dashed border-slate-400 py-[0.5mm]">
                  <KisOneDayCard card={pageCards[0]} widthMm={widthMm} heightMm={heightMm} />
                </div>
              ) : (
                <div className="flex flex-col">
                  {pageCards.map((c, idx) => (
                    <div key={c.id} className={idx === 1 ? "border-t border-dashed border-slate-400" : ""}>
                      <KisOneDayCard card={c} widthMm={widthMm} heightMm={heightMm} />
                    </div>
                  ))}
                </div>
              )}

              <p className="no-print absolute bottom-3 right-4 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-slate-400">
                Halaman {pageIndex + 1} dari {pages.length} · Skala 100% (21 × 14,8 cm)
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
