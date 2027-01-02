"use client";

import { useState } from "react";
import { Printer, Download, CreditCard, Scissors, FileSpreadsheet, Layers } from "lucide-react";
import { KisCardFront, KisCardBack, type KisCardData } from "./kis-card";
import { renderKisFrontPng, renderKisBackPng } from "./kis-canvas-export";

type PrintMode = "a4" | "fold" | "pvc";

const MODES: { key: PrintMode; label: string; desc: string; icon: typeof Printer }[] = [
  {
    key: "a4",
    label: "Kertas A4 (Depan & Belakang)",
    desc: "Ukuran asli KTP 85,60 × 53,98 mm dengan garis potong untuk laminating.",
    icon: FileSpreadsheet,
  },
  {
    key: "fold",
    label: "Kertas A4 — Mode Lipat KTP",
    desc: "Depan & belakang berdampingan, potong pinggir lalu lipat & laminating.",
    icon: Layers,
  },
  {
    key: "pvc",
    label: "Printer Kartu PVC (CR80)",
    desc: "Ukuran halaman tepat 85,60 × 53,98 mm (Hal. 1 Depan, Hal. 2 Belakang).",
    icon: CreditCard,
  },
];

export function KisPrintStudio({ data, issued }: { data: KisCardData; issued: boolean }) {
  const [mode, setMode] = useState<PrintMode>("a4");
  const [cropMarks, setCropMarks] = useState(true);
  const [downloading, setDownloading] = useState<"front" | "back" | null>(null);

  const downloadSide = async (side: "front" | "back") => {
    setDownloading(side);
    try {
      const url = side === "front" ? await renderKisFrontPng(data) : await renderKisBackPng(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `KIS-${data.kisNumber || data.code}-${side === "front" ? "depan" : "belakang"}-600dpi.png`;
      a.click();
    } finally {
      setDownloading(null);
    }
  };

  // Dynamic @page rule so PVC mode sets exact CR80 card paper size (85.60 x 53.98 mm landscape)
  const pageRule =
    mode === "pvc"
      ? `@media print { @page { size: 85.60mm 53.98mm; margin: 0; } html, body { width: 85.60mm !important; height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; } }`
      : `@media print { @page { size: A4 portrait; margin: 12mm; } }`;

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: pageRule }} />

      {/* Panel kontrol cetak */}
      <div className="no-print mb-6 space-y-4 border border-white/10 bg-white/[0.025] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">
              Pengaturan Cetak Kartu KTP / ID-1
            </p>
            <p className="mt-1 text-[12px] text-white/50">
              Standar ISO/IEC 7810 ID-1 (CR80) · 85,60 × 53,98 mm · radius sudut 3,18 mm
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {issued ? (
              <>
                <button
                  type="button"
                  onClick={() => downloadSide("front")}
                  disabled={downloading !== null}
                  className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloading === "front" ? "Memproses…" : "PNG Depan"}
                </button>
                <button
                  type="button"
                  onClick={() => downloadSide("back")}
                  disabled={downloading !== null}
                  className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {downloading === "back" ? "Memproses…" : "PNG Belakang"}
                </button>
                <button type="button" onClick={() => window.print()} className="btn !px-5 !py-2.5 text-[11px]">
                  <Printer className="h-3.5 w-3.5" /> Cetak Kartu KIS
                </button>
              </>
            ) : (
              <span className="border border-amber-400/30 bg-amber-400/10 px-4 py-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.14em] text-amber-200">
                Menunggu penerbitan nomor KIS
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {MODES.map((m) => {
            const active = mode === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setMode(m.key)}
                className={`flex flex-col items-start border p-3.5 text-left transition ${
                  active
                    ? "border-red bg-red/10 text-white"
                    : "border-white/10 bg-black/20 text-white/60 hover:border-white/25 hover:text-white"
                }`}
              >
                <div className="flex items-center gap-2">
                  <m.icon className={`h-4 w-4 ${active ? "text-red" : "text-white/40"}`} />
                  <span className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.12em]">
                    {m.label}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-white/45">{m.desc}</p>
              </button>
            );
          })}
        </div>

        {mode !== "pvc" && (
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-[12px] text-white/65">
            <input
              type="checkbox"
              checked={cropMarks}
              onChange={(e) => setCropMarks(e.target.checked)}
              className="h-4 w-4 accent-[#f5e400]"
            />
            <Scissors className="h-3.5 w-3.5 text-white/40" />
            Tampilkan tanda potong sudut (crop marks) untuk pemotongan rapi
          </label>
        )}
      </div>

      {/* Area lembar cetak */}
      <div
        className={`print-sheet mx-auto w-fit max-w-full overflow-x-auto rounded-sm bg-white p-4 shadow-2xl sm:p-8 print:max-w-none print:overflow-visible print:bg-transparent print:p-0 print:shadow-none ${
          mode === "pvc" ? "is-pvc-mode" : ""
        }`}
      >
        {mode === "a4" && (
          <div className="flex flex-col items-center gap-8 print:gap-10">
            <div className="flex flex-col items-center gap-2">
              <p className="no-print font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-black/45">
                Sisi Depan — 85,60 × 53,98 mm (Ukuran KTP)
              </p>
              <KisCardFront data={data} cropMarks={cropMarks} />
            </div>

            <div className="no-print flex items-center gap-2.5 text-[10px] uppercase tracking-[0.16em] text-black/30">
              <Scissors className="h-3 w-3" /> Potong mengikuti tanda sudut · laminating depan &amp; belakang
            </div>

            <div className="flex flex-col items-center gap-2">
              <p className="no-print font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-black/45">
                Sisi Belakang — 85,60 × 53,98 mm (Ukuran KTP)
              </p>
              <KisCardBack data={data} cropMarks={cropMarks} />
            </div>
          </div>
        )}

        {mode === "fold" && (
          <div className="flex flex-col items-center gap-3">
            <p className="no-print font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-black/45">
              Mode Lipat KTP — Potong bagian luar lalu lipat pada garis tengah
            </p>
            <div className="kis-fold-pair">
              <KisCardFront data={data} cropMarks={cropMarks} />
              <div className="kis-fold-line" aria-hidden="true" />
              <KisCardBack data={data} cropMarks={cropMarks} />
            </div>
          </div>
        )}

        {mode === "pvc" && (
          <div className="kis-pvc-pages">
            <div className="kis-pvc-page">
              <p className="no-print mb-2 text-center font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-black/45">
                Halaman 1 — Sisi Depan (PVC CR80)
              </p>
              <KisCardFront data={data} cropMarks={false} />
            </div>
            <div className="kis-pvc-page">
              <p className="no-print mb-2 mt-6 text-center font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-black/45">
                Halaman 2 — Sisi Belakang (PVC CR80)
              </p>
              <KisCardBack data={data} cropMarks={false} />
            </div>
          </div>
        )}
      </div>

      {/* Panduan cetak */}
      <div className="no-print mt-8 grid gap-4 text-[11.5px] leading-relaxed text-white/40 sm:grid-cols-3">
        <div className="border border-white/8 bg-white/[0.015] p-4">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/70">
            1. Skala cetak wajib 100%
          </p>
          <p className="mt-1.5">
            Pada dialog print browser, atur skala ke <strong className="text-white/75">100% (Actual Size)</strong>, matikan &ldquo;Fit to page&rdquo;, dan aktifkan <strong className="text-white/75">Background graphics</strong> agar warna kartu tercetak penuh.
          </p>
        </div>
        <div className="border border-white/8 bg-white/[0.015] p-4">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/70">
            2. Bahan cetak seperti e-KTP
          </p>
          <p className="mt-1.5">
            Gunakan kartu PVC inkjet/thermal CR80 (ketebalan 0,76 mm) atau kertas PVC ID Card / Art Carton 260 gsm + laminating panas agar hasil persis KTP asli.
          </p>
        </div>
        <div className="border border-white/8 bg-white/[0.015] p-4">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/70">
            3. File PNG 600 DPI siap cetak
          </p>
          <p className="mt-1.5">
            Tombol <strong className="text-white/75">PNG Depan / Belakang</strong> menghasilkan gambar 2022 × 1276 px (600 DPI) yang tajam untuk percetakan kartu PVC, sementara tombol <strong className="text-white/75">Cetak Kartu KIS</strong> menghasilkan PDF vektor.
          </p>
        </div>
      </div>
    </div>
  );
}
