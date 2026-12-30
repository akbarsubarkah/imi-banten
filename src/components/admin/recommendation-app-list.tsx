"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  Search,
} from "lucide-react";
import { REC_STATUS_BADGE, REC_STATUS_LABEL } from "@/lib/rekomendasi";
import { formatDate } from "@/lib/utils";
import {
  RecommendationManager,
  type RecommendationRow,
} from "@/components/admin/recommendation-manager";

export type AdminRecAppRow = {
  id: string;
  registrationNumber: string;
  applicantName: string;
  applicantWhatsapp: string;
  organizationName: string;
  eventName: string;
  eventType: string;
  organizerName: string;
  startDate: string;
  endDate: string;
  eventLocation: string;
  status: string;
  letterNumber: string | null;
  finalPdfFileId: string | null;
  recommendationId: string | null;
  submittedAt: string | null;
  createdAt: string;
  docCount: number;
};

export type AdminRecStats = {
  total: number;
  baru: number;
  sedangDiperiksa: number;
  menungguPersetujuan: number;
  perluRevisi: number;
  disetujui: number;
  ditolak: number;
  final: number;
};

export function RecommendationAppList({
  applications,
  stats,
  templateItems,
  suggestedLetterNumber,
  canEditFinal,
  canManageTemplates,
}: {
  applications: AdminRecAppRow[];
  stats: AdminRecStats;
  templateItems: RecommendationRow[];
  suggestedLetterNumber: string;
  canEditFinal: boolean;
  canManageTemplates: boolean;
}) {
  const [tab, setTab] = useState<"pengajuan" | "template">("pengajuan");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (!q) return true;
      return [
        a.registrationNumber,
        a.applicantName,
        a.organizationName,
        a.eventName,
        a.organizerName,
        a.letterNumber ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [applications, statusFilter, search]);

  const statCards: Array<{ key: string; label: string; value: number; filter?: string; accent?: string }> = [
    { key: "total", label: "Total Pengajuan", value: stats.total, filter: "all" },
    { key: "baru", label: "Pengajuan Baru", value: stats.baru, filter: "menunggu_pemeriksaan", accent: "text-amber-300" },
    { key: "periksa", label: "Sedang Diperiksa", value: stats.sedangDiperiksa, filter: "sedang_diperiksa", accent: "text-sky-300" },
    { key: "persetujuan", label: "Menunggu Persetujuan", value: stats.menungguPersetujuan, filter: "menunggu_persetujuan", accent: "text-purple-300" },
    { key: "revisi", label: "Perlu Revisi", value: stats.perluRevisi, filter: "perlu_revisi", accent: "text-orange-300" },
    { key: "disetujui", label: "Disetujui", value: stats.disetujui, filter: "disetujui", accent: "text-emerald-300" },
    { key: "ditolak", label: "Ditolak", value: stats.ditolak, filter: "ditolak", accent: "text-rose-300" },
    { key: "final", label: "Surat Final", value: stats.final, filter: "final", accent: "text-[#f5e400]" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">
            Persuratan &amp; Perizinan
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
            Manajemen Rekomendasi
          </h1>
          <p className="mt-2 text-[12.5px] text-white/45">
            Pemeriksaan pengajuan online, persetujuan pengurus, serta finalisasi nomor surat resmi secara manual.
          </p>
        </div>

        {canManageTemplates && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("pengajuan")}
              className={`border px-4 py-2 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.14em] transition ${
                tab === "pengajuan"
                  ? "border-[#f5e400] bg-[#f5e400] text-ink"
                  : "border-white/15 text-white/60 hover:text-white"
              }`}
            >
              Pengajuan Masuk ({applications.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("template")}
              className={`border px-4 py-2 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.14em] transition ${
                tab === "template"
                  ? "border-[#f5e400] bg-[#f5e400] text-ink"
                  : "border-white/15 text-white/60 hover:text-white"
              }`}
            >
              Arsip Surat Template ({templateItems.length})
            </button>
          </div>
        )}
      </div>

      {tab === "template" && canManageTemplates ? (
        <RecommendationManager
          initialItems={templateItems}
          suggestedLetterNumber={suggestedLetterNumber}
          canEditFinal={canEditFinal}
        />
      ) : (
        <>
          {/* 8 Statistik */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {statCards.map((c) => {
              const active = statusFilter === c.filter;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setStatusFilter(c.filter ?? "all")}
                  className={`admin-card p-3.5 text-left transition ${
                    active ? "!border-[#f5e400]/70 bg-[#f5e400]/[0.06]" : "hover:border-white/25"
                  }`}
                >
                  <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] text-white/45">
                    {c.label}
                  </p>
                  <p
                    className={`mt-2 font-[family-name:var(--font-display)] text-[24px] font-800 leading-none ${
                      c.accent ?? "text-white"
                    }`}
                  >
                    {c.value}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Filter & Search */}
          <div className="admin-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="relative min-w-[220px] flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no. registrasi, pemohon, kegiatan, penyelenggara, no. surat..."
                className="admin-input !pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="admin-input !w-auto"
              >
                <option value="all">Semua Status</option>
                <option value="menunggu_pemeriksaan">Menunggu Pemeriksaan</option>
                <option value="sedang_diperiksa">Sedang Diperiksa</option>
                <option value="perlu_revisi">Perlu Revisi</option>
                <option value="menunggu_persetujuan">Menunggu Persetujuan Pengurus</option>
                <option value="disetujui">Disetujui</option>
                <option value="ditolak">Ditolak</option>
                <option value="final">Final</option>
                <option value="draft">Draft Pemohon</option>
              </select>
            </div>
          </div>

          {/* Tabel Desktop + Kartu Mobile */}
          {filtered.length === 0 ? (
            <div className="admin-card px-6 py-14 text-center">
              <FileText className="mx-auto h-8 w-8 text-white/20" />
              <p className="mt-3 font-[family-name:var(--font-display)] text-[17px] font-700 uppercase text-white">
                Belum Ada Pengajuan Rekomendasi
              </p>
              <p className="mt-1 text-[12px] text-white/40">
                Pengajuan yang dikirim melalui halaman publik akan muncul di sini.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="admin-card hidden overflow-hidden md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/8 bg-white/[0.02]">
                        <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/45">
                          No. Registrasi
                        </th>
                        <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/45">
                          Nama Pemohon
                        </th>
                        <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/45">
                          Nama Kegiatan
                        </th>
                        <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/45">
                          Penyelenggara
                        </th>
                        <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/45">
                          Tgl Pengajuan
                        </th>
                        <th className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/45">
                          Status
                        </th>
                        <th className="px-4 py-3 text-right font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/45">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((row) => (
                        <tr key={row.id} className="border-b border-white/6 last:border-0 hover:bg-white/[0.02]">
                          <td className="px-4 py-3 align-top">
                            <p className="font-[family-name:var(--font-cond)] text-[12px] font-700 text-[#f5e400]">
                              {row.registrationNumber}
                            </p>
                            {row.letterNumber && (
                              <p className="mt-0.5 text-[10.5px] text-emerald-300">
                                Surat: {row.letterNumber}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 align-top">
                            <p className="text-[12.5px] font-600 text-white">{row.applicantName}</p>
                            <p className="text-[11px] text-white/45">{row.organizationName}</p>
                          </td>
                          <td className="px-4 py-3 align-top">
                            <p className="max-w-[260px] text-[12.5px] font-600 text-white/90">
                              {row.eventName}
                            </p>
                            <p className="text-[11px] text-white/40">
                              {formatDate(row.startDate)} · {row.docCount} berkas
                            </p>
                          </td>
                          <td className="px-4 py-3 align-top text-[12px] text-white/70">
                            {row.organizerName}
                          </td>
                          <td className="px-4 py-3 align-top text-[11.5px] text-white/55">
                            {formatDate(row.submittedAt || row.createdAt)}
                          </td>
                          <td className="px-4 py-3 align-top">
                            <span
                              className={`inline-flex border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9.5px] font-700 uppercase tracking-[0.12em] ${
                                REC_STATUS_BADGE[row.status] ?? "border-white/20 text-white/60"
                              }`}
                            >
                              {REC_STATUS_LABEL[row.status] ?? row.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right align-top">
                            <div className="inline-flex items-center gap-2">
                              <Link
                                href={`/admin/rekomendasi/${row.id}`}
                                className="inline-flex items-center gap-1 border border-white/15 px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.14em] text-white/85 hover:border-[#f5e400] hover:text-[#f5e400]"
                              >
                                <Eye className="h-3.5 w-3.5" /> Detail
                              </Link>
                              {row.status === "final" && (row.finalPdfFileId || row.recommendationId) && (
                                <a
                                  href={
                                    row.finalPdfFileId
                                      ? `/api/rekomendasi/surat/${row.id}`
                                      : `/admin/rekomendasi/cetak/${row.recommendationId}`
                                  }
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 border border-[#f5e400]/40 bg-[#f5e400]/10 px-2.5 py-1.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.14em] text-[#f5e400]"
                                >
                                  <ExternalLink className="h-3 w-3" /> Surat
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Cards */}
              <div className="space-y-3 md:hidden">
                {filtered.map((row) => (
                  <div key={row.id} className="admin-card space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 text-[#f5e400]">
                          {row.registrationNumber}
                        </p>
                        <p className="mt-0.5 text-[14px] font-700 text-white">{row.eventName}</p>
                      </div>
                      <span
                        className={`shrink-0 border px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9px] font-700 uppercase tracking-[0.12em] ${
                          REC_STATUS_BADGE[row.status] ?? "border-white/20 text-white/60"
                        }`}
                      >
                        {REC_STATUS_LABEL[row.status] ?? row.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11.5px] text-white/60">
                      <div>
                        <span className="text-white/35">Pemohon:</span> {row.applicantName}
                      </div>
                      <div>
                        <span className="text-white/35">Penyelenggara:</span> {row.organizerName}
                      </div>
                      <div>
                        <span className="text-white/35">Diajukan:</span>{" "}
                        {formatDate(row.submittedAt || row.createdAt)}
                      </div>
                      <div>
                        <span className="text-white/35">Berkas:</span> {row.docCount} file
                      </div>
                    </div>

                    {row.letterNumber && (
                      <p className="flex items-center gap-1.5 text-[11.5px] font-600 text-emerald-300">
                        <FileCheck2 className="h-3.5 w-3.5" /> No. Surat: {row.letterNumber}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 border-t border-white/8 pt-3">
                      <Link
                        href={`/admin/rekomendasi/${row.id}`}
                        className="btn !px-4 !py-2 text-[10.5px]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Periksa / Proses
                      </Link>
                      {row.status === "final" && (row.finalPdfFileId || row.recommendationId) && (
                        <a
                          href={
                            row.finalPdfFileId
                              ? `/api/rekomendasi/surat/${row.id}`
                              : `/admin/rekomendasi/cetak/${row.recommendationId}`
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline !px-4 !py-2 text-[10.5px]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Lihat Surat
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
