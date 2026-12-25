"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  Camera,
  CameraOff,
  SwitchCamera,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  QrCode,
  Search,
  Download,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type GateEventItem = {
  id: string;
  title: string;
  startAt: string;
};

export type GateRegisteredParticipant = {
  id: string;
  registrationNumber: string;
  fullName: string;
  institution: string;
  purpose: string;
  eventId: string | null;
  eventName: string;
  photoUrl: string | null;
  checkedIn: boolean;
  checkinTime: string | null;
};

export type GateCheckinRow = {
  id: string;
  kisOneDayId: string | null;
  eventId: string | null;
  eventName: string;
  scannerName: string;
  registrationNumber: string;
  participantName: string;
  checkinTime: string;
  checkinStatus: string;
  reason: string | null;
};

type CheckinResponse = {
  checkin: GateCheckinRow;
  participant: {
    id: string;
    registrationNumber: string | null;
    fullName: string;
    purpose: string;
    institution: string;
    photoUrl: string | null;
    eventName: string;
  } | null;
  error?: string;
};

function playTone(status: "valid" | "sudah-checkin" | "ditolak") {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    } else if (status === "sudah-checkin") {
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

function fmtTime(iso: string | null) {
  if (!iso) return "—";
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

export function GateCheckinStudio({
  events,
  initialCheckins,
  participants,
  isMonitor,
}: {
  events: GateEventItem[];
  initialCheckins: GateCheckinRow[];
  participants: GateRegisteredParticipant[];
  isMonitor: boolean;
}) {
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id ?? "");
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<CheckinResponse | null>(null);
  const [checkins, setCheckins] = useState<GateCheckinRow[]>(initialCheckins);
  const [participantList, setParticipantList] = useState<GateRegisteredParticipant[]>(participants);

  // Filter & monitoring tab
  const [monitorTab, setMonitorTab] = useState<"semua" | "masuk" | "belum" | "ditolak">("semua");
  const [q, setQ] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const busyRef = useRef(false);

  const selectedEvent = events.find((e) => e.id === selectedEventId);

  const stopCamera = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setScanning(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const submitQr = useCallback(
    async (raw: string) => {
      const value = raw.trim();
      if (!value || busyRef.current) return;
      if (!selectedEventId && !selectedEvent) {
        setCameraError("Pilih event terlebih dahulu sebelum memindai.");
        return;
      }

      busyRef.current = true;
      setBusy(true);
      setCameraError(null);

      try {
        const res = await fetch("/api/kis-oneday/checkin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            qrValue: value,
            eventId: selectedEventId,
            eventName: selectedEvent?.title ?? "",
          }),
        });
        const data = (await res.json()) as CheckinResponse;
        if (!res.ok) {
          setCameraError(data.error ?? "Gagal memproses check-in.");
          return;
        }
        setLastResult(data);
        setCheckins((prev) => [data.checkin, ...prev]);
        if (data.checkin.checkinStatus === "valid" && data.participant?.id) {
          setParticipantList((prev) =>
            prev.map((p) =>
              p.id === data.participant!.id
                ? { ...p, checkedIn: true, checkinTime: data.checkin.checkinTime }
                : p
            )
          );
        }
        const st = data.checkin.checkinStatus as "valid" | "sudah-checkin" | "ditolak";
        playTone(st);
        setManualCode("");
        stopCamera();
      } catch {
        setCameraError("Koneksi bermasalah saat menghubungi server check-in.");
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [selectedEventId, selectedEvent, stopCamera]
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
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
        if (code?.data) {
          void submitQr(code.data);
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [submitQr]);

  const startCamera = useCallback(
    async (modeOverride?: "environment" | "user") => {
      setCameraError(null);
      stopCamera();
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Browser tidak mendukung kamera. Gunakan input nomor KIS manual.");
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
        setCameraError("Izin kamera ditolak atau kamera tidak tersedia.");
        stopCamera();
      }
    },
    [facing, stopCamera, tick]
  );

  // Statistik berdasarkan event yang dipilih (atau semua)
  const eventParticipants = useMemo(
    () => (selectedEventId ? participantList.filter((p) => p.eventId === selectedEventId) : participantList),
    [participantList, selectedEventId]
  );
  const eventCheckins = useMemo(
    () => (selectedEventId ? checkins.filter((c) => c.eventId === selectedEventId) : checkins),
    [checkins, selectedEventId]
  );

  const totalRegistered = eventParticipants.length;
  const totalEntered = eventParticipants.filter((p) => p.checkedIn).length;
  const totalNotEntered = Math.max(0, totalRegistered - totalEntered);
  const totalValidScans = eventCheckins.filter((c) => c.checkinStatus === "valid").length;
  const totalRejectedScans = eventCheckins.filter((c) => c.checkinStatus === "ditolak").length;

  const filteredCheckins = useMemo(() => {
    return eventCheckins.filter((c) => {
      if (monitorTab === "masuk" && c.checkinStatus !== "valid") return false;
      if (monitorTab === "ditolak" && c.checkinStatus !== "ditolak") return false;
      if (statusFilter && c.checkinStatus !== statusFilter) return false;
      if (dateFilter && toDateStr(c.checkinTime) !== dateFilter) return false;
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        const hay = `${c.registrationNumber} ${c.participantName} ${c.eventName} ${c.scannerName}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [eventCheckins, monitorTab, statusFilter, dateFilter, q]);

  const notEnteredParticipants = useMemo(() => {
    return eventParticipants.filter((p) => {
      if (p.checkedIn) return false;
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        const hay = `${p.registrationNumber} ${p.fullName} ${p.institution}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [eventParticipants, q]);

  const exportQuery = new URLSearchParams({
    ...(selectedEventId ? { eventId: selectedEventId } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(q.trim() ? { q: q.trim() } : {}),
  }).toString();

  return (
    <div className="space-y-6">
      {/* Statistik Check-In */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Peserta Terdaftar", value: totalRegistered, cls: "text-white" },
          { label: "Sudah Masuk", value: totalEntered, cls: "text-emerald-300" },
          { label: "Belum Masuk", value: totalNotEntered, cls: "text-amber-300" },
          { label: "Scan Berhasil", value: totalValidScans, cls: "text-sky-300" },
          { label: "Scan Ditolak", value: totalRejectedScans, cls: "text-red-2" },
        ].map((s) => (
          <div key={s.label} className="admin-card p-5">
            <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/45">
              {s.label}
            </p>
            <p className={cn("mt-3 font-[family-name:var(--font-display)] text-[32px] font-800 leading-none", s.cls)}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Scanner & Hasil Besar */}
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="admin-card space-y-5 p-6">
          <div>
            <label htmlFor="gateEvent" className="admin-label">Event yang Sedang Berlangsung</label>
            <select
              id="gateEvent"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="admin-input mt-1.5"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
              {isMonitor && <option value="">Semua Event (Monitoring)</option>}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {scanning ? (
              <button type="button" onClick={stopCamera} className="btn btn-outline !px-4 !py-2.5 text-[11px]">
                <CameraOff className="h-4 w-4" /> Matikan Kamera
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="btn !bg-sky-500 !text-white hover:!bg-sky-400 !px-5 !py-2.5 text-[11.5px]"
              >
                <Camera className="h-4 w-4" /> MULAI SCAN QR CODE
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const next = facing === "environment" ? "user" : "environment";
                setFacing(next);
                if (scanning) void startCamera(next);
              }}
              className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]"
            >
              <SwitchCamera className="h-3.5 w-3.5" /> {facing === "environment" ? "Kamera Belakang" : "Kamera Depan"}
            </button>
          </div>

          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border border-white/12 bg-black/70">
            <video ref={videoRef} muted playsInline className={cn("h-full w-full object-cover", !scanning && "hidden")} />
            <canvas ref={canvasRef} className="hidden" />
            {!scanning && (
              <div className="flex flex-col items-center gap-2 px-6 text-center text-white/40">
                <QrCode className="h-10 w-10 text-white/25" />
                <p className="text-[12.5px]">Klik &ldquo;MULAI SCAN QR CODE&rdquo; untuk memindai kartu KIS One Day.</p>
              </div>
            )}
            {scanning && (
              <div className="pointer-events-none absolute inset-8 border-2 border-dashed border-sky-400/80" />
            )}
          </div>

          {cameraError && (
            <p className="border border-red/35 bg-red/10 px-3 py-2 text-[12px] text-red-2">{cameraError}</p>
          )}

          {/* Input Manual */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitQr(manualCode);
            }}
            className="border-t border-white/8 pt-4"
          >
            <label htmlFor="manualReg" className="admin-label">Alternatif Input Nomor Registrasi Manual</label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="manualReg"
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Contoh: KIS-20261225-0001"
                className="admin-input flex-1 font-mono"
              />
              <button type="submit" disabled={busy || !manualCode.trim()} className="btn !px-4 text-[11px] disabled:opacity-50">
                {busy ? "Memeriksa…" : "Check-In"}
              </button>
            </div>
          </form>
        </div>

        {/* Tampilan Hasil Pemeriksaan Besar (Terbaca dari Jarak Pandang Petugas) */}
        <div className="admin-card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/45">
                Hasil Pemeriksaan Gate
              </p>
              <span className="inline-flex items-center gap-1 text-[10.5px] text-white/35">
                <Volume2 className="h-3.5 w-3.5" /> Notifikasi suara aktif
              </span>
            </div>

            {!lastResult ? (
              <div className="mt-8 flex flex-col items-center justify-center border border-dashed border-white/10 px-6 py-16 text-center">
                <QrCode className="h-10 w-10 text-white/20" />
                <p className="mt-3 text-[13.5px] text-white/55">Menunggu pemindaian kartu peserta…</p>
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                {/* Banner Status Besar */}
                <div
                  className={cn(
                    "border-2 p-6 text-center",
                    lastResult.checkin.checkinStatus === "valid"
                      ? "border-emerald-400 bg-emerald-500/20 text-emerald-100"
                      : lastResult.checkin.checkinStatus === "sudah-checkin"
                      ? "border-amber-400 bg-amber-500/20 text-amber-100"
                      : "border-red bg-red/20 text-red-100"
                  )}
                >
                  <div className="flex justify-center">
                    {lastResult.checkin.checkinStatus === "valid" ? (
                      <CheckCircle2 className="h-12 w-12 text-emerald-300" />
                    ) : lastResult.checkin.checkinStatus === "sudah-checkin" ? (
                      <AlertTriangle className="h-12 w-12 text-amber-300" />
                    ) : (
                      <XCircle className="h-12 w-12 text-red-300" />
                    )}
                  </div>
                  <h2 className="mt-3 font-[family-name:var(--font-display)] text-[22px] font-900 uppercase tracking-wide">
                    {lastResult.checkin.checkinStatus === "valid"
                      ? "VALID - PESERTA DIIZINKAN MASUK"
                      : lastResult.checkin.checkinStatus === "sudah-checkin"
                      ? "PESERTA SUDAH MELAKUKAN CHECK-IN"
                      : "DITOLAK - KARTU TIDAK VALID"}
                  </h2>
                  {lastResult.checkin.reason && (
                    <p className="mt-2 text-[13px] opacity-90">{lastResult.checkin.reason}</p>
                  )}
                </div>

                {/* Detail Peserta */}
                {lastResult.participant && (
                  <div className="flex items-start gap-4 border border-white/10 bg-white/[0.03] p-4">
                    {lastResult.participant.photoUrl ? (
                      <img
                        src={lastResult.participant.photoUrl}
                        alt={lastResult.participant.fullName}
                        className="h-24 w-20 shrink-0 border border-white/15 object-cover"
                      />
                    ) : (
                      <div className="grid h-24 w-20 shrink-0 place-items-center border border-white/10 bg-white/5 text-[10px] text-white/30">
                        FOTO
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-[family-name:var(--font-display)] text-[18px] font-800 text-white">
                        {lastResult.participant.fullName}
                      </p>
                      <p className="font-mono text-[13px] font-700 text-sky-300">
                        {lastResult.participant.registrationNumber}
                      </p>
                      <p className="text-[12.5px] text-white/75">{lastResult.participant.purpose}</p>
                      <p className="text-[11.5px] text-white/45">
                        {lastResult.participant.institution} · {lastResult.participant.eventName}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <span className="text-[11.5px] text-white/45">
                    Waktu: <strong className="text-white/80">{fmtTime(lastResult.checkin.checkinTime)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setLastResult(null);
                      void startCamera();
                    }}
                    className="btn !bg-sky-500 !text-white hover:!bg-sky-400 !px-4 !py-2 text-[11px]"
                  >
                    <Camera className="h-3.5 w-3.5" /> Scan Peserta Berikutnya
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Monitoring & Riwayat Pemindaian */}
      <div className="admin-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-5 py-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: "semua" as const, label: "Aktivitas Scan" },
              { key: "masuk" as const, label: `Sudah Masuk (${totalEntered})` },
              { key: "belum" as const, label: `Belum Masuk (${totalNotEntered})` },
              { key: "ditolak" as const, label: `Ditolak (${totalRejectedScans})` },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setMonitorTab(t.key)}
                className={cn(
                  "border px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.14em] transition",
                  monitorTab === t.key ? "border-sky-400 bg-sky-500/20 text-white" : "border-white/10 text-white/50 hover:text-white"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari peserta, no. KIS…"
                className="admin-input w-[190px] !py-1.5 pl-8 text-[11.5px]"
              />
            </div>
            {monitorTab !== "belum" && (
              <>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="admin-input w-auto !py-1.5 text-[11.5px]"
                  aria-label="Filter tanggal"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="admin-input w-auto !py-1.5 text-[11.5px]"
                >
                  <option value="">Semua Status</option>
                  <option value="valid">Valid</option>
                  <option value="sudah-checkin">Sudah Check-In</option>
                  <option value="ditolak">Ditolak</option>
                </select>
              </>
            )}
            {isMonitor && (
              <>
                <a
                  href={`/admin/export/gate-checkin?format=pdf${exportQuery ? `&${exportQuery}` : ""}`}
                  className="btn btn-outline !px-3 !py-1.5 text-[10.5px]"
                >
                  <Download className="h-3.5 w-3.5" /> PDF
                </a>
                <a
                  href={`/admin/export/gate-checkin?format=excel${exportQuery ? `&${exportQuery}` : ""}`}
                  className="btn btn-outline !px-3 !py-1.5 text-[10.5px]"
                >
                  <Download className="h-3.5 w-3.5" /> Excel
                </a>
              </>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          {monitorTab === "belum" ? (
            <table className="w-full min-w-[700px] text-left">
              <thead>
                <tr className="border-b border-white/8 bg-white/[0.02]">
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">No. KIS</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Nama Peserta</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Instansi / Keperluan</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Event</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Status Gate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {notEnteredParticipants.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.015]">
                    <td className="px-4 py-3 font-mono text-[11.5px] text-sky-300">{p.registrationNumber}</td>
                    <td className="px-4 py-3 text-[12.5px] font-600 text-white/90">{p.fullName}</td>
                    <td className="px-4 py-3 text-[12px] text-white/65">{p.institution} · {p.purpose}</td>
                    <td className="px-4 py-3 text-[12px] text-white/60">{p.eventName}</td>
                    <td className="px-4 py-3">
                      <span className="border border-amber-400/35 bg-amber-400/10 px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.12em] text-amber-300">
                        Belum Masuk
                      </span>
                    </td>
                  </tr>
                ))}
                {notEnteredParticipants.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[12.5px] text-white/40">
                      Seluruh peserta terdaftar sudah melakukan check-in.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[780px] text-left">
              <thead>
                <tr className="border-b border-white/8 bg-white/[0.02]">
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Waktu Check-In</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">No. KIS</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Peserta</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Event</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Petugas Scan</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Hasil</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {filteredCheckins.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.015]">
                    <td className="px-4 py-3 text-[11.5px] text-white/50">{fmtTime(c.checkinTime)}</td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-sky-300">{c.registrationNumber}</td>
                    <td className="px-4 py-3 text-[12.5px] font-600 text-white/85">{c.participantName}</td>
                    <td className="px-4 py-3 text-[12px] text-white/60">{c.eventName}</td>
                    <td className="px-4 py-3 text-[12px] text-white/65">{c.scannerName}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] font-700 uppercase tracking-[0.12em]",
                          c.checkinStatus === "valid"
                            ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
                            : c.checkinStatus === "sudah-checkin"
                            ? "border-amber-400/40 bg-amber-400/15 text-amber-300"
                            : "border-red/40 bg-red/15 text-red-2"
                        )}
                      >
                        {c.checkinStatus === "valid" ? "VALID" : c.checkinStatus === "sudah-checkin" ? "SUDAH CHECK-IN" : "DITOLAK"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-white/50">{c.reason ?? "—"}</td>
                  </tr>
                ))}
                {filteredCheckins.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[12.5px] text-white/40">
                      Belum ada aktivitas check-in pada filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
