"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit2,
  FileCheck,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  createRecommendationAction,
  deleteRecommendationAction,
  finalizeRecommendationAction,
  updateRecommendationAction,
  type RecommendationActionState,
} from "@/app/admin/actions-rekomendasi";

export type RecommendationRow = {
  id: string;
  letterNumber: string;
  issuedDate: string; // YYYY-MM-DD
  issuedPlace: string;
  status: string;
  eventName: string;
  eventDaysDate: string;
  eventTime: string;
  eventLocation: string;
  organizerName: string;
  requestLetterNo: string;
  requestSubject: string;
  clubName: string;
  tktNumber: string;
  ioLicenseNumber: string;
  ocName: string;
  ocKta: string;
  ocAddress: string;
  rcName: string;
  rcKta: string;
  rcLicense: string;
  rcAddress: string;
  secName: string;
  secKta: string;
  secLicense: string;
  secAddress: string;
  scrutName: string;
  scrutKta: string;
  scrutLicense: string;
  scrutAddress: string;
  juryName: string;
  juryKta: string;
  juryLicense: string;
  juryProvince: string;
  notes: string;
  ccList: string;
};

const DEFAULT_NOTES =
  "Panitia Penyelenggara khususnya dalam pengajuan perijinan agar koordinasi dengan Pihak Keamanan. Semua Peserta, Panitia, dan Penonton diasuransikan oleh Penyelenggara, serta menjaga Ketentraman dan Ketertiban selama kegiatan berlangsung.";

const DEFAULT_CC = [
  "Walikota / Bupati Setempat",
  "Kapolresta / Kapolres Setempat",
  "Kadispora Setempat",
  "Ketua KONI Setempat",
  "Ketua Korwil IMI Setempat",
  "Arsip",
];

function formatDateId(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function RecommendationManager({
  initialItems,
  suggestedLetterNumber,
  canEditFinal,
}: {
  initialItems: RecommendationRow[];
  suggestedLetterNumber: string;
  canEditFinal: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "draft" | "final">("");
  const [mode, setMode] = useState<"list" | "create" | "edit">("list");
  const [editing, setEditing] = useState<RecommendationRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecommendationRow | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [isBusy, startTransition] = useTransition();

  const [ccItems, setCcItems] = useState<string[]>(DEFAULT_CC);
  const [newCc, setNewCc] = useState("");

  const [createState, createAction, createPending] = useActionState<RecommendationActionState, FormData>(
    createRecommendationAction,
    {}
  );
  const [updateState, updateAction, updatePending] = useActionState<RecommendationActionState, FormData>(
    updateRecommendationAction,
    {}
  );

  useEffect(() => {
    if (createState.ok) {
      setMode("list");
      setNotice({ ok: true, text: createState.message || "Surat rekomendasi berhasil disimpan." });
      router.refresh();
    } else if (createState.message && !createState.ok && mode === "create") {
      setNotice({ ok: false, text: createState.message });
    }
  }, [createState, mode, router]);

  useEffect(() => {
    if (updateState.ok) {
      setMode("list");
      setEditing(null);
      setNotice({ ok: true, text: updateState.message || "Surat rekomendasi berhasil diperbarui." });
      router.refresh();
    } else if (updateState.message && !updateState.ok && mode === "edit") {
      setNotice({ ok: false, text: updateState.message });
    }
  }, [updateState, mode, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.letterNumber.toLowerCase().includes(q) ||
        item.eventName.toLowerCase().includes(q) ||
        item.organizerName.toLowerCase().includes(q) ||
        item.issuedDate.includes(q) ||
        item.eventDaysDate.toLowerCase().includes(q)
      );
    });
  }, [initialItems, query, statusFilter]);

  function openCreate() {
    setEditing(null);
    setCcItems(DEFAULT_CC);
    setNewCc("");
    setNotice(null);
    setMode("create");
  }

  function openEdit(row: RecommendationRow) {
    setEditing(row);
    const lines = row.ccList
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    setCcItems(lines.length ? lines : DEFAULT_CC);
    setNewCc("");
    setNotice(null);
    setMode("edit");
  }

  function addCcItem() {
    const v = newCc.trim();
    if (!v) return;
    setCcItems((prev) => [...prev, v]);
    setNewCc("");
  }

  function removeCcItem(idx: number) {
    setCcItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleFinalize(row: RecommendationRow) {
    startTransition(async () => {
      const res = await finalizeRecommendationAction(row.id);
      setNotice({ ok: Boolean(res.ok), text: res.message || "" });
      if (res.ok) router.refresh();
    });
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startTransition(async () => {
      const res = await deleteRecommendationAction(target.id);
      setDeleteTarget(null);
      setNotice({ ok: Boolean(res.ok), text: res.message || "" });
      if (res.ok) router.refresh();
    });
  }

  const activeState = mode === "edit" ? updateState : createState;
  const activeAction = mode === "edit" ? updateAction : createAction;
  const isSaving = mode === "edit" ? updatePending : createPending;
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="eyebrow text-red">Persuratan Resmi</p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase tracking-tight text-white">
            Surat Rekomendasi
          </h1>
          <p className="mt-1 text-[12.5px] text-white/50">
            Buat, kelola, dan cetak Surat Rekomendasi resmi Pengprov IMI Banten sesuai format standar A4.
          </p>
        </div>
        {mode === "list" ? (
          <button type="button" onClick={openCreate} className="btn btn-sm">
            <Plus className="h-3.5 w-3.5" /> Tambah Rekomendasi
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMode("list");
              setEditing(null);
            }}
            className="btn btn-outline btn-sm"
          >
            Kembali ke Daftar
          </button>
        )}
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between gap-3 border px-4 py-2.5 text-[12.5px] ${
            notice.ok
              ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-200"
              : "border-red/40 bg-red/10 text-red-2"
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-white/50 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {mode === "list" ? (
        <>
          {/* Pencarian & Filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/35" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nomor surat, kegiatan, penyelenggara, tanggal..."
                className="admin-input pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(["", "draft", "final"] as const).map((s) => (
                <button
                  key={s || "all"}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`border px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] transition ${
                    statusFilter === s
                      ? "border-red bg-red text-ink"
                      : "border-white/12 text-white/55 hover:border-white/35 hover:text-white"
                  }`}
                >
                  {s === "" ? "Semua" : s === "draft" ? "Draft" : "Final"}
                </button>
              ))}
            </div>
          </div>

          {/* Tabel Daftar Rekomendasi */}
          <div className="admin-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03] font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/50">
                    <th className="w-12 px-4 py-3">No.</th>
                    <th className="px-4 py-3">Nomor Surat</th>
                    <th className="px-4 py-3">Kegiatan &amp; Penyelenggara</th>
                    <th className="px-4 py-3">Tanggal Penetapan</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8 text-[12.5px] text-white/80">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-white/45">
                        {query || statusFilter
                          ? "Tidak ada surat rekomendasi yang cocok."
                          : "Belum ada surat rekomendasi. Klik Tambah Rekomendasi untuk membuat surat baru."}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((row, idx) => (
                      <tr key={row.id} className="transition hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-mono text-white/45">{idx + 1}</td>
                        <td className="px-4 py-3 font-mono text-[12px] font-semibold text-white">
                          {row.letterNumber}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-white">{row.eventName}</p>
                          <p className="mt-0.5 text-[11px] text-white/45">
                            {row.organizerName} · {row.eventDaysDate}
                          </p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-white/70">
                          {row.issuedPlace}, {formatDateId(row.issuedDate)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] ${
                              row.status === "final"
                                ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-300"
                                : "border-amber-400/35 bg-amber-400/10 text-amber-300"
                            }`}
                          >
                            {row.status === "final" ? "Final" : "Draft"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/admin/rekomendasi/cetak/${row.id}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 border border-red/40 bg-red/15 px-2.5 py-1 text-[10.5px] text-white transition hover:bg-red hover:text-ink"
                            >
                              <Printer className="h-3 w-3" /> Preview / Cetak PDF
                            </Link>
                            {row.status === "draft" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleFinalize(row)}
                                className="inline-flex items-center gap-1 border border-emerald-400/35 px-2.5 py-1 text-[10.5px] text-emerald-300 transition hover:bg-emerald-400/15"
                                title="Jadikan Final"
                              >
                                <FileCheck className="h-3 w-3" /> Final
                              </button>
                            )}
                            {(row.status === "draft" || canEditFinal) && (
                              <button
                                type="button"
                                onClick={() => openEdit(row)}
                                className="inline-flex items-center gap-1 border border-white/15 px-2.5 py-1 text-[10.5px] text-white/75 transition hover:border-white/40 hover:text-white"
                              >
                                <Edit2 className="h-3 w-3" /> Edit
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(row)}
                              className="inline-flex items-center gap-1 border border-red/30 px-2.5 py-1 text-[10.5px] text-red-2 transition hover:bg-red/15"
                            >
                              <Trash2 className="h-3 w-3" /> Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Form Input / Edit Rekomendasi */
        <form action={activeAction} className="space-y-6">
          {mode === "edit" && editing && <input type="hidden" name="id" value={editing.id} />}
          <input type="hidden" name="ccList" value={ccItems.join("\n")} />

          {/* A. Informasi Surat */}
          <div className="admin-card p-5 space-y-4">
            <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-red">
              A. Informasi Surat
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="letterNumber" className="admin-label">Nomor Surat Rekomendasi *</label>
                <input
                  id="letterNumber"
                  name="letterNumber"
                  required
                  defaultValue={editing?.letterNumber ?? suggestedLetterNumber}
                  className="admin-input font-mono"
                />
                {activeState.errors?.letterNumber && (
                  <p className="mt-1 text-[11px] text-red-2">{activeState.errors.letterNumber}</p>
                )}
              </div>
              <div>
                <label htmlFor="status" className="admin-label">Status Surat</label>
                <select
                  id="status"
                  name="status"
                  defaultValue={editing?.status ?? "draft"}
                  className="admin-input"
                >
                  <option value="draft">Draft (Masih bisa diedit)</option>
                  <option value="final">Final (Siap cetak resmi)</option>
                </select>
              </div>
              <div>
                <label htmlFor="issuedPlace" className="admin-label">Tempat Penetapan *</label>
                <input
                  id="issuedPlace"
                  name="issuedPlace"
                  required
                  defaultValue={editing?.issuedPlace ?? "Serang"}
                  className="admin-input"
                />
              </div>
              <div>
                <label htmlFor="issuedDate" className="admin-label">Tanggal Penetapan *</label>
                <input
                  id="issuedDate"
                  name="issuedDate"
                  type="date"
                  required
                  defaultValue={editing?.issuedDate ?? todayIso}
                  className="admin-input"
                />
              </div>
            </div>
          </div>

          {/* B. Informasi Kegiatan */}
          <div className="admin-card p-5 space-y-4">
            <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-red">
              B. Informasi Kegiatan
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="eventName" className="admin-label">Nama Kegiatan *</label>
                <input
                  id="eventName"
                  name="eventName"
                  required
                  defaultValue={editing?.eventName ?? ""}
                  className="admin-input"
                  placeholder="Contoh: KEJUARAAN PROVINSI GRASSTRACK & MOTOCROSS CHAMPIONSHIP SERIES"
                />
              </div>
              <div>
                <label htmlFor="eventDaysDate" className="admin-label">Hari dan Tanggal Kegiatan *</label>
                <input
                  id="eventDaysDate"
                  name="eventDaysDate"
                  required
                  defaultValue={editing?.eventDaysDate ?? ""}
                  className="admin-input"
                  placeholder="Contoh: Sabtu - Minggu, 09 – 10 Januari 2027"
                />
              </div>
              <div>
                <label htmlFor="eventTime" className="admin-label">Waktu Kegiatan *</label>
                <input
                  id="eventTime"
                  name="eventTime"
                  required
                  defaultValue={editing?.eventTime ?? "09.00 WIB s/d Selesai"}
                  className="admin-input"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="eventLocation" className="admin-label">Tempat / Lokasi Kegiatan *</label>
                <input
                  id="eventLocation"
                  name="eventLocation"
                  required
                  defaultValue={editing?.eventLocation ?? ""}
                  className="admin-input"
                  placeholder="Contoh: Sirkuit Paradise GTXMX Babakan, Setu – Tangerang Selatan"
                />
              </div>
              <div>
                <label htmlFor="organizerName" className="admin-label">Nama Penyelenggara Kegiatan *</label>
                <input
                  id="organizerName"
                  name="organizerName"
                  required
                  defaultValue={editing?.organizerName ?? ""}
                  className="admin-input"
                  placeholder="Nama klub / promotor penyelenggara"
                />
              </div>
              <div>
                <label htmlFor="requestLetterNo" className="admin-label">Nomor Surat Permohonan *</label>
                <input
                  id="requestLetterNo"
                  name="requestLetterNo"
                  required
                  defaultValue={editing?.requestLetterNo ?? ""}
                  className="admin-input font-mono"
                  placeholder="No. surat permohonan dari penyelenggara"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="requestSubject" className="admin-label">Perihal Permohonan *</label>
                <input
                  id="requestSubject"
                  name="requestSubject"
                  required
                  defaultValue={editing?.requestSubject ?? "Permohonan Rekomendasi Penyelenggaraan Kegiatan"}
                  className="admin-input"
                />
              </div>
            </div>
          </div>

          {/* C. Penanggung Jawab Kegiatan */}
          <div className="admin-card p-5 space-y-5">
            <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-red">
              C. Penanggung Jawab Kegiatan
            </p>

            {/* 1. Klub & OC */}
            <div className="border border-white/10 bg-black/25 p-4 space-y-3">
              <p className="text-[12px] font-semibold text-white">1. Klub / Penyelenggara &amp; Ketua Panitia Penyelenggara (OC)</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="clubName" className="admin-label">Nama Klub / Penyelenggara *</label>
                  <input id="clubName" name="clubName" required defaultValue={editing?.clubName ?? ""} className="admin-input" />
                </div>
                <div>
                  <label htmlFor="ocName" className="admin-label">Nama Ketua Panitia (OC) *</label>
                  <input id="ocName" name="ocName" required defaultValue={editing?.ocName ?? ""} className="admin-input" />
                </div>
                <div>
                  <label htmlFor="tktNumber" className="admin-label">No. TKT</label>
                  <input id="tktNumber" name="tktNumber" defaultValue={editing?.tktNumber ?? ""} className="admin-input font-mono" placeholder="Nomor TKT Klub (opsional)" />
                </div>
                <div>
                  <label htmlFor="ioLicenseNumber" className="admin-label">No. Lisensi IO / Penyelenggara</label>
                  <input id="ioLicenseNumber" name="ioLicenseNumber" defaultValue={editing?.ioLicenseNumber ?? ""} className="admin-input font-mono" placeholder="Nomor Lisensi IO/EO (opsional)" />
                </div>
                <div>
                  <label htmlFor="ocKta" className="admin-label">Nomor KTA IMI (OC)</label>
                  <input id="ocKta" name="ocKta" defaultValue={editing?.ocKta ?? ""} className="admin-input font-mono" />
                </div>
                <div>
                  <label htmlFor="ocAddress" className="admin-label">Alamat (OC)</label>
                  <input id="ocAddress" name="ocAddress" defaultValue={editing?.ocAddress ?? ""} className="admin-input" />
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {/* 2. A. RC */}
              <div className="border border-white/10 bg-black/25 p-4 space-y-3">
                <p className="text-[12px] font-semibold text-white">2A. Ketua Panitia Pelaksana (RC)</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="rcName" className="admin-label">Nama *</label>
                    <input id="rcName" name="rcName" required defaultValue={editing?.rcName ?? ""} className="admin-input" />
                  </div>
                  <div>
                    <label htmlFor="rcKta" className="admin-label">Nomor KTA IMI</label>
                    <input id="rcKta" name="rcKta" defaultValue={editing?.rcKta ?? ""} className="admin-input font-mono" />
                  </div>
                  <div>
                    <label htmlFor="rcLicense" className="admin-label">Nomor Lisensi</label>
                    <input id="rcLicense" name="rcLicense" defaultValue={editing?.rcLicense ?? ""} className="admin-input font-mono" />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="rcAddress" className="admin-label">Alamat</label>
                    <input id="rcAddress" name="rcAddress" defaultValue={editing?.rcAddress ?? ""} className="admin-input" />
                  </div>
                </div>
              </div>

              {/* 2. B. Sekretaris Lomba */}
              <div className="border border-white/10 bg-black/25 p-4 space-y-3">
                <p className="text-[12px] font-semibold text-white">2B. Sekretaris Lomba</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="secName" className="admin-label">Nama *</label>
                    <input id="secName" name="secName" required defaultValue={editing?.secName ?? ""} className="admin-input" />
                  </div>
                  <div>
                    <label htmlFor="secKta" className="admin-label">Nomor KTA IMI</label>
                    <input id="secKta" name="secKta" defaultValue={editing?.secKta ?? ""} className="admin-input font-mono" />
                  </div>
                  <div>
                    <label htmlFor="secLicense" className="admin-label">Nomor Lisensi</label>
                    <input id="secLicense" name="secLicense" defaultValue={editing?.secLicense ?? ""} className="admin-input font-mono" />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="secAddress" className="admin-label">Alamat</label>
                    <input id="secAddress" name="secAddress" defaultValue={editing?.secAddress ?? ""} className="admin-input" />
                  </div>
                </div>
              </div>

              {/* 2. C. Chief of Scrutineering */}
              <div className="border border-white/10 bg-black/25 p-4 space-y-3">
                <p className="text-[12px] font-semibold text-white">2C. Chief of Scrutineering</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="scrutName" className="admin-label">Nama *</label>
                    <input id="scrutName" name="scrutName" required defaultValue={editing?.scrutName ?? ""} className="admin-input" />
                  </div>
                  <div>
                    <label htmlFor="scrutKta" className="admin-label">Nomor KTA IMI</label>
                    <input id="scrutKta" name="scrutKta" defaultValue={editing?.scrutKta ?? ""} className="admin-input font-mono" />
                  </div>
                  <div>
                    <label htmlFor="scrutLicense" className="admin-label">Nomor Lisensi</label>
                    <input id="scrutLicense" name="scrutLicense" defaultValue={editing?.scrutLicense ?? ""} className="admin-input font-mono" />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="scrutAddress" className="admin-label">Alamat</label>
                    <input id="scrutAddress" name="scrutAddress" defaultValue={editing?.scrutAddress ?? ""} className="admin-input" />
                  </div>
                </div>
              </div>

              {/* 2. D. Juri Pengprov */}
              <div className="border border-white/10 bg-black/25 p-4 space-y-3">
                <p className="text-[12px] font-semibold text-white">2D. Juri Pengprov IMI Banten</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="juryName" className="admin-label">Nama *</label>
                    <input id="juryName" name="juryName" required defaultValue={editing?.juryName ?? ""} className="admin-input" />
                  </div>
                  <div>
                    <label htmlFor="juryKta" className="admin-label">Nomor KTA IMI</label>
                    <input id="juryKta" name="juryKta" defaultValue={editing?.juryKta ?? ""} className="admin-input font-mono" />
                  </div>
                  <div>
                    <label htmlFor="juryLicense" className="admin-label">Nomor Lisensi</label>
                    <input id="juryLicense" name="juryLicense" defaultValue={editing?.juryLicense ?? ""} className="admin-input font-mono" />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="juryProvince" className="admin-label">Pengprov</label>
                    <input id="juryProvince" name="juryProvince" defaultValue={editing?.juryProvince ?? "IMI Banten"} className="admin-input" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* D. Catatan dan Ketentuan */}
          <div className="admin-card p-5 space-y-4">
            <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-red">
              D. Catatan dan Tembusan
            </p>
            <div>
              <label htmlFor="notes" className="admin-label">Catatan Rekomendasi</label>
              <textarea
                id="notes"
                name="notes"
                rows={3}
                defaultValue={editing?.notes ?? DEFAULT_NOTES}
                className="admin-input resize-y"
              />
            </div>

            <div className="space-y-2">
              <p className="admin-label">Tembusan Yth;</p>
              <div className="space-y-1.5">
                {ccItems.map((cc, idx) => (
                  <div key={`${cc}-${idx}`} className="flex items-center gap-2 border border-white/10 bg-black/25 px-3 py-1.5 text-[12.5px]">
                    <span className="w-6 font-mono text-white/40">{idx + 1}.</span>
                    <span className="flex-1 text-white/85">{cc}</span>
                    <button
                      type="button"
                      onClick={() => removeCcItem(idx)}
                      className="text-white/40 hover:text-red-2"
                      title="Hapus tembusan"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCc}
                  onChange={(e) => setNewCc(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCcItem();
                    }
                  }}
                  placeholder="Tambah tujuan tembusan baru..."
                  className="admin-input flex-1"
                />
                <button type="button" onClick={addCcItem} className="btn btn-outline btn-sm shrink-0">
                  <Plus className="h-3.5 w-3.5" /> Tambah
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setMode("list");
                setEditing(null);
              }}
              className="btn btn-outline"
            >
              Batal
            </button>
            <button type="submit" disabled={isSaving} className="btn">
              <CheckCircle2 className="h-4 w-4" />
              {isSaving ? "Menyimpan…" : mode === "edit" ? "Simpan Perubahan" : "Simpan Rekomendasi"}
            </button>
          </div>
        </form>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm border border-white/15 bg-[#0c0d10] p-6">
            <h2 className="font-[family-name:var(--font-display)] text-[17px] font-700 uppercase text-white">
              Hapus Surat Rekomendasi
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-white/70">
              Yakin ingin menghapus surat rekomendasi{" "}
              <strong className="font-mono text-white">{deleteTarget.letterNumber}</strong> (
              {deleteTarget.eventName})? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button type="button" disabled={isBusy} onClick={() => setDeleteTarget(null)} className="btn btn-outline btn-sm">
                Batal
              </button>
              <button type="button" disabled={isBusy} onClick={confirmDelete} className="btn btn-sm bg-red hover:bg-red-2">
                {isBusy ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
