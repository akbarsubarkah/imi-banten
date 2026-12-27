"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpDown, Edit2, Plus, Search, Trash2, X } from "lucide-react";
import {
  createLicenseAction,
  deleteLicenseAction,
  updateLicenseAction,
  type LicenseActionState,
} from "@/app/admin/actions-lisensi";
import { DirectPrintButton } from "@/components/admin/direct-print-button";

export type LicenseRow = {
  id: string;
  name: string;
  licenseNumber: string;
  validUntil: string; // YYYY-MM-DD
};

const PAGE_SIZE = 15;

function formatDateId(isoDate: string) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function LicenseManager({
  initialItems,
  canWrite,
}: {
  initialItems: LicenseRow[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editing, setEditing] = useState<LicenseRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LicenseRow | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const [createState, createFormAction, createPending] = useActionState<LicenseActionState, FormData>(
    createLicenseAction,
    {}
  );
  const [updateState, updateFormAction, updatePending] = useActionState<LicenseActionState, FormData>(
    updateLicenseAction,
    {}
  );

  useEffect(() => {
    if (createState.ok) {
      setModalMode(null);
      setNotice({ ok: true, text: createState.message || "Data lisensi berhasil ditambahkan." });
      router.refresh();
    } else if (createState.message && !createState.ok && modalMode === "create") {
      setNotice({ ok: false, text: createState.message });
    }
  }, [createState, modalMode, router]);

  useEffect(() => {
    if (updateState.ok) {
      setModalMode(null);
      setEditing(null);
      setNotice({ ok: true, text: updateState.message || "Data lisensi berhasil diperbarui." });
      router.refresh();
    } else if (updateState.message && !updateState.ok && modalMode === "edit") {
      setNotice({ ok: false, text: updateState.message });
    }
  }, [updateState, modalMode, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = q
      ? initialItems.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.licenseNumber.toLowerCase().includes(q)
        )
      : [...initialItems];

    rows.sort((a, b) =>
      sortDir === "asc"
        ? a.validUntil.localeCompare(b.validUntil)
        : b.validUntil.localeCompare(a.validUntil)
    );
    return rows;
  }, [initialItems, query, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const activeState = modalMode === "edit" ? updateState : createState;
  const activeAction = modalMode === "edit" ? updateFormAction : createFormAction;
  const isSaving = modalMode === "edit" ? updatePending : createPending;

  function openCreate() {
    setEditing(null);
    setModalMode("create");
    setNotice(null);
  }

  function openEdit(item: LicenseRow) {
    setEditing(item);
    setModalMode("edit");
    setNotice(null);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    startDeleteTransition(async () => {
      const res = await deleteLicenseAction(target.id);
      setDeleteTarget(null);
      setNotice({ ok: Boolean(res.ok), text: res.message || (res.ok ? "Dihapus." : "Gagal menghapus.") });
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {/* Header cetak resmi */}
      <div className="print-only border-b-2 border-slate-800 pb-3">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Ikatan Motor Indonesia — Provinsi Banten</p>
        <h1 className="mt-1 text-lg font-extrabold uppercase text-slate-900">Daftar Lisensi</h1>
        <p className="mt-0.5 text-[11px] text-slate-600">
          Total data: {filtered.length} | Dicetak: {new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeStyle: "short" }).format(new Date())}
        </p>
      </div>

      {/* Header & Tombol Tambah */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="eyebrow text-red">Operasional</p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase tracking-tight text-white">
            Daftar Lisensi
          </h1>
          <p className="mt-1 text-[12.5px] text-white/50">
            Kelola data lisensi resmi (Nama, No. Lisensi, dan Tanggal Berlaku).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DirectPrintButton label="Cetak" className="btn btn-outline btn-sm" />
          {canWrite && (
            <button type="button" onClick={openCreate} className="btn btn-sm">
              <Plus className="h-3.5 w-3.5" /> Tambah Lisensi
            </button>
          )}
        </div>
      </div>

      {/* Notifikasi */}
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

      {/* Pencarian & Urutkan */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/35" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama atau nomor lisensi..."
            className="admin-input pl-9"
          />
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="font-[family-name:var(--font-cond)] text-[11px] uppercase tracking-[0.14em] text-white/45">
            {filtered.length} data
          </span>
          <button
            type="button"
            onClick={() => {
              setSortDir((d) => (d === "asc" ? "desc" : "asc"));
              setPage(1);
            }}
            className="btn btn-outline btn-sm"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            Tanggal Berlaku ({sortDir === "asc" ? "Terdekat" : "Terlama"})
          </button>
        </div>
      </div>

      {/* Tabel */}
      <div className="overflow-x-auto border border-white/10 bg-[#08090b]">
        <table className="w-full min-w-[600px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.03] font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-white/50">
              <th className="w-14 px-4 py-3">No.</th>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">No. Lisensi</th>
              <th className="px-4 py-3">Tanggal Berlaku</th>
              <th className="print-hide-col w-36 px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8 text-[13px] text-white/80">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-[13px] text-white/45">
                  {query.trim() ? "Tidak ada data lisensi yang cocok dengan pencarian." : "Belum ada data lisensi."}
                </td>
              </tr>
            ) : (
              paged.map((item, idx) => {
                const rowNo = (currentPage - 1) * PAGE_SIZE + idx + 1;
                return (
                  <tr key={item.id} className="transition hover:bg-white/[0.025]">
                    <td className="px-4 py-3 font-mono text-[12px] text-white/45">{rowNo}</td>
                    <td className="px-4 py-3 font-medium text-white">{item.name}</td>
                    <td className="px-4 py-3 font-mono text-[12.5px] text-white/85">{item.licenseNumber}</td>
                    <td className="px-4 py-3 text-white/75">{formatDateId(item.validUntil)}</td>
                    <td className="print-hide-col px-4 py-3">
                      {canWrite ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="inline-flex items-center gap-1 border border-white/15 px-2.5 py-1 text-[11px] text-white/75 transition hover:border-white/40 hover:text-white"
                            title="Edit"
                          >
                            <Edit2 className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="inline-flex items-center gap-1 border border-red/30 px-2.5 py-1 text-[11px] text-red-2 transition hover:bg-red/15"
                            title="Hapus"
                          >
                            <Trash2 className="h-3 w-3" /> Hapus
                          </button>
                        </div>
                      ) : (
                        <span className="block text-right text-[11px] text-white/35">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="no-print flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-[12px] text-white/55">
          <span>
            Halaman {currentPage} dari {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn btn-outline btn-sm disabled:opacity-35"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn btn-outline btn-sm disabled:opacity-35"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md border border-white/15 bg-[#0c0d10] p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-[family-name:var(--font-display)] text-[18px] font-700 uppercase text-white">
                {modalMode === "edit" ? "Edit Data Lisensi" : "Tambah Data Lisensi"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setModalMode(null);
                  setEditing(null);
                }}
                className="text-white/50 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={activeAction} className="mt-4 space-y-4">
              {modalMode === "edit" && editing && <input type="hidden" name="id" value={editing.id} />}

              <div>
                <label htmlFor="license-name" className="admin-label">Nama *</label>
                <input
                  id="license-name"
                  name="name"
                  required
                  defaultValue={editing?.name ?? ""}
                  className="admin-input"
                  placeholder="Nama lengkap pemegang lisensi"
                />
                {activeState.errors?.name && (
                  <p className="mt-1 text-[11px] text-red-2">{activeState.errors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="license-number" className="admin-label">No. Lisensi *</label>
                <input
                  id="license-number"
                  name="licenseNumber"
                  required
                  defaultValue={editing?.licenseNumber ?? ""}
                  className="admin-input font-mono"
                  placeholder="Nomor lisensi"
                />
                {activeState.errors?.licenseNumber && (
                  <p className="mt-1 text-[11px] text-red-2">{activeState.errors.licenseNumber}</p>
                )}
              </div>

              <div>
                <label htmlFor="license-valid-until" className="admin-label">Tanggal Berlaku *</label>
                <input
                  id="license-valid-until"
                  name="validUntil"
                  type="date"
                  required
                  defaultValue={editing?.validUntil ?? ""}
                  className="admin-input"
                />
                {activeState.errors?.validUntil && (
                  <p className="mt-1 text-[11px] text-red-2">{activeState.errors.validUntil}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setModalMode(null);
                    setEditing(null);
                  }}
                  className="btn btn-outline btn-sm"
                >
                  Batal
                </button>
                <button type="submit" disabled={isSaving} className="btn btn-sm">
                  {isSaving ? "Menyimpan..." : modalMode === "edit" ? "Simpan Perubahan" : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-sm border border-white/15 bg-[#0c0d10] p-6">
            <h2 className="font-[family-name:var(--font-display)] text-[17px] font-700 uppercase text-white">
              Hapus Data Lisensi
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-white/70">
              Yakin ingin menghapus lisensi <strong className="text-white">{deleteTarget.name}</strong> (
              <span className="font-mono text-white/90">{deleteTarget.licenseNumber}</span>)? Tindakan ini tidak dapat
              dibatalkan.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="btn btn-outline btn-sm"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="btn btn-sm bg-red hover:bg-red-2"
              >
                {isDeleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
