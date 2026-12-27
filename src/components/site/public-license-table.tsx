"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, Search } from "lucide-react";

export type PublicLicenseRow = {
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

export function PublicLicenseTable({ items }: { items: PublicLicenseRow[] }) {
  const [query, setQuery] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = q
      ? items.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.licenseNumber.toLowerCase().includes(q)
        )
      : [...items];

    rows.sort((a, b) =>
      sortDir === "asc"
        ? a.validUntil.localeCompare(b.validUntil)
        : b.validUntil.localeCompare(a.validUntil)
    );
    return rows;
  }, [items, query, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  return (
    <div className="space-y-5">
      {/* Pencarian & Pengurutan */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama atau nomor lisensi..."
            className="field pl-10"
          />
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="font-[family-name:var(--font-cond)] text-[11px] uppercase tracking-[0.16em] text-white/45">
            {filtered.length} lisensi
          </span>
          <button
            type="button"
            onClick={() => {
              setSortDir((d) => (d === "asc" ? "desc" : "asc"));
              setPage(1);
            }}
            className="btn btn-outline !px-4 !py-2.5 text-[11px]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            Tanggal Berlaku ({sortDir === "asc" ? "Terdekat" : "Terlama"})
          </button>
        </div>
      </div>

      {/* Tabel Lisensi Publik */}
      <div className="overflow-x-auto border border-white/10 bg-[#08090b]">
        <table className="w-full min-w-[560px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.03] font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/50">
              <th className="w-16 px-4 py-3.5">No.</th>
              <th className="px-4 py-3.5">Nama</th>
              <th className="px-4 py-3.5">No. Lisensi</th>
              <th className="px-4 py-3.5">Tanggal Berlaku</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8 text-[13.5px] text-white/80">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-[13px] text-white/45">
                  Tidak ada data lisensi yang cocok dengan pencarian.
                </td>
              </tr>
            ) : (
              paged.map((item, idx) => {
                const rowNo = (currentPage - 1) * PAGE_SIZE + idx + 1;
                return (
                  <tr key={item.id} className="transition hover:bg-white/[0.025]">
                    <td className="px-4 py-3.5 font-mono text-[12px] text-white/45">{rowNo}</td>
                    <td className="px-4 py-3.5 font-medium text-white">{item.name}</td>
                    <td className="px-4 py-3.5 font-mono text-[12.5px] text-white/85">{item.licenseNumber}</td>
                    <td className="px-4 py-3.5 text-white/75">{formatDateId(item.validUntil)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-[12px] text-white/55">
          <span>
            Halaman {currentPage} dari {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn btn-outline !px-3.5 !py-2 text-[11px] disabled:opacity-35"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn btn-outline !px-3.5 !py-2 text-[11px] disabled:opacity-35"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
