"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

export type PublicRecActionState = {
  ok: boolean;
  message: string;
  letterNumber?: string;
} | null;

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function parseDate(raw: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T00:00:00.000Z`);
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

const REQUIRED_FIELDS: Array<[string, string]> = [
  ["letterNumber", "Nomor surat"],
  ["issuedPlace", "Tempat penetapan"],
  ["eventName", "Nama kegiatan"],
  ["eventDaysDate", "Hari dan tanggal kegiatan"],
  ["eventTime", "Waktu kegiatan"],
  ["eventLocation", "Tempat kegiatan"],
  ["organizerName", "Nama penyelenggara"],
  ["requestLetterNo", "Nomor surat permohonan"],
  ["requestSubject", "Perihal permohonan"],
  ["clubName", "Nama klub / penyelenggara"],
  ["ocName", "Nama Ketua Panitia Penyelenggara (OC)"],
  ["ocKta", "Nomor KTA IMI Ketua OC"],
  ["ocAddress", "Alamat Ketua OC"],
  ["rcName", "Nama Ketua Panitia Pelaksana (RC)"],
  ["rcKta", "Nomor KTA IMI RC"],
  ["rcLicense", "Nomor lisensi RC"],
  ["rcAddress", "Alamat RC"],
  ["secName", "Nama Sekretaris Lomba"],
  ["secKta", "Nomor KTA IMI Sekretaris Lomba"],
  ["secLicense", "Nomor lisensi Sekretaris Lomba"],
  ["secAddress", "Alamat Sekretaris Lomba"],
  ["scrutName", "Nama Chief of Scrutineering"],
  ["scrutKta", "Nomor KTA IMI Chief of Scrutineering"],
  ["scrutLicense", "Nomor lisensi Chief of Scrutineering"],
  ["scrutAddress", "Alamat Chief of Scrutineering"],
  ["juryName", "Nama Juri Pengprov"],
  ["juryKta", "Nomor KTA IMI Juri Pengprov"],
  ["juryLicense", "Nomor lisensi Juri Pengprov"],
  ["juryProvince", "Pengprov Juri"],
];

export async function submitPublicRecommendationAction(
  _prev: PublicRecActionState,
  formData: FormData
): Promise<PublicRecActionState> {
  try {
    for (const [key, label] of REQUIRED_FIELDS) {
      if (!str(formData, key)) {
        return { ok: false, message: `${label} wajib diisi.` };
      }
    }

    const letterNumber = str(formData, "letterNumber");
    const existing = await prisma.recommendation.findUnique({
      where: { letterNumber },
      select: { id: true },
    });
    if (existing) {
      return {
        ok: false,
        message: `Nomor surat "${letterNumber}" sudah terdaftar. Silakan ubah nomor surat agar unik.`,
      };
    }

    await prisma.recommendation.create({
      data: {
        letterNumber,
        issuedDate: parseDate(str(formData, "issuedDate")),
        issuedPlace: str(formData, "issuedPlace") || "Serang",
        // Pengajuan publik selalu masuk sebagai Draft untuk verifikasi Admin
        status: "draft",
        eventName: str(formData, "eventName"),
        eventDaysDate: str(formData, "eventDaysDate"),
        eventTime: str(formData, "eventTime"),
        eventLocation: str(formData, "eventLocation"),
        organizerName: str(formData, "organizerName"),
        requestLetterNo: str(formData, "requestLetterNo"),
        requestSubject: str(formData, "requestSubject"),
        clubName: str(formData, "clubName"),
        tktNumber: str(formData, "tktNumber"),
        ioLicenseNumber: str(formData, "ioLicenseNumber"),
        ocName: str(formData, "ocName"),
        ocKta: str(formData, "ocKta"),
        ocAddress: str(formData, "ocAddress"),
        rcName: str(formData, "rcName"),
        rcKta: str(formData, "rcKta"),
        rcLicense: str(formData, "rcLicense"),
        rcAddress: str(formData, "rcAddress"),
        secName: str(formData, "secName"),
        secKta: str(formData, "secKta"),
        secLicense: str(formData, "secLicense"),
        secAddress: str(formData, "secAddress"),
        scrutName: str(formData, "scrutName"),
        scrutKta: str(formData, "scrutKta"),
        scrutLicense: str(formData, "scrutLicense"),
        scrutAddress: str(formData, "scrutAddress"),
        juryName: str(formData, "juryName"),
        juryKta: str(formData, "juryKta"),
        juryLicense: str(formData, "juryLicense"),
        juryProvince: str(formData, "juryProvince") || "IMI Banten",
        notes: str(formData, "notes"),
        ccList: str(formData, "ccList"),
        createdByName: "Pengajuan Publik",
      },
    });

    revalidatePath("/rekomendasi");
    revalidatePath("/admin/rekomendasi");

    return {
      ok: true,
      letterNumber,
      message: `Pengajuan rekomendasi (${letterNumber}) berhasil dikirim dengan status Draft dan akan ditinjau oleh Admin IMI Banten.`,
    };
  } catch (err) {
    console.error("submitPublicRecommendationAction error:", err);
    return { ok: false, message: "Terjadi kesalahan saat menyimpan pengajuan rekomendasi." };
  }
}
