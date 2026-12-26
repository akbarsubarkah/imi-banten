"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Printer, FileDown, CheckSquare, Square, Search, Grid2x2, CreditCard } from "lucide-react";
import { recordKisOneDayBatchPrintAction } from "@/app/admin/actions-kis-oneday";
import { KisOneDayCard, type OneDayCardProps } from "./kis-oneday-card";
import { cn } from "@/lib/utils";
import { SmartAutocomplete } from "@/components/ui/smart-autocomplete";

type PrintMode = "batch" | "single";

function toDateStr(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function KisOneDayA4Studio({
  cards,
  events,
  initialSelectedIds,
}: {
  cards: OneDayCardProps[];
  events: { id: string; title: string }[];
  initialSelectedIds: string[];
}) {
  const [mode, setMode] = useState<PrintMode>("batch");
  const [eventFilter, setEventFilter] = useState<string>("");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [q, setQ] = useState<string>("");
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const validSet = new Set(cards.map((c) => c.id));
    const init = Array.from(new Set(initialSelectedIds)).filter((id) => validSet.has(id));
    return init.length > 0 ? init : cards.slice(0, 10).map((c) => c.id);
  });
  const [printing, setPrinting] = useState(false);

  const filteredCards = useMemo(() => {
    return cards.filter((c) => {
      if (eventFilter && c.eventName !== eventFilter) return false;
      if (dateFilter && toDateStr(c.eventDate) !== dateFilter && toDateStr(c.issuedAt) !== dateFilter) return false;
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        const hay = `${c.registrationNumber} ${c.fullName} ${c.nik} ${c.institution} ${c.eventName}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [cards, eventFilter, dateFilter, q]);

  // Pastikan peserta yang sama tidak masuk dua kali
  const selectedCards = useMemo(() => {
    const byId = new Map(cards.map((c) => [c.id, c]));
    const unique: OneDayCardProps[] = [];
    const seen = new Set<string>();
    for (const id of selectedIds) {
      if (seen.has(id)) continue;
      const item = byId.get(id);
      if (item) {
        seen.add(id);
        unique.push(item);
      }
    }
    return unique;
  }, [cards, selectedIds]);

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectAllFiltered = () => {
    const merged = Array.from(new Set([...selectedIds, ...filteredCards.map((c) => c.id)]));
    setSelectedIds(merged);
  };

  const clearSelection = () => setSelectedIds([]);

  // Bagi menjadi halaman: Mode Massal = 10 kartu/halaman (2×5), Mode Satu Kartu = 1 kartu/halaman
  const pages = useMemo(() => {
    const perPage = mode === "single" ? 1 : 10;
    const chunks: OneDayCardProps[][] = [];
    for (let i = 0; i < selectedCards.length; i += perPage) {
      chunks.push(selectedCards.slice(i, i + perPage));
    }
    return chunks;
  }, [selectedCards, mode]);

  const handlePrint = async (type: "cetak" | "pdf") => {
    if (selectedCards.length === 0) return;
    setPrinting(true);
    try {
      await recordKisOneDayBatchPrintAction(
        selectedCards.map((c) => c.id),
        type
      );
    } catch {
      // tetap lanjutkan dialog cetak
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
              @page {
                size: 210mm 297mm;
                margin: 0;
              }
              html, body {
                width: 210mm;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
              }
              .no-print { display: none !important; }
              .a4-sheet {
                width: 210mm !important;
                height: 297mm !important;
                margin: 0 !important;
                box-shadow: none !important;
                page-break-after: always;
                break-after: page;
              }
              .a4-sheet:last-child {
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
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/admin/kis-oneday?tab=cetak" className="btn btn-outline !px-3 !py-2 text-[11px]">
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali
            </Link>
            <div>
              <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-red">
                Cetak Format A4 · 210 × 297 mm Portrait
              </p>
              <p className="text-[12.5px] text-white/75">
                {selectedCards.length} kartu dipilih · {pages.length} halaman A4 (ukuran kartu 86 × 54 mm)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode("single")}
              className={cn(
                "inline-flex items-center gap-1.5 border px-3 py-2 text-[11px] font-600 uppercase tracking-wider transition",
                mode === "single" ? "border-red bg-red/15 text-white" : "border-white/15 text-white/55 hover:text-white"
              )}
            >
              <CreditCard className="h-3.5 w-3.5" /> Satu Kartu / Hal
            </button>
            <button
              type="button"
              onClick={() => setMode("batch")}
              className={cn(
                "inline-flex items-center gap-1.5 border px-3 py-2 text-[11px] font-600 uppercase tracking-wider transition",
                mode === "batch" ? "border-red bg-red/15 text-white" : "border-white/15 text-white/55 hover:text-white"
              )}
            >
              <Grid2x2 className="h-3.5 w-3.5" /> Massal (2×5 = 10 / Hal)
            </button>

            <button
              type="button"
              onClick={() => void handlePrint("pdf")}
              disabled={printing || selectedCards.length === 0}
              className="btn btn-outline !px-3.5 !py-2 text-[11px] disabled:opacity-50"
            >
              <FileDown className="h-3.5 w-3.5" /> Download PDF
            </button>
            <button
              type="button"
              onClick={() => void handlePrint("cetak")}
              disabled={printing || selectedCards.length === 0}
              className="btn !px-4 !py-2 text-[11px] disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" /> Cetak Langsung
            </button>
          </div>
        </div>
      </div>

      {/* Panel Pemilihan Peserta */}
      <div className="no-print mx-auto max-w-6xl px-6 pt-6">
        <div className="admin-card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
                <SmartAutocomplete
                  scope="kis_oneday"
                  value={q}
                  onValueChange={setQ}
                  placeholder="Cari nama, no. reg, NIK…"
                  className="w-[210px]"
                  inputClassName="admin-input w-full !py-1.5 pl-9 text-[12px]"
                  dropdownClassName="min-w-[300px]"
                />
              </div>
              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                className="admin-input w-auto !py-1.5 text-[12px]"
              >
                <option value="">Semua Event</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.title}>{ev.title}</option>
                ))}
              </select>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="admin-input w-auto !py-1.5 text-[12px]"
                aria-label="Filter tanggal"
              />
            </div>

            <div className="flex items-center gap-2">
              <button type="button" onClick={selectAllFiltered} className="btn btn-outline !px-3 !py-1.5 text-[10.5px]">
                Pilih Semua ({filteredCards.length})
              </button>
              <button type="button" onClick={clearSelection} className="btn btn-outline !px-3 !py-1.5 text-[10.5px]">
                Kosongkan
              </button>
            </div>
          </div>

          <div className="grid max-h-[210px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCards.map((c) => {
              const checked = selectedIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleId(c.id)}
                  className={cn(
                    "flex items-center gap-2.5 border px-3 py-2 text-left transition",
                    checked ? "border-red/50 bg-red/15 text-white" : "border-white/10 bg-white/[0.02] text-white/60 hover:border-white/25"
                  )}
                >
                  {checked ? <CheckSquare className="h-4 w-4 shrink-0 text-red" /> : <Square className="h-4 w-4 shrink-0 text-white/30" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-600">{c.fullName}</p>
                    <p className="truncate font-mono text-[10px] text-white/45">
                      {c.registrationNumber} · {c.printCount > 0 ? `Cetak ${c.printCount}x` : "Belum dicetak"}
                    </p>
                  </div>
                </button>
              );
            })}
            {filteredCards.length === 0 && (
              <p className="col-span-full py-6 text-center text-[12px] text-white/40">
                Tidak ada kartu yang cocok dengan filter.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Preview & Lembar Cetak A4 (210 × 297 mm) */}
      <div className="mx-auto max-w-6xl space-y-8 px-6 py-8 print:max-w-none print:space-y-0 print:p-0">
        {pages.length === 0 ? (
          <div className="no-print border border-dashed border-white/15 py-16 text-center text-[13px] text-white/45">
            Pilih minimal 1 peserta di atas untuk menampilkan preview cetak A4.
          </div>
        ) : (
          pages.map((pageCards, pageIndex) => (
            <div key={pageIndex} className="overflow-x-auto print:overflow-visible">
              {mode === "single" ? (
                /* MODE A: SATU KARTU DI TENGAH HALAMAN A4 */
                <div
                  className="a4-sheet relative mx-auto flex flex-col items-center justify-center bg-white shadow-2xl print:shadow-none"
                  style={{ width: "210mm", height: "297mm" }}
                >
                  <div className="relative p-[2.5mm]">
                    <span className="pointer-events-none absolute left-0 top-0 h-[3mm] w-[3mm] border-l-[0.25mm] border-t-[0.25mm] border-slate-500" />
                    <span className="pointer-events-none absolute right-0 top-0 h-[3mm] w-[3mm] border-r-[0.25mm] border-t-[0.25mm] border-slate-500" />
                    <span className="pointer-events-none absolute bottom-0 left-0 h-[3mm] w-[3mm] border-b-[0.25mm] border-l-[0.25mm] border-slate-500" />
                    <span className="pointer-events-none absolute bottom-0 right-0 h-[3mm] w-[3mm] border-b-[0.25mm] border-r-[0.25mm] border-slate-500" />
                    <KisOneDayCard card={pageCards[0]} widthMm="86mm" heightMm="54mm" />
                  </div>
                  <p className="absolute bottom-6 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-slate-400">
                    Halaman {pageIndex + 1} dari {pages.length} · Ukuran Kartu 86 × 54 mm
                  </p>
                </div>
              ) : (
                /* MODE B: CETAK MASSAL 2 KOLOM × 5 BARIS = MAKSIMAL 10 KARTU PER HALAMAN A4 */
                /* Geometri: Lebar = 14 + 86 + 10 + 86 + 14 = 210mm | Tinggi = 7 + (5×54) + (4×3) + 8 = 297mm */
                <div
                  className="a4-sheet relative mx-auto box-border flex flex-col justify-between bg-white shadow-2xl print:shadow-none"
                  style={{
                    width: "210mm",
                    height: "297mm",
                    paddingTop: "7mm",
                    paddingBottom: "4mm",
                    paddingLeft: "14mm",
                    paddingRight: "14mm",
                  }}
                >
                  <div
                    className="relative grid"
                    style={{
                      gridTemplateColumns: "86mm 86mm",
                      columnGap: "10mm",
                      rowGap: "3mm",
                    }}
                  >
                    {/* Garis potong vertikal di tengah antar kolom */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 top-0 border-l-[0.2mm] border-dashed border-slate-400"
                      style={{ left: "91mm" }}
                    />

                    {pageCards.map((card) => (
                      <div key={card.id} className="relative">
                        {/* Garis potong sudut tipis di sekitar kartu */}
                        <span className="pointer-events-none absolute -left-[1.5mm] -top-[1.5mm] h-[2mm] w-[2mm] border-l-[0.2mm] border-t-[0.2mm] border-slate-400" />
                        <span className="pointer-events-none absolute -right-[1.5mm] -top-[1.5mm] h-[2mm] w-[2mm] border-r-[0.2mm] border-t-[0.2mm] border-slate-400" />
                        <span className="pointer-events-none absolute -bottom-[1.5mm] -left-[1.5mm] h-[2mm] w-[2mm] border-b-[0.2mm] border-l-[0.2mm] border-slate-400" />
                        <span className="pointer-events-none absolute -bottom-[1.5mm] -right-[1.5mm] h-[2mm] w-[2mm] border-b-[0.2mm] border-r-[0.2mm] border-slate-400" />
                        <KisOneDayCard card={card} widthMm="86mm" heightMm="54mm" />
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-[8.5px] uppercase tracking-[0.14em] text-slate-400">
                    <span>KIS One Day · IMI Provinsi Banten (86 × 54 mm · Skala 100%)</span>
                    <span>
                      Halaman {pageIndex + 1} dari {pages.length}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
