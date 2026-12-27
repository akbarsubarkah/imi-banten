"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { DirectPrintButton } from "@/components/admin/direct-print-button";
import {
  UserPlus,
  LayoutDashboard,
  Users,
  Printer,
  History,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Search,
  Download,
  Trash2,
  XCircle,
  Settings,
  Power,
} from "lucide-react";
import {
  createOrIssueKisOneDayAction,
  approveKisOneDayAction,
  completeKisOneDayAction,
  cancelKisOneDayAction,
  deleteKisOneDayAdminAction,
  toggleKisOneDayActiveAction,
  saveOneDayCardSettingsAction,
  type OneDayActionState,
} from "@/app/admin/actions-kis-oneday";
import { cn } from "@/lib/utils";
import { SmartAutocomplete } from "@/components/ui/smart-autocomplete";
import { BLOOD_TYPES, GENDERS, KIS_CATEGORIES } from "@/lib/kis";
import { getEventDays } from "@/lib/kis-oneday";
import { CITIES } from "@/lib/site";

export type OneDayEventItem = {
  id: string;
  title: string;
  location: string;
  startAt: string;
  endAt: string | null;
  status: string;
};

export type OneDayDayReportRow = {
  eventId: string;
  eventName: string;
  dayNumber: number;
  dayLabel: string;
  registeredCount: number;
  scannedCount: number;
  notScannedCount: number;
  rejectedCount: number;
};

export type OneDayRecord = {
  id: string;
  registrationNumber: string | null;
  verifyToken: string;
  active: boolean;
  passCount: number;
  fullName: string;
  nik: string;
  phone: string;
  birthPlace: string;
  birthDate: string;
  gender: string;
  institution: string;
  purpose: string;
  eventId: string | null;
  eventDate: string;
  eventName: string;
  eventLocation: string;
  notes: string | null;
  photoUrl: string | null;
  status: string;
  registeredById: string;
  registeredByName: string;
  approvedByName: string | null;
  approvedAt: string | null;
  issuedAt: string | null;
  printedAt: string | null;
  printCount: number;
  createdAt: string;
};

export type OneDayHistoryItem = {
  id: string;
  registrationNumber: string | null;
  fullName: string;
  eventName: string;
  fromStatus: string | null;
  toStatus: string;
  changedByName: string;
  notes: string | null;
  createdAt: string;
};

export type OneDayOfficerStat = {
  id: string;
  name: string;
  count: number;
};

export type OneDayChartPoint = {
  label: string;
  count: number;
};

type TabKey = "dashboard" | "registrasi" | "data" | "cetak" | "riwayat" | "laporan";

const initial: OneDayActionState = { ok: false, message: "" };

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "border-slate-400/35 bg-slate-400/10 text-slate-300" },
  disetujui: { label: "Disetujui", cls: "border-sky-400/40 bg-sky-400/15 text-sky-300" },
  selesai: { label: "Selesai", cls: "border-emerald-400/40 bg-emerald-400/15 text-emerald-300" },
  dibatalkan: { label: "Dibatalkan", cls: "border-red/40 bg-red/15 text-red-2" },
};

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function fmtDateTime(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function toInputDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function KisOneDayWorkspace({
  initialTab,
  isManager,
  events,
  records,
  histories,
  stats,
  dailySeries,
  monthlySeries,
  officerStats,
  officers,
  dayReports = [],
  cardSettings,
  bannerMsg,
}: {
  initialTab: TabKey;
  isManager: boolean;
  events: OneDayEventItem[];
  records: OneDayRecord[];
  histories: OneDayHistoryItem[];
  stats: {
    todayCount: number;
    totalCount: number;
    approvedCount: number;
    printedCount: number;
    unfinishedCount: number;
    completedCount: number;
    unprintedCount: number;
  };
  dailySeries: OneDayChartPoint[];
  monthlySeries: OneDayChartPoint[];
  officerStats: OneDayOfficerStat[];
  officers: { id: string; name: string }[];
  dayReports?: OneDayDayReportRow[];
  cardSettings: { cardSize: string; orgName: string };
  bannerMsg?: string;
}) {
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [formState, formAction, submitting] = useActionState(createOrIssueKisOneDayAction, initial);
  const [settingsState, settingsAction, savingSettings] = useActionState(saveOneDayCardSettingsAction, initial);

  // State form registrasi cepat
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id ?? "__manual__");
  const [eventName, setEventName] = useState<string>(events[0]?.title ?? "");
  const [eventLocation, setEventLocation] = useState<string>(events[0]?.location ?? "");
  const [eventDate, setEventDate] = useState<string>(events[0] ? toInputDate(events[0].startAt) : toInputDate(new Date().toISOString()));
  const [selectedDay, setSelectedDay] = useState<string>(() => {
    if (!events[0]) return "1";
    return getEventDays(events[0].startAt, events[0].endAt).length > 1 ? "all" : "1";
  });
  const [nikValue, setNikValue] = useState<string>("");
  const [nikMatches, setNikMatches] = useState<{ id: string; registrationNumber: string | null; fullName: string; eventName: string; status: string }[]>([]);
  const [confirmDup, setConfirmDup] = useState(false);

  // Filter tabel data peserta & laporan
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [officerFilter, setOfficerFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  useEffect(() => {
    const clean = nikValue.replace(/\D/g, "");
    if (clean.length !== 16) {
      setNikMatches([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/kis-oneday/check-nik?nik=${clean}`)
      .then((r) => (r.ok ? r.json() : { matches: [] }))
      .then((data: { matches?: typeof nikMatches }) => {
        if (!cancelled) setNikMatches(data.matches ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [nikValue]);

  const onEventChange = (id: string) => {
    setSelectedEventId(id);
    if (id === "__manual__") {
      setEventName("");
      setEventLocation("");
      setSelectedDay("1");
      return;
    }
    const found = events.find((e) => e.id === id);
    if (found) {
      setEventName(found.title);
      setEventLocation(found.location);
      setEventDate(toInputDate(found.startAt));
      const days = getEventDays(found.startAt, found.endAt);
      setSelectedDay(days.length > 1 ? "all" : "1");
    }
  };

  const selectedEventObj = events.find((e) => e.id === selectedEventId);
  const selectedEventDays =
    selectedEventId !== "__manual__" && selectedEventObj
      ? getEventDays(selectedEventObj.startAt, selectedEventObj.endAt)
      : [];

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (eventFilter && r.eventId !== eventFilter) return false;
      if (officerFilter && r.registeredById !== officerFilter) return false;
      if (dateFilter && toInputDate(r.createdAt) !== dateFilter) return false;
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        const hay = `${r.registrationNumber ?? ""} ${r.fullName} ${r.nik} ${r.institution} ${r.eventName}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [records, statusFilter, eventFilter, officerFilter, dateFilter, q]);

  const printableRecords = useMemo(
    () => filteredRecords.filter((r) => r.status === "disetujui" || r.status === "selesai"),
    [filteredRecords]
  );

  const exportQuery = new URLSearchParams({
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(eventFilter ? { eventId: eventFilter } : {}),
    ...(officerFilter ? { officerId: officerFilter } : {}),
    ...(dateFilter ? { date: dateFilter } : {}),
    ...(q.trim() ? { q: q.trim() } : {}),
  }).toString();

  const navTabs: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "registrasi", label: "Registrasi Peserta", icon: UserPlus },
    { key: "data", label: "Data Peserta", icon: Users },
    { key: "cetak", label: "Cetak Kartu", icon: Printer },
    { key: "riwayat", label: "Riwayat Pelayanan", icon: History },
    ...(isManager ? [{ key: "laporan" as const, label: "Laporan & Pengaturan", icon: BarChart3 }] : []),
  ];

  const maxDaily = Math.max(1, ...dailySeries.map((d) => d.count));
  const maxMonthly = Math.max(1, ...monthlySeries.map((d) => d.count));

  return (
    <div className="space-y-6">
      {bannerMsg && (
        <div className="border border-emerald-400/30 bg-emerald-400/[0.08] px-4 py-3 text-[12px] text-emerald-200">
          {bannerMsg}
        </div>
      )}

      {/* Menu Tab KIS One Day */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex flex-wrap gap-1.5">
          {navTabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={cn(
                  "inline-flex items-center gap-2 border px-3.5 py-2 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.14em] transition",
                  active
                    ? "border-red bg-red/15 text-white"
                    : "border-white/10 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white"
                )}
              >
                <t.icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/kis-oneday/cetak-massal"
            className="btn btn-outline !px-4 !py-2.5 text-[11px]"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak A4 (Massal 10/Hal)
          </Link>
          <button
            type="button"
            onClick={() => setTab("registrasi")}
            className="btn !px-4 !py-2.5 text-[11px]"
          >
            <UserPlus className="h-3.5 w-3.5" /> DAFTAR PESERTA BARU
          </button>
        </div>
      </div>

      {/* TAB 1: DASHBOARD */}
      {tab === "dashboard" && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Peserta Hari Ini", value: stats.todayCount, cls: "text-red" },
              { label: "Total Pendaftaran", value: stats.totalCount, cls: "text-white" },
              { label: "Total Disetujui", value: stats.approvedCount, cls: "text-emerald-300" },
              { label: "Total Kartu Dicetak", value: stats.printedCount, cls: "text-amber-300" },
              { label: "Belum Selesai", value: stats.unfinishedCount, cls: "text-red-2" },
            ].map((c) => (
              <div key={c.label} className="admin-card p-5">
                <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/45">
                  {c.label}
                </p>
                <p className={cn("mt-3 font-[family-name:var(--font-display)] text-[32px] font-800 leading-none", c.cls)}>
                  {c.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="admin-card p-6">
              <div className="flex items-center justify-between">
                <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/45">
                  Pelayanan Terbaru
                </p>
                <button type="button" onClick={() => setTab("data")} className="text-[11px] text-red hover:underline">
                  Lihat semua
                </button>
              </div>
              <div className="mt-4 divide-y divide-white/6">
                {records.slice(0, 6).map((r) => {
                  const st = STATUS_STYLE[r.status] ?? STATUS_STYLE.draft;
                  return (
                    <div key={r.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-600 text-white/90">{r.fullName}</p>
                        <p className="mt-0.5 truncate text-[11px] text-white/40">
                          {r.registrationNumber ?? "DRAFT"} · {r.eventName}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={cn("border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.12em]", st.cls)}>
                          {st.label}
                        </span>
                        {(r.status === "disetujui" || r.status === "selesai") && (
                          <Link
                            href={`/admin/kis-oneday/cetak/${r.id}`}
                            className="border border-red/40 bg-red/15 px-2.5 py-1 text-[10px] uppercase tracking-[0.1em] text-red-2 hover:bg-red hover:text-ink"
                          >
                            Cetak
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
                {records.length === 0 && (
                  <p className="py-8 text-center text-[12.5px] text-white/40">
                    Belum ada pendaftaran KIS One Day. Klik &ldquo;DAFTAR PESERTA BARU&rdquo; untuk memulai.
                  </p>
                )}
              </div>
            </div>

            <div className="admin-card flex flex-col justify-between p-6">
              <div>
                <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/45">
                  Event Aktif Tersedia
                </p>
                <div className="mt-4 space-y-2.5">
                  {events.slice(0, 5).map((ev) => (
                    <div key={ev.id} className="border border-white/8 bg-white/[0.02] p-3">
                      <p className="text-[12.5px] font-600 text-white/85">{ev.title}</p>
                      <p className="mt-0.5 text-[11px] text-white/45">
                        {fmtDate(ev.startAt)} · {ev.location}
                      </p>
                    </div>
                  ))}
                  {events.length === 0 && (
                    <p className="text-[12px] text-white/40">Belum ada event aktif. Anda tetap bisa mengisi nama event manual.</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTab("registrasi")}
                className="btn mt-5 w-full"
              >
                <UserPlus className="h-4 w-4" /> DAFTAR PESERTA BARU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REGISTRASI PESERTA (ONE-STOP SERVICE) */}
      {tab === "registrasi" && (
        <form action={formAction} className="admin-card space-y-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
            <div>
              <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-red">
                One-Stop Service · Walk-In Registration
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-[20px] font-800 uppercase text-white">
                Formulir Registrasi Cepat KIS One Day
              </h2>
            </div>
            <div className="border border-white/10 bg-black/30 px-3 py-2 text-right">
              <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.14em] text-white/40">
                Nomor KIS
              </p>
              <p className="font-mono text-[12px] font-700 text-red">KIS-BTN-TAHUN-OD-KATEGORI-XXXX</p>
            </div>
          </div>

          {formState.message && (
            <div className="flex items-start gap-2 border border-red/35 bg-red/10 px-4 py-3 text-[12.5px] text-red-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p>{formState.message}</p>
                {formState.duplicateWarning && <p className="mt-1 text-amber-200">{formState.duplicateWarning}</p>}
              </div>
            </div>
          )}

          {nikMatches.length > 0 && (
            <div className="border border-amber-400/35 bg-amber-400/10 px-4 py-3 text-[12px] text-amber-200">
              <p className="font-600">Peringatan Data Ganda: NIK ini sudah terdaftar sebelumnya:</p>
              <ul className="mt-1 list-disc pl-5 text-[11.5px]">
                {nikMatches.map((m) => (
                  <li key={m.id}>
                    {m.fullName} — {m.registrationNumber ?? "Draft"} ({m.status}) · {m.eventName}
                  </li>
                ))}
              </ul>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-white">
                <input
                  type="checkbox"
                  name="confirmDuplicate"
                  value="1"
                  checked={confirmDup}
                  onChange={(e) => setConfirmDup(e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
                Saya sudah memeriksa identitas dan tetap ingin mendaftarkan peserta ini.
              </label>
            </div>
          )}


          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="fullName" className="admin-label">Nama lengkap (sesuai KTP) *</label>
              <input id="fullName" name="fullName" type="text" required className="admin-input mt-1" placeholder="Nama lengkap pembalap" />
              {formState.errors?.fullName && <p className="mt-1 text-[11px] text-red-2">{formState.errors.fullName}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="nik" className="admin-label">NIK / Nomor KTP (16 Digit) *</label>
              <input
                id="nik"
                name="nik"
                type="text"
                inputMode="numeric"
                maxLength={16}
                required
                value={nikValue}
                onChange={(e) => setNikValue(e.target.value.replace(/\D/g, ""))}
                className="admin-input mt-1 font-mono tracking-[0.06em]"
                placeholder="367301xxxxxxxxxx"
              />
              {formState.errors?.nik && <p className="mt-1 text-[11px] text-red-2">{formState.errors.nik}</p>}
            </div>

            <div>
              <label htmlFor="birthPlace" className="admin-label">Tempat lahir *</label>
              <input id="birthPlace" name="birthPlace" type="text" required defaultValue="Serang" className="admin-input mt-1" />
              {formState.errors?.birthPlace && <p className="mt-1 text-[11px] text-red-2">{formState.errors.birthPlace}</p>}
            </div>

            <div>
              <label htmlFor="birthDate" className="admin-label">Tanggal lahir *</label>
              <input id="birthDate" name="birthDate" type="date" required className="admin-input mt-1" />
              {formState.errors?.birthDate && <p className="mt-1 text-[11px] text-red-2">{formState.errors.birthDate}</p>}
            </div>

            <div>
              <label htmlFor="gender" className="admin-label">Jenis kelamin *</label>
              <select id="gender" name="gender" required className="admin-input mt-1">
                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="bloodType" className="admin-label">Golongan darah</label>
              <select id="bloodType" name="bloodType" defaultValue="O" className="admin-input mt-1">
                {BLOOD_TYPES.map((b) => <option key={b} value={b}>{b === "-" ? "- (Tidak tahu)" : b}</option>)}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="address" className="admin-label">Alamat sesuai KTP *</label>
              <input id="address" name="address" type="text" required className="admin-input mt-1" placeholder="Jalan, RT/RW, Kelurahan, Kecamatan" />
              {formState.errors?.address && <p className="mt-1 text-[11px] text-red-2">{formState.errors.address}</p>}
            </div>

            <div>
              <label htmlFor="city" className="admin-label">Kabupaten / Kota</label>
              <select id="city" name="city" className="admin-input mt-1">
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="institution" className="admin-label">Klub / Tim / Instansi (opsional)</label>
              <input id="institution" name="institution" type="text" className="admin-input mt-1" placeholder="Nama klub / instansi (opsional)" />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="category" className="admin-label">Jenis KIS *</label>
              <select id="category" name="category" required className="admin-input mt-1">
                <optgroup label="Mobil">
                  {KIS_CATEGORIES.filter((c) => c.group === "Mobil").map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </optgroup>
                <optgroup label="Motor">
                  {KIS_CATEGORIES.filter((c) => c.group === "Motor").map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </optgroup>
                <option value="UMUM">UMUM (Lainnya)</option>
              </select>
            </div>

            <div>
              <label htmlFor="email" className="admin-label">Email pemohon</label>
              <input id="email" name="email" type="email" className="admin-input mt-1" placeholder="opsional" />
            </div>

            <div>
              <label htmlFor="phone" className="admin-label">Nomor WhatsApp *</label>
              <input id="phone" name="phone" type="tel" required className="admin-input mt-1" placeholder="08xxxxxxxxxx" />
              {formState.errors?.phone && <p className="mt-1 text-[11px] text-red-2">{formState.errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="eventId" className="admin-label">Pilih Event Aktif</label>
              <select
                id="eventId"
                name="eventId"
                value={selectedEventId}
                onChange={(e) => onEventChange(e.target.value)}
                className="admin-input mt-1"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>{ev.title}</option>
                ))}
                <option value="__manual__">+ Isi Data Event Manual</option>
              </select>
            </div>

            <div>
              <label htmlFor="eventName" className="admin-label">Nama Event *</label>
              <input
                id="eventName"
                name="eventName"
                type="text"
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="admin-input mt-1"
                placeholder="Nama kegiatan / kejuaraan"
              />
            </div>

            <div>
              <label htmlFor="eventDate" className="admin-label">Tanggal Event *</label>
              <input
                id="eventDate"
                name="eventDate"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="admin-input mt-1"
              />
            </div>

            <div>
              <label htmlFor="eventLocation" className="admin-label">Lokasi Event *</label>
              <input
                id="eventLocation"
                name="eventLocation"
                type="text"
                required
                value={eventLocation}
                onChange={(e) => setEventLocation(e.target.value)}
                className="admin-input mt-1"
                placeholder="Sirkuit / Kota"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="selectedDay" className="admin-label">Hari Pelaksanaan (Hari ke-berapa) *</label>
              <select
                id="selectedDay"
                name="selectedDay"
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="admin-input mt-1"
              >
                {selectedEventDays.length > 1 ? (
                  <>
                    <option value="all">Semua Hari (Hari ke-1 s.d. Hari ke-{selectedEventDays.length})</option>
                    {selectedEventDays.map((d) => (
                      <option key={d.dayNumber} value={String(d.dayNumber)}>
                        {d.label}
                      </option>
                    ))}
                  </>
                ) : selectedEventDays.length === 1 ? (
                  <option value="1">{selectedEventDays[0].label}</option>
                ) : (
                  <>
                    <option value="1">Hari ke-1</option>
                    <option value="2">Hari ke-2</option>
                    <option value="3">Hari ke-3</option>
                    <option value="4">Hari ke-4</option>
                    <option value="5">Hari ke-5</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label htmlFor="purpose" className="admin-label">Keperluan Pendaftaran (opsional)</label>
              <input
                id="purpose"
                name="purpose"
                type="text"
                className="admin-input mt-1"
                placeholder="Contoh: Kelas MP1 (opsional, otomatis dari Jenis KIS)"
              />
            </div>

            <div>
              <label htmlFor="notes" className="admin-label">Catatan Internal</label>
              <input id="notes" name="notes" type="text" className="admin-input mt-1" placeholder="Catatan petugas (opsional)" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/8 pt-4">
            <button
              type="submit"
              name="intent"
              value="draft"
              disabled={submitting}
              className="btn btn-outline !px-4 !py-2.5 text-[11px] disabled:opacity-50"
            >
              Simpan sebagai Draft
            </button>
            <button
              type="submit"
              name="intent"
              value="approve"
              disabled={submitting}
              className="btn !px-6 !py-2.5 text-[11px] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? "Memproses…" : "SETUJUI DAN TERBITKAN"}
            </button>
          </div>
        </form>
      )}

      {/* TAB 3 & 4: DATA PESERTA & CETAK KARTU */}
      {(tab === "data" || tab === "cetak") && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
              <SmartAutocomplete
                scope="kis_oneday"
                value={q}
                onValueChange={setQ}
                placeholder="Cari no. reg, nama, NIK, event…"
                className="w-[240px]"
                inputClassName="admin-input w-full pl-9 text-[12px]"
                dropdownClassName="min-w-[300px]"
              />
            </div>
            {tab === "data" && (
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="admin-input w-auto text-[12px]">
                <option value="">Semua Status</option>
                <option value="draft">Draft</option>
                <option value="disetujui">Disetujui</option>
                <option value="selesai">Selesai</option>
                <option value="dibatalkan">Dibatalkan</option>
              </select>
            )}
            <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} className="admin-input w-auto text-[12px]">
              <option value="">Semua Event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.title}</option>
              ))}
            </select>
            {tab === "data" && (
              <div className="no-print ml-auto flex flex-wrap gap-2">
                <DirectPrintButton label="Cetak" className="btn btn-outline !px-3.5 !py-2 text-[10.5px]" />
                <a
                  href={`/admin/export/kis-oneday?format=pdf${exportQuery ? `&${exportQuery}` : ""}`}
                  className="btn btn-outline !px-3.5 !py-2 text-[10.5px]"
                >
                  <Download className="h-3.5 w-3.5" /> PDF
                </a>
                <a
                  href={`/admin/export/kis-oneday?format=excel${exportQuery ? `&${exportQuery}` : ""}`}
                  className="btn btn-outline !px-3.5 !py-2 text-[10.5px]"
                >
                  <Download className="h-3.5 w-3.5" /> Excel
                </a>
              </div>
            )}
          </div>

          <div className="admin-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] text-left">
                <thead>
                  <tr className="border-b border-white/8 bg-white/[0.02]">
                    <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">No. Registrasi</th>
                    <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Peserta</th>
                    <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Instansi / Keperluan</th>
                    <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Event</th>
                    <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Petugas</th>
                    <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Status</th>
                    <th className="px-4 py-3 text-right font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {(tab === "cetak" ? printableRecords : filteredRecords).map((r) => {
                    const st = STATUS_STYLE[r.status] ?? STATUS_STYLE.draft;
                    return (
                      <tr key={r.id} className="hover:bg-white/[0.015]">
                        <td className="px-4 py-3 font-mono text-[11.5px] text-red">
                          {r.registrationNumber ?? "DRAFT"}
                          {r.passCount > 1 && (
                            <p className="mt-0.5 font-sans text-[10px] text-sky-300">{r.passCount} Hari (Multi-Day)</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-[12.5px] font-600 text-white/90">{r.fullName}</p>
                          <p className="font-mono text-[10.5px] text-white/40">{r.nik}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-[12px] text-white/75">{r.institution}</p>
                          <p className="line-clamp-1 text-[11px] text-white/40">{r.purpose}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-[12px] text-white/75">{r.eventName}</p>
                          <p className="text-[10.5px] text-white/40">{fmtDate(r.eventDate)}</p>
                        </td>
                        <td className="px-4 py-3 text-[11.5px] text-white/60">
                          {r.registeredByName}
                          <p className="text-[10px] text-white/35">Cetak: {r.printCount}x</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <span className={cn("inline-flex border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] font-700 uppercase tracking-[0.12em]", st.cls)}>
                              {st.label}
                            </span>
                            {!r.active && (
                              <span className="inline-flex border border-red/40 bg-red/15 px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] font-700 uppercase tracking-[0.12em] text-red-2">
                                NONAKTIF
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {r.status === "draft" && (
                              <form action={approveKisOneDayAction}>
                                <input type="hidden" name="id" value={r.id} />
                                <button type="submit" className="border border-red/40 bg-red/15 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.1em] text-red-2 hover:bg-red hover:text-ink">
                                  Setujui &amp; Terbitkan
                                </button>
                              </form>
                            )}
                            {(r.status === "disetujui" || r.status === "selesai") && (
                              <Link
                                href={`/admin/kis-oneday/cetak/${r.id}`}
                                className="inline-flex items-center gap-1 border border-red/40 bg-red/15 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.1em] text-red-2 hover:bg-red hover:text-ink"
                              >
                                <Printer className="h-3 w-3" /> {r.printCount > 0 ? "Cetak Ulang" : "Cetak Kartu"}
                              </Link>
                            )}
                            {r.status === "disetujui" && (
                              <form action={completeKisOneDayAction}>
                                <input type="hidden" name="id" value={r.id} />
                                <button type="submit" className="border border-emerald-400/35 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.1em] text-emerald-300 hover:bg-emerald-400/15">
                                  Selesai
                                </button>
                              </form>
                            )}
                            {isManager && (
                              <form action={toggleKisOneDayActiveAction}>
                                <input type="hidden" name="id" value={r.id} />
                                <button
                                  type="submit"
                                  className={cn(
                                    "grid h-7 w-7 place-items-center border transition",
                                    r.active
                                      ? "border-white/10 text-emerald-300 hover:border-amber-400/50 hover:text-amber-300"
                                      : "border-red/35 bg-red/10 text-red-2 hover:border-emerald-400/50 hover:text-emerald-300"
                                  )}
                                  title={r.active ? "Nonaktifkan KIS" : "Aktifkan KIS"}
                                >
                                  <Power className="h-3.5 w-3.5" />
                                </button>
                              </form>
                            )}
                            {isManager && r.status !== "dibatalkan" && (
                              <form action={cancelKisOneDayAction}>
                                <input type="hidden" name="id" value={r.id} />
                                <input type="hidden" name="reason" value="Dibatalkan oleh Admin." />
                                <button type="submit" className="grid h-7 w-7 place-items-center border border-white/10 text-white/40 hover:border-amber-400/50 hover:text-amber-300" title="Batalkan">
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              </form>
                            )}
                            {isManager && (
                              <form action={deleteKisOneDayAdminAction}>
                                <input type="hidden" name="id" value={r.id} />
                                <button type="submit" className="grid h-7 w-7 place-items-center border border-white/10 text-white/35 hover:border-red hover:text-red" title="Hapus">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </form>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {(tab === "cetak" ? printableRecords : filteredRecords).length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-[12.5px] text-white/40">
                        Belum ada data yang sesuai.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: RIWAYAT PELAYANAN */}
      {tab === "riwayat" && (
        <div className="admin-card overflow-hidden">
          <div className="border-b border-white/8 px-5 py-4">
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/45">
              {isManager ? "Riwayat Aktivitas Semua Petugas" : "Riwayat Pelayanan Saya"}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-white/8 bg-white/[0.02]">
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Waktu</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">No. Reg</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Peserta</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Perubahan Status</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Petugas</th>
                  <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {histories.map((h) => (
                  <tr key={h.id} className="hover:bg-white/[0.015]">
                    <td className="px-4 py-3 text-[11.5px] text-white/50">{fmtDateTime(h.createdAt)}</td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-red">{h.registrationNumber ?? "DRAFT"}</td>
                    <td className="px-4 py-3 text-[12px] text-white/85">{h.fullName}</td>
                    <td className="px-4 py-3 text-[11.5px] text-white/70">
                      {h.fromStatus ? `${h.fromStatus} → ${h.toStatus}` : h.toStatus}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-white/65">{h.changedByName}</td>
                    <td className="px-4 py-3 text-[11.5px] text-white/50">{h.notes ?? "—"}</td>
                  </tr>
                ))}
                {histories.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[12.5px] text-white/40">
                      Belum ada riwayat aktivitas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: LAPORAN & PENGATURAN (KHUSUS ADMIN) */}
      {tab === "laporan" && isManager && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="admin-card p-5">
              <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/45">Total Kartu Diterbitkan</p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-[28px] font-800 text-red">{stats.approvedCount}</p>
            </div>
            <div className="admin-card p-5">
              <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/45">Selesai Dicetak</p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-[28px] font-800 text-emerald-300">{stats.completedCount}</p>
            </div>
            <div className="admin-card p-5">
              <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/45">Belum Dicetak</p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-[28px] font-800 text-amber-300">{stats.unprintedCount}</p>
            </div>
          </div>

          {/* Grafik Harian & Bulanan */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="admin-card p-6">
              <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/45">
                Grafik Pendaftaran Harian (7 Hari Terakhir)
              </p>
              <div className="mt-5 flex h-40 items-end gap-2">
                {dailySeries.map((d) => (
                  <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-[10px] text-white/60">{d.count}</span>
                    <div
                      className="w-full bg-red/80 transition-all"
                      style={{ height: `${Math.max(4, Math.round((d.count / maxDaily) * 110))}px` }}
                    />
                    <span className="text-[9.5px] text-white/40">{d.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-card p-6">
              <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/45">
                Grafik Pendaftaran Bulanan (6 Bulan Terakhir)
              </p>
              <div className="mt-5 flex h-40 items-end gap-2">
                {monthlySeries.map((d) => (
                  <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-[10px] text-white/60">{d.count}</span>
                    <div
                      className="w-full bg-emerald-400/80 transition-all"
                      style={{ height: `${Math.max(4, Math.round((d.count / maxMonthly) * 110))}px` }}
                    />
                    <span className="text-[9.5px] text-white/40">{d.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Filter & Ekspor PDF / Excel */}
          <div className="admin-card space-y-5 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/8 pb-4">
              <div>
                <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/60">
                  Filter Laporan &amp; Ekspor ({filteredRecords.length} data)
                </p>
                <p className="mt-1 text-[11.5px] text-white/40">
                  Saring data peserta berdasarkan tanggal daftar, event, petugas, atau status sebelum mengunduh PDF / Excel.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(dateFilter || eventFilter || officerFilter || statusFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDateFilter("");
                      setEventFilter("");
                      setOfficerFilter("");
                      setStatusFilter("");
                    }}
                    className="btn btn-outline !px-3 !py-2 text-[10.5px] text-white/65"
                  >
                    Reset Filter
                  </button>
                )}
                <DirectPrintButton label="Cetak Laporan" className="btn btn-outline !px-3.5 !py-2 text-[10.5px]" />
                <a
                  href={`/admin/export/kis-oneday?format=pdf${exportQuery ? `&${exportQuery}` : ""}`}
                  className="btn btn-outline !px-3.5 !py-2 text-[10.5px]"
                >
                  <Download className="h-3.5 w-3.5" /> Ekspor PDF
                </a>
                <a
                  href={`/admin/export/kis-oneday?format=excel${exportQuery ? `&${exportQuery}` : ""}`}
                  className="btn btn-outline !px-3.5 !py-2 text-[10.5px]"
                >
                  <Download className="h-3.5 w-3.5" /> Ekspor Excel
                </a>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="rep-date" className="admin-label">Tanggal Daftar</label>
                <input
                  id="rep-date"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="admin-input mt-1 text-[12px]"
                />
              </div>
              <div>
                <label htmlFor="rep-event" className="admin-label">Event</label>
                <select
                  id="rep-event"
                  value={eventFilter}
                  onChange={(e) => setEventFilter(e.target.value)}
                  className="admin-input mt-1 text-[12px]"
                >
                  <option value="">Semua Event</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rep-officer" className="admin-label">Petugas Penerbit</label>
                <select
                  id="rep-officer"
                  value={officerFilter}
                  onChange={(e) => setOfficerFilter(e.target.value)}
                  className="admin-input mt-1 text-[12px]"
                >
                  <option value="">Semua Petugas</option>
                  {officers.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rep-status" className="admin-label">Status Kartu</label>
                <select
                  id="rep-status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="admin-input mt-1 text-[12px]"
                >
                  <option value="">Semua Status</option>
                  <option value="draft">Draft</option>
                  <option value="disetujui">Disetujui</option>
                  <option value="selesai">Selesai</option>
                  <option value="dibatalkan">Dibatalkan</option>
                </select>
              </div>
            </div>

            {/* Rekap per Petugas */}
            <div className="border-t border-white/8 pt-4">
              <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/40">
                Pendaftar Berdasarkan Petugas
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {officerStats.map((o) => (
                  <span key={o.id} className="border border-white/10 bg-white/[0.02] px-3 py-1.5 text-[11.5px] text-white/75">
                    {o.name}: <strong className="text-red">{o.count}</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Laporan Event Per Hari & Ekspor PDF / Excel */}
          <div className="admin-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-6 py-4">
              <div>
                <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/60">
                  Laporan Kehadiran &amp; Scan Event Per Hari
                </p>
                <p className="mt-0.5 text-[11.5px] text-white/40">
                  Rekap jumlah peserta terdaftar, sudah scan, belum scan, dan scan ditolak untuk setiap hari pelaksanaan event.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`/admin/export/gate-checkin?format=pdf${eventFilter ? `&eventId=${eventFilter}` : ""}`}
                  className="btn btn-outline !px-3.5 !py-2 text-[10.5px]"
                >
                  <Download className="h-3.5 w-3.5" /> PDF Scan
                </a>
                <a
                  href={`/admin/export/gate-checkin?format=excel${eventFilter ? `&eventId=${eventFilter}` : ""}`}
                  className="btn btn-outline !px-3.5 !py-2 text-[10.5px]"
                >
                  <Download className="h-3.5 w-3.5" /> Excel Scan
                </a>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left">
                <thead>
                  <tr className="border-b border-white/8 bg-white/[0.02]">
                    {["Event", "Hari Pelaksanaan", "Terdaftar", "Sudah Scan", "Belum Scan", "Scan Ditolak", "Ekspor"].map((h) => (
                      <th key={h} className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {dayReports.map((dr) => (
                    <tr key={`${dr.eventId}-${dr.dayNumber}`} className="hover:bg-white/[0.015]">
                      <td className="px-4 py-3 text-[12px] font-600 text-white/85">{dr.eventName}</td>
                      <td className="px-4 py-3 text-[12px] text-sky-300">{dr.dayLabel}</td>
                      <td className="px-4 py-3 text-[12px] font-600 text-white">{dr.registeredCount}</td>
                      <td className="px-4 py-3 text-[12px] font-600 text-emerald-300">{dr.scannedCount}</td>
                      <td className="px-4 py-3 text-[12px] font-600 text-amber-300">{dr.notScannedCount}</td>
                      <td className="px-4 py-3 text-[12px] font-600 text-red-2">{dr.rejectedCount}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          <a
                            href={`/admin/export/gate-checkin?format=pdf&eventId=${dr.eventId}&dayNumber=${dr.dayNumber}`}
                            className="border border-white/12 px-2 py-1 text-[10px] uppercase tracking-wider text-white/70 hover:border-white/30 hover:text-white"
                          >
                            PDF
                          </a>
                          <a
                            href={`/admin/export/gate-checkin?format=excel&eventId=${dr.eventId}&dayNumber=${dr.dayNumber}`}
                            className="border border-white/12 px-2 py-1 text-[10px] uppercase tracking-wider text-white/70 hover:border-white/30 hover:text-white"
                          >
                            Excel
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {dayReports.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-[12px] text-white/40">
                        Belum ada data event aktif.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pengaturan Ukuran & Header Kartu */}
          <form action={settingsAction} className="admin-card space-y-4 p-6">
            <div className="flex items-center gap-2 border-b border-white/8 pb-3">
              <Settings className="h-4 w-4 text-red" />
              <p className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/75">
                Pengaturan Kartu KIS One Day
              </p>
            </div>
            {settingsState.message && (
              <div className="border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-[12px] text-emerald-200">
                {settingsState.message}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="admin-label">Ukuran Kartu Cetak</p>
                <input type="hidden" name="kis_oneday_card_size" value="a5" />
                <div className="mt-1 border border-white/10 bg-black/25 px-3 py-2.5 text-[12px] text-white/75">
                  A5 Landscape — 21 × 14,8 cm (210 × 148 mm)
                </div>
              </div>
              <div>
                <label htmlFor="kis_oneday_org_name" className="admin-label">Nama Instansi pada Kartu</label>
                <input id="kis_oneday_org_name" name="kis_oneday_org_name" defaultValue={cardSettings.orgName} className="admin-input mt-1" />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={savingSettings} className="btn !px-5 !py-2 text-[11px]">
                {savingSettings ? "Menyimpan…" : "Simpan Pengaturan Kartu"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
