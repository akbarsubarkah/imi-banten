"use client";

import { useActionState, useState } from "react";
import { UserPlus, Pencil, KeyRound, Power, Search, X, Download, Printer } from "lucide-react";
import {
  createOfficerAction,
  updateOfficerAction,
  resetOfficerPasswordAction,
  toggleOfficerActiveAction,
} from "@/app/admin/actions-officers";
import type { ActionState } from "@/app/admin/actions";
import { cn } from "@/lib/utils";
import { SmartAutocomplete } from "@/components/ui/smart-autocomplete";

export type OfficerItem = {
  id: string;
  name: string;
  username: string;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  scanCount: number;
};

export type OfficerScanLog = {
  id: string;
  source: "kis" | "oneday";
  officerId: string;
  officerName: string;
  officerUsername: string;
  kisNumber: string;
  participantName: string;
  eventName: string;
  result: string;
  notes: string | null;
  scannedAt: string;
};

const initial: ActionState = { ok: false, message: "" };

function fmtDateTime(iso: string | null) {
  if (!iso) return "Belum pernah";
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

const RESULT_BADGE: Record<string, { label: string; cls: string }> = {
  valid: { label: "VALID", cls: "border-emerald-400/40 bg-emerald-400/15 text-emerald-300" },
  "sudah-diperiksa": { label: "SUDAH DIPERIKSA", cls: "border-amber-400/40 bg-amber-400/15 text-amber-300" },
  "sudah-checkin": { label: "SUDAH CHECK-IN", cls: "border-amber-400/40 bg-amber-400/15 text-amber-300" },
  ditolak: { label: "DITOLAK", cls: "border-red/40 bg-red/15 text-red-2" },
};

export function OfficerManager({
  officers,
  scanLogs,
}: {
  officers: OfficerItem[];
  scanLogs: OfficerScanLog[];
}) {
  const [createState, createAction, creating] = useActionState(createOfficerAction, initial);
  const [editState, editAction, editing] = useActionState(updateOfficerAction, initial);
  const [pwState, pwAction, resetting] = useActionState(resetOfficerPasswordAction, initial);

  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<OfficerItem | null>(null);
  const [pwTarget, setPwTarget] = useState<OfficerItem | null>(null);

  const [filterType, setFilterType] = useState<string>("");
  const [filterOfficer, setFilterOfficer] = useState<string>("");
  const [filterResult, setFilterResult] = useState<string>("");
  const [query, setQuery] = useState<string>("");

  const filteredLogs = scanLogs.filter((log) => {
    if (filterType && log.source !== filterType) return false;
    if (filterOfficer && log.officerId !== filterOfficer) return false;
    if (filterResult) {
      if (filterResult === "sudah") {
        if (log.result !== "sudah-diperiksa" && log.result !== "sudah-checkin") return false;
      } else if (log.result !== filterResult) {
        return false;
      }
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const hay = `${log.kisNumber} ${log.participantName} ${log.eventName} ${log.officerName} ${log.officerUsername}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const exportQuery = new URLSearchParams({
    ...(filterType ? { type: filterType } : {}),
    ...(filterOfficer ? { officerId: filterOfficer } : {}),
    ...(filterResult ? { result: filterResult } : {}),
    ...(query.trim() ? { q: query.trim() } : {}),
  }).toString();

  return (
    <div className="space-y-8">
      {/* Header + Tombol Tambah */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          <div className="border border-white/10 bg-white/[0.02] px-4 py-2.5">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">Total Petugas</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-[22px] font-800 leading-none text-white">{officers.length}</p>
          </div>
          <div className="border border-emerald-400/20 bg-emerald-400/[0.05] px-4 py-2.5">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-emerald-300/70">Aktif</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-[22px] font-800 leading-none text-emerald-300">
              {officers.filter((o) => o.active).length}
            </p>
          </div>
          <div className="border border-white/10 bg-white/[0.02] px-4 py-2.5">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">Total Pemeriksaan</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-[22px] font-800 leading-none text-white">{scanLogs.length}</p>
          </div>
        </div>

        <button type="button" onClick={() => setShowCreate((v) => !v)} className="btn !px-4 !py-2.5 text-[11px]">
          <UserPlus className="h-3.5 w-3.5" /> {showCreate ? "Tutup Form" : "Tambah Petugas"}
        </button>
      </div>

      {/* Form Tambah Petugas */}
      {showCreate && (
        <form action={createAction} className="admin-card space-y-4 p-6">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-red">
              Tambah Akun Petugas Pemeriksaan
            </p>
            <button type="button" onClick={() => setShowCreate(false)} className="text-white/40 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          {createState.message && (
            <div className={cn("border px-4 py-3 text-[12px]", createState.ok ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-red/30 bg-red/10 text-red-2")}>
              {createState.message}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="create-name" className="admin-label">Nama Petugas</label>
              <input id="create-name" name="name" type="text" required className="admin-input mt-1" placeholder="Nama lengkap petugas" />
            </div>
            <div>
              <label htmlFor="create-username" className="admin-label">Username</label>
              <input id="create-username" name="username" type="text" required className="admin-input mt-1" placeholder="petugas01" />
            </div>
            <div>
              <label htmlFor="create-password" className="admin-label">Kata Sandi</label>
              <input id="create-password" name="password" type="password" required minLength={8} className="admin-input mt-1" placeholder="Minimal 8 karakter" />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={creating} className="btn !px-5 !py-2.5 text-[11px] disabled:opacity-50">
              {creating ? "Menyimpan…" : "Simpan Petugas"}
            </button>
          </div>
        </form>
      )}

      {/* Modal/Panel Edit Petugas */}
      {editTarget && (
        <form action={editAction} className="admin-card space-y-4 border-sky-400/30 p-6">
          <input type="hidden" name="id" value={editTarget.id} />
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-sky-300">
              Edit Petugas: {editTarget.name}
            </p>
            <button type="button" onClick={() => setEditTarget(null)} className="text-white/40 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          {editState.message && (
            <div className={cn("border px-4 py-3 text-[12px]", editState.ok ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-red/30 bg-red/10 text-red-2")}>
              {editState.message}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-name" className="admin-label">Nama Petugas</label>
              <input id="edit-name" name="name" type="text" required defaultValue={editTarget.name} className="admin-input mt-1" />
            </div>
            <div>
              <label htmlFor="edit-username" className="admin-label">Username</label>
              <input id="edit-username" name="username" type="text" required defaultValue={editTarget.username} className="admin-input mt-1" />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditTarget(null)} className="btn btn-outline !px-4 !py-2 text-[11px]">Batal</button>
            <button type="submit" disabled={editing} className="btn !px-5 !py-2 text-[11px] disabled:opacity-50">
              {editing ? "Menyimpan…" : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      )}

      {/* Modal/Panel Ganti Password */}
      {pwTarget && (
        <form action={pwAction} className="admin-card space-y-4 border-amber-400/30 p-6">
          <input type="hidden" name="id" value={pwTarget.id} />
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-amber-300">
              Ganti Password: {pwTarget.name} (@{pwTarget.username})
            </p>
            <button type="button" onClick={() => setPwTarget(null)} className="text-white/40 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          {pwState.message && (
            <div className={cn("border px-4 py-3 text-[12px]", pwState.ok ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-red/30 bg-red/10 text-red-2")}>
              {pwState.message}
            </div>
          )}

          <div>
            <label htmlFor="reset-pw" className="admin-label">Kata Sandi Baru</label>
            <input id="reset-pw" name="password" type="password" required minLength={8} className="admin-input mt-1 max-w-md" placeholder="Minimal 8 karakter" />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPwTarget(null)} className="btn btn-outline !px-4 !py-2 text-[11px]">Batal</button>
            <button type="submit" disabled={resetting} className="btn !px-5 !py-2 text-[11px] disabled:opacity-50">
              {resetting ? "Memperbarui…" : "Simpan Password Baru"}
            </button>
          </div>
        </form>
      )}

      {/* Tabel Daftar Petugas */}
      <div className="admin-card overflow-hidden">
        <div className="border-b border-white/8 px-5 py-4">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/45">
            Daftar Akun Petugas Pemeriksaan
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-white/8 bg-white/[0.02]">
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Nama</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Username</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Status</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Total Scan</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Login Terakhir</th>
                <th className="px-4 py-3 text-right font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {officers.map((o) => (
                <tr key={o.id} className="hover:bg-white/[0.015]">
                  <td className="px-4 py-3 text-[12.5px] font-600 text-white/90">{o.name}</td>
                  <td className="px-4 py-3 font-mono text-[12px] text-white/70">@{o.username}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] font-700 uppercase tracking-[0.12em]",
                        o.active
                          ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
                          : "border-red/40 bg-red/15 text-red-2"
                      )}
                    >
                      {o.active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[12px] text-white/60">{o.scanCount}</td>
                  <td className="px-4 py-3 text-[11.5px] text-white/45">{fmtDateTime(o.lastLoginAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditTarget(o);
                          setPwTarget(null);
                        }}
                        className="inline-flex items-center gap-1 border border-white/12 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.1em] text-white/70 transition hover:border-white/30 hover:text-white"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPwTarget(o);
                          setEditTarget(null);
                        }}
                        className="inline-flex items-center gap-1 border border-white/12 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.1em] text-white/70 transition hover:border-amber-400/50 hover:text-amber-300"
                      >
                        <KeyRound className="h-3 w-3" /> Password
                      </button>
                      <form action={toggleOfficerActiveAction}>
                        <input type="hidden" name="id" value={o.id} />
                        <button
                          type="submit"
                          className={cn(
                            "inline-flex items-center gap-1 border px-2.5 py-1.5 text-[10px] uppercase tracking-[0.1em] transition",
                            o.active
                              ? "border-red/35 text-red-2 hover:bg-red/15"
                              : "border-emerald-400/35 text-emerald-300 hover:bg-emerald-400/15"
                          )}
                        >
                          <Power className="h-3 w-3" /> {o.active ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
              {officers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[12.5px] text-white/40">
                    Belum ada akun Petugas Pemeriksaan. Klik &ldquo;Tambah Petugas&rdquo; untuk membuat akun baru.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Riwayat Pemeriksaan Semua Petugas */}
      <div className="admin-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 px-5 py-4">
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/45">
              Riwayat Pemeriksaan Seluruh Petugas
            </p>
            <p className="mt-0.5 text-[11.5px] text-white/35">
              Menampilkan {filteredLogs.length} dari {scanLogs.length} aktivitas pemeriksaan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
              <SmartAutocomplete
                scope="petugas"
                value={query}
                onValueChange={setQuery}
                placeholder="Cari kartu, peserta, event…"
                className="w-[210px]"
                inputClassName="admin-input w-full !py-1.5 pl-8 text-[11.5px]"
                dropdownClassName="min-w-[300px]"
              />
            </div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="admin-input w-auto !py-1.5 text-[11.5px]"
            >
              <option value="">Semua Jenis KIS</option>
              <option value="kis">KIS Tahunan</option>
              <option value="oneday">KIS One Day</option>
            </select>
            <select
              value={filterOfficer}
              onChange={(e) => setFilterOfficer(e.target.value)}
              className="admin-input w-auto !py-1.5 text-[11.5px]"
            >
              <option value="">Semua Petugas</option>
              {officers.map((o) => (
                <option key={o.id} value={o.id}>{o.name} (@{o.username})</option>
              ))}
            </select>
            <select
              value={filterResult}
              onChange={(e) => setFilterResult(e.target.value)}
              className="admin-input w-auto !py-1.5 text-[11.5px]"
            >
              <option value="">Semua Hasil</option>
              <option value="valid">Valid</option>
              <option value="sudah">Sudah Diperiksa / Check-In</option>
              <option value="ditolak">Ditolak</option>
            </select>
            <a
              href={`/admin/export/petugas?format=pdf${exportQuery ? `&${exportQuery}` : ""}`}
              className="btn btn-outline !px-3 !py-1.5 text-[10.5px]"
            >
              <Download className="h-3.5 w-3.5" /> PDF
            </a>
            <a
              href={`/admin/export/petugas?format=excel${exportQuery ? `&${exportQuery}` : ""}`}
              className="btn btn-outline !px-3 !py-1.5 text-[10.5px]"
            >
              <Download className="h-3.5 w-3.5" /> Excel
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-outline !px-3 !py-1.5 text-[10.5px]"
            >
              <Printer className="h-3.5 w-3.5" /> Cetak
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="border-b border-white/8 bg-white/[0.02]">
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Tanggal &amp; Jam</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Jenis</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Petugas</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">No. Kartu</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Peserta</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Event</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Hasil</th>
                <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {filteredLogs.map((row) => {
                const badge = RESULT_BADGE[row.result] ?? { label: row.result, cls: "border-white/20 text-white/60" };
                return (
                  <tr key={`${row.source}-${row.id}`} className="hover:bg-white/[0.015]">
                    <td className="px-4 py-3 text-[11.5px] text-white/50">{fmtDateTime(row.scannedAt)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9px] font-700 uppercase tracking-[0.12em]",
                          row.source === "oneday"
                            ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                            : "border-sky-400/40 bg-sky-400/10 text-sky-300"
                        )}
                      >
                        {row.source === "oneday" ? "ONE DAY" : "TAHUNAN"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-white/80">
                      {row.officerName} {row.officerUsername ? <span className="text-white/35">(@{row.officerUsername})</span> : null}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11.5px] text-white/80">{row.kisNumber}</td>
                    <td className="px-4 py-3 text-[12px] text-white/85">{row.participantName}</td>
                    <td className="px-4 py-3 text-[12px] text-white/60">{row.eventName}</td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] font-700 uppercase tracking-[0.12em]", badge.cls)}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11.5px] text-white/50">{row.notes ?? "—"}</td>
                  </tr>
                );
              })}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[12.5px] text-white/40">
                    Tidak ada riwayat pemeriksaan yang cocok.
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
