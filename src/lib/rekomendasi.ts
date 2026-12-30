export const REC_APP_STATUSES = [
  "draft",
  "menunggu_pemeriksaan",
  "sedang_diperiksa",
  "perlu_revisi",
  "menunggu_persetujuan",
  "disetujui",
  "ditolak",
  "final",
] as const;

export type RecAppStatus = (typeof REC_APP_STATUSES)[number];

export const REC_STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  menunggu_pemeriksaan: "Menunggu Pemeriksaan",
  sedang_diperiksa: "Sedang Diperiksa",
  perlu_revisi: "Perlu Revisi",
  menunggu_persetujuan: "Menunggu Persetujuan Pengurus",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
  final: "Final",
};

export const REC_STATUS_BADGE: Record<string, string> = {
  draft: "border-white/20 bg-white/5 text-white/60",
  menunggu_pemeriksaan: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  sedang_diperiksa: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  perlu_revisi: "border-orange-400/40 bg-orange-400/15 text-orange-300",
  menunggu_persetujuan: "border-purple-400/40 bg-purple-400/15 text-purple-300",
  disetujui: "border-emerald-400/40 bg-emerald-400/15 text-emerald-300",
  ditolak: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  final: "border-[#f5e400]/60 bg-[#f5e400]/15 text-[#f5e400]",
};

export const REC_DOC_LABELS: Record<string, string> = {
  surat_permohonan: "Surat Permohonan Rekomendasi",
  proposal: "Proposal Kegiatan",
  susunan_panitia: "Susunan Panitia",
  pendukung: "Dokumen Pendukung Lainnya",
  revisi: "Dokumen Revisi Pemohon",
  surat_final: "Surat Rekomendasi Final (PDF)",
};

export const ALLOWED_DOC_MIMES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
]);

export const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB per berkas

export function normalizeWaDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function validateUploadedDoc(file: File | null, { pdfOnly = false } = {}): string | null {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_DOC_BYTES) {
    return `Ukuran berkas "${file.name}" melebihi batas maksimal 5 MB.`;
  }
  const mime = file.type.toLowerCase();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (pdfOnly) {
    if (mime !== "application/pdf" && ext !== "pdf") {
      return `Berkas "${file.name}" harus berformat PDF.`;
    }
    return null;
  }
  const validExt = ["pdf", "jpg", "jpeg", "png"].includes(ext);
  if (!ALLOWED_DOC_MIMES.has(mime) && !validExt) {
    return `Format berkas "${file.name}" tidak didukung. Gunakan PDF, JPG, JPEG, atau PNG.`;
  }
  return null;
}

export function buildNotifCopy(
  status: string,
  eventName: string,
  regNo: string,
  letterNumber?: string | null,
  note?: string | null
): { title: string; message: string } {
  switch (status) {
    case "menunggu_pemeriksaan":
      return {
        title: "Pengajuan Rekomendasi Diterima",
        message: `Pengajuan "${eventName}" (${regNo}) berhasil dikirim dan menunggu pemeriksaan admin IMI Banten.`,
      };
    case "sedang_diperiksa":
      return {
        title: "Pengajuan Sedang Diperiksa",
        message: `Pengajuan "${eventName}" (${regNo}) sedang diperiksa oleh tim administrasi IMI Banten.`,
      };
    case "perlu_revisi":
      return {
        title: "Pengajuan Membutuhkan Revisi",
        message: `Pengajuan "${eventName}" (${regNo}) memerlukan perbaikan dokumen. Silakan unggah dokumen revisi.${note ? ` Catatan: ${note}` : ""}`,
      };
    case "menunggu_persetujuan":
      return {
        title: "Menunggu Persetujuan Pengurus",
        message: `Berkas pengajuan "${eventName}" (${regNo}) telah lengkap dan diteruskan untuk persetujuan pengurus IMI Banten.`,
      };
    case "disetujui":
      return {
        title: "Pengajuan Rekomendasi Disetujui",
        message: `Pengajuan "${eventName}" (${regNo}) telah disetujui pengurus dan masuk ke tahap finalisasi surat resmi.`,
      };
    case "ditolak":
      return {
        title: "Pengajuan Rekomendasi Ditolak",
        message: `Pengajuan "${eventName}" (${regNo}) tidak dapat disetujui.${note ? ` Alasan: ${note}` : ""}`,
      };
    case "final":
      return {
        title: "Surat Rekomendasi Resmi Terbit",
        message: `Surat rekomendasi untuk "${eventName}" telah diterbitkan dengan nomor ${letterNumber || "-"} dan tersedia di Daftar Rekomendasi Resmi.`,
      };
    default:
      return {
        title: "Pembaruan Status Pengajuan",
        message: `Status pengajuan "${eventName}" (${regNo}) diperbarui menjadi ${REC_STATUS_LABEL[status] ?? status}.`,
      };
  }
}
