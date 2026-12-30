"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileUp,
  Save,
  Send,
  X,
} from "lucide-react";
import {
  submitRecommendationApplicationAction,
  type RecSubmitState,
} from "@/app/(site)/rekomendasi/actions";

const EVENT_TYPES = [
  "Kejuaraan Daerah (Kejurda)",
  "Kejuaraan Nasional (Kejurnas)",
  "Club Event / Kejuaraan Terbuka",
  "Drag Race / Drag Bike",
  "Road Race / Balap Motor",
  "Motocross / Grasstrack",
  "Slalom / Gymkhana / Drifting",
  "Off-road / Adventure",
  "Karting",
  "Touring / Bakti Sosial / Mobility",
  "Latihan Bersama / Coaching Clinic",
  "Kegiatan Otomotif Lainnya",
];

const initial: RecSubmitState = null;

export function RecommendationApplicationForm() {
  const [state, action, pending] = useActionState(
    submitRecommendationApplicationAction,
    initial
  );
  const [intent, setIntent] = useState<"submit" | "draft">("submit");
  const [clientError, setClientError] = useState("");
  const [fileNames, setFileNames] = useState<Record<string, string>>({});

  function handleFileChange(key: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setClientError("");
    if (!file) {
      setFileNames((p) => {
        const next = { ...p };
        delete next[key];
        return next;
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setClientError(`Ukuran file "${file.name}" melebihi batas maksimal 5 MB.`);
      e.target.value = "";
      return;
    }
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["pdf", "jpg", "jpeg", "png"].includes(ext)) {
      setClientError(`Format "${file.name}" tidak didukung. Gunakan PDF, JPG, JPEG, atau PNG.`);
      e.target.value = "";
      return;
    }
    setFileNames((p) => ({ ...p, [key]: `${file.name} (${(file.size / 1024).toFixed(0)} KB)` }));
  }

  if (state?.ok && state.registrationNumber) {
    const statusHref = `/rekomendasi/status?reg=${encodeURIComponent(
      state.registrationNumber
    )}&wa=${encodeURIComponent(state.whatsapp ?? "")}`;

    return (
      <div className="border border-emerald-400/35 bg-emerald-500/[0.06] p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
          <div className="min-w-0 flex-1">
            <p className="font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.2em] text-emerald-300">
              {state.status === "draft" ? "Draft Tersimpan" : "Pengajuan Terkirim"}
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-[22px] font-800 uppercase text-white sm:text-[26px]">
              Nomor Registrasi: <span className="text-[#f5e400]">{state.registrationNumber}</span>
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-white/75">{state.message}</p>
            <div className="mt-4 border border-white/10 bg-black/30 p-4 text-[12px] text-white/60">
              Simpan nomor registrasi <strong className="text-white">{state.registrationNumber}</strong> dan nomor WhatsApp Anda untuk memantau proses pemeriksaan, unggah revisi bila diminta, atau mengunduh surat rekomendasi resmi setelah diterbitkan oleh Admin IMI Banten.
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={statusHref} className="btn">
                Cek Status Pengajuan <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/rekomendasi" className="btn btn-outline">
                Kembali ke Daftar Rekomendasi
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="__intent" value={intent} />

      {(clientError || (state && !state.ok && state.message)) && (
        <div className="flex items-start gap-2.5 border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-[12.5px] text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{clientError || state?.message}</span>
        </div>
      )}

      {/* A. DATA PEMOHON */}
      <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-7">
        <div className="border-b border-white/10 pb-3">
          <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.2em] text-[#f5e400]">
            Bagian A
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-[19px] font-700 uppercase text-white">
            Data Pemohon
          </h2>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="applicantName" className="admin-label">
              Nama Lengkap Pemohon <span className="text-red">*</span>
            </label>
            <input
              id="applicantName"
              name="applicantName"
              required
              placeholder="Nama lengkap sesuai KTP"
              className="admin-input"
            />
            {state?.errors?.applicantName && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.applicantName}</p>
            )}
          </div>

          <div>
            <label htmlFor="applicantWhatsapp" className="admin-label">
              Nomor WhatsApp Aktif <span className="text-red">*</span>
            </label>
            <input
              id="applicantWhatsapp"
              name="applicantWhatsapp"
              type="tel"
              required
              placeholder="0812xxxxxxxx atau 62812xxxxxxxx"
              className="admin-input"
            />
            {state?.errors?.applicantWhatsapp && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.applicantWhatsapp}</p>
            )}
          </div>

          <div>
            <label htmlFor="applicantEmail" className="admin-label">
              Email Aktif <span className="text-red">*</span>
            </label>
            <input
              id="applicantEmail"
              name="applicantEmail"
              type="email"
              required
              placeholder="nama@email.com"
              className="admin-input"
            />
            {state?.errors?.applicantEmail && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.applicantEmail}</p>
            )}
          </div>

          <div>
            <label htmlFor="organizationName" className="admin-label">
              Nama Organisasi / Klub / Komunitas <span className="text-red">*</span>
            </label>
            <input
              id="organizationName"
              name="organizationName"
              required
              placeholder="Contoh: Banten Motorsport Club"
              className="admin-input"
            />
            {state?.errors?.organizationName && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.organizationName}</p>
            )}
          </div>

          <div>
            <label htmlFor="applicantPosition" className="admin-label">
              Jabatan dalam Organisasi <span className="text-red">*</span>
            </label>
            <input
              id="applicantPosition"
              name="applicantPosition"
              required
              placeholder="Contoh: Ketua Panitia / Sekretaris Klub"
              className="admin-input"
            />
            {state?.errors?.applicantPosition && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.applicantPosition}</p>
            )}
          </div>
        </div>
      </div>

      {/* B. DATA KEGIATAN */}
      <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-7">
        <div className="border-b border-white/10 pb-3">
          <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.2em] text-[#f5e400]">
            Bagian B
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-[19px] font-700 uppercase text-white">
            Data Kegiatan
          </h2>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="eventName" className="admin-label">
              Nama Kegiatan <span className="text-red">*</span>
            </label>
            <input
              id="eventName"
              name="eventName"
              required
              placeholder="Contoh: Kejurda Grasstrack IMI Banten Putaran 1 Tahun 2027"
              className="admin-input"
            />
            {state?.errors?.eventName && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.eventName}</p>
            )}
          </div>

          <div>
            <label htmlFor="eventType" className="admin-label">
              Jenis Kegiatan <span className="text-red">*</span>
            </label>
            <select id="eventType" name="eventType" required className="admin-input">
              <option value="">— Pilih Jenis Kegiatan —</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            {state?.errors?.eventType && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.eventType}</p>
            )}
          </div>

          <div>
            <label htmlFor="eventTheme" className="admin-label">
              Tema Kegiatan
            </label>
            <input
              id="eventTheme"
              name="eventTheme"
              placeholder="Opsional (mis. Sportivitas Otomotif Banten)"
              className="admin-input"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="organizerName" className="admin-label">
              Nama Penyelenggara <span className="text-red">*</span>
            </label>
            <input
              id="organizerName"
              name="organizerName"
              required
              placeholder="Nama EO / Klub / Panitia Pelaksana"
              className="admin-input"
            />
            {state?.errors?.organizerName && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.organizerName}</p>
            )}
          </div>

          <div>
            <label htmlFor="startDate" className="admin-label">
              Tanggal Mulai Kegiatan <span className="text-red">*</span>
            </label>
            <input id="startDate" name="startDate" type="date" required className="admin-input" />
            {state?.errors?.startDate && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.startDate}</p>
            )}
          </div>

          <div>
            <label htmlFor="endDate" className="admin-label">
              Tanggal Selesai Kegiatan <span className="text-red">*</span>
            </label>
            <input id="endDate" name="endDate" type="date" required className="admin-input" />
            {state?.errors?.endDate && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.endDate}</p>
            )}
          </div>

          <div>
            <label htmlFor="eventLocation" className="admin-label">
              Lokasi Kegiatan (Kota/Kabupaten / Sirkuit) <span className="text-red">*</span>
            </label>
            <input
              id="eventLocation"
              name="eventLocation"
              required
              placeholder="Contoh: Sirkuit KP3B, Kota Serang"
              className="admin-input"
            />
            {state?.errors?.eventLocation && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.eventLocation}</p>
            )}
          </div>

          <div>
            <label htmlFor="eventAddress" className="admin-label">
              Alamat Lengkap Kegiatan <span className="text-red">*</span>
            </label>
            <input
              id="eventAddress"
              name="eventAddress"
              required
              placeholder="Jalan, Kelurahan, Kecamatan, Kota/Kabupaten"
              className="admin-input"
            />
            {state?.errors?.eventAddress && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.eventAddress}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="eventDescription" className="admin-label">
              Deskripsi Kegiatan <span className="text-red">*</span>
            </label>
            <textarea
              id="eventDescription"
              name="eventDescription"
              rows={4}
              required
              placeholder="Jelaskan secara singkat maksud, tujuan, kelas/kategori, dan perkiraan jumlah peserta..."
              className="admin-input resize-y"
            />
            {state?.errors?.eventDescription && (
              <p className="mt-1 text-[11px] text-rose-400">{state.errors.eventDescription}</p>
            )}
          </div>
        </div>
      </div>

      {/* C. DOKUMEN PERSYARATAN */}
      <div className="border border-white/10 bg-white/[0.02] p-5 sm:p-7">
        <div className="border-b border-white/10 pb-3">
          <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.2em] text-[#f5e400]">
            Bagian C
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-display)] text-[19px] font-700 uppercase text-white">
            Dokumen Persyaratan
          </h2>
          <p className="mt-1 text-[12px] text-white/45">
            Format file yang diterima: <strong className="text-white/75">PDF, JPG, JPEG, PNG</strong> (maksimal 5 MB per berkas).
          </p>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {[
            {
              key: "surat_permohonan",
              label: "Surat Permohonan Rekomendasi",
              required: true,
            },
            {
              key: "proposal",
              label: "Proposal Kegiatan",
              required: true,
            },
            {
              key: "susunan_panitia",
              label: "Susunan Panitia",
              required: false,
            },
            {
              key: "pendukung",
              label: "Dokumen Pendukung Lainnya",
              required: false,
            },
          ].map((doc) => (
            <div key={doc.key} className="border border-white/10 bg-black/30 p-4">
              <label htmlFor={doc.key} className="admin-label">
                {doc.label} {doc.required && <span className="text-red">*</span>}
              </label>
              <label
                htmlFor={doc.key}
                className="mt-2 flex cursor-pointer items-center gap-2.5 border border-dashed border-white/20 bg-white/[0.02] px-3 py-3 text-[12px] text-white/65 transition hover:border-[#f5e400]/60 hover:text-white"
              >
                <FileUp className="h-4 w-4 shrink-0 text-[#f5e400]" />
                <span className="truncate">
                  {fileNames[doc.key] || "Pilih berkas (PDF / JPG / PNG)"}
                </span>
              </label>
              <input
                id={doc.key}
                name={doc.key}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={(e) => handleFileChange(doc.key, e)}
                className="sr-only"
              />
              {state?.errors?.[doc.key] && (
                <p className="mt-1.5 text-[11px] text-rose-400">{state.errors[doc.key]}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* D. TOMBOL FORMULIR */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
        <Link
          href="/rekomendasi"
          className="inline-flex items-center gap-1.5 border border-white/15 px-4 py-2.5 font-[family-name:var(--font-cond)] text-[11px] uppercase tracking-[0.14em] text-white/60 transition hover:border-white/35 hover:text-white"
        >
          <X className="h-3.5 w-3.5" /> Batal
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            onClick={() => setIntent("draft")}
            className="inline-flex items-center gap-2 border border-white/25 bg-white/[0.04] px-5 py-2.5 font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.16em] text-white transition hover:border-[#f5e400]/60 hover:text-[#f5e400] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> {pending && intent === "draft" ? "Menyimpan..." : "Simpan Draft"}
          </button>

          <button
            type="submit"
            disabled={pending}
            onClick={() => setIntent("submit")}
            className="btn !px-6 !py-2.5 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> {pending && intent === "submit" ? "Mengirim..." : "Kirim Pengajuan"}
          </button>
        </div>
      </div>
    </form>
  );
}
