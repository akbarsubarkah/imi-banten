"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";

export type LicenseActionState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
};

function parseLicenseInput(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const licenseNumber = String(formData.get("licenseNumber") ?? "").trim();
  const validUntilRaw = String(formData.get("validUntil") ?? "").trim();

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Nama wajib diisi (minimal 2 karakter).";
  if (name.length > 120) errors.name = "Nama maksimal 120 karakter.";
  if (licenseNumber.length < 2) errors.licenseNumber = "No. Lisensi wajib diisi (minimal 2 karakter).";
  if (licenseNumber.length > 80) errors.licenseNumber = "No. Lisensi maksimal 80 karakter.";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(validUntilRaw)) {
    errors.validUntil = "Tanggal berlaku tidak valid.";
  }

  const validUntil = new Date(`${validUntilRaw}T00:00:00.000Z`);
  if (Number.isNaN(validUntil.getTime())) {
    errors.validUntil = "Tanggal berlaku tidak valid.";
  }

  return { name, licenseNumber, validUntil, errors };
}

export async function createLicenseAction(
  _prev: LicenseActionState,
  formData: FormData
): Promise<LicenseActionState> {
  const user = await requireUser();
  if (!can(user.role, "licenses.write")) {
    return { ok: false, message: "Anda tidak memiliki izin menambah data lisensi." };
  }

  const { name, licenseNumber, validUntil, errors } = parseLicenseInput(formData);
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Periksa kembali data yang diisi.", errors };
  }

  const created = await prisma.license.create({
    data: { name, licenseNumber, validUntil },
  });

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "create",
    entity: "license",
    entityId: created.id,
    detail: `Tambah lisensi ${created.licenseNumber} (${created.name})`,
  });

  revalidatePath("/admin/lisensi");
  revalidatePath("/lisensi");
  return { ok: true, message: "Data lisensi berhasil ditambahkan." };
}

export async function updateLicenseAction(
  _prev: LicenseActionState,
  formData: FormData
): Promise<LicenseActionState> {
  const user = await requireUser();
  if (!can(user.role, "licenses.write")) {
    return { ok: false, message: "Anda tidak memiliki izin mengubah data lisensi." };
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { ok: false, message: "ID lisensi tidak valid." };
  }

  const { name, licenseNumber, validUntil, errors } = parseLicenseInput(formData);
  if (Object.keys(errors).length > 0) {
    return { ok: false, message: "Periksa kembali data yang diisi.", errors };
  }

  const existing = await prisma.license.findUnique({ where: { id } });
  if (!existing) {
    return { ok: false, message: "Data lisensi tidak ditemukan." };
  }

  const updated = await prisma.license.update({
    where: { id },
    data: { name, licenseNumber, validUntil },
  });

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "license",
    entityId: updated.id,
    detail: `Perbarui lisensi ${updated.licenseNumber} (${updated.name})`,
  });

  revalidatePath("/admin/lisensi");
  revalidatePath("/lisensi");
  return { ok: true, message: "Data lisensi berhasil diperbarui." };
}

export async function deleteLicenseAction(id: string): Promise<LicenseActionState> {
  const user = await requireUser();
  if (!can(user.role, "licenses.write")) {
    return { ok: false, message: "Anda tidak memiliki izin menghapus data lisensi." };
  }

  const targetId = String(id ?? "").trim();
  if (!targetId) {
    return { ok: false, message: "ID lisensi tidak valid." };
  }

  const existing = await prisma.license.findUnique({ where: { id: targetId } });
  if (!existing) {
    return { ok: false, message: "Data lisensi tidak ditemukan." };
  }

  await prisma.license.delete({ where: { id: targetId } });

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "delete",
    entity: "license",
    entityId: targetId,
    detail: `Hapus lisensi ${existing.licenseNumber} (${existing.name})`,
  });

  revalidatePath("/admin/lisensi");
  revalidatePath("/lisensi");
  return { ok: true, message: "Data lisensi berhasil dihapus." };
}
