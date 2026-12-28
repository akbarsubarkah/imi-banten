"use client";

import { useMemo, useState } from "react";
import { Calendar, FileCheck2, MapPin, Search, X, Clock, Building2, ChevronLeft, ChevronRight } from "lucide-react";

export type PublicRecommendationItem = {
  id: string;
  letterNumber: string;
  issuedDate: string;
  issuedPlace: string;
  eventName: string;
  eventDaysDate: string;
  eventTime: string;
  eventLocation: string;
  organizerName: string;
  clubName: string;
  ocName: string;
  rcName: string;
  secName: string;
  scrutName: string;
  juryName: string;
  juryProvince: string;
};

const PER_PAGE = 10;

function fmtDate(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export function PublicRecommendationList({ items }: { items: PublicRecommendationItem[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<PublicRecommendationItem | null>(null);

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

  return (
    <div>
      {/* Search & Summary Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-white/10 bg-white/[0.02] p-4 sm:p-5">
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
          Menampilkan <span className="font-bold text-white">{filtered.length}</span> surat rekomendasi resmi
        </p>
      </div>

      {paged.length === 0 ? (
        <div className="border border-white/10 bg-white/[0.02] px-6 py-14 text-center">
          <FileCheck2 className="mx-auto h-9 w-9 text-white/25" />
          <p className="mt-3 font-[family-name:var(--font-display)] text-lg font-700 uppercase text-white">
            Belum ada data rekomendasi
          </p>
          <p className="mt-1 text-sm text-white/50">
            {query ? "Tidak ada surat rekomendasi yang cocok dengan pencarian Anda." : "Surat rekomendasi resmi yang telah diterbitkan akan tampil di sini."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-white/10 bg-white/[0.02]">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.03] font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/55">
                <th className="px-4 py-3.5 w-12">No.</th>
                <th className="px-4 py-3.5">Nomor Surat</th>
                <th className="px-4 py-3.5">Nama Kegiatan</th>
                <th className="px-4 py-3.5">Penyelenggara / Klub</th>
                <th className="px-4 py-3.5">Tanggal Kegiatan</th>
                <th className="px-4 py-3.5">Ditetapkan</th>
                <th className="px-4 py-3.5 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {paged.map((item, idx) => (
                <tr key={item.id} className="transition hover:bg-white/[0.03]">
                  <td className="px-4 py-3.5 text-white/45">{(safePage - 1) * PER_PAGE + idx + 1}</td>
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-red">{item.letterNumber}</td>
                  <td className="px-4 py-3.5 font-semibold text-white">{item.eventName}</td>
                  <td className="px-4 py-3.5 text-white/75">{item.organizerName || item.clubName}</td>
                  <td className="px-4 py-3.5 text-white/70">{item.eventDaysDate}</td>
                  <td className="px-4 py-3.5 text-white/60">{fmtDate(item.issuedDate)}</td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="border border-white/15 px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-white/85 transition hover:border-red hover:bg-red hover:text-ink"
                    >
                      Lihat
                    </button>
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
              </div>
              <div className="border border-white/10 bg-white/[0.02] p-3.5">
                <p className="flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/45">
                  <Calendar className="h-3.5 w-3.5 text-red" /> Hari / Tanggal Kegiatan
                </p>
                <p className="mt-1 font-semibold text-white">{selected.eventDaysDate}</p>
                <p className="text-xs text-white/60">Ditetapkan: {selected.issuedPlace}, {fmtDate(selected.issuedDate)}</p>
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
          </div>
        </div>
      )}
    </div>
  );
}
