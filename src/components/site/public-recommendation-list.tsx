"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileCheck2,
  MapPin,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  submitPublicRecommendationAction,
  type PublicRecActionState,
} from "@/app/(site)/rekomendasi/actions";

export type PublicRecommendationItem = {
  id: string;
  letterNumber: string;
  issuedDate: string;
  issuedPlace: string;
  status: string;
  eventName: string;
  eventDaysDate: string;
  eventTime: string;
  eventLocation: string;
  organizerName: string;
  clubName: string;
  tktNumber: string;
  ioLicenseNumber: string;
  ocName: string;
  rcName: string;
  secName: string;
  scrutName: string;
  juryName: string;
  juryProvince: string;
};

const PER_PAGE = 10;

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

function fmtDate(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function PublicField({
  label,
  name,
  defaultValue = "",
  placeholder,
  required = true,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-white/60">
        {label} {required && <span className="text-red">*</span>}
      </label>
      <input
        type={type}
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className="w-full border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-red focus:outline-none"
      />
    </div>
  );
}

export function PublicRecommendationList({
  items,
  suggestedLetterNumber,
}: {
  items: PublicRecommendationItem[];
  suggestedLetterNumber: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"list" | "form">("list");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<PublicRecommendationItem | null>(null);
  const [ccItems, setCcItems] = useState<string[]>(DEFAULT_CC);
  const [formState, formAction, isPending] = useActionState<PublicRecActionState, FormData>(
    submitPublicRecommendationAction,
    null
  );

  useEffect(() => {
    if (formState?.ok) {
      router.refresh();
    }
  }, [formState, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.letterNumber.toLowerCase().includes(q) ||
        item.eventName.toLowerCase().includes(q) ||
        item.organizerName.toLowerCase().includes(q) ||
        item.clubName.toLowerCase().includes(q) ||
        item.eventDaysDate.toLowerCase().includes(q) ||
        fmtDate(item.issuedDate).toLowerCase().includes(q)
    );
  }, [items, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div>
      {/* Top Mode Switcher (Daftar Resmi vs Form Pengajuan) */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("list")}
            className={`border px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] transition ${
              tab === "list"
                ? "border-red bg-red text-ink"
                : "border-white/15 text-white/70 hover:border-white/35 hover:text-white"
            }`}
          >
            Daftar Rekomendasi Resmi ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("form")}
            className={`inline-flex items-center gap-2 border px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] transition ${
              tab === "form"
                ? "border-red bg-red text-ink"
                : "border-white/15 text-white/70 hover:border-white/35 hover:text-white"
            }`}
          >
            <Plus className="h-3.5 w-3.5" /> Ajukan Rekomendasi
          </button>
        </div>
        <p className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-white/45">
          {tab === "list"
            ? "Surat berstatus Final dapat dilihat & dicetak PDF ukuran A4"
            : "Pengajuan masuk sebagai Draft untuk diverifikasi Admin IMI Banten"}
        </p>
      </div>

      {tab === "list" ? (
        <>
          {/* Search & Summary Bar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border border-white/10 bg-white/[0.02] p-4 sm:p-5">
            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nomor surat, nama kegiatan, penyelenggara, atau tanggal..."
                className="w-full border border-white/15 bg-black/40 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/35 focus:border-red focus:outline-none"
              />
            </div>
            <p className="font-[family-name:var(--font-cond)] text-[11px] uppercase tracking-[0.16em] text-white/55">
              Menampilkan <span className="font-bold text-white">{filtered.length}</span> surat rekomendasi
            </p>
          </div>

          {paged.length === 0 ? (
            <div className="border border-white/10 bg-white/[0.02] px-6 py-14 text-center">
              <FileCheck2 className="mx-auto h-9 w-9 text-white/25" />
              <p className="mt-3 font-[family-name:var(--font-display)] text-lg font-700 uppercase text-white">
                Belum ada data rekomendasi
              </p>
              <p className="mt-1 text-sm text-white/50">
                {query
                  ? "Tidak ada surat rekomendasi yang cocok dengan pencarian Anda."
                  : "Surat rekomendasi resmi yang telah difinalisasi akan tampil di sini."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-white/10 bg-white/[0.02]">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03] font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/55">
                    <th className="w-12 px-4 py-3.5">No.</th>
                    <th className="px-4 py-3.5">Nomor Surat</th>
                    <th className="px-4 py-3.5">Kegiatan</th>
                    <th className="px-4 py-3.5">Penyelenggara / Klub</th>
                    <th className="px-4 py-3.5">Hari / Tanggal</th>
                    <th className="px-4 py-3.5">Ditetapkan</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {paged.map((item, idx) => (
                    <tr key={item.id} className="transition hover:bg-white/[0.03]">
                      <td className="px-4 py-3.5 text-white/45">{(safePage - 1) * PER_PAGE + idx + 1}</td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-red">{item.letterNumber}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-white">{item.eventName}</p>
                        <p className="text-xs text-white/50">{item.eventLocation}</p>
                      </td>
                      <td className="px-4 py-3.5 text-white/75">{item.organizerName || item.clubName}</td>
                      <td className="px-4 py-3.5 text-white/70">{item.eventDaysDate}</td>
                      <td className="px-4 py-3.5 text-white/60">{fmtDate(item.issuedDate)}</td>
                      <td className="px-4 py-3.5">
                        <span className="inline-block border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.16em] text-emerald-400">
                          Final
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelected(item)}
                            className="border border-white/15 px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-white/85 transition hover:border-white/40 hover:text-white"
                          >
                            Detail
                          </button>
                          <Link
                            href={`/rekomendasi/cetak/${item.id}`}
                            className="inline-flex items-center gap-1.5 border border-red/40 bg-red/10 px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-red transition hover:bg-red hover:text-ink"
                          >
                            <Printer className="h-3.5 w-3.5" /> Cetak / PDF
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-xs text-white/50">
                Halaman {safePage} dari {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 border border-white/15 px-3 py-1.5 text-xs text-white/80 transition hover:border-white/40 disabled:opacity-35"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 border border-white/15 px-3 py-1.5 text-xs text-white/80 transition hover:border-white/40 disabled:opacity-35"
                >
                  Berikutnya <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Form Pengajuan Rekomendasi (Sama seperti Admin: Bagian A–D) */
        <form action={formAction} className="space-y-6">
          {formState && (
            <div
              className={`border p-4 text-sm ${
                formState.ok
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-red-500/40 bg-red-500/10 text-red-300"
              }`}
            >
              {formState.message}
            </div>
          )}

          {/* Bagian A */}
          <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-6">
            <h3 className="border-b border-white/10 pb-3 font-[family-name:var(--font-display)] text-lg font-700 uppercase text-white">
              A. Informasi Surat
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <PublicField
                label="Nomor Surat Rekomendasi"
                name="letterNumber"
                defaultValue={suggestedLetterNumber}
                placeholder="043/IMI-BTN/REK/A/XII/2026"
              />
              <PublicField
                label="Tanggal Penetapan"
                name="issuedDate"
                type="date"
                defaultValue={todayIso}
              />
              <PublicField
                label="Tempat Penetapan"
                name="issuedPlace"
                defaultValue="Serang"
                placeholder="Serang"
              />
            </div>
          </div>

          {/* Bagian B */}
          <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-6">
            <h3 className="border-b border-white/10 pb-3 font-[family-name:var(--font-display)] text-lg font-700 uppercase text-white">
              B. Informasi Kegiatan
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <PublicField
                  label="Nama Kegiatan"
                  name="eventName"
                  placeholder="KEJUARAAN PROVINSI GRASSTRACK & MOTOCROSS CHAMPIONSHIP SERIES"
                />
              </div>
              <PublicField
                label="Hari dan Tanggal Kegiatan"
                name="eventDaysDate"
                placeholder="Sabtu - Minggu, 09 – 10 Januari 2027"
              />
              <PublicField
                label="Waktu Kegiatan"
                name="eventTime"
                placeholder="09.00 WIB s/d Selesai"
              />
              <div className="sm:col-span-2">
                <PublicField
                  label="Tempat / Lokasi Kegiatan"
                  name="eventLocation"
                  placeholder="Sirkuit Paradise GTXMX Babakan, Setu – Tangerang Selatan"
                />
              </div>
              <PublicField
                label="Nama Penyelenggara Kegiatan"
                name="organizerName"
                placeholder="BRAAAPTRACK - OPTIMIZER"
              />
              <PublicField
                label="Nomor Surat Permohonan"
                name="requestLetterNo"
                placeholder="No.0100/BRAAAPTRACK-IMI-TANGSEL/Rekom/XII/2026"
              />
              <div className="sm:col-span-2">
                <PublicField
                  label="Perihal Permohonan"
                  name="requestSubject"
                  defaultValue="Permohonan Rekomendasi Penyelenggaraan Kegiatan dimaksud"
                />
              </div>
            </div>
          </div>

          {/* Bagian C */}
          <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-6">
            <h3 className="border-b border-white/10 pb-3 font-[family-name:var(--font-display)] text-lg font-700 uppercase text-white">
              C. Penanggung Jawab Kegiatan
            </h3>

            <div className="mt-4 border border-white/10 bg-black/25 p-4">
              <p className="font-[family-name:var(--font-cond)] text-xs font-700 uppercase tracking-[0.16em] text-red">
                1. Klub / Penyelenggara &amp; Ketua Panitia Penyelenggara (OC)
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <PublicField label="Nama Klub / Penyelenggara" name="clubName" placeholder="BRAAAPTRACK & OPTIMIZER Event Organizer" />
                <PublicField label="Nama Ketua OC" name="ocName" placeholder="AHMAD FITRI YADI" />
                <PublicField label="No. TKT (Tanda Klub Terdaftar)" name="tktNumber" required={false} placeholder="Nomor TKT Klub (opsional)" />
                <PublicField label="No. Lisensi EO / Penyelenggara" name="ioLicenseNumber" required={false} placeholder="Nomor Lisensi EO/Penyelenggara (opsional)" />
                <PublicField label="Nomor KTA IMI (OC)" name="ocKta" placeholder="111 154 8830" />
                <PublicField label="Alamat Ketua OC" name="ocAddress" placeholder="Tangerang Selatan" />
              </div>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="border border-white/10 bg-black/25 p-4">
                <p className="font-[family-name:var(--font-cond)] text-xs font-700 uppercase tracking-[0.16em] text-red">
                  2A. Ketua Panitia Pelaksana (RC)
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <PublicField label="Nama" name="rcName" />
                  <PublicField label="Nomor KTA IMI" name="rcKta" />
                  <PublicField label="Nomor Lisensi" name="rcLicense" />
                  <PublicField label="Alamat" name="rcAddress" />
                </div>
              </div>

              <div className="border border-white/10 bg-black/25 p-4">
                <p className="font-[family-name:var(--font-cond)] text-xs font-700 uppercase tracking-[0.16em] text-red">
                  2B. Sekretaris Lomba
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <PublicField label="Nama" name="secName" />
                  <PublicField label="Nomor KTA IMI" name="secKta" />
                  <PublicField label="Nomor Lisensi" name="secLicense" />
                  <PublicField label="Alamat" name="secAddress" />
                </div>
              </div>

              <div className="border border-white/10 bg-black/25 p-4">
                <p className="font-[family-name:var(--font-cond)] text-xs font-700 uppercase tracking-[0.16em] text-red">
                  2C. Chief of Scrutineering
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <PublicField label="Nama" name="scrutName" />
                  <PublicField label="Nomor KTA IMI" name="scrutKta" />
                  <PublicField label="Nomor Lisensi" name="scrutLicense" />
                  <PublicField label="Alamat" name="scrutAddress" />
                </div>
              </div>

              <div className="border border-white/10 bg-black/25 p-4">
                <p className="font-[family-name:var(--font-cond)] text-xs font-700 uppercase tracking-[0.16em] text-red">
                  2D. Juri Pengprov IMI Banten
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <PublicField label="Nama" name="juryName" />
                  <PublicField label="Nomor KTA IMI" name="juryKta" />
                  <PublicField label="Nomor Lisensi" name="juryLicense" />
                  <PublicField label="Pengprov" name="juryProvince" defaultValue="IMI Banten" />
                </div>
              </div>
            </div>
          </div>

          {/* Bagian D */}
          <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-6">
            <h3 className="border-b border-white/10 pb-3 font-[family-name:var(--font-display)] text-lg font-700 uppercase text-white">
              D. Catatan dan Tembusan
            </h3>
            <div className="mt-4 space-y-5">
              <div>
                <label className="mb-1.5 block font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-white/60">
                  Catatan Rekomendasi
                </label>
                <textarea
                  name="notes"
                  rows={3}
                  defaultValue={DEFAULT_NOTES}
                  className="w-full border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-red focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-white/60">
                    Daftar Tembusan (Tembusan Yth;)
                  </label>
                  <button
                    type="button"
                    onClick={() => setCcItems((prev) => [...prev, ""])}
                    className="inline-flex items-center gap-1 border border-white/15 px-3 py-1 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.14em] text-white/80 transition hover:border-red hover:text-red"
                  >
                    <Plus className="h-3.5 w-3.5" /> Tambah Tembusan
                  </button>
                </div>
                <input type="hidden" name="ccList" value={ccItems.filter((s) => s.trim()).join("\n")} />
                <div className="space-y-2">
                  {ccItems.map((val, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 text-right text-xs text-white/45">{idx + 1}.</span>
                      <input
                        type="text"
                        value={val}
                        onChange={(e) =>
                          setCcItems((prev) => prev.map((item, i) => (i === idx ? e.target.value : item)))
                        }
                        placeholder="Penerima tembusan..."
                        className="flex-1 border border-white/15 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-red focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setCcItems((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Hapus tembusan"
                        className="border border-white/15 p-2 text-white/50 transition hover:border-red-500/50 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setTab("list")}
              className="border border-white/15 px-5 py-3 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-white/75 transition hover:border-white/40 hover:text-white"
            >
              Kembali ke Daftar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="bg-red px-6 py-3 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-ink transition hover:bg-red/90 disabled:opacity-50"
            >
              {isPending ? "Mengirim..." : "Kirim Pengajuan Rekomendasi"}
            </button>
          </div>
        </form>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-white/15 bg-[#0b0d10] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <span className="inline-block border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-emerald-400">
                  Rekomendasi Resmi
                </span>
                <p className="mt-2 font-mono text-xs text-red">{selected.letterNumber}</p>
                <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl font-700 uppercase text-white">
                  {selected.eventName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Tutup"
                className="border border-white/15 p-2 text-white/60 transition hover:border-white/40 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <div className="border border-white/10 bg-white/[0.02] p-3.5">
                <p className="flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/45">
                  <Building2 className="h-3.5 w-3.5 text-red" /> Penyelenggara / Klub
                </p>
                <p className="mt-1 font-semibold text-white">{selected.organizerName}</p>
                {selected.clubName && selected.clubName !== selected.organizerName && (
                  <p className="text-xs text-white/60">{selected.clubName}</p>
                )}
                {selected.tktNumber && (
                  <p className="text-xs text-white/55">No. TKT (Tanda Klub Terdaftar): {selected.tktNumber}</p>
                )}
                {selected.ioLicenseNumber && (
                  <p className="text-xs text-white/55">No. Lisensi EO / Penyelenggara: {selected.ioLicenseNumber}</p>
                )}
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3.5">
                <p className="flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/45">
                  <Calendar className="h-3.5 w-3.5 text-red" /> Hari / Tanggal Kegiatan
                </p>
                <p className="mt-1 font-semibold text-white">{selected.eventDaysDate}</p>
                <p className="text-xs text-white/60">
                  Ditetapkan: {selected.issuedPlace}, {fmtDate(selected.issuedDate)}
                </p>
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3.5">
                <p className="flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/45">
                  <Clock className="h-3.5 w-3.5 text-red" /> Waktu Pelaksanaan
                </p>
                <p className="mt-1 font-semibold text-white">{selected.eventTime}</p>
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3.5">
                <p className="flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/45">
                  <MapPin className="h-3.5 w-3.5 text-red" /> Lokasi Kegiatan
                </p>
                <p className="mt-1 font-semibold text-white">{selected.eventLocation}</p>
              </div>
            </div>

            <div className="mt-5 border border-white/10 bg-white/[0.02] p-4">
              <p className="font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.18em] text-red">
                Susunan Penanggung Jawab Kegiatan
              </p>
              <div className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-white/45">Ketua Panitia (OC):</span>{" "}
                  <span className="font-semibold text-white">{selected.ocName}</span>
                </div>
                <div>
                  <span className="text-white/45">Ketua Pelaksana (RC):</span>{" "}
                  <span className="font-semibold text-white">{selected.rcName}</span>
                </div>
                <div>
                  <span className="text-white/45">Sekretaris Lomba:</span>{" "}
                  <span className="font-semibold text-white">{selected.secName}</span>
                </div>
                <div>
                  <span className="text-white/45">Chief of Scrutineering:</span>{" "}
                  <span className="font-semibold text-white">{selected.scrutName}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-white/45">Juri Pengprov:</span>{" "}
                  <span className="font-semibold text-white">{selected.juryName}</span>{" "}
                  <span className="text-white/55">({selected.juryProvince})</span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3 border-t border-white/10 pt-4">
              <Link
                href={`/rekomendasi/cetak/${selected.id}`}
                className="inline-flex items-center gap-2 bg-red px-4 py-2 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.16em] text-ink transition hover:bg-red/90"
              >
                <Printer className="h-3.5 w-3.5" /> Preview &amp; Cetak A4 / PDF
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
