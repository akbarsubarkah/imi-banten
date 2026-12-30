"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Calendar,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  Plus,
  Search,
  SearchCheck,
  UserCheck,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

export type PublicFinalLetter = {
  id: string;
  letterNumber: string;
  eventName: string;
  organizerName: string;
  eventDateText: string;
  eventLocation: string;
  issuedDate: string;
  viewHref: string;
  downloadHref: string;
};

export function PublicRecommendationList({
  items,
}: {
  items: PublicFinalLetter[];
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [
        item.letterNumber,
        item.eventName,
        item.organizerName,
        item.eventDateText,
        item.eventLocation,
        formatDate(item.issuedDate),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [items, query]);

  return (
    <div className="space-y-6">
      {/* Header Aksi Publik */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="bg-[#f5e400] px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.16em] text-ink">
            Daftar Rekomendasi Resmi ({items.length})
          </span>
          <Link
            href="/rekomendasi/ajukan"
            className="inline-flex items-center gap-2 border border-white/20 bg-white/[0.03] px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.16em] text-white transition hover:border-[#f5e400] hover:text-[#f5e400]"
          >
            <Plus className="h-3.5 w-3.5" /> Ajukan Rekomendasi
          </Link>
          <Link
            href="/rekomendasi/status"
            className="inline-flex items-center gap-2 border border-white/15 px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.16em] text-white/75 transition hover:border-white/35 hover:text-white"
          >
            <SearchCheck className="h-3.5 w-3.5" /> Cek Status Pengajuan
          </Link>
        </div>
        <p className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-white/40">
          Hanya surat berstatus Final yang ditampilkan
        </p>
      </div>

      {/* Pencarian */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-white/[0.02] p-4">
        <div className="relative min-w-[240px] flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor surat, nama kegiatan, penyelenggara, atau tanggal..."
            className="admin-input !pl-10"
          />
        </div>
        <p className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-white/50">
          Menampilkan <strong className="text-white">{filtered.length}</strong> surat rekomendasi
        </p>
      </div>

      {/* Daftar Surat Final / Empty State */}
      {filtered.length === 0 ? (
        <div className="border border-white/10 bg-white/[0.02] px-6 py-16 text-center">
          <FileText className="mx-auto h-9 w-9 text-white/20" />
          <p className="mt-4 font-[family-name:var(--font-display)] text-[20px] font-800 uppercase tracking-[0.04em] text-white">
            BELUM ADA DATA REKOMENDASI
          </p>
          <p className="mt-2 text-[13px] text-white/45">
            {query.trim()
              ? "Tidak ditemukan surat rekomendasi yang sesuai dengan kata kunci pencarian Anda."
              : "Surat rekomendasi resmi yang telah difinalisasi oleh admin IMI Banten akan tampil di sini."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/rekomendasi/ajukan" className="btn">
              <Plus className="h-4 w-4" /> Ajukan Rekomendasi
            </Link>
            <Link href="/rekomendasi/status" className="btn btn-outline">
              <SearchCheck className="h-4 w-4" /> Cek Status Pengajuan
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between border border-white/10 bg-white/[0.02] p-5 transition hover:border-white/25"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="border border-[#f5e400]/50 bg-[#f5e400]/10 px-2.5 py-1 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.14em] text-[#f5e400]">
                    {item.letterNumber}
                  </span>
                  <span className="text-[11px] text-white/45">
                    Terbit: {formatDate(item.issuedDate)}
                  </span>
                </div>

                <h3 className="mt-3 font-[family-name:var(--font-display)] text-[19px] font-700 leading-snug text-white">
                  {item.eventName}
                </h3>

                <div className="mt-3 space-y-1.5 text-[12.5px] text-white/60">
                  <p className="flex items-center gap-2">
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#f5e400]/80" />
                    <span>{item.organizerName}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#f5e400]/80" />
                    <span>{item.eventDateText}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f5e400]/80" />
                    <span>{item.eventLocation}</span>
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-4">
                <a
                  href={item.viewHref}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline !px-4 !py-2 text-[11px]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Lihat Surat
                </a>
                <a
                  href={item.downloadHref}
                  target="_blank"
                  rel="noreferrer"
                  className="btn !px-4 !py-2 text-[11px]"
                >
                  <Download className="h-3.5 w-3.5" /> Download PDF
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
