"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  Search,
  Send,
} from "lucide-react";
import {
  submitDraftApplicationAction,
  uploadRevisionDocumentsAction,
  type RecSubmitState,
} from "@/app/(site)/rekomendasi/actions";
import {
  REC_DOC_LABELS,
  REC_STATUS_BADGE,
  REC_STATUS_LABEL,
} from "@/lib/rekomendasi";
import { formatDate } from "@/lib/utils";

export type TrackedApplication = {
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
  adminNote: string | null;
  rejectionReason: string | null;
  submittedAt: string | null;
  createdAt: string;
  letterNumber: string | null;
  letterDate: string | null;
  publishMethod: string | null;
  finalPdfFileId: string | null;
  recommendationId: string | null;
  documents: {
    id: string;
    docType: string;
    fileName: string;
    size: number;
    isRevision: boolean;
    createdAt: string;
  }[];
  history: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    actorName: string;
    createdAt: string;
  }[];
  notifications: {
    id: string;
    status: string;
    title: string;
    message: string;
    note: string | null;
    createdAt: string;
  }[];
};

const initial: RecSubmitState = null;

export function RecommendationStatusTracker({
  initialReg,
  initialWa,
  application,
  searched,
}: {
  initialReg: string;
  initialWa: string;
  application: TrackedApplication | null;
  searched: boolean;
}) {
  const [revState, revAction, revPending] = useActionState(
    uploadRevisionDocumentsAction,
    initial
  );
  const [draftState, draftAction, draftPending] = useActionState(
    submitDraftApplicationAction,
    initial
  );
  const [revFileLabel, setRevFileLabel] = useState("");
  const [revClientErr, setRevClientErr] = useState("");

  return (
    <div className="space-y-8">
      {/* Form Pencarian Status */}
      <form
        method="GET"
        action="/rekomendasi/status"
        className="border border-white/10 bg-white/[0.02] p-5 sm:p-7"
      >
        <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.2em] text-[#f5e400]">
          Lacak Pengajuan Anda
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[20px] font-700 uppercase text-white">
          Cek Status Pengajuan Rekomendasi
        </h2>
        <p className="mt-1 text-[12.5px] text-white/50">
          Masukkan Nomor Registrasi Pengajuan dan Nomor WhatsApp yang digunakan saat mendaftar.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="reg" className="admin-label">
              Nomor Registrasi <span className="text-red">*</span>
            </label>
            <input
              id="reg"
              name="reg"
              required
              defaultValue={initialReg}
              placeholder="Contoh: REG-REK-2026-0001"
              className="admin-input"
            />
          </div>

          <div>
            <label htmlFor="wa" className="admin-label">
              Nomor WhatsApp <span className="text-red">*</span>
            </label>
            <input
              id="wa"
              name="wa"
              type="tel"
              required
              defaultValue={initialWa}
              placeholder="0812xxxxxxxx"
              className="admin-input"
            />
          </div>

          <button type="submit" className="btn !h-[42px] !px-5">
            <Search className="h-4 w-4" /> Cek Status
          </button>
        </div>
      </form>

      {searched && !application && (
        <div className="border border-rose-500/35 bg-rose-500/10 p-6 text-center">
          <AlertTriangle className="mx-auto h-7 w-7 text-rose-400" />
          <p className="mt-3 font-[family-name:var(--font-display)] text-[17px] font-700 uppercase text-white">
            Pengajuan Tidak Ditemukan
          </p>
          <p className="mt-1 text-[12.5px] text-white/60">
            Pastikan Nomor Registrasi dan Nomor WhatsApp sudah sesuai dengan data saat pengajuan.
          </p>
        </div>
      )}

      {application && (
        <div className="space-y-6">
          {(revState?.message || draftState?.message) && (
            <div
              className={`flex items-start gap-2.5 border px-4 py-3 text-[12.5px] ${
                (revState?.ok ?? draftState?.ok)
                  ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-200"
              }`}
            >
              {(revState?.ok ?? draftState?.ok) ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              )}
              <span>{revState?.message || draftState?.message}</span>
            </div>
          )}

          {/* Ringkasan Pengajuan */}
          <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-[#f5e400]">
                  {application.registrationNumber}
                </p>
                <h3 className="mt-1 font-[family-name:var(--font-display)] text-[22px] font-800 uppercase text-white">
                  {application.eventName}
                </h3>
                <p className="mt-1 text-[12.5px] text-white/55">
                  Penyelenggara: <span className="text-white/85">{application.organizerName}</span> · Diajukan:{" "}
                  <span className="text-white/85">
                    {formatDate(application.submittedAt || application.createdAt)}
                  </span>
                </p>
              </div>
              <span
                className={`inline-flex items-center border px-3 py-1.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.14em] ${
                  REC_STATUS_BADGE[application.status] ?? "border-white/20 text-white/70"
                }`}
              >
                {REC_STATUS_LABEL[application.status] ?? application.status}
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border border-white/8 bg-black/30 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">Pemohon</p>
                <p className="mt-1 text-[13px] font-600 text-white">{application.applicantName}</p>
                <p className="text-[11.5px] text-white/50">{application.organizationName}</p>
              </div>
              <div className="border border-white/8 bg-black/30 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">Tanggal Kegiatan</p>
                <p className="mt-1 text-[13px] font-600 text-white">
                  {formatDate(application.startDate)} – {formatDate(application.endDate)}
                </p>
                <p className="text-[11.5px] text-white/50">{application.eventType}</p>
              </div>
              <div className="border border-white/8 bg-black/30 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">Lokasi</p>
                <p className="mt-1 text-[13px] font-600 text-white">{application.eventLocation}</p>
              </div>
              <div className="border border-white/8 bg-black/30 p-3.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">Nomor Surat Resmi</p>
                <p className="mt-1 text-[13px] font-700 text-[#f5e400]">
                  {application.status === "final" && application.letterNumber
                    ? application.letterNumber
                    : "Belum Diterbitkan"}
                </p>
                {application.letterDate && application.status === "final" && (
                  <p className="text-[11.5px] text-white/50">
                    Terbit: {formatDate(application.letterDate)}
                  </p>
                )}
              </div>
            </div>

            {application.adminNote && (
              <div className="mt-5 border border-amber-400/30 bg-amber-400/10 p-4">
                <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-amber-300">
                  Catatan Admin
                </p>
                <p className="mt-1 text-[13px] text-white/85">{application.adminNote}</p>
              </div>
            )}

            {application.rejectionReason && application.status === "ditolak" && (
              <div className="mt-5 border border-rose-500/40 bg-rose-500/10 p-4">
                <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-rose-300">
                  Alasan Penolakan
                </p>
                <p className="mt-1 text-[13px] text-white/90">{application.rejectionReason}</p>
              </div>
            )}

            {application.status === "draft" && (
              <form action={draftAction} className="mt-5 border border-white/15 bg-black/30 p-4">
                <input type="hidden" name="registrationNumber" value={application.registrationNumber} />
                <input type="hidden" name="applicantWhatsapp" value={application.applicantWhatsapp} />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[12.5px] text-white/70">
                    Pengajuan ini masih berstatus <strong>Draft</strong>. Kirim sekarang agar diperiksa oleh Admin IMI Banten.
                  </p>
                  <button type="submit" disabled={draftPending} className="btn !px-5 !py-2">
                    <Send className="h-3.5 w-3.5" /> {draftPending ? "Mengirim..." : "Kirim Pengajuan"}
                  </button>
                </div>
              </form>
            )}

            {application.status === "final" && (
              <div className="mt-5 flex flex-wrap items-center gap-3 border border-[#f5e400]/35 bg-[#f5e400]/10 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-[#f5e400]">
                    Surat Rekomendasi Resmi Tersedia
                  </p>
                  <p className="mt-0.5 text-[13px] text-white">
                    Nomor Surat: <strong>{application.letterNumber}</strong>
                  </p>
                </div>
                {application.finalPdfFileId ? (
                  <>
                    <a
                      href={`/api/rekomendasi/surat/${application.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline !px-4 !py-2"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Lihat Surat
                    </a>
                    <a
                      href={`/api/rekomendasi/surat/${application.id}?download=1`}
                      className="btn !px-4 !py-2"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </a>
                  </>
                ) : application.recommendationId ? (
                  <Link
                    href={`/rekomendasi/cetak/${application.recommendationId}`}
                    target="_blank"
                    className="btn !px-4 !py-2"
                  >
                    <Download className="h-3.5 w-3.5" /> Lihat & Download PDF
                  </Link>
                ) : null}
              </div>
            )}
          </div>

          {/* Upload Dokumen Revisi */}
          {application.status === "perlu_revisi" && (
            <form
              action={revAction}
              className="border border-orange-400/40 bg-orange-400/[0.06] p-5 sm:p-7"
            >
              <input type="hidden" name="registrationNumber" value={application.registrationNumber} />
              <input type="hidden" name="applicantWhatsapp" value={application.applicantWhatsapp} />

              <p className="font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.2em] text-orange-300">
                Tindakan Diperlukan
              </p>
              <h3 className="mt-1 font-[family-name:var(--font-display)] text-[19px] font-700 uppercase text-white">
                Upload Dokumen Revisi
              </h3>
              <p className="mt-1 text-[12.5px] text-white/65">
                Unggah berkas perbaikan (PDF, JPG, JPEG, atau PNG, maks. 5 MB) sesuai catatan admin di atas.
              </p>

              {revClientErr && (
                <p className="mt-3 text-[12px] text-rose-300">{revClientErr}</p>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="revisionFile" className="admin-label">
                    File Dokumen Revisi <span className="text-red">*</span>
                  </label>
                  <label
                    htmlFor="revisionFile"
                    className="mt-1 flex cursor-pointer items-center gap-2.5 border border-dashed border-orange-400/40 bg-black/30 px-3 py-3 text-[12px] text-white/75 hover:border-orange-300"
                  >
                    <FileUp className="h-4 w-4 shrink-0 text-orange-300" />
                    <span className="truncate">{revFileLabel || "Pilih file revisi (PDF / JPG / PNG)"}</span>
                  </label>
                  <input
                    id="revisionFile"
                    name="revisionFile"
                    type="file"
                    required
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      setRevClientErr("");
                      if (!f) return setRevFileLabel("");
                      if (f.size > 5 * 1024 * 1024) {
                        setRevClientErr("Ukuran file maksimal 5 MB.");
                        e.target.value = "";
                        return;
                      }
                      setRevFileLabel(f.name);
                    }}
                  />
                </div>

                <div>
                  <label htmlFor="revisionNote" className="admin-label">
                    Catatan Perbaikan Pemohon
                  </label>
                  <input
                    id="revisionNote"
                    name="revisionNote"
                    placeholder="Keterangan singkat dokumen yang diperbaiki..."
                    className="admin-input"
                  />
                </div>
              </div>

              <div className="mt-5">
                <button type="submit" disabled={revPending} className="btn !px-6 !py-2.5">
                  <FileUp className="h-4 w-4" /> {revPending ? "Mengunggah..." : "Kirim Dokumen Revisi"}
                </button>
              </div>
            </form>
          )}

          {/* Notifikasi Pemohon & Dokumen */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-6">
              <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[17px] font-700 uppercase text-white">
                <Bell className="h-4 w-4 text-[#f5e400]" /> Notifikasi Pemohon
              </h3>
              <div className="mt-4 space-y-3">
                {application.notifications.length > 0 ? (
                  application.notifications.map((n) => (
                    <div key={n.id} className="border border-white/8 bg-black/30 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12.5px] font-700 text-white">{n.title}</p>
                        <span className="text-[10.5px] text-white/35">{formatDate(n.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-white/65">{n.message}</p>
                      {n.note && (
                        <p className="mt-1.5 text-[11.5px] text-amber-300">Catatan: {n.note}</p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-[12.5px] text-white/40">Belum ada notifikasi.</p>
                )}
              </div>
            </div>

            <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-6">
              <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[17px] font-700 uppercase text-white">
                <FileText className="h-4 w-4 text-[#f5e400]" /> Dokumen Terunggah
              </h3>
              <div className="mt-4 space-y-2.5">
                {application.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-3 border border-white/8 bg-black/30 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-600 text-white">
                        {REC_DOC_LABELS[doc.docType] ?? doc.docType}
                      </p>
                      <p className="truncate text-[11px] text-white/45">
                        {doc.fileName} · {(doc.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <a
                      href={`/api/rekomendasi/dokumen/${doc.id}?reg=${encodeURIComponent(
                        application.registrationNumber
                      )}&wa=${encodeURIComponent(application.applicantWhatsapp)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 border border-white/15 px-2.5 py-1 text-[10.5px] uppercase tracking-[0.12em] text-white/75 hover:border-[#f5e400] hover:text-[#f5e400]"
                    >
                      Lihat
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Riwayat Perubahan Status */}
          <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-6">
            <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[17px] font-700 uppercase text-white">
              <Clock className="h-4 w-4 text-[#f5e400]" /> Riwayat Perubahan Status
            </h3>
            <div className="mt-4 space-y-3">
              {application.history.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-start justify-between gap-2 border-l-2 border-[#f5e400]/50 bg-black/25 px-4 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-600 text-white">
                      {h.fromStatus ? `${REC_STATUS_LABEL[h.fromStatus] ?? h.fromStatus} → ` : ""}
                      <span className="text-[#f5e400]">
                        {REC_STATUS_LABEL[h.toStatus] ?? h.toStatus}
                      </span>
                    </p>
                    {h.note && <p className="mt-1 text-[12px] text-white/65">{h.note}</p>}
                    <p className="mt-1 text-[10.5px] text-white/35">Oleh: {h.actorName}</p>
                  </div>
                  <span className="text-[11px] text-white/40">{formatDate(h.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
