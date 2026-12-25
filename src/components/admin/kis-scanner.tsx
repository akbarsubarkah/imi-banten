"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, CheckCircle2, AlertTriangle, XCircle, Search, QrCode } from "lucide-react";
import { cn } from "@/lib/utils";

export type ScanEventOption = { id: string; title: string };

export type ScanLogRow = {
  id: string;
  officerName: string;
  officerUsername: string;
  kisNumber: string;
  participantName: string;
  eventName: string;
  result: string;
  notes: string | null;
  scannedAt: string;
};

type ScanResponse = {
  scan: ScanLogRow;
  participant: {
    id: string;
    code: string;
    kisNumber: string | null;
    name: string;
    club: string | null;
    category: string | null;
    photo: string | null;
    city: string | null;
    status: string;
    paymentStatus: string;
  } | null;
  error?: string;
};

function fmtTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(d);
}

const RESULT_BADGE: Record<string, { label: string; cls: string }> = {
  valid: { label: "VALID", cls: "border-emerald-400/40 bg-emerald-400/15 text-emerald-300" },
  "sudah-diperiksa": { label: "SUDAH DIPERIKSA", cls: "border-amber-400/40 bg-amber-400/15 text-amber-300" },
  ditolak: { label: "DITOLAK", cls: "border-red/40 bg-red/15 text-red-2" },
};

export function KisScanner({
  events,
  initialLogs,
  isSuperAdmin,
}: {
  events: ScanEventOption[];
  initialLogs: ScanLogRow[];
  isSuperAdmin: boolean;
}) {
  const [eventId, setEventId] = useState<string>(events[0]?.id ?? "");
  const [customEvent, setCustomEvent] = useState<string>("");
  const [manualCode, setManualCode] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<ScanResponse | null>(null);
  const [logs, setLogs] = useState<ScanLogRow[]>(initialLogs);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScannedRef = useRef<{ value: string; at: number }>({ value: "", at: 0 });
  const busyRef = useRef(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const submitCode = useCallback(
    async (raw: string) => {
      const value = raw.trim();
      if (!value || busyRef.current) return;

      busyRef.current = true;
      setBusy(true);
      setCameraError(null);

      try {
        const res = await fetch("/api/kis/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            qrValue: value,
            eventId: eventId === "__custom__" ? "" : eventId,
            eventName: eventId === "__custom__" ? customEvent : undefined,
          }),
        });
        const data = (await res.json()) as ScanResponse;
        if (!res.ok) {
          setCameraError(data.error ?? "Gagal memvalidasi QR KIS.");
          return;
        }
        setLastResult(data);
        setLogs((prev) => [data.scan, ...prev].slice(0, 50));
        setManualCode("");
        // Hentikan kamera otomatis setelah hasil keluar agar tidak terpindai berkali-kali
        stopCamera();
      } catch {
        setCameraError("Koneksi bermasalah saat memvalidasi QR KIS.");
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [eventId, customEvent, stopCamera]
  );

  const tick = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });
        if (code?.data) {
          const now = Date.now();
          const prev = lastScannedRef.current;
          if (code.data !== prev.value || now - prev.at > 4000) {
            lastScannedRef.current = { value: code.data, at: now };
            void submitCode(code.data);
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [submitCode]);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Browser ini tidak mendukung akses kamera. Gunakan input kode manual.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setCameraError("Izin kamera ditolak atau kamera tidak ditemukan.");
      stopCamera();
    }
  };

  return (
    <div className="space-y-6">
      {/* Pilih Event + Scanner */}
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="admin-card space-y-5 p-6">
          <div>
            <label htmlFor="eventSelect" className="admin-label">Event / Kejuaraan Aktif</label>
            <select
              id="eventSelect"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="admin-input mt-1.5"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
              <option value="__custom__">+ Tulis nama event secara manual…</option>
            </select>
            {eventId === "__custom__" && (
              <input
                type="text"
                value={customEvent}
                onChange={(e) => setCustomEvent(e.target.value)}
                placeholder="Contoh: Kejurda Balap Motor Banten Seri 1"
                className="admin-input mt-2"
              />
            )}
          </div>

          {/* Kamera QR */}
          <div>
            <div className="flex items-center justify-between">
              <p className="admin-label">Pemindai Kamera QR Code</p>
              {scanning ? (
                <button type="button" onClick={stopCamera} className="btn btn-outline !px-3 !py-1.5 text-[10.5px]">
                  <CameraOff className="h-3.5 w-3.5" /> Matikan Kamera
                </button>
              ) : (
                <button type="button" onClick={() => void startCamera()} className="btn !px-3.5 !py-1.5 text-[10.5px]">
                  <Camera className="h-3.5 w-3.5" /> Aktifkan Kamera
                </button>
              )}
            </div>

            <div className="relative mt-2.5 flex aspect-[4/3] items-center justify-center overflow-hidden border border-white/12 bg-black/60">
              <video
                ref={videoRef}
                muted
                playsInline
                className={cn("h-full w-full object-cover", !scanning && "hidden")}
              />
              <canvas ref={canvasRef} className="hidden" />
              {!scanning && (
                <div className="flex flex-col items-center gap-2 px-6 text-center text-white/40">
                  <QrCode className="h-10 w-10 text-white/25" />
                  <p className="text-[12.5px]">Klik &ldquo;Aktifkan Kamera&rdquo; lalu arahkan ke QR Code kartu KIS.</p>
                </div>
              )}
              {scanning && (
                <div className="pointer-events-none absolute inset-6 border-2 border-dashed border-red/70" />
              )}
            </div>

            {cameraError && (
              <p className="mt-2 border border-red/30 bg-red/[0.08] px-3 py-2 text-[12px] text-red-2">
                {cameraError}
              </p>
            )}
          </div>

          {/* Input Manual / Scanner USB */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitCode(manualCode);
            }}
            className="border-t border-white/8 pt-4"
          >
            <label htmlFor="manualCode" className="admin-label">Input Manual / Barcode Scanner</label>
            <div className="mt-1.5 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
                <input
                  id="manualCode"
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Tempel URL QR, kode (KIS-2026-...), atau nomor KIS..."
                  className="admin-input pl-9"
                />
              </div>
              <button type="submit" disabled={busy || !manualCode.trim()} className="btn shrink-0 !px-4 text-[11px] disabled:opacity-50">
                {busy ? "Memeriksa…" : "Periksa"}
              </button>
            </div>
          </form>
        </div>

        {/* Hasil Validasi Terakhir */}
        <div className="admin-card flex flex-col justify-between p-6">
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40">
              Hasil Validasi Kartu
            </p>

            {!lastResult ? (
              <div className="mt-8 flex flex-col items-center justify-center border border-dashed border-white/10 px-6 py-14 text-center">
                <QrCode className="h-8 w-8 text-white/20" />
                <p className="mt-3 text-[13px] text-white/50">Belum ada kartu yang dipindai.</p>
                <p className="mt-1 text-[11.5px] text-white/30">
                  Pindai QR Code pada kartu KIS peserta atau masukkan kode secara manual.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div
                  className={cn(
                    "flex items-start gap-3 border p-4",
                    lastResult.scan.result === "valid"
                      ? "border-emerald-400/40 bg-emerald-400/10"
                      : lastResult.scan.result === "sudah-diperiksa"
                      ? "border-amber-400/40 bg-amber-400/10"
                      : "border-red/40 bg-red/10"
                  )}
                >
                  {lastResult.scan.result === "valid" ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                  ) : lastResult.scan.result === "sudah-diperiksa" ? (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-2" />
                  )}
                  <div>
                    <p className="font-[family-name:var(--font-display)] text-[16px] font-800 uppercase tracking-wide text-white">
                      {RESULT_BADGE[lastResult.scan.result]?.label ?? lastResult.scan.result}
                    </p>
                    <p className="mt-1 text-[12.5px] text-white/80">{lastResult.scan.notes}</p>
                  </div>
                </div>

                {lastResult.participant && (
                  <div className="flex items-start gap-4 border border-white/10 bg-white/[0.02] p-4">
                    {lastResult.participant.photo ? (
                      <img
                        src={lastResult.participant.photo}
                        alt={lastResult.participant.name}
                        className="h-20 w-16 shrink-0 border border-white/15 object-cover"
                      />
                    ) : (
                      <div className="grid h-20 w-16 shrink-0 place-items-center border border-white/10 bg-white/5 text-[10px] text-white/30">
                        FOTO
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-[family-name:var(--font-display)] text-[16px] font-700 text-white">
                        {lastResult.participant.name}
                      </p>
                      <p className="font-mono text-[12px] text-red-2">
                        {lastResult.participant.kisNumber ?? lastResult.participant.code}
                      </p>
                      <p className="text-[12px] text-white/60">
                        {lastResult.participant.category ?? "—"} · {lastResult.participant.club ?? "Independen"}
                      </p>
                      {lastResult.participant.city && (
                        <p className="text-[11px] text-white/40">{lastResult.participant.city}</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="border-t border-white/8 pt-3 text-[11px] text-white/40">
                  Event: <span className="text-white/75">{lastResult.scan.eventName}</span> · Waktu:{" "}
                  <span className="text-white/75">{fmtTime(lastResult.scan.scannedAt)}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border border-sky-400/25 bg-sky-400/[0.06] px-4 py-3">
                  <p className="text-[11.5px] text-sky-200">
                    Kartu sudah diproses dan kamera dijeda otomatis agar tidak terpindai berkali-kali.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLastResult(null);
                      lastScannedRef.current = { value: "", at: 0 };
                      void startCamera();
                    }}
                    className="btn shrink-0 !px-3.5 !py-2 text-[10.5px]"
                  >
                    <Camera className="h-3.5 w-3.5" /> Scan Kartu Berikutnya
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Riwayat Scan */}
      <div className="admin-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/45">
              {isSuperAdmin ? "Riwayat Pemeriksaan (Semua Petugas)" : "Riwayat Scan Saya"}
            </p>
            <p className="mt-0.5 text-[11.5px] text-white/35">Menampilkan {logs.length} aktivitas pemeriksaan terbaru.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="border-b border-white/8 bg-white/[0.02]">
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Waktu</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">No. Kartu</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Peserta</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Event</th>
                {isSuperAdmin && (
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Petugas</th>
                )}
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Hasil</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {logs.map((row) => {
                const badge = RESULT_BADGE[row.result] ?? { label: row.result, cls: "border-white/20 text-white/60" };
                return (
                  <tr key={row.id} className="hover:bg-white/[0.015]">
                    <td className="px-4 py-3 text-[11.5px] text-white/50">{fmtTime(row.scannedAt)}</td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-white/80">{row.kisNumber}</td>
                    <td className="px-4 py-3 text-[12px] text-white/85">{row.participantName}</td>
                    <td className="px-4 py-3 text-[12px] text-white/60">{row.eventName}</td>
                    {isSuperAdmin && (
                      <td className="px-4 py-3 text-[11.5px] text-white/60">
                        {row.officerName} <span className="text-white/30">(@{row.officerUsername})</span>
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] font-700 uppercase tracking-[0.12em]", badge.cls)}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-white/50">{row.notes ?? "—"}</td>
                  </tr>
                );
              })}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={isSuperAdmin ? 7 : 6} className="px-4 py-10 text-center text-[12.5px] text-white/40">
                    Belum ada riwayat pemeriksaan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
