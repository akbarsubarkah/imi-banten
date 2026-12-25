"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashPassword, requirePermission } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { ActionState } from "./actions";

const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;

async function requireAdminUtama() {
  const user = await requirePermission("officers.manage");
  if (user.role !== "super_admin") {
    throw new Error("Akses ditolak: hanya Admin Utama yang dapat mengelola petugas.");
  }
  return user;
}

export async function createOfficerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdminUtama();
  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name) return { ok: false, message: "Nama petugas wajib diisi." };
  if (!USERNAME_RE.test(username)) {
    return {
      ok: false,
      message: "Username harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).",
    };
  }
  if (password.length < 8) {
    return { ok: false, message: "Kata sandi minimal 8 karakter." };
  }

  const email = `${username}@petugas.imi-banten.local`;
  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, message: "Username sudah digunakan. Pilih username lain." };
  }

  const passwordHash = await hashPassword(password);
  const created = await prisma.user.create({
    data: {
      name,
      username,
      email,
      passwordHash,
      role: "petugas_scan_kis",
      active: true,
    },
  });

  await logAudit({
    userId: admin.id,
    userName: admin.name,
    action: "create",
    entity: "petugas",
    entityId: created.id,
    detail: `Menambah petugas pemeriksaan ${name} (@${username})`,
  });

  revalidatePath("/admin/petugas");
  return { ok: true, message: `Petugas ${name} (@${username}) berhasil ditambahkan.` };
}

export async function updateOfficerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdminUtama();
  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();

  if (!id) return { ok: false, message: "ID petugas tidak ditemukan." };
  if (!name) return { ok: false, message: "Nama petugas wajib diisi." };
  if (!USERNAME_RE.test(username)) {
    return {
      ok: false,
      message: "Username harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).",
    };
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.role !== "petugas_scan_kis") {
    return { ok: false, message: "Akun petugas tidak ditemukan." };
  }

  const conflict = await prisma.user.findFirst({
    where: { username, NOT: { id } },
    select: { id: true },
  });
  if (conflict) {
    return { ok: false, message: "Username sudah dipakai akun lain." };
  }

  const nextEmail = target.email.endsWith("@petugas.imi-banten.local")
    ? `${username}@petugas.imi-banten.local`
    : target.email;

  await prisma.user.update({
    where: { id },
    data: { name, username, email: nextEmail },
  });

  await logAudit({
    userId: admin.id,
    userName: admin.name,
    action: "update",
    entity: "petugas",
    entityId: id,
    detail: `Memperbarui petugas ${name} (@${username})`,
  });

  revalidatePath("/admin/petugas");
  return { ok: true, message: `Data petugas ${name} (@${username}) berhasil diperbarui.` };
}

export async function resetOfficerPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdminUtama();
  const id = String(formData.get("id") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!id) return { ok: false, message: "ID petugas tidak ditemukan." };
  if (password.length < 8) {
    return { ok: false, message: "Kata sandi baru minimal 8 karakter." };
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.role !== "petugas_scan_kis") {
    return { ok: false, message: "Akun petugas tidak ditemukan." };
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.update({
    where: { id },
    data: { passwordHash },
  });

  await logAudit({
    userId: admin.id,
    userName: admin.name,
    action: "update",
    entity: "petugas",
    entityId: id,
    detail: `Mengganti kata sandi petugas ${target.name} (@${target.username ?? target.email})`,
  });

  revalidatePath("/admin/petugas");
  return { ok: true, message: `Kata sandi ${target.name} berhasil diganti.` };
}

export async function toggleOfficerActiveAction(formData: FormData) {
  const admin = await requireAdminUtama();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.role !== "petugas_scan_kis") return;

  const nextActive = !target.active;
  await prisma.user.update({
    where: { id },
    data: { active: nextActive },
  });

  await logAudit({
    userId: admin.id,
    userName: admin.name,
    action: "update",
    entity: "petugas",
    entityId: id,
    detail: `${nextActive ? "Mengaktifkan" : "Menonaktifkan"} petugas ${target.name} (@${target.username ?? target.email})`,
  });

  revalidatePath("/admin/petugas");
}
