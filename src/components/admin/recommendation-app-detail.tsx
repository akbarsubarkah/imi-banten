"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  FileUp,
  MessageCircle,
  Send,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  correctFinalLetterNumberAction,
  finalizeApplicationAction,
  updateApplicationStatusAction,
  type AdminRecAppState,
} from "@/app/admin/actions-rekomendasi-app";
import {
  REC_DOC_LABELS,
  REC_STATUS_BADGE,
  REC_STATUS_LABEL,
} from "@/lib/rekomendasi";
import { formatDate, toDateInput } from "@/lib/utils";

export type AdminRecAppDetailData = {
  id: string;
  registrationNumber: string;
  applicantName: string;
  applicantWhatsapp: string;
  applicantEmail: string;
  organizationName: string;
  applicantPosition: string;
  eventName: string;
  eventType: string;
  eventTheme: string | null;
  organizerName: string;
  startDate: string;
  endDate: string;
  eventLocation: string;
  eventAddress: string;
  eventDescription: string;
  status: string;
  adminNote: string | null;
  rejectionReason: string | null;
  submittedAt: string | null;
  createdAt: string;
  letterNumber: string | null;
  letterDate: string | null;
  letterSubject: string | null;
  publishMethod: string | null;
  finalPdfFileId: string | null;
  recommendationId: string | null;
  finalizedByName: string | null;
  finalizedAt: string | null;
  documents: {
    id: string;
    docType: string;
    fileName: string;
    mimeType: string;
    size: number;
    isRevision: boolean;
    uploadedBy: string | null;
    createdAt: string;
  }[];
  history: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    actorName: string;
    actorRole: string | null;
    createdAt: string;
  }[];
};

const initial: AdminRecAppState = null;

export function RecommendationAppDetail({
  app,
  canExamine,
  canApprove,
  canFinalize,
  canCorrectFinal,
}: {
  app: AdminRecAppDetailData;
  canExamine: boolean;
  canApprove: boolean;
  canFinalize: boolean;
  canCorrectFinal: boolean;
}) {
  const [statusState, statusAction, statusPending] = useActionState(
    updateApplicationStatusAction,
    initial
  );
  const [finalState, finalAction, finalPending] = useActionState(
    finalizeApplicationAction,
    initial
  );
  const [corrState, corrAction, corrPending] = useActionState(
    correctFinalLetterNumberAction,
    initial
  );

  const [publishMethod, setPublishMethod] = useState<"upload_pdf" | "template">("upload_pdf");
  const [pdfLabel, setPdfLabel] = useState("");
  const [noteInput, setNoteInput] = useState("");

  const feedback = statusState || finalState || corrState;
  const defaultEventDates =
    formatDate(app.startDate) === formatDate(app.endDate)
      ? formatDate(app.startDate)
      : `${formatDate(app.startDate)} – ${formatDate(app.endDate)}`;

  const waLink = `https://wa.me/${app.applicantWhatsapp}?text=${encodeURIComponent(
    `Halo ${app.applicantName}, terkait pengajuan rekomendasi kegiatan "${app.eventName}" (${app.registrationNumber}), status saat ini: ${
      REC_STATUS_LABEL[app.status] ?? app.status
    }.${app.letterNumber ? ` Nomor Surat Resmi: ${app.letterNumber}.` : ""}`
  )}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/rekomendasi"
          className="inline-flex items-center gap-2 border border-white/15 px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] text-white/65 hover:border-white/35 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={waLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.14em] text-emerald-300 hover:bg-emerald-500/20"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Hubungi Pemohon (WA)
          </a>
          <span
            className={`inline-flex border px-3 py-2 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.14em] ${
              REC_STATUS_BADGE[app.status] ?? "border-white/20 text-white/70"
            }`}
          >
            {REC_STATUS_LABEL[app.status] ?? app.status}
          </span>
        </div>
      </div>

      {feedback?.message && (
        <div
          className={`flex items-start gap-2.5 border px-4 py-3 text-[12.5px] ${
            feedback.ok
              ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Header Identitas Pengajuan */}
      <div className="admin-card p-5 lg:p-6">
        <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.2em] text-[#f5e400]">
          No. Registrasi: {app.registrationNumber}
        </p>
        <h1 className="mt-1.5 font-[family-name:var(--font-display)] text-[24px] font-800 uppercase text-white">
          {app.eventName}
        </h1>
        <p className="mt-1 text-[12.5px] text-white/50">
          {app.eventType} {app.eventTheme ? `· Tema: ${app.eventTheme}` : ""} · Diajukan:{" "}
          {formatDate(app.submittedAt || app.createdAt)}
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Data Pemohon */}
          <div className="border border-white/10 bg-black/25 p-4">
            <h2 className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-[#f5e400]">
              Data Pemohon
            </h2>
            <dl className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">Nama Pemohon</dt>
                <dd className="text-right font-600 text-white">{app.applicantName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">WhatsApp</dt>
                <dd className="text-right text-white">{app.applicantWhatsapp}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">Email</dt>
                <dd className="text-right text-white">{app.applicantEmail}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">Organisasi / Klub</dt>
                <dd className="text-right text-white">{app.organizationName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">Jabatan</dt>
                <dd className="text-right text-white">{app.applicantPosition}</dd>
              </div>
            </dl>
          </div>

          {/* Data Kegiatan */}
          <div className="border border-white/10 bg-black/25 p-4">
            <h2 className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-[#f5e400]">
              Data Kegiatan
            </h2>
            <dl className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">Penyelenggara</dt>
                <dd className="text-right font-600 text-white">{app.organizerName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">Tanggal Kegiatan</dt>
                <dd className="text-right text-white">{defaultEventDates}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">Lokasi</dt>
                <dd className="text-right text-white">{app.eventLocation}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-white/45">Alamat Lengkap</dt>
                <dd className="max-w-[260px] text-right text-white/85">{app.eventAddress}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-4 border border-white/10 bg-black/25 p-4">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/40">
            Deskripsi Kegiatan
          </p>
          <p className="mt-1.5 whitespace-pre-line text-[12.5px] leading-relaxed text-white/80">
            {app.eventDescription}
          </p>
        </div>
      </div>

      {/* Dokumen Persyaratan & Revisi */}
      <div className="admin-card p-5 lg:p-6">
        <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[18px] font-700 uppercase text-white">
          <FileText className="h-4 w-4 text-[#f5e400]" /> Dokumen Persyaratan ({app.documents.length})
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {app.documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between gap-3 border border-white/10 bg-black/30 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[12.5px] font-600 text-white">
                    {REC_DOC_LABELS[doc.docType] ?? doc.docType}
                  </p>
                  {doc.isRevision && (
                    <span className="border border-orange-400/40 bg-orange-400/15 px-1.5 py-0.5 text-[9px] uppercase text-orange-300">
                      Revisi
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[11px] text-white/45">
                  {doc.fileName} · {(doc.size / 1024).toFixed(0)} KB · {formatDate(doc.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={`/api/rekomendasi/dokumen/${doc.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-white/15 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.12em] text-white/80 hover:border-[#f5e400] hover:text-[#f5e400]"
                >
                  Lihat
                </a>
                <a
                  href={`/api/rekomendasi/dokumen/${doc.id}?download=1`}
                  className="border border-white/15 px-2 py-1.5 text-white/65 hover:text-white"
                  title="Unduh"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Panel Pemeriksaan & Persetujuan */}
      {app.status !== "final" && app.status !== "disetujui" && (
        <div className="admin-card p-5 lg:p-6">
          <h2 className="font-[family-name:var(--font-display)] text-[18px] font-700 uppercase text-white">
            Pemeriksaan &amp; Persetujuan
          </h2>
          <p className="mt-1 text-[12px] text-white/45">
            Tambahkan catatan pemeriksaan, minta revisi dokumen pemohon, atau teruskan untuk persetujuan pengurus.
          </p>

          <form action={statusAction} className="mt-4 space-y-4">
            <input type="hidden" name="id" value={app.id} />
            <div>
              <label htmlFor="admin-note" className="admin-label">
                Catatan Admin / Alasan Revisi / Alasan Penolakan
              </label>
              <textarea
                id="admin-note"
                name="note"
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Wajib diisi jika meminta revisi atau menolak pengajuan..."
                className="admin-input resize-y"
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              {canExamine && (app.status === "menunggu_pemeriksaan" || app.status === "draft") && (
                <button
                  type="submit"
                  name="targetStatus"
                  value="sedang_diperiksa"
                  disabled={statusPending}
                  className="border border-sky-400/40 bg-sky-400/10 px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.14em] text-sky-300 hover:bg-sky-400/20"
                >
                  Tandai Sedang Diperiksa
                </button>
              )}

              {canExamine &&
                ["menunggu_pemeriksaan", "sedang_diperiksa", "perlu_revisi"].includes(app.status) && (
                  <>
                    <button
                      type="submit"
                      name="targetStatus"
                      value="perlu_revisi"
                      disabled={statusPending}
                      className="border border-orange-400/40 bg-orange-400/10 px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.14em] text-orange-300 hover:bg-orange-400/20"
                    >
                      Minta Revisi Pemohon
                    </button>
                    <button
                      type="submit"
                      name="targetStatus"
                      value="menunggu_persetujuan"
                      disabled={statusPending}
                      className="border border-purple-400/40 bg-purple-400/15 px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.14em] text-purple-200 hover:bg-purple-400/25"
                    >
                      <Send className="mr-1.5 inline h-3.5 w-3.5" /> Teruskan ke Pengurus
                    </button>
                  </>
                )}

              {canApprove &&
                ["menunggu_persetujuan", "sedang_diperiksa", "menunggu_pemeriksaan"].includes(
                  app.status
                ) && (
                  <>
                    <button
                      type="submit"
                      name="targetStatus"
                      value="disetujui"
                      disabled={statusPending}
                      className="border border-emerald-400/50 bg-emerald-500/20 px-5 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.14em] text-emerald-200 hover:bg-emerald-500/30"
                    >
                      <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" /> Setujui Pengajuan
                    </button>
                    <button
                      type="submit"
                      name="targetStatus"
                      value="ditolak"
                      disabled={statusPending}
                      className="border border-rose-500/45 bg-rose-500/15 px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.14em] text-rose-200 hover:bg-rose-500/25"
                    >
                      <XCircle className="mr-1.5 inline h-3.5 w-3.5" /> Tolak Pengajuan
                    </button>
                  </>
                )}
            </div>
          </form>
        </div>
      )}

      {/* Form Finalisasi Surat (Nomor Surat Manual) */}
      {app.status === "disetujui" && canFinalize && (
        <form action={finalAction} className="admin-card !border-[#f5e400]/45 p-5 lg:p-6">
          <input type="hidden" name="id" value={app.id} />

          <div className="border-b border-white/10 pb-4">
            <p className="font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.2em] text-[#f5e400]">
              Tahap Akhir Penerbitan
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-[21px] font-800 uppercase text-white">
              Finalisasi Surat Rekomendasi Resmi
            </h2>
            <p className="mt-1 text-[12px] text-amber-300/90">
              Nomor surat rekomendasi resmi wajib diisi secara manual oleh Admin IMI Banten (tidak dibuat otomatis dan tidak menggunakan nomor registrasi).
            </p>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="letterNumber" className="admin-label">
                Nomor Surat Resmi (Input Manual) <span className="text-red">*</span>
              </label>
              <input
                id="letterNumber"
                name="letterNumber"
                required
                defaultValue=""
                placeholder="Contoh: 044/IMI-BTN/REK/XII/2026"
                className="admin-input !border-[#f5e400]/40"
              />
            </div>

            <div>
              <label htmlFor="letterDate" className="admin-label">
                Tanggal Penerbitan Surat <span className="text-red">*</span>
              </label>
              <input
                id="letterDate"
                name="letterDate"
                type="date"
                required
                defaultValue={toDateInput(new Date())}
                className="admin-input"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="letterSubject" className="admin-label">
                Perihal Surat <span className="text-red">*</span>
              </label>
              <input
                id="letterSubject"
                name="letterSubject"
                required
                defaultValue="Permohonan Rekomendasi Penyelenggaraan Kegiatan"
                className="admin-input"
              />
            </div>

            <div>
              <label htmlFor="organizerName" className="admin-label">
                Nama Penyelenggara <span className="text-red">*</span>
              </label>
              <input
                id="organizerName"
                name="organizerName"
                required
                defaultValue={app.organizerName}
                className="admin-input"
              />
            </div>

            <div>
              <label htmlFor="eventName" className="admin-label">
                Nama Kegiatan <span className="text-red">*</span>
              </label>
              <input
                id="eventName"
                name="eventName"
                required
                defaultValue={app.eventName}
                className="admin-input"
              />
            </div>

            <div>
              <label htmlFor="eventDaysDate" className="admin-label">
                Tanggal Kegiatan <span className="text-red">*</span>
              </label>
              <input
                id="eventDaysDate"
                name="eventDaysDate"
                required
                defaultValue={defaultEventDates}
                className="admin-input"
              />
            </div>

            <div>
              <label htmlFor="eventLocation" className="admin-label">
                Lokasi Kegiatan <span className="text-red">*</span>
              </label>
              <input
                id="eventLocation"
                name="eventLocation"
                required
                defaultValue={app.eventLocation}
                className="admin-input"
              />
            </div>

            <div className="sm:col-span-2">
              <p className="admin-label">Metode Penerbitan Surat Final</p>
              <input type="hidden" name="publishMethod" value={publishMethod} />
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPublishMethod("upload_pdf")}
                  className={`border p-3.5 text-left transition ${
                    publishMethod === "upload_pdf"
                      ? "border-[#f5e400] bg-[#f5e400]/10"
                      : "border-white/15 bg-black/25 hover:border-white/30"
                  }`}
                >
                  <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.14em] text-white">
                    A. Upload Surat Resmi (PDF)
                  </p>
                  <p className="mt-1 text-[11.5px] text-white/55">
                    Unggah file PDF surat rekomendasi yang sudah ditandatangani &amp; distempel resmi.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPublishMethod("template")}
                  className={`border p-3.5 text-left transition ${
                    publishMethod === "template"
                      ? "border-[#f5e400] bg-[#f5e400]/10"
                      : "border-white/15 bg-black/25 hover:border-white/30"
                  }`}
                >
                  <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.14em] text-white">
                    B. Template Resmi IMI Banten (A4)
                  </p>
                  <p className="mt-1 text-[11.5px] text-white/55">
                    Terbitkan otomatis menggunakan kop surat resmi IMI Banten format A4 siap cetak PDF.
                  </p>
                </button>
              </div>
            </div>

            {publishMethod === "upload_pdf" && (
              <div className="sm:col-span-2">
                <label htmlFor="finalPdf" className="admin-label">
                  Upload Surat Rekomendasi Final (PDF) <span className="text-red">*</span>
                </label>
                <label
                  htmlFor="finalPdf"
                  className="mt-1 flex cursor-pointer items-center gap-2.5 border border-dashed border-[#f5e400]/45 bg-black/30 px-4 py-3 text-[12.5px] text-white/80 hover:border-[#f5e400]"
                >
                  <FileUp className="h-4 w-4 shrink-0 text-[#f5e400]" />
                  <span className="truncate">{pdfLabel || "Pilih file surat final (.pdf, maks. 5 MB)"}</span>
                </label>
                <input
                  id="finalPdf"
                  name="finalPdf"
                  type="file"
                  accept=".pdf,application/pdf"
                  className="sr-only"
                  onChange={(e) => setPdfLabel(e.target.files?.[0]?.name ?? "")}
                />
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-end border-t border-white/10 pt-4">
            <button type="submit" disabled={finalPending} className="btn !px-6 !py-3">
              <FileCheck2 className="h-4 w-4" />{" "}
              {finalPending ? "Memfinalisasi..." : "FINALISASI SURAT"}
            </button>
          </div>
        </form>
      )}

      {/* Info Surat Final & Koreksi Khusus */}
      {app.status === "final" && (
        <div className="admin-card !border-[#f5e400]/45 p-5 lg:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.2em] text-[#f5e400]">
                Surat Rekomendasi Resmi Terbit
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-[22px] font-800 text-white">
                {app.letterNumber}
              </h2>
              <p className="mt-1 text-[12px] text-white/55">
                Diterbitkan: {app.letterDate ? formatDate(app.letterDate) : "-"} · Difinalisasi oleh:{" "}
                <strong className="text-white/85">{app.finalizedByName || "-"}</strong>{" "}
                {app.finalizedAt ? `(${formatDate(app.finalizedAt)})` : ""}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {app.finalPdfFileId ? (
                <>
                  <a
                    href={`/api/rekomendasi/surat/${app.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline !px-4 !py-2 text-[11px]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Lihat Surat
                  </a>
                  <a
                    href={`/api/rekomendasi/surat/${app.id}?download=1`}
                    className="btn !px-4 !py-2 text-[11px]"
                  >
                    <Download className="h-3.5 w-3.5" /> Download PDF
                  </a>
                </>
              ) : app.recommendationId ? (
                <Link
                  href={`/admin/rekomendasi/cetak/${app.recommendationId}`}
                  target="_blank"
                  className="btn !px-4 !py-2 text-[11px]"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Cetak / PDF A4
                </Link>
              ) : null}
            </div>
          </div>

          {canCorrectFinal && (
            <form
              action={corrAction}
              className="mt-5 border-t border-white/10 pt-5"
            >
              <input type="hidden" name="id" value={app.id} />
              <p className="flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-amber-300">
                <ShieldAlert className="h-3.5 w-3.5" /> Koreksi Nomor Surat Final (Tercatat di Audit Log)
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
                <div>
                  <label htmlFor="newLetterNumber" className="admin-label">
                    Nomor Surat Baru
                  </label>
                  <input
                    id="newLetterNumber"
                    name="newLetterNumber"
                    required
                    defaultValue={app.letterNumber ?? ""}
                    className="admin-input"
                  />
                </div>
                <div>
                  <label htmlFor="reason" className="admin-label">
                    Alasan Koreksi
                  </label>
                  <input
                    id="reason"
                    name="reason"
                    required
                    placeholder="Contoh: Revisi salah ketik penomoran sekretariat"
                    className="admin-input"
                  />
                </div>
                <button
                  type="submit"
                  disabled={corrPending}
                  className="border border-amber-400/45 bg-amber-400/15 px-4 py-2.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.14em] text-amber-200 hover:bg-amber-400/25"
                >
                  {corrPending ? "Menyimpan..." : "Simpan Koreksi"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Riwayat Aktivitas */}
      <div className="admin-card p-5 lg:p-6">
        <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[18px] font-700 uppercase text-white">
          <Clock className="h-4 w-4 text-[#f5e400]" /> Riwayat Aktivitas &amp; Status
        </h2>
        <div className="mt-4 space-y-2.5">
          {app.history.map((h) => (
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
                <p className="mt-1 text-[10.5px] text-white/35">
                  Oleh: {h.actorName} {h.actorRole ? `(${h.actorRole})` : ""}
                </p>
              </div>
              <span className="text-[11px] text-white/40">{formatDate(h.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
