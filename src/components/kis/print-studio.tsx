"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Printer,
  Download,
  CreditCard,
  Scissors,
  FileSpreadsheet,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  KeyRound,
  Copy,
  Trash2,
} from "lucide-react";
import { KisCardFront, KisCardBack, type KisCardData } from "./kis-card";
import { renderKisFrontPng, renderKisBackPng } from "./kis-canvas-export";

type PrintMode = "a4" | "fold" | "pvc";

type PrintJobSummary = {
  id: string;
  registrationCode: string;
  kisNumber: string;
  participantName: string;
  mode: string;
  status: string;
  isReprint: boolean;
  officerName: string;
  officerRole: string;
  printerName: string | null;
  errorMessage: string | null;
  createdAt: string;
  printedAt: string | null;
};

type PrintDeviceSummary = {
  id: string;
  name: string;
  printerName: string | null;
  lastSeenAt: string | null;
};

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
  const [mode, setMode] = useState<PrintMode>("pvc");
  const [pvcSide, setPvcSide] = useState<"both" | "front" | "back">("both");
  const [cropMarks, setCropMarks] = useState(true);
  const [downloading, setDownloading] = useState<"front" | "back" | null>(null);

  const [submittingPrint, setSubmittingPrint] = useState(false);
  const [jobs, setJobs] = useState<PrintJobSummary[]>([]);
  const [devices, setDevices] = useState<PrintDeviceSummary[]>([]);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err" | "warn"; text: string } | null>(null);

  const [showDeviceSetup, setShowDeviceSetup] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState("PC Cetak KIS IMI Banten");
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [creatingDevice, setCreatingDevice] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/print-jobs?registrationCode=${encodeURIComponent(data.code)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as { jobs?: PrintJobSummary[]; devices?: PrintDeviceSummary[] };
      if (json.jobs) setJobs(json.jobs);
      if (json.devices) setDevices(json.devices);
    } catch {
      // ignore transient network errors during polling
    }
  }, [data.code]);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    const hasActive = jobs.some((j) => j.status === "queued" || j.status === "processing");
    const timer = setInterval(() => void fetchStatus(), hasActive ? 2500 : 12000);
    return () => clearInterval(timer);
  }, [jobs, fetchStatus]);

  const onlineDevice = devices.find(
    (d) => d.lastSeenAt && Date.now() - new Date(d.lastSeenAt).getTime() < 30_000
  );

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

  const enqueuePrintJob = async (confirmReprint = false) => {
    setSubmittingPrint(true);
    setFeedback(null);
    try {
      const [frontPngBase64, backPngBase64] = await Promise.all([
        renderKisFrontPng(data),
        renderKisBackPng(data),
      ]);

      const { qrSvg: _qrSvg, ...cardSnapshot } = data;
      const res = await fetch("/api/print-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationCode: data.code,
          mode,
          cropMarks,
          frontPngBase64,
          backPngBase64,
          cardDataJson: JSON.stringify(cardSnapshot),
          confirmReprint,
        }),
      });

      const json = (await res.json()) as {
        error?: string;
        requiresReprintConfirm?: boolean;
        printCount?: number;
        lastOfficer?: string | null;
        job?: PrintJobSummary;
      };

      if (res.status === 409 && json.requiresReprintConfirm) {
        const ok = window.confirm(
          `KIS ${data.kisNumber || data.code} sudah pernah dicetak ${json.printCount ?? 1}x` +
            (json.lastOfficer ? ` oleh ${json.lastOfficer}` : "") +
            `. Lanjutkan cetak ulang?`
        );
        if (ok) {
          await enqueuePrintJob(true);
        } else {
          setFeedback({ type: "warn", text: "Cetak ulang dibatalkan." });
        }
        return;
      }

      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Gagal mengirim pekerjaan cetak ke antrean." });
        return;
      }

      setFeedback({
        type: "ok",
        text: `Pekerjaan cetak #${json.job?.id.slice(-6).toUpperCase()} masuk antrean IMI BANTEN PRINT SERVICE (${
          onlineDevice ? `terhubung: ${onlineDevice.printerName || onlineDevice.name}` : "menunggu Print Service aktif"
        }).`,
      });
      await fetchStatus();
    } catch {
      setFeedback({ type: "err", text: "Gagal terhubung ke server antrean cetak." });
    } finally {
      setSubmittingPrint(false);
    }
  };

  const createDevice = async () => {
    if (!newDeviceName.trim()) return;
    setCreatingDevice(true);
    try {
      const res = await fetch("/api/print-jobs/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newDeviceName.trim() }),
      });
      const json = (await res.json()) as { plainToken?: string };
      if (res.ok && json.plainToken) {
        setCreatedToken(json.plainToken);
        await fetchStatus();
      }
    } finally {
      setCreatingDevice(false);
    }
  };

  const revokeDevice = async (id: string) => {
    await fetch(`/api/print-jobs/devices?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await fetchStatus();
  };

  // Dynamic @page rule kept for legacy fallback browser print during testing
  const pageRule =
    mode === "pvc"
      ? `@media print { @page { size: 85.60mm 53.98mm; margin: 0; } html, body { width: 85.60mm !important; height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; } }`
      : `@media print { @page { size: A4 portrait; margin: 12mm; } }`;

  const latestJob = jobs[0];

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
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn !px-5 !py-2.5 text-[11px]"
                >
                  <Printer className="h-3.5 w-3.5" /> Cetak Kartu KIS
                </button>
                <button
                  type="button"
                  onClick={() => void enqueuePrintJob(false)}
                  disabled={submittingPrint}
                  title="Kirim pekerjaan cetak ke antrean IMI BANTEN PRINT SERVICE"
                  className="btn btn-outline !px-3 !py-2.5 text-[10px] text-white/65 hover:text-white disabled:opacity-50"
                >
                  {submittingPrint ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Printer className="h-3.5 w-3.5" />
                  )}
                  {submittingPrint ? "Mengirim…" : "Print Service"}
                </button>
              </>
            ) : (
              <span className="border border-amber-400/30 bg-amber-400/10 px-4 py-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.14em] text-amber-200">
                Menunggu penerbitan nomor KIS
              </span>
            )}
          </div>
        </div>

        {/* Status Print Service */}
        <div className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-black/30 px-3.5 py-2.5 text-[11.5px]">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${onlineDevice ? "bg-emerald-400" : "bg-amber-400"}`}
              aria-hidden="true"
            />
            <span className="text-white/75">
              IMI BANTEN PRINT SERVICE:{" "}
              {onlineDevice ? (
                <strong className="text-emerald-300">
                  Terhubung ({onlineDevice.printerName || onlineDevice.name})
                </strong>
              ) : (
                <span className="text-amber-200/90">Belum terdeteksi aktif (antrean tetap tersimpan)</span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowDeviceSetup((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] text-white/55 underline-offset-4 hover:text-white hover:underline"
          >
            <KeyRound className="h-3 w-3" />
            {showDeviceSetup ? "Tutup Pengaturan Perangkat" : "Token Perangkat Print Service"}
          </button>
        </div>

        {feedback && (
          <div
            className={`flex items-start gap-2 border px-3.5 py-2.5 text-[12px] ${
              feedback.type === "ok"
                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                : feedback.type === "warn"
                ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
                : "border-rose-400/30 bg-rose-400/10 text-rose-200"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {latestJob && (
          <div className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-white/[0.02] px-3.5 py-2 text-[11px] text-white/60">
            <span>
              Status terakhir (<strong className="text-white/85">{latestJob.kisNumber}</strong>):{" "}
              <strong
                className={
                  latestJob.status === "printed"
                    ? "text-emerald-300"
                    : latestJob.status === "failed"
                    ? "text-rose-300"
                    : "text-amber-300"
                }
              >
                {latestJob.status.toUpperCase()}
              </strong>
              {latestJob.printerName ? ` · Printer: ${latestJob.printerName}` : ""}
              {latestJob.errorMessage ? ` · ${latestJob.errorMessage}` : ""}
            </span>
            <span>Petugas: {latestJob.officerName}</span>
          </div>
        )}

        {showDeviceSetup && (
          <div className="space-y-3 border border-white/15 bg-black/40 p-4 text-[12px]">
            <p className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-red">
              Autentikasi Perangkat Windows (IMI BANTEN PRINT SERVICE)
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newDeviceName}
                onChange={(e) => setNewDeviceName(e.target.value)}
                placeholder="Nama PC cetak"
                className="admin-input max-w-xs !py-1.5 text-[12px]"
              />
              <button
                type="button"
                onClick={() => void createDevice()}
                disabled={creatingDevice}
                className="btn !px-3.5 !py-1.5 text-[11px]"
              >
                {creatingDevice ? "Membuat…" : "Buat Token Perangkat"}
              </button>
            </div>
            {createdToken && (
              <div className="flex flex-wrap items-center justify-between gap-2 border border-emerald-400/30 bg-emerald-400/10 p-3 text-emerald-200">
                <code className="break-all font-mono text-[11.5px]">{createdToken}</code>
                <button
                  type="button"
                  onClick={() => void navigator.clipboard.writeText(createdToken)}
                  className="btn btn-outline !px-2.5 !py-1 text-[10.5px]"
                >
                  <Copy className="h-3 w-3" /> Salin Token
                </button>
              </div>
            )}
            {devices.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {devices.map((d) => (
                  <div key={d.id} className="flex items-center justify-between border border-white/10 px-3 py-1.5 text-[11px]">
                    <span>
                      <strong className="text-white/85">{d.name}</strong>
                      {d.printerName ? ` · ${d.printerName}` : ""}
                      {d.lastSeenAt ? ` · Aktif ${new Date(d.lastSeenAt).toLocaleString("id-ID")}` : " · Belum pernah terhubung"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void revokeDevice(d.id)}
                      className="text-rose-300/80 hover:text-rose-200"
                      title="Hapus perangkat"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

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

        {mode === "pvc" ? (
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-white/75">
            <span className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.12em] text-white/50">
              Sisi Cetak PVC (Pointman Nuvia N15):
            </span>
            {(
              [
                { key: "both", label: "Depan & Belakang (2 Hal.)" },
                { key: "front", label: "Hanya Sisi Depan (Hal. 1)" },
                { key: "back", label: "Hanya Sisi Belakang (Hal. 2)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setPvcSide(opt.key)}
                className={`border px-3 py-1.5 text-[11px] transition ${
                  pvcSide === opt.key
                    ? "border-red bg-red/15 font-600 text-white"
                    : "border-white/10 bg-black/20 text-white/55 hover:border-white/25 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : (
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
            <div className={`kis-pvc-page ${pvcSide === "back" ? "print:hidden" : ""}`}>
              <p className="no-print mb-2 text-center font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-black/45">
                Halaman 1 — Sisi Depan (PVC CR80)
              </p>
              <KisCardFront data={data} cropMarks={false} />
            </div>
            <div className={`kis-pvc-page ${pvcSide === "front" ? "print:hidden" : ""}`}>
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
            1. Cetak Chrome → Pointman Nuvia N15
          </p>
          <p className="mt-1.5">
            Klik <strong className="text-white/75">Cetak Kartu KIS</strong>, pilih printer <strong className="text-white/75">POINTMAN Card Printer</strong>, atur skala <strong className="text-white/75">100% (Default)</strong>, Margin <strong className="text-white/75">None</strong>, dan aktifkan <strong className="text-white/75">Background graphics</strong>.
          </p>
        </div>
        <div className="border border-white/8 bg-white/[0.015] p-4">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/70">
            2. Cetak Dua Sisi (Single-Sided Driver)
          </p>
          <p className="mt-1.5">
            Driver Pointman Nuvia N15 bersifat <strong className="text-white/75">OneSided</strong>: cetak <strong className="text-white/75">Hanya Sisi Depan</strong>, balik kartu PVC di feeder, lalu cetak <strong className="text-white/75">Hanya Sisi Belakang</strong>.
          </p>
        </div>
        <div className="border border-white/8 bg-white/[0.015] p-4">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/70">
            3. File PNG 600 DPI siap cetak
          </p>
          <p className="mt-1.5">
            Tombol <strong className="text-white/75">PNG Depan / Belakang</strong> menghasilkan gambar 2022 × 1276 px (600 DPI) yang tajam untuk percetakan kartu PVC atau dibuka di Windows Photos.
          </p>
        </div>
      </div>
    </div>
  );
}
