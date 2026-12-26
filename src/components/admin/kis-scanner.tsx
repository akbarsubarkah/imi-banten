"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  Camera,
  CameraOff,
  SwitchCamera,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  QrCode,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ScanEventOption = {
  id: string;
  title: string;
  days: { dayNumber: number; ymd: string; label: string }[];
  registeredCount: number;
};

export type ScanLogRow = {
  id: string;
  source: "kis" | "oneday";
  officerName: string;
  officerUsername: string;
  kisNumber: string;
  participantName: string;
  eventId?: string | null;
  eventName: string;
  dayNumber?: number | null;
  result: string; // valid | sudah-diperiksa | sudah-checkin | ditolak
  notes: string | null;
  scannedAt: string;
};

type UnifiedResult = {
  source: "kis" | "oneday";
  result: string;
  notes: string | null;
  eventName: string;
  scannedAt: string;
  participant: {
    name: string;
    number: string;
    subtitle: string;
    extra?: string | null;
    photo?: string | null;
  } | null;
};

function playTone(status: string) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (status === "valid") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1174, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    } else if (status === "sudah-diperiksa" || status === "sudah-checkin") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch {
    // abaikan jika audio diblokir browser
  }
}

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
  valid: { label: "IZIN MASUK VALID", cls: "border-emerald-400/40 bg-emerald-400/15 text-emerald-300" },
  "sudah-diperiksa": { label: "SUDAH DIPERIKSA", cls: "border-amber-400/40 bg-amber-400/15 text-amber-300" },
  "sudah-checkin": { label: "KARTU SUDAH DIGUNAKAN", cls: "border-amber-400/40 bg-amber-400/15 text-amber-300" },
  ditolak: { label: "DITOLAK", cls: "border-red/40 bg-red/15 text-red-2" },
};

function todayJakartaYmd(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function detectRealTimeDay(days?: { dayNumber: number; ymd: string }[]): number {
  if (!days || days.length === 0) return 1;
  const today = todayJakartaYmd();
  const match = days.find((d) => d.ymd === today);
  return match ? match.dayNumber : 1;
}

function isOneDayQr(raw: string): boolean {
  const t = raw.trim();
  return /\/verifikasi\/oneday\//i.test(t) || /^KIS-BTN-\d{4}-OD-/i.test(t) || /^KIS-\d{8}-\d+/i.test(t);
}

export function KisScanner({
  events,
  initialLogs = [],
}: {
  events: ScanEventOption[];
  initialLogs?: ScanLogRow[];
  isSuperAdmin?: boolean;
}) {
  const [eventId, setEventId] = useState<string>(events[0]?.id ?? "");
  const [dayNumber, setDayNumber] = useState<number>(() => detectRealTimeDay(events[0]?.days));
  const [customEvent, setCustomEvent] = useState<string>("");
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [manualCode, setManualCode] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<UnifiedResult | null>(null);
  const [logs, setLogs] = useState<ScanLogRow[]>(initialLogs);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScannedRef = useRef<{ value: string; at: number }>({ value: "", at: 0 });
  const busyRef = useRef(false);

  const activeEvent = events.find((e) => e.id === eventId);
  const selectedEventTitle = eventId === "__custom__" ? customEvent.trim() : activeEvent?.title ?? "";
  const availableDays =
    eventId === "__custom__" || !activeEvent || activeEvent.days.length === 0
      ? [
          { dayNumber: 1, ymd: "", label: "Hari ke-1" },
          { dayNumber: 2, ymd: "", label: "Hari ke-2" },
          { dayNumber: 3, ymd: "", label: "Hari ke-3" },
        ]
      : activeEvent.days;
  const selectedDayInfo = availableDays.find((d) => d.dayNumber === dayNumber);
  const isRealTimeToday = Boolean(selectedDayInfo?.ymd && selectedDayInfo.ymd === todayJakartaYmd());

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

      const oneDay = isOneDayQr(value);

      try {
        if (oneDay) {
          const res = await fetch("/api/kis-oneday/checkin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              qrValue: value,
              eventId: eventId === "__custom__" ? "" : eventId,
              eventName: selectedEventTitle,
              dayNumber,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setCameraError(data.error ?? "Gagal memvalidasi KIS One Day.");
            return;
          }
          const c = data.checkin;
          const p = data.participant;
          const unified: UnifiedResult = {
            source: "oneday",
            result: c.checkinStatus,
            notes: c.reason,
            eventName: c.eventName,
            scannedAt: c.checkinTime,
            participant: p
              ? {
                  name: p.fullName,
                  number: c.registrationNumber ?? p.registrationNumber,
                  subtitle: p.purpose,
                  extra: p.institution,
                  photo: p.photoUrl,
                }
              : null,
          };
          setLastResult(unified);
          setLogs((prev) => [
            {
              id: c.id,
              source: "oneday",
              officerName: c.scannerName,
              officerUsername: "",
              kisNumber: c.registrationNumber,
              participantName: c.participantName,
              eventId: c.eventId,
              eventName: c.eventName,
              dayNumber: c.dayNumber ?? dayNumber,
              result: c.checkinStatus,
              notes: c.reason,
              scannedAt: c.checkinTime,
            },
            ...prev,
          ]);
          playTone(c.checkinStatus);
        } else {
          const res = await fetch("/api/kis/scan", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              qrValue: value,
              eventId: eventId === "__custom__" ? "" : eventId,
              eventName: eventId === "__custom__" ? customEvent : undefined,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setCameraError(data.error ?? "Gagal memvalidasi QR KIS.");
            return;
          }
          const s = data.scan;
          const p = data.participant;
          const unified: UnifiedResult = {
            source: "kis",
            result: s.result,
            notes: s.notes,
            eventName: s.eventName,
            scannedAt: s.scannedAt,
            participant: p
              ? {
                  name: p.name,
                  number: p.kisNumber ?? p.code,
                  subtitle: p.category ?? "KIS",
                  extra: p.club ?? "Independen",
                  photo: p.photo,
                }
              : null,
          };
          setLastResult(unified);
          playTone(s.result);
        }

        setManualCode("");
        stopCamera();
      } catch {
        setCameraError("Koneksi bermasalah saat memvalidasi QR KIS.");
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [eventId, customEvent, selectedEventTitle, dayNumber, stopCamera]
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
            return;
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [submitCode]);

  const startCamera = useCallback(
    async (modeOverride?: "environment" | "user") => {
      setCameraError(null);
      stopCamera();
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Browser ini tidak mendukung akses kamera. Gunakan input kode manual.");
        return;
      }
      const targetFacing = modeOverride ?? facing;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: targetFacing } },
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
    },
    [facing, stopCamera, tick]
  );

  const eventLogs = logs.filter((l) => {
    const matchEv = eventId && eventId !== "__custom__" ? l.eventId === eventId || l.eventName === selectedEventTitle : true;
    const matchDay = l.source === "oneday" ? (l.dayNumber ?? 1) === dayNumber : true;
    return matchEv && matchDay;
  });
  const registeredTotal = activeEvent?.registeredCount ?? 0;
  const enteredCount = eventLogs.filter((l) => l.source === "oneday" && l.result === "valid").length;
  const notEnteredCount = Math.max(0, registeredTotal - enteredCount);
  const validScanCount = eventLogs.filter((l) => l.result === "valid").length;
  const rejectedScanCount = eventLogs.filter((l) => l.result === "ditolak").length;

  return (
    <div className="space-y-6">
      {/* Ringkasan Statistik Event & Hari Aktif */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="admin-card p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">
              Hari Pelaksanaan
            </p>
            {isRealTimeToday && (
              <span className="border border-emerald-400/40 bg-emerald-400/15 px-1.5 py-0.5 font-[family-name:var(--font-cond)] text-[8px] font-700 uppercase tracking-[0.12em] text-emerald-300">
                Hari Ini (WIB)
              </span>
            )}
          </div>
          <p className="mt-1.5 font-[family-name:var(--font-display)] text-[22px] font-800 leading-none text-red">
            Hari ke-{dayNumber}
          </p>
          <p className="mt-1 truncate text-[11px] text-white/55">{selectedEventTitle || "Pilih event"}</p>
        </div>
        <div className="admin-card p-4">
          <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">
            Peserta Terdaftar
          </p>
          <p className="mt-1.5 font-[family-name:var(--font-display)] text-[24px] font-800 leading-none text-white">
            {registeredTotal}
          </p>
        </div>
        <div className="admin-card p-4">
          <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-emerald-300/75">
            Sudah Masuk
          </p>
          <p className="mt-1.5 font-[family-name:var(--font-display)] text-[24px] font-800 leading-none text-emerald-300">
            {enteredCount}
          </p>
        </div>
        <div className="admin-card p-4">
          <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-amber-300/75">
            Belum Masuk
          </p>
          <p className="mt-1.5 font-[family-name:var(--font-display)] text-[24px] font-800 leading-none text-amber-300">
            {notEnteredCount}
          </p>
        </div>
        <div className="admin-card p-4">
          <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-red-2/80">
            Scan Valid / Ditolak
          </p>
          <p className="mt-1.5 font-[family-name:var(--font-display)] text-[24px] font-800 leading-none text-white">
            <span className="text-emerald-300">{validScanCount}</span>
            <span className="mx-1.5 text-white/25">/</span>
            <span className="text-red-2">{rejectedScanCount}</span>
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="admin-card space-y-5 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="eventSelect" className="admin-label">Event / Kejuaraan Aktif</label>
              <select
                id="eventSelect"
                value={eventId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setEventId(nextId);
                  const nextEv = events.find((ev) => ev.id === nextId);
                  setDayNumber(detectRealTimeDay(nextEv?.days));
                }}
                className="admin-input mt-1.5"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.title}</option>
                ))}
                <option value="__custom__">+ Tulis nama event secara manual…</option>
              </select>
            </div>
            <div>
              <label htmlFor="daySelect" className="admin-label">Hari Pelaksanaan</label>
              <select
                id="daySelect"
                value={dayNumber}
                onChange={(e) => setDayNumber(Number(e.target.value) || 1)}
                className="admin-input mt-1.5"
              >
                {availableDays.map((d) => (
                  <option key={d.dayNumber} value={d.dayNumber}>{d.label}</option>
                ))}
              </select>
            </div>
          </div>
          {eventId === "__custom__" && (
            <input
              type="text"
              value={customEvent}
              onChange={(e) => setCustomEvent(e.target.value)}
              placeholder="Contoh: Kejurda Balap Motor Banten Seri 1"
              className="admin-input"
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            {scanning ? (
              <button type="button" onClick={stopCamera} className="btn btn-outline !px-4 !py-2 text-[10.5px]">
                <CameraOff className="h-3.5 w-3.5" /> Matikan Kamera
              </button>
            ) : (
              <button type="button" onClick={() => void startCamera()} className="btn !px-4 !py-2 text-[10.5px]">
                <Camera className="h-3.5 w-3.5" /> Aktifkan Kamera
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const next = facing === "environment" ? "user" : "environment";
                setFacing(next);
                if (scanning) void startCamera(next);
              }}
              className="btn btn-outline !px-3.5 !py-2 text-[10.5px]"
            >
              <SwitchCamera className="h-3.5 w-3.5" /> {facing === "environment" ? "Kamera Belakang" : "Kamera Depan"}
            </button>
          </div>

          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border border-white/12 bg-black/60">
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
                <p className="text-[12.5px]">
                  Klik &ldquo;Aktifkan Kamera&rdquo; lalu arahkan ke QR Code kartu KIS Tahunan atau KIS One Day.
                </p>
              </div>
            )}
            {scanning && <div className="pointer-events-none absolute inset-6 border-2 border-dashed border-red/70" />}
          </div>

          {cameraError && (
            <p className="border border-red/30 bg-red/[0.08] px-3 py-2 text-[12px] text-red-2">{cameraError}</p>
          )}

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
                  placeholder="Tempel URL QR, KIS-20261225-0001, atau KIS-BTN-..."
                  className="admin-input pl-9"
                />
              </div>
              <button type="submit" disabled={busy || !manualCode.trim()} className="btn shrink-0 !px-4 text-[11px] disabled:opacity-50">
                {busy ? "Memeriksa…" : "Periksa"}
              </button>
            </div>
          </form>
        </div>

        {/* Hasil Validasi */}
        <div className="admin-card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40">
                Hasil Validasi Kartu
              </p>
              <span className="inline-flex items-center gap-1 text-[10.5px] text-white/35">
                <Volume2 className="h-3.5 w-3.5" /> Suara aktif
              </span>
            </div>

            {!lastResult ? (
              <div className="mt-8 flex flex-col items-center justify-center border border-dashed border-white/10 px-6 py-14 text-center">
                <QrCode className="h-8 w-8 text-white/20" />
                <p className="mt-3 text-[13px] text-white/50">Belum ada kartu yang dipindai.</p>
                <p className="mt-1 text-[11.5px] text-white/30">
                  Mendukung QR Code KIS Tahunan maupun KIS One Day (Gate Check-In).
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div
                  className={cn(
                    "flex items-start gap-3 border-2 p-4",
                    lastResult.result === "valid"
                      ? "border-emerald-400 bg-emerald-500/15"
                      : lastResult.result === "sudah-diperiksa" || lastResult.result === "sudah-checkin"
                      ? "border-amber-400 bg-amber-500/15"
                      : "border-red bg-red/15"
                  )}
                >
                  {lastResult.result === "valid" ? (
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-300" />
                  ) : lastResult.result === "sudah-diperiksa" || lastResult.result === "sudah-checkin" ? (
                    <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-300" />
                  ) : (
                    <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-2" />
                  )}
                  <div>
                    <p className="font-[family-name:var(--font-display)] text-[18px] font-800 uppercase tracking-wide text-white">
                      {RESULT_BADGE[lastResult.result]?.label ?? lastResult.result}
                    </p>
                    <p className="mt-1 text-[12.5px] text-white/85">{lastResult.notes}</p>
                  </div>
                </div>

                {lastResult.participant && (
                  <div className="flex items-start gap-4 border border-white/10 bg-white/[0.02] p-4">
                    {lastResult.source === "kis" && lastResult.participant.photo && (
                      <img
                        src={lastResult.participant.photo}
                        alt={lastResult.participant.name}
                        className="h-20 w-16 shrink-0 border border-white/15 object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-[family-name:var(--font-display)] text-[16px] font-700 text-white">
                        {lastResult.participant.name}
                      </p>
                      <p className="font-mono text-[12px] text-sky-300">{lastResult.participant.number}</p>
                      <p className="text-[12px] text-white/70">{lastResult.participant.subtitle}</p>
                      {lastResult.participant.extra && (
                        <p className="text-[11px] text-white/45">{lastResult.participant.extra}</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="border-t border-white/8 pt-3 text-[11px] text-white/40">
                  Jenis: <span className="text-white/75">{lastResult.source === "oneday" ? "KIS One Day" : "KIS Tahunan"}</span> · Event:{" "}
                  <span className="text-white/75">{lastResult.eventName}</span> · Waktu:{" "}
                  <span className="text-white/75">{fmtTime(lastResult.scannedAt)}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border border-sky-400/25 bg-sky-400/[0.06] px-4 py-3">
                  <p className="text-[11.5px] text-sky-200">
                    Kamera dijeda otomatis agar kartu tidak terpindai berkali-kali.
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

      {/* Tabel Riwayat Scan */}
      <div className="admin-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-5 py-4">
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/55">
              Riwayat Scan · {selectedEventTitle || "Semua Event"} (Hari ke-{dayNumber})
            </p>
            <p className="mt-0.5 text-[11px] text-white/35">
              Menampilkan {eventLogs.length} aktivitas pemindaian.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="border-b border-white/8 bg-white/[0.02]">
                {["No.", "Nama Peserta", "No. KIS", "Hari", "Jam Scan", "Petugas", "Status"].map((h) => (
                  <th key={h} className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {eventLogs.slice(0, 50).map((row, idx) => {
                const b = RESULT_BADGE[row.result] ?? { label: row.result, cls: "border-white/20 text-white/60" };
                return (
                  <tr key={`${row.source}-${row.id}`} className="hover:bg-white/[0.015]">
                    <td className="px-4 py-3 text-[11.5px] text-white/45">{idx + 1}</td>
                    <td className="px-4 py-3 text-[12px] font-600 text-white/90">{row.participantName}</td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-sky-300">{row.kisNumber}</td>
                    <td className="px-4 py-3 text-[11.5px] text-white/70">
                      {row.source === "oneday" ? `Hari ke-${row.dayNumber ?? 1}` : "Tahunan"}
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-white/55">{fmtTime(row.scannedAt)}</td>
                    <td className="px-4 py-3 text-[12px] text-white/75">{row.officerName}</td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] font-700 uppercase tracking-[0.12em]", b.cls)}>
                        {b.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {eventLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[12px] text-white/40">
                    Belum ada riwayat scan untuk event dan hari ini.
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
