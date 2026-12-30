"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  buildNotifCopy,
  normalizeWaDigits,
  validateUploadedDoc,
} from "@/lib/rekomendasi";

export type RecSubmitState = {
  ok: boolean;
  message: string;
  registrationNumber?: string;
  whatsapp?: string;
  status?: string;
  errors?: Record<string, string>;
} | null;

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function parseDateOnly(raw: string): Date | null {
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T00:00:00.000Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function nextRegistrationNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `REG-REK-${year}-`;
  const count = await prisma.recommendationApplication.count({
    where: { registrationNumber: { startsWith: prefix } },
  });
  let seq = count + 1;
  while (true) {
    const candidate = `${prefix}${String(seq).padStart(4, "0")}`;
    const exists = await prisma.recommendationApplication.findUnique({
      where: { registrationNumber: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
    seq += 1;
  }
}

export async function submitRecommendationApplicationAction(
  _prev: RecSubmitState,
  formData: FormData
): Promise<RecSubmitState> {
  try {
    const intent = str(formData, "__intent") === "draft" ? "draft" : "submit";
    const errors: Record<string, string> = {};

    const applicantName = str(formData, "applicantName");
    const applicantWhatsappRaw = str(formData, "applicantWhatsapp");
    const applicantWhatsapp = normalizeWaDigits(applicantWhatsappRaw);
    const applicantEmail = str(formData, "applicantEmail");
    const organizationName = str(formData, "organizationName");
    const applicantPosition = str(formData, "applicantPosition");

    const eventName = str(formData, "eventName");
    const eventType = str(formData, "eventType");
    const eventTheme = str(formData, "eventTheme");
    const organizerName = str(formData, "organizerName");
    const startDate = parseDateOnly(str(formData, "startDate"));
    const endDate = parseDateOnly(str(formData, "endDate"));
    const eventLocation = str(formData, "eventLocation");
    const eventAddress = str(formData, "eventAddress");
    const eventDescription = str(formData, "eventDescription");

    if (!applicantName) errors.applicantName = "Nama lengkap pemohon wajib diisi.";
    if (!applicantWhatsapp || applicantWhatsapp.length < 9) {
      errors.applicantWhatsapp = "Nomor WhatsApp aktif wajib diisi dengan benar.";
    }
    if (!applicantEmail || !applicantEmail.includes("@")) {
      errors.applicantEmail = "Email aktif wajib diisi dengan benar.";
    }
    if (!organizationName) errors.organizationName = "Nama organisasi/klub/komunitas wajib diisi.";
    if (!applicantPosition) errors.applicantPosition = "Jabatan dalam organisasi wajib diisi.";

    if (!eventName) errors.eventName = "Nama kegiatan wajib diisi.";
    if (!eventType) errors.eventType = "Jenis kegiatan wajib diisi.";
    if (!organizerName) errors.organizerName = "Nama penyelenggara wajib diisi.";
    if (!startDate) errors.startDate = "Tanggal mulai kegiatan wajib diisi.";
    if (!endDate) errors.endDate = "Tanggal selesai kegiatan wajib diisi.";
    if (startDate && endDate && endDate.getTime() < startDate.getTime()) {
      errors.endDate = "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.";
    }
    if (!eventLocation) errors.eventLocation = "Lokasi kegiatan wajib diisi.";
    if (!eventAddress) errors.eventAddress = "Alamat lengkap kegiatan wajib diisi.";
    if (!eventDescription) errors.eventDescription = "Deskripsi kegiatan wajib diisi.";

    const docEntries: Array<{ key: string; requiredOnSubmit: boolean; label: string }> = [
      { key: "surat_permohonan", requiredOnSubmit: true, label: "Surat permohonan rekomendasi" },
      { key: "proposal", requiredOnSubmit: true, label: "Proposal kegiatan" },
      { key: "susunan_panitia", requiredOnSubmit: false, label: "Susunan panitia" },
      { key: "pendukung", requiredOnSubmit: false, label: "Dokumen pendukung lainnya" },
    ];

    const filesToSave: Array<{
      docType: string;
      fileName: string;
      mimeType: string;
      size: number;
      data: Buffer;
    }> = [];

    for (const d of docEntries) {
      const f = formData.get(d.key);
      if (f instanceof File && f.size > 0) {
        const err = validateUploadedDoc(f);
        if (err) {
          errors[d.key] = err;
        } else {
          const ab = await f.arrayBuffer();
          filesToSave.push({
            docType: d.key,
            fileName: f.name,
            mimeType: f.type || "application/octet-stream",
            size: f.size,
            data: Buffer.from(ab),
          });
        }
      } else if (intent === "submit" && d.requiredOnSubmit) {
        errors[d.key] = `${d.label} wajib diunggah sebelum mengirim pengajuan.`;
      }
    }

    if (Object.keys(errors).length > 0 || !startDate || !endDate) {
      return {
        ok: false,
        message: "Periksa kembali data dan dokumen yang ditandai.",
        errors,
      };
    }

    const registrationNumber = await nextRegistrationNumber();
    const status = intent === "draft" ? "draft" : "menunggu_pemeriksaan";
    const now = new Date();

    const notif = buildNotifCopy(status, eventName, registrationNumber);

    const created = await prisma.recommendationApplication.create({
      data: {
        registrationNumber,
        applicantName,
        applicantWhatsapp,
        applicantEmail,
        organizationName,
        applicantPosition,
        eventName,
        eventType,
        eventTheme: eventTheme || null,
        organizerName,
        startDate,
        endDate,
        eventLocation,
        eventAddress,
        eventDescription,
        status,
        submittedAt: intent === "submit" ? now : null,
        documents: {
          create: filesToSave.map((f) => ({
            ...f,
            isRevision: false,
            uploadedBy: applicantName,
          })),
        },
        history: {
          create: {
            fromStatus: null,
            toStatus: status,
            note:
              intent === "draft"
                ? "Pengajuan disimpan sebagai draft oleh pemohon."
                : "Pengajuan rekomendasi dikirim oleh pemohon.",
            actorName: applicantName,
            actorRole: "pemohon",
          },
        },
        ...(intent === "submit"
          ? {
              notifications: {
                create: {
                  status,
                  title: notif.title,
                  message: notif.message,
                },
              },
            }
          : {}),
      },
      select: { registrationNumber: true, status: true, applicantWhatsapp: true },
    });

    revalidatePath("/admin/rekomendasi");

    return {
      ok: true,
      registrationNumber: created.registrationNumber,
      whatsapp: created.applicantWhatsapp,
      status: created.status,
      message:
        intent === "draft"
          ? `Draft pengajuan disimpan dengan nomor registrasi ${created.registrationNumber}. Anda dapat melanjutkan dan mengirim pengajuan melalui halaman Cek Status Pengajuan.`
          : `Pengajuan rekomendasi berhasil dikirim! Nomor registrasi Anda adalah ${created.registrationNumber}. Nomor surat resmi akan diterbitkan oleh Admin IMI Banten setelah proses pemeriksaan dan persetujuan.`,
    };
  } catch (err) {
    console.error("submitRecommendationApplicationAction error:", err);
    return {
      ok: false,
      message: "Terjadi kesalahan saat menyimpan pengajuan. Silakan coba kembali.",
    };
  }
}

export async function uploadRevisionDocumentsAction(
  _prev: RecSubmitState,
  formData: FormData
): Promise<RecSubmitState> {
  try {
    const reg = str(formData, "registrationNumber").toUpperCase();
    const wa = normalizeWaDigits(str(formData, "applicantWhatsapp"));
    const revisionNote = str(formData, "revisionNote");

    if (!reg || !wa) {
      return { ok: false, message: "Nomor registrasi dan WhatsApp wajib diisi." };
    }

    const app = await prisma.recommendationApplication.findUnique({
      where: { registrationNumber: reg },
      select: {
        id: true,
        registrationNumber: true,
        applicantName: true,
        applicantWhatsapp: true,
        eventName: true,
        status: true,
      },
    });

    if (!app || normalizeWaDigits(app.applicantWhatsapp) !== wa) {
      return { ok: false, message: "Data pengajuan tidak ditemukan atau nomor WhatsApp tidak cocok." };
    }

    if (app.status !== "perlu_revisi") {
      return { ok: false, message: "Upload dokumen revisi hanya tersedia jika status pengajuan Perlu Revisi." };
    }

    const file = formData.get("revisionFile");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: "Pilih file dokumen revisi (PDF, JPG, JPEG, atau PNG) terlebih dahulu." };
    }

    const fileErr = validateUploadedDoc(file);
    if (fileErr) return { ok: false, message: fileErr };

    const data = Buffer.from(await file.arrayBuffer());
    const nextStatus = "menunggu_pemeriksaan";
    const notif = buildNotifCopy(nextStatus, app.eventName, app.registrationNumber);

    await prisma.$transaction([
      prisma.recommendationDocument.create({
        data: {
          applicationId: app.id,
          docType: "revisi",
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          size: file.size,
          data,
          isRevision: true,
          uploadedBy: app.applicantName,
        },
      }),
      prisma.recommendationApplication.update({
        where: { id: app.id },
        data: { status: nextStatus },
      }),
      prisma.recommendationStatusHistory.create({
        data: {
          applicationId: app.id,
          fromStatus: "perlu_revisi",
          toStatus: nextStatus,
          note: revisionNote
            ? `Dokumen revisi diunggah (${file.name}). Catatan pemohon: ${revisionNote}`
            : `Dokumen revisi diunggah (${file.name}).`,
          actorName: app.applicantName,
          actorRole: "pemohon",
        },
      }),
      prisma.recommendationNotification.create({
        data: {
          applicationId: app.id,
          status: nextStatus,
          title: "Dokumen Revisi Diterima",
          message: `${notif.message} Dokumen revisi (${file.name}) telah masuk untuk diperiksa kembali.`,
        },
      }),
    ]);

    revalidatePath("/admin/rekomendasi");
    return {
      ok: true,
      registrationNumber: app.registrationNumber,
      whatsapp: app.applicantWhatsapp,
      status: nextStatus,
      message: "Dokumen revisi berhasil diunggah. Pengajuan kembali ke antrean Menunggu Pemeriksaan.",
    };
  } catch (err) {
    console.error("uploadRevisionDocumentsAction error:", err);
    return { ok: false, message: "Gagal mengunggah dokumen revisi. Silakan coba lagi." };
  }
}

export async function submitDraftApplicationAction(
  _prev: RecSubmitState,
  formData: FormData
): Promise<RecSubmitState> {
  try {
    const reg = str(formData, "registrationNumber").toUpperCase();
    const wa = normalizeWaDigits(str(formData, "applicantWhatsapp"));

    const app = await prisma.recommendationApplication.findUnique({
      where: { registrationNumber: reg },
      include: { documents: { select: { docType: true } } },
    });

    if (!app || normalizeWaDigits(app.applicantWhatsapp) !== wa) {
      return { ok: false, message: "Data pengajuan tidak ditemukan atau nomor WhatsApp tidak cocok." };
    }

    if (app.status !== "draft") {
      return { ok: false, message: "Pengajuan ini sudah dikirim sebelumnya." };
    }

    const docTypes = new Set(app.documents.map((d) => d.docType));
    if (!docTypes.has("surat_permohonan") || !docTypes.has("proposal")) {
      return {
        ok: false,
        message: "Draft belum melampirkan Surat Permohonan dan Proposal Kegiatan. Silakan lengkapi dokumen melalui formulir pengajuan baru.",
      };
    }

    const nextStatus = "menunggu_pemeriksaan";
    const notif = buildNotifCopy(nextStatus, app.eventName, app.registrationNumber);

    await prisma.$transaction([
      prisma.recommendationApplication.update({
        where: { id: app.id },
        data: { status: nextStatus, submittedAt: new Date() },
      }),
      prisma.recommendationStatusHistory.create({
        data: {
          applicationId: app.id,
          fromStatus: "draft",
          toStatus: nextStatus,
          note: "Draft dikirim oleh pemohon untuk pemeriksaan admin.",
          actorName: app.applicantName,
          actorRole: "pemohon",
        },
      }),
      prisma.recommendationNotification.create({
        data: {
          applicationId: app.id,
          status: nextStatus,
          title: notif.title,
          message: notif.message,
        },
      }),
    ]);

    revalidatePath("/admin/rekomendasi");
    return {
      ok: true,
      registrationNumber: app.registrationNumber,
      whatsapp: app.applicantWhatsapp,
      status: nextStatus,
      message: "Pengajuan berhasil dikirim dan masuk ke antrean Menunggu Pemeriksaan.",
    };
  } catch (err) {
    console.error("submitDraftApplicationAction error:", err);
    return { ok: false, message: "Gagal mengirim draft pengajuan." };
  }
}
