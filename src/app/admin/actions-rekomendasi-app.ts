"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { buildNotifCopy, validateUploadedDoc } from "@/lib/rekomendasi";
import { formatDate } from "@/lib/utils";

export type AdminRecAppState = {
  ok: boolean;
  message: string;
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

export async function updateApplicationStatusAction(
  _prev: AdminRecAppState,
  formData: FormData
): Promise<AdminRecAppState> {
  try {
    const user = await requireUser();
    const id = str(formData, "id");
    const targetStatus = str(formData, "targetStatus");
    const note = str(formData, "note");

    if (!id || !targetStatus) {
      return { ok: false, message: "Parameter tidak lengkap." };
    }

    const isExamineAction = ["sedang_diperiksa", "perlu_revisi", "menunggu_persetujuan"].includes(
      targetStatus
    );
    const isApproveAction = ["disetujui", "ditolak"].includes(targetStatus);

    if (isExamineAction && !can(user.role, "recommendations.write")) {
      return { ok: false, message: "Anda tidak memiliki izin untuk memeriksa pengajuan ini." };
    }
    if (isApproveAction && !can(user.role, "recommendations.approve")) {
      return { ok: false, message: "Hanya Pengurus atau Admin berwenang yang dapat menyetujui/menolak." };
    }
    if (!isExamineAction && !isApproveAction) {
      return { ok: false, message: "Status tujuan tidak valid." };
    }

    if (targetStatus === "perlu_revisi" && !note) {
      return { ok: false, message: "Catatan revisi wajib diisi agar pemohon mengetahui bagian yang perlu diperbaiki." };
    }
    if (targetStatus === "ditolak" && !note) {
      return { ok: false, message: "Alasan penolakan wajib diisi." };
    }

    const app = await prisma.recommendationApplication.findUnique({ where: { id } });
    if (!app) return { ok: false, message: "Pengajuan tidak ditemukan." };
    if (app.status === "final") {
      return { ok: false, message: "Pengajuan berstatus Final tidak dapat diubah melalui aksi ini." };
    }

    const notif = buildNotifCopy(targetStatus, app.eventName, app.registrationNumber, null, note);

    await prisma.$transaction([
      prisma.recommendationApplication.update({
        where: { id },
        data: {
          status: targetStatus,
          ...(note ? { adminNote: note } : {}),
          ...(targetStatus === "ditolak" ? { rejectionReason: note } : {}),
        },
      }),
      prisma.recommendationStatusHistory.create({
        data: {
          applicationId: id,
          fromStatus: app.status,
          toStatus: targetStatus,
          note: note || null,
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
        },
      }),
      prisma.recommendationNotification.create({
        data: {
          applicationId: id,
          status: targetStatus,
          title: notif.title,
          message: notif.message,
          note: note || null,
        },
      }),
    ]);

    await logAudit({
      userId: user.id,
      userName: user.name,
      action: "update",
      entity: "recommendation_application",
      entityId: id,
      detail: `Mengubah status ${app.registrationNumber} dari ${app.status} menjadi ${targetStatus}${note ? ` (${note})` : ""}`,
    });

    revalidatePath("/admin/rekomendasi");
    revalidatePath(`/admin/rekomendasi/${id}`);
    return { ok: true, message: "Status pengajuan berhasil diperbarui." };
  } catch (err) {
    console.error("updateApplicationStatusAction error:", err);
    return { ok: false, message: "Gagal memperbarui status pengajuan." };
  }
}

export async function finalizeApplicationAction(
  _prev: AdminRecAppState,
  formData: FormData
): Promise<AdminRecAppState> {
  try {
    const user = await requireUser();
    if (!can(user.role, "recommendations.finalize")) {
      return { ok: false, message: "Anda tidak memiliki izin untuk memfinalisasi surat rekomendasi." };
    }

    const id = str(formData, "id");
    const letterNumber = str(formData, "letterNumber");
    const letterDate = parseDateOnly(str(formData, "letterDate"));
    const letterSubject = str(formData, "letterSubject") || "Permohonan Rekomendasi Penyelenggaraan Kegiatan";
    const organizerName = str(formData, "organizerName");
    const eventName = str(formData, "eventName");
    const eventDaysDate = str(formData, "eventDaysDate");
    const eventLocation = str(formData, "eventLocation");
    const publishMethod = str(formData, "publishMethod") === "template" ? "template" : "upload_pdf";

    if (!id) return { ok: false, message: "ID pengajuan tidak valid." };
    if (!letterNumber) {
      return { ok: false, message: "Nomor surat resmi wajib diisi secara manual oleh Admin." };
    }
    if (!letterDate) {
      return { ok: false, message: "Tanggal penerbitan surat wajib diisi." };
    }
    if (!organizerName || !eventName || !eventLocation) {
      return { ok: false, message: "Nama penyelenggara, nama kegiatan, dan lokasi kegiatan wajib diisi." };
    }

    const app = await prisma.recommendationApplication.findUnique({ where: { id } });
    if (!app) return { ok: false, message: "Pengajuan tidak ditemukan." };
    if (app.status !== "disetujui") {
      return { ok: false, message: "Hanya pengajuan berstatus Disetujui yang dapat difinalisasi." };
    }

    // Validasi unik nomor surat resmi pada tabel pengajuan maupun template
    const [dupApp, dupRec] = await Promise.all([
      prisma.recommendationApplication.findFirst({
        where: { letterNumber, NOT: { id } },
        select: { id: true },
      }),
      prisma.recommendation.findUnique({
        where: { letterNumber },
        select: { id: true },
      }),
    ]);

    if (dupApp || dupRec) {
      return {
        ok: false,
        message: `Nomor surat "${letterNumber}" sudah digunakan. Nomor surat resmi tidak boleh duplikat.`,
      };
    }

    let finalPdfFileId: string | null = null;
    let recommendationId: string | null = null;

    if (publishMethod === "upload_pdf") {
      const pdfFile = formData.get("finalPdf");
      if (!(pdfFile instanceof File) || pdfFile.size === 0) {
        return { ok: false, message: "File surat rekomendasi final dalam format PDF wajib diunggah." };
      }
      const pdfErr = validateUploadedDoc(pdfFile, { pdfOnly: true });
      if (pdfErr) return { ok: false, message: pdfErr };

      const data = Buffer.from(await pdfFile.arrayBuffer());
      const createdDoc = await prisma.recommendationDocument.create({
        data: {
          applicationId: id,
          docType: "surat_final",
          fileName: pdfFile.name,
          mimeType: "application/pdf",
          size: pdfFile.size,
          data,
          isRevision: false,
          uploadedBy: user.name,
        },
        select: { id: true },
      });
      finalPdfFileId = createdDoc.id;
    } else {
      const defaultDateText =
        eventDaysDate ||
        (formatDate(app.startDate) === formatDate(app.endDate)
          ? formatDate(app.startDate)
          : `${formatDate(app.startDate)} – ${formatDate(app.endDate)}`);

      const createdRec = await prisma.recommendation.create({
        data: {
          letterNumber,
          issuedDate: letterDate,
          issuedPlace: "Serang",
          status: "final",
          eventName,
          eventDaysDate: defaultDateText,
          eventTime: "08.00 WIB s/d Selesai",
          eventLocation,
          organizerName,
          requestLetterNo: app.registrationNumber,
          requestSubject: letterSubject,
          clubName: app.organizationName,
          tktNumber: "",
          ioLicenseNumber: "",
          ocName: app.applicantName,
          ocKta: "-",
          ocAddress: app.eventAddress,
          rcName: "-",
          rcKta: "-",
          rcLicense: "-",
          rcAddress: "-",
          secName: "-",
          secKta: "-",
          secLicense: "-",
          secAddress: "-",
          scrutName: "-",
          scrutKta: "-",
          scrutLicense: "-",
          scrutAddress: "-",
          juryName: "-",
          juryKta: "-",
          juryLicense: "-",
          juryProvince: "IMI Banten",
          notes:
            "Panitia penyelenggara agar berkoordinasi dengan pihak keamanan.\nSemua peserta, panitia, dan penonton diasuransikan oleh penyelenggara.\nMenjaga ketenteraman dan ketertiban selama kegiatan berlangsung.",
          ccList: "Ketua Umum PP IMI di Jakarta\nKapolres / Kapolresta Setempat\nArsip",
          createdById: user.id,
          createdByName: user.name,
        },
        select: { id: true },
      });
      recommendationId = createdRec.id;
    }

    const now = new Date();
    const notif = buildNotifCopy("final", eventName, app.registrationNumber, letterNumber);

    await prisma.$transaction([
      prisma.recommendationApplication.update({
        where: { id },
        data: {
          status: "final",
          letterNumber,
          letterDate,
          letterSubject,
          organizerName,
          eventName,
          eventLocation,
          publishMethod,
          finalPdfFileId,
          recommendationId,
          finalizedById: user.id,
          finalizedByName: user.name,
          finalizedAt: now,
        },
      }),
      prisma.recommendationStatusHistory.create({
        data: {
          applicationId: id,
          fromStatus: app.status,
          toStatus: "final",
          note: `Surat rekomendasi difinalisasi dengan nomor resmi ${letterNumber} (metode: ${
            publishMethod === "upload_pdf" ? "Upload PDF Resmi" : "Template Resmi IMI Banten"
          }).`,
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
        },
      }),
      prisma.recommendationNotification.create({
        data: {
          applicationId: id,
          status: "final",
          title: notif.title,
          message: notif.message,
        },
      }),
    ]);

    await logAudit({
      userId: user.id,
      userName: user.name,
      action: "finalize",
      entity: "recommendation_application",
      entityId: id,
      detail: `Finalisasi surat rekomendasi ${app.registrationNumber} dengan nomor resmi ${letterNumber}`,
    });

    revalidatePath("/admin/rekomendasi");
    revalidatePath(`/admin/rekomendasi/${id}`);
    revalidatePath("/rekomendasi");
    return {
      ok: true,
      message: `Surat rekomendasi resmi ${letterNumber} berhasil difinalisasi dan dipublikasikan.`,
    };
  } catch (err) {
    console.error("finalizeApplicationAction error:", err);
    return { ok: false, message: "Gagal memfinalisasi surat rekomendasi." };
  }
}

export async function correctFinalLetterNumberAction(
  _prev: AdminRecAppState,
  formData: FormData
): Promise<AdminRecAppState> {
  try {
    const user = await requireUser();
    if (user.role !== "super_admin" && user.role !== "admin") {
      return {
        ok: false,
        message: "Hanya Admin Utama / Administrator yang memiliki izin koreksi nomor surat final.",
      };
    }

    const id = str(formData, "id");
    const newLetterNumber = str(formData, "newLetterNumber");
    const reason = str(formData, "reason");

    if (!id || !newLetterNumber) {
      return { ok: false, message: "Nomor surat baru wajib diisi." };
    }
    if (!reason) {
      return { ok: false, message: "Alasan koreksi wajib diisi untuk catatan audit." };
    }

    const app = await prisma.recommendationApplication.findUnique({ where: { id } });
    if (!app || app.status !== "final") {
      return { ok: false, message: "Data surat final tidak ditemukan." };
    }

    const [dupApp, dupRec] = await Promise.all([
      prisma.recommendationApplication.findFirst({
        where: { letterNumber: newLetterNumber, NOT: { id } },
        select: { id: true },
      }),
      prisma.recommendation.findFirst({
        where: {
          letterNumber: newLetterNumber,
          ...(app.recommendationId ? { NOT: { id: app.recommendationId } } : {}),
        },
        select: { id: true },
      }),
    ]);

    if (dupApp || dupRec) {
      return { ok: false, message: `Nomor surat "${newLetterNumber}" sudah dipakai.` };
    }

    const oldNumber = app.letterNumber ?? "-";

    await prisma.$transaction(async (tx) => {
      await tx.recommendationApplication.update({
        where: { id },
        data: { letterNumber: newLetterNumber },
      });
      if (app.recommendationId) {
        await tx.recommendation.update({
          where: { id: app.recommendationId },
          data: { letterNumber: newLetterNumber },
        });
      }
      await tx.recommendationStatusHistory.create({
        data: {
          applicationId: id,
          fromStatus: "final",
          toStatus: "final",
          note: `Koreksi nomor surat resmi dari "${oldNumber}" menjadi "${newLetterNumber}". Alasan: ${reason}`,
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
        },
      });
    });

    await logAudit({
      userId: user.id,
      userName: user.name,
      action: "update",
      entity: "recommendation_letter_number",
      entityId: id,
      detail: `Koreksi nomor surat final ${app.registrationNumber}: "${oldNumber}" -> "${newLetterNumber}" (${reason})`,
    });

    revalidatePath("/admin/rekomendasi");
    revalidatePath(`/admin/rekomendasi/${id}`);
    revalidatePath("/rekomendasi");
    return {
      ok: true,
      message: `Nomor surat resmi berhasil dikoreksi menjadi ${newLetterNumber}.`,
    };
  } catch (err) {
    console.error("correctFinalLetterNumberAction error:", err);
    return { ok: false, message: "Gagal mengoreksi nomor surat." };
  }
}
