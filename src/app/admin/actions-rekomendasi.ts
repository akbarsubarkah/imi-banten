"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";

export type RecommendationActionState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  savedId?: string;
};

function parseRecommendationForm(formData: FormData) {
  const get = (k: string) => String(formData.get(k) ?? "").trim();

  const letterNumber = get("letterNumber");
  const issuedDateRaw = get("issuedDate");
  const issuedPlace = get("issuedPlace") || "Serang";
  const status = get("status") === "final" ? "final" : "draft";

  const eventName = get("eventName");
  const eventDaysDate = get("eventDaysDate");
  const eventTime = get("eventTime");
  const eventLocation = get("eventLocation");
  const organizerName = get("organizerName");
  const requestLetterNo = get("requestLetterNo");
  const requestSubject = get("requestSubject") || "Permohonan Rekomendasi Penyelenggaraan Kegiatan";

  const clubName = get("clubName") || organizerName;
  const tktNumber = get("tktNumber");
  const ioLicenseNumber = get("ioLicenseNumber");
  const ocName = get("ocName");
  const ocKta = get("ocKta") || "-";
  const ocAddress = get("ocAddress") || "-";

  const rcName = get("rcName");
  const rcKta = get("rcKta") || "-";
  const rcLicense = get("rcLicense") || "-";
  const rcAddress = get("rcAddress") || "-";

  const secName = get("secName");
  const secKta = get("secKta") || "-";
  const secLicense = get("secLicense") || "-";
  const secAddress = get("secAddress") || "-";

  const scrutName = get("scrutName");
  const scrutKta = get("scrutKta") || "-";
  const scrutLicense = get("scrutLicense") || "-";
  const scrutAddress = get("scrutAddress") || "-";

  const juryName = get("juryName");
  const juryKta = get("juryKta") || "-";
  const juryLicense = get("juryLicense") || "-";
  const juryProvince = get("juryProvince") || "IMI Banten";

  const notes = get("notes");
  const ccList = get("ccList");

  const errors: Record<string, string> = {};
  if (letterNumber.length < 3) errors.letterNumber = "Nomor surat rekomendasi wajib diisi.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issuedDateRaw)) errors.issuedDate = "Tanggal penetapan tidak valid.";
  if (eventName.length < 3) errors.eventName = "Nama kegiatan wajib diisi.";
  if (!eventDaysDate) errors.eventDaysDate = "Hari dan tanggal kegiatan wajib diisi.";
  if (!eventTime) errors.eventTime = "Waktu kegiatan wajib diisi.";
  if (!eventLocation) errors.eventLocation = "Tempat / lokasi kegiatan wajib diisi.";
  if (!organizerName) errors.organizerName = "Nama penyelenggara wajib diisi.";
  if (!requestLetterNo) errors.requestLetterNo = "Nomor surat permohonan wajib diisi.";
  if (!ocName) errors.ocName = "Nama Ketua Panitia (OC) wajib diisi.";
  if (!rcName) errors.rcName = "Nama Ketua Pelaksana (RC) wajib diisi.";
  if (!secName) errors.secName = "Nama Sekretaris Lomba wajib diisi.";
  if (!scrutName) errors.scrutName = "Nama Chief of Scrutineering wajib diisi.";
  if (!juryName) errors.juryName = "Nama Juri Pengprov wajib diisi.";

  const issuedDate = new Date(`${issuedDateRaw}T00:00:00.000Z`);
  if (Number.isNaN(issuedDate.getTime())) errors.issuedDate = "Tanggal penetapan tidak valid.";

  return {
    data: {
      letterNumber,
      issuedDate,
      issuedPlace,
      status,
      eventName,
      eventDaysDate,
      eventTime,
      eventLocation,
      organizerName,
      requestLetterNo,
      requestSubject,
      clubName,
      tktNumber,
      ioLicenseNumber,
      ocName,
      ocKta,
      ocAddress,
      rcName,
      rcKta,
      rcLicense,
      rcAddress,
      secName,
      secKta,
      secLicense,
      secAddress,
      scrutName,
      scrutKta,
      scrutLicense,
      scrutAddress,
      juryName,
      juryKta,
      juryLicense,
      juryProvince,
      notes,
      ccList,
    },
    errors,
  };
}

export async function createRecommendationAction(
  _prev: RecommendationActionState,
  formData: FormData
): Promise<RecommendationActionState> {
  const user = await requireUser();
  if (!can(user.role, "recommendations.write")) {
    return { ok: false, message: "Anda tidak memiliki izin membuat surat rekomendasi." };
  }

  const { data, errors } = parseRecommendationForm(formData);
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Periksa kembali kolom yang ditandai.", errors };
  }

  const dup = await prisma.recommendation.findUnique({
    where: { letterNumber: data.letterNumber },
    select: { id: true },
  });
  if (dup) {
    return {
      ok: false,
      message: "Nomor surat rekomendasi sudah digunakan.",
      errors: { letterNumber: "Nomor surat ini sudah terdaftar. Gunakan nomor surat lain." },
    };
  }

  const created = await prisma.recommendation.create({
    data: {
      ...data,
      createdById: user.id,
      createdByName: user.name,
    },
  });

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "create",
    entity: "recommendation",
    entityId: created.id,
    detail: `Buat surat rekomendasi ${created.letterNumber} (${created.status})`,
  });

  revalidatePath("/admin/rekomendasi");
  return {
    ok: true,
    savedId: created.id,
    message: `Surat rekomendasi ${created.letterNumber} berhasil disimpan (${created.status === "final" ? "Final" : "Draft"}).`,
  };
}

export async function updateRecommendationAction(
  _prev: RecommendationActionState,
  formData: FormData
): Promise<RecommendationActionState> {
  const user = await requireUser();
  if (!can(user.role, "recommendations.write")) {
    return { ok: false, message: "Anda tidak memiliki izin mengubah surat rekomendasi." };
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, message: "ID surat rekomendasi tidak valid." };

  const existing = await prisma.recommendation.findUnique({ where: { id } });
  if (!existing) return { ok: false, message: "Surat rekomendasi tidak ditemukan." };
  if (existing.status === "final" && user.role !== "super_admin") {
    return { ok: false, message: "Surat berstatus Final tidak dapat diedit lagi." };
  }

  const { data, errors } = parseRecommendationForm(formData);
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Periksa kembali kolom yang ditandai.", errors };
  }

  const dup = await prisma.recommendation.findFirst({
    where: { letterNumber: data.letterNumber, NOT: { id } },
    select: { id: true },
  });
  if (dup) {
    return {
      ok: false,
      message: "Nomor surat rekomendasi sudah digunakan oleh surat lain.",
      errors: { letterNumber: "Nomor surat ini sudah terdaftar." },
    };
  }

  const updated = await prisma.recommendation.update({
    where: { id },
    data,
  });

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "recommendation",
    entityId: updated.id,
    detail: `Perbarui surat rekomendasi ${updated.letterNumber} (${updated.status})`,
  });

  revalidatePath("/admin/rekomendasi");
  revalidatePath(`/admin/rekomendasi/cetak/${updated.id}`);
  return {
    ok: true,
    savedId: updated.id,
    message: `Surat rekomendasi ${updated.letterNumber} berhasil diperbarui.`,
  };
}

export async function finalizeRecommendationAction(id: string): Promise<RecommendationActionState> {
  const user = await requireUser();
  if (!can(user.role, "recommendations.write")) {
    return { ok: false, message: "Anda tidak memiliki izin." };
  }

  const existing = await prisma.recommendation.findUnique({ where: { id } });
  if (!existing) return { ok: false, message: "Data tidak ditemukan." };

  await prisma.recommendation.update({ where: { id }, data: { status: "final" } });

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "recommendation",
    entityId: id,
    detail: `Finalisasi surat rekomendasi ${existing.letterNumber}`,
  });

  revalidatePath("/admin/rekomendasi");
  revalidatePath(`/admin/rekomendasi/cetak/${id}`);
  return { ok: true, message: `Surat ${existing.letterNumber} berstatus Final.` };
}

export async function deleteRecommendationAction(id: string): Promise<RecommendationActionState> {
  const user = await requireUser();
  if (!can(user.role, "recommendations.write")) {
    return { ok: false, message: "Anda tidak memiliki izin menghapus surat rekomendasi." };
  }

  const existing = await prisma.recommendation.findUnique({ where: { id } });
  if (!existing) return { ok: false, message: "Data tidak ditemukan." };

  await prisma.recommendation.delete({ where: { id } });

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "delete",
    entity: "recommendation",
    entityId: id,
    detail: `Hapus surat rekomendasi ${existing.letterNumber}`,
  });

  revalidatePath("/admin/rekomendasi");
  return { ok: true, message: `Surat rekomendasi ${existing.letterNumber} berhasil dihapus.` };
}
