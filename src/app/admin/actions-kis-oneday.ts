"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { saveUpload as saveUploadFile } from "@/lib/upload";
import { getKisActiveYear, kisTypeCode } from "@/lib/kis";
import { getEventDays } from "@/lib/kis-oneday";

async function createPassesInTx(
  tx: Prisma.TransactionClient,
  kisOneDayId: string,
  regNo: string,
  eventId: string | null,
  fallbackDate: Date,
  selectedDay = "all"
) {
  let startAt = fallbackDate;
  let endAt: Date | null = null;
  if (eventId) {
    const ev = await tx.event.findUnique({
      where: { id: eventId },
      select: { startAt: true, endAt: true },
    });
    if (ev) {
      startAt = ev.startAt;
      endAt = ev.endAt;
    }
  }
  const eventDays = getEventDays(startAt, endAt);
  let targetDays = eventDays;

  if (selectedDay !== "all") {
    const dayNum = Math.max(1, Number(selectedDay) || 1);
    const found = eventDays.find((d) => d.dayNumber === dayNum);
    if (found) {
      targetDays = [found];
    } else {
      const base = eventDays[0]?.date ?? fallbackDate;
      targetDays = [
        {
          dayNumber: dayNum,
          date: new Date(base.getTime() + (dayNum - 1) * 24 * 60 * 60 * 1000),
          ymd: "",
          label: `Hari ke-${dayNum}`,
        },
      ];
    }
  }

  const existing = await tx.kisOneDayPass.findMany({
    where: { kisOneDayId },
    select: { dayNumber: true },
  });
  const existingSet = new Set(existing.map((e) => e.dayNumber));

  for (const d of targetDays) {
    if (existingSet.has(d.dayNumber)) continue;
    const passNumber = eventDays.length > 1 || d.dayNumber > 1 ? `${regNo}-H${d.dayNumber}` : regNo;
    await tx.kisOneDayPass.create({
      data: {
        kisOneDayId,
        dayNumber: d.dayNumber,
        passDate: d.date,
        passNumber,
        verifyToken: randomBytes(18).toString("base64url"),
        active: true,
      },
    });
  }
}

export type OneDayActionState = {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
  duplicateWarning?: string;
};

async function generateOneDayRegNumber(tx: Prisma.TransactionClient, category?: string | null): Promise<string> {
  const year = getKisActiveYear();
  const catCode = kisTypeCode(category);
  const prefix = `KIS-BTN-${year}-OD-${catCode}-`;
  const latest = await tx.kisOneDay.findFirst({
    where: { registrationNumber: { startsWith: prefix } },
    orderBy: { registrationNumber: "desc" },
    select: { registrationNumber: true },
  });
  let nextSeq = 1;
  if (latest?.registrationNumber) {
    const tail = latest.registrationNumber.slice(prefix.length);
    const num = Number(tail);
    if (!Number.isNaN(num) && num >= 1) nextSeq = num + 1;
  }
  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
}

async function requireOneDayServe() {
  const user = await requireUser();
  if (!can(user.role, "kis_oneday.serve") && !can(user.role, "kis_oneday.manage")) {
    redirect("/admin?denied=1");
  }
  return user;
}

async function requireOneDayManage() {
  const user = await requireUser();
  if (!can(user.role, "kis_oneday.manage")) {
    redirect("/admin?denied=1");
  }
  return user;
}

export async function createOrIssueKisOneDayAction(
  _prev: OneDayActionState,
  formData: FormData
): Promise<OneDayActionState> {
  const user = await requireOneDayServe();

  const intent = String(formData.get("intent") ?? "approve"); // approve | draft
  const confirmDuplicate = String(formData.get("confirmDuplicate") ?? "") === "1";

  const fullName = String(formData.get("fullName") ?? "").trim();
  const nik = String(formData.get("nik") ?? "").replace(/\D/g, "");
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || null;
  const birthPlace = String(formData.get("birthPlace") ?? "").trim();
  const birthDate = String(formData.get("birthDate") ?? "").trim();
  const gender = String(formData.get("gender") ?? "").trim();
  const bloodType = String(formData.get("bloodType") ?? "").trim() || null;
  const address = String(formData.get("address") ?? "").trim() || null;
  const city = String(formData.get("city") ?? "").trim() || null;
  const institution = String(formData.get("institution") ?? "").trim() || "Independen / Umum";
  const category = String(formData.get("category") ?? "").trim();
  const purpose = String(formData.get("purpose") ?? "").trim() || category || "Kejuaraan IMI Banten";
  const eventIdRaw = String(formData.get("eventId") ?? "").trim();
  const eventDateRaw = String(formData.get("eventDate") ?? "").trim();
  const eventNameRaw = String(formData.get("eventName") ?? "").trim();
  const eventLocationRaw = String(formData.get("eventLocation") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const selectedDay = String(formData.get("selectedDay") ?? "all").trim() || "all";

  const errors: Record<string, string> = {};
  if (fullName.length < 2) errors.fullName = "Nama lengkap wajib diisi.";
  if (!/^\d{16}$/.test(nik)) errors.nik = "NIK harus tepat 16 digit angka.";
  if (phone.replace(/\D/g, "").length < 8) errors.phone = "Nomor WhatsApp minimal 8 digit.";
  if (!birthPlace) errors.birthPlace = "Tempat lahir wajib diisi.";
  if (!birthDate) errors.birthDate = "Tanggal lahir wajib diisi.";
  if (!gender) errors.gender = "Jenis kelamin wajib dipilih.";
  if (!address) errors.address = "Alamat sesuai KTP wajib diisi.";
  if (!category) errors.category = "Jenis KIS wajib dipilih.";

  let eventId: string | null = null;
  let eventName = eventNameRaw;
  let eventLocation = eventLocationRaw;
  let eventDate = eventDateRaw ? new Date(`${eventDateRaw}T08:00:00+07:00`) : new Date();

  if (eventIdRaw && eventIdRaw !== "__manual__") {
    const ev = await prisma.event.findUnique({
      where: { id: eventIdRaw },
      select: { id: true, title: true, location: true, startAt: true },
    });
    if (ev) {
      eventId = ev.id;
      eventName = eventName || ev.title;
      eventLocation = eventLocation || ev.location;
      if (!eventDateRaw) eventDate = ev.startAt;
    }
  }

  if (!eventName) errors.eventName = "Nama event wajib diisi.";
  if (!eventLocation) errors.eventLocation = "Lokasi event wajib diisi.";
  if (Number.isNaN(eventDate.getTime())) errors.eventDate = "Tanggal event tidak valid.";

  const photoFile = formData.get("photo__file");
  if (photoFile instanceof File && photoFile.size > 0) {
    if (photoFile.size > 8 * 1024 * 1024) errors.photo = "Ukuran foto maksimal 8 MB.";
    if (!(photoFile.type || "").startsWith("image/")) errors.photo = "Berkas foto harus berupa gambar (JPG/PNG/WebP).";
  }

  if (Object.keys(errors).length) {
    return { ok: false, message: "Periksa kembali kolom yang ditandai.", errors };
  }

  // Deteksi & cegah pendaftaran ganda NIK pada event yang sama
  const existingNik = await prisma.kisOneDay.findFirst({
    where: {
      nik,
      status: { not: "dibatalkan" },
      ...(eventId ? { eventId } : { eventName }),
    },
    select: { id: true, registrationNumber: true, fullName: true, status: true, eventName: true },
  });

  if (existingNik) {
    return {
      ok: false,
      message: "NIK sudah terdaftar pada event ini. Pendaftaran hanya dilakukan satu kali per event.",
      duplicateWarning: `NIK ${nik} sudah terdaftar atas nama ${existingNik.fullName} (${existingNik.registrationNumber ?? "Draft"} · ${existingNik.status}) pada ${existingNik.eventName}. Kartu yang sama berlaku untuk seluruh hari event.`,
    };
  }

  let photoUrl: string | null = null;
  if (photoFile instanceof File && photoFile.size > 0) {
    photoUrl = await saveUploadFile(photoFile, `oneday-${nik.slice(-4)}`);
  }

  const approveNow = intent === "approve";
  const now = new Date();
  let createdId = "";

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const regNo = approveNow ? await generateOneDayRegNumber(tx, category || purpose) : null;
        const verifyToken = randomBytes(16).toString("hex");
        const status = approveNow ? "disetujui" : "draft";

        const row = await tx.kisOneDay.create({
          data: {
            registrationNumber: regNo,
            verifyToken,
            fullName,
            nik,
            ktaNumber: null,
            phone,
            email,
            birthPlace,
            birthDate,
            gender,
            bloodType,
            address,
            city,
            institution,
            category: category || null,
            purpose,
            eventId,
            eventDate,
            eventName,
            eventLocation,
            notes,
            photoUrl,
            status,
            registeredById: user.id,
            approvedById: approveNow ? user.id : null,
            approvedAt: approveNow ? now : null,
            issuedAt: approveNow ? now : null,
          },
        });

        if (approveNow && regNo) {
          await createPassesInTx(tx, row.id, regNo, eventId, eventDate, selectedDay);
        }

        await tx.kisStatusHistory.create({
          data: {
            kisOneDayId: row.id,
            fromStatus: null,
            toStatus: status,
            changedById: user.id,
            changedByName: user.name,
            notes: approveNow ? "Pendaftaran & persetujuan langsung di lokasi (One-Stop Service)." : "Disimpan sebagai draft.",
          },
        });

        return row;
      });
      createdId = created.id;
      break;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("Unique constraint") && attempt < 2) continue;
      return { ok: false, message: "Gagal menyimpan pendaftaran KIS One Day. Silakan coba lagi." };
    }
  }

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "create",
    entity: "kis-oneday",
    entityId: createdId,
    detail: `${approveNow ? "Mendaftarkan & menerbitkan" : "Menyimpan draft"} KIS One Day atas nama ${fullName}`,
  });

  revalidatePath("/admin/kis-oneday");
  if (approveNow) {
    redirect(`/admin/kis-oneday/cetak/${createdId}?issued=1`);
  }
  redirect(`/admin/kis-oneday?tab=data&saved=1`);
}

export async function approveKisOneDayAction(formData: FormData) {
  const user = await requireOneDayServe();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) redirect("/admin/kis-oneday");

  const existing = await prisma.kisOneDay.findUnique({ where: { id } });
  if (!existing || existing.status === "dibatalkan") redirect("/admin/kis-oneday");

  if (!existing.registrationNumber || existing.status === "draft") {
    const now = new Date();
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await prisma.$transaction(async (tx) => {
          const regNo = existing.registrationNumber ?? (await generateOneDayRegNumber(tx, existing.purpose));
          await tx.kisOneDay.update({
            where: { id },
            data: {
              registrationNumber: regNo,
              status: "disetujui",
              approvedById: user.id,
              approvedAt: existing.approvedAt ?? now,
              issuedAt: existing.issuedAt ?? now,
            },
          });
          await createPassesInTx(tx, id, regNo, existing.eventId, existing.eventDate);
          await tx.kisStatusHistory.create({
            data: {
              kisOneDayId: id,
              fromStatus: existing.status,
              toStatus: "disetujui",
              changedById: user.id,
              changedByName: user.name,
              notes: "Disetujui & diterbitkan oleh petugas.",
            },
          });
        });
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg.includes("Unique constraint") && attempt < 2) continue;
        throw err;
      }
    }

    await logAudit({
      userId: user.id,
      userName: user.name,
      action: "update",
      entity: "kis-oneday",
      entityId: id,
      detail: `Menyetujui & menerbitkan KIS One Day ${existing.fullName}`,
    });
  }

  revalidatePath("/admin/kis-oneday");
  redirect(`/admin/kis-oneday/cetak/${id}?issued=1`);
}

export async function completeKisOneDayAction(formData: FormData) {
  const user = await requireOneDayServe();
  const id = String(formData.get("id") ?? "").trim();
  const backTo = String(formData.get("backTo") ?? "/admin/kis-oneday?tab=data");
  if (!id) redirect("/admin/kis-oneday");

  const existing = await prisma.kisOneDay.findUnique({ where: { id } });
  if (!existing || existing.status !== "disetujui") redirect(backTo);

  await prisma.$transaction([
    prisma.kisOneDay.update({
      where: { id },
      data: { status: "selesai" },
    }),
    prisma.kisStatusHistory.create({
      data: {
        kisOneDayId: id,
        fromStatus: existing.status,
        toStatus: "selesai",
        changedById: user.id,
        changedByName: user.name,
        notes: "Kartu dicetak dan diserahkan kepada peserta.",
      },
    }),
  ]);

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "kis-oneday",
    entityId: id,
    detail: `Menyelesaikan pelayanan KIS One Day ${existing.registrationNumber ?? existing.fullName}`,
  });

  revalidatePath("/admin/kis-oneday");
  revalidatePath(`/admin/kis-oneday/cetak/${id}`);
  redirect(backTo);
}

export async function cancelKisOneDayAction(formData: FormData) {
  const user = await requireOneDayServe();
  const id = String(formData.get("id") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim() || "Dibatalkan oleh petugas/admin.";
  if (!id) redirect("/admin/kis-oneday");

  const existing = await prisma.kisOneDay.findUnique({ where: { id } });
  if (!existing) redirect("/admin/kis-oneday");

  // Petugas hanya boleh membatalkan draft miliknya; Admin boleh membatalkan status apa pun
  const isManager = can(user.role, "kis_oneday.manage");
  if (!isManager && (existing.status !== "draft" || existing.registeredById !== user.id)) {
    redirect("/admin/kis-oneday?denied=1");
  }

  await prisma.$transaction([
    prisma.kisOneDay.update({
      where: { id },
      data: { status: "dibatalkan" },
    }),
    prisma.kisStatusHistory.create({
      data: {
        kisOneDayId: id,
        fromStatus: existing.status,
        toStatus: "dibatalkan",
        changedById: user.id,
        changedByName: user.name,
        notes: reason,
      },
    }),
  ]);

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "kis-oneday",
    entityId: id,
    detail: `Membatalkan KIS One Day ${existing.registrationNumber ?? existing.fullName}: ${reason}`,
  });

  revalidatePath("/admin/kis-oneday");
  redirect("/admin/kis-oneday?tab=data&updated=1");
}

export async function deleteKisOneDayAdminAction(formData: FormData) {
  const user = await requireOneDayManage();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) redirect("/admin/kis-oneday");

  const existing = await prisma.kisOneDay.findUnique({ where: { id } });
  if (existing) {
    await prisma.kisOneDay.delete({ where: { id } });
    await logAudit({
      userId: user.id,
      userName: user.name,
      action: "delete",
      entity: "kis-oneday",
      entityId: id,
      detail: `Menghapus data KIS One Day ${existing.registrationNumber ?? existing.fullName}`,
    });
  }

  revalidatePath("/admin/kis-oneday");
  redirect("/admin/kis-oneday?tab=data&deleted=1");
}

export async function recordKisOneDayPrintAction(id: string, printType: "cetak" | "cetak-ulang" | "pdf") {
  const user = await requireOneDayServe();
  const existing = await prisma.kisOneDay.findUnique({ where: { id } });
  if (!existing) return { ok: false };

  const actualType = existing.printCount > 0 && printType === "cetak" ? "cetak-ulang" : printType;

  await prisma.$transaction([
    prisma.kisOneDay.update({
      where: { id },
      data: {
        printedAt: new Date(),
        printCount: { increment: 1 },
      },
    }),
    prisma.kisPrintHistory.create({
      data: {
        kisOneDayId: id,
        printedById: user.id,
        printedByName: user.name,
        printType: actualType,
      },
    }),
  ]);

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "kis-oneday",
    entityId: id,
    detail: `Mencetak (${actualType}) KIS One Day ${existing.registrationNumber ?? existing.fullName}`,
  });

  revalidatePath("/admin/kis-oneday");
  revalidatePath(`/admin/kis-oneday/cetak/${id}`);
  return { ok: true };
}

export async function recordKisOneDayBatchPrintAction(ids: string[], printType: "cetak" | "cetak-ulang" | "pdf") {
  const user = await requireOneDayServe();
  const uniqueIds = Array.from(new Set(ids)).filter(Boolean);
  if (uniqueIds.length === 0) return { ok: false };

  const items = await prisma.kisOneDay.findMany({
    where: { id: { in: uniqueIds }, registrationNumber: { not: null } },
    select: { id: true, printCount: true },
  });
  if (items.length === 0) return { ok: false };

  const now = new Date();
  await prisma.$transaction([
    ...items.map((item) =>
      prisma.kisOneDay.update({
        where: { id: item.id },
        data: { printedAt: now, printCount: { increment: 1 } },
      })
    ),
    ...items.map((item) =>
      prisma.kisPrintHistory.create({
        data: {
          kisOneDayId: item.id,
          printedById: user.id,
          printedByName: user.name,
          printType: item.printCount > 0 && printType === "cetak" ? "cetak-ulang" : printType,
        },
      })
    ),
  ]);

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "kis-oneday",
    detail: `Mencetak massal A4 (${printType}) sebanyak ${items.length} kartu KIS One Day`,
  });

  revalidatePath("/admin/kis-oneday");
  revalidatePath("/admin/kis-oneday/cetak-massal");
  return { ok: true, count: items.length };
}

export async function saveOneDayCardSettingsAction(
  _prev: OneDayActionState,
  formData: FormData
): Promise<OneDayActionState> {
  const user = await requireOneDayManage();
  const cardSize = String(formData.get("kis_oneday_card_size") ?? "a5");
  const orgName = String(formData.get("kis_oneday_org_name") ?? "IMI Provinsi Banten").trim();

  const entries: [string, string][] = [
    ["kis_oneday_card_size", cardSize === "idcard" || cardSize === "id1" ? cardSize : "a5"],
    ["kis_oneday_org_name", orgName || "IMI Provinsi Banten"],
  ];

  for (const [key, value] of entries) {
    await prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "pengaturan",
    detail: "Memperbarui pengaturan kartu KIS One Day",
  });

  revalidatePath("/admin/kis-oneday");
  return { ok: true, message: "Pengaturan kartu KIS One Day berhasil disimpan." };
}

export async function toggleKisOneDayActiveAction(formData: FormData) {
  const user = await requireOneDayManage();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) redirect("/admin/kis-oneday?tab=data");

  const existing = await prisma.kisOneDay.findUnique({
    where: { id },
    select: { id: true, fullName: true, registrationNumber: true, active: true, status: true },
  });
  if (!existing) redirect("/admin/kis-oneday?tab=data");

  const nextActive = !existing.active;
  await prisma.$transaction([
    prisma.kisOneDay.update({
      where: { id },
      data: { active: nextActive },
    }),
    prisma.kisOneDayPass.updateMany({
      where: { kisOneDayId: id },
      data: { active: nextActive },
    }),
    prisma.kisStatusHistory.create({
      data: {
        kisOneDayId: id,
        fromStatus: existing.status,
        toStatus: existing.status,
        changedById: user.id,
        changedByName: user.name,
        notes: nextActive ? "Kartu diaktifkan kembali oleh Admin." : "Kartu dinonaktifkan oleh Admin.",
      },
    }),
  ]);

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "kis-oneday",
    entityId: id,
    detail: `${nextActive ? "Mengaktifkan" : "Menonaktifkan"} KIS One Day ${existing.registrationNumber ?? existing.fullName}`,
  });

  revalidatePath("/admin/kis-oneday");
  redirect(`/admin/kis-oneday?tab=data&updated=1`);
}
