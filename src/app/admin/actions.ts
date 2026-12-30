"use server";

import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { saveUpload as saveUploadFile } from "@/lib/upload";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { can, isReadOnly, type Permission } from "@/lib/rbac";
import { OFFICIAL_PROVINCE_STAFF, OFFICIAL_STAFF_BIO, OFFICIAL_STAFF_PERIOD, PLACEHOLDER_STAFF_SLUGS } from "@/lib/official-staff";
import { createSession, destroySession, getCurrentUser, hashPassword, requireUser, verifyCredentials } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { getResource } from "@/lib/resources";
import { getKisActiveYear, kisTypeCode } from "@/lib/kis";
import { makeCode, slugifyId } from "@/lib/utils";

export type ActionState = { ok: boolean; message: string; errors?: Record<string, string> };


async function clientIp() {
  try {
    const h = await headers();
    return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  } catch {
    return "local";
  }
}

/* ---------------------------------- auth --------------------------------- */
export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const username = String(formData.get("username") ?? formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const ip = await clientIp();
  const limit = rateLimit(`login:${ip}`, 6, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { ok: false, message: `Terlalu banyak percobaan masuk. Coba lagi dalam ${Math.ceil(limit.retryAfter / 60)} menit.` };
  }
  if (!username || !password) {
    return { ok: false, message: "Username dan kata sandi wajib diisi." };
  }
  if (username.includes("@")) {
    return { ok: false, message: "Masukkan username, bukan alamat email." };
  }

  const user = await verifyCredentials(username, password);
  if (!user) {
    await logAudit({ userName: username || "tidak dikenal", action: "login", entity: "auth", detail: "Login gagal atau akun nonaktif" });
    return { ok: false, message: "Username atau kata sandi salah, atau akun dinonaktifkan." };
  }

  await createSession(user.id);
  await logAudit({ userId: user.id, userName: user.name, action: "login", entity: "auth", detail: `Login berhasil (${user.role})` });
  if (user.role === "petugas_scan_kis") redirect("/admin/scan-kis");
  if (user.role === "petugas_oneday") redirect("/admin/kis-oneday");
  redirect("/admin");
}

export async function logoutAction() {
  const user = await getCurrentUser();
  if (user) {
    await logAudit({ userId: user.id, userName: user.name, action: "logout", entity: "auth", detail: "Keluar dari dashboard" });
  }
  await destroySession();
  redirect("/admin/login");
}

/* -------------------------------- resources ------------------------------- */
function coerce(field: { type: string }, raw: FormDataEntryValue | null) {
  const value = raw == null ? "" : String(raw);
  switch (field.type) {
    case "number":
      return value.trim() === "" ? null : Number(value);
    case "date":
    case "datetime":
      return value.trim() === "" ? null : new Date(value);
    case "switch":
      return value === "on" || value === "true" || value === "1";
    default:
      return value.trim() === "" ? null : value;
  }
}

export async function saveResource(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const resourceKey = String(formData.get("__resource") ?? "");
  const resource = getResource(resourceKey);
  if (!resource) return { ok: false, message: "Resource tidak dikenal." };
  if (!can(user.role, resource.permission as Permission)) {
    return { ok: false, message: "Anda tidak memiliki izin untuk mengubah data ini." };
  }
  if (resource.superOnly && user.role !== "super_admin") {
    return { ok: false, message: "Hanya Super Admin yang dapat mengelola pengguna." };
  }

  const id = String(formData.get("__id") ?? "");
  const delegate = (prisma as unknown as Record<string, any>)[resource.model];
  const errors: Record<string, string> = {};
  const data: Record<string, unknown> = {};

  for (const field of resource.fields) {
    if (field.name === "entries") continue;

    if (field.type === "image" || field.type === "file") {
      const upload = formData.get(`${field.name}__file`);
      if (upload instanceof File && upload.size > 0) {
        if (upload.size > 8 * 1024 * 1024) {
          errors[field.name] = "Ukuran berkas maksimal 8 MB.";
          continue;
        }
        data[field.name] = await saveUploadFile(upload, field.name);
        continue;
      }
      const value = String(formData.get(field.name) ?? "").trim();
      if (value) data[field.name] = value;
      continue;
    }

    if (field.type === "password") {
      const value = String(formData.get(field.name) ?? "");
      if (value) {
        if (value.length < 8) {
          errors[field.name] = "Kata sandi minimal 8 karakter.";
        } else {
          data.passwordHash = await hashPassword(value);
        }
      } else if (!id) {
        errors[field.name] = "Kata sandi wajib diisi untuk akun baru.";
      }
      continue;
    }

    const value = coerce(field, formData.get(field.name));
    if (field.required && (value === null || value === "")) {
      errors[field.name] = `${field.label} wajib diisi.`;
      continue;
    }
    data[field.name] = value;
  }

  if (Object.keys(errors).length) {
    return { ok: false, message: "Periksa kembali kolom yang ditandai.", errors };
  }

  // Validasi tanggal & sinkronisasi lokasi agenda
  if (resource.key === "agenda") {
    const startAt = data.startAt instanceof Date ? data.startAt : null;
    const endAt = data.endAt instanceof Date ? data.endAt : null;
    const deadline = data.deadline instanceof Date ? data.deadline : null;

    if (startAt && endAt && endAt.getTime() < startAt.getTime()) {
      errors.endAt = "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.";
    }
    const agendaLimit = endAt ?? startAt;
    if (deadline && agendaLimit && deadline.getTime() > agendaLimit.getTime()) {
      errors.deadline = "Batas akhir pendaftaran tidak boleh melewati tanggal agenda.";
    }
    if (Object.keys(errors).length) {
      return { ok: false, message: "Periksa kembali kolom tanggal yang ditandai.", errors };
    }
    data.location = String(data.address ?? "").trim() || "-";
  }

  // Validasi username unik & sinkronisasi email internal untuk pengguna dashboard
  if (resource.key === "pengguna") {
    const uname = String(data.username ?? "").trim().toLowerCase();
    if (!uname || uname.length < 3 || /\s/.test(uname) || uname.includes("@")) {
      return {
        ok: false,
        message: "Periksa kembali kolom Username.",
        errors: { username: "Username minimal 3 karakter, tanpa spasi dan tanpa '@'." },
      };
    }
    const dupUser = await prisma.user.findFirst({
      where: { username: uname, ...(id ? { NOT: { id } } : {}) },
      select: { id: true },
    });
    if (dupUser) {
      return {
        ok: false,
        message: `Username "${uname}" sudah digunakan pengguna lain.`,
        errors: { username: "Username sudah terdaftar." },
      };
    }
    data.username = uname;
    if (!id) {
      const candidateEmail = `${uname}@imi-banten.local`;
      const dupEmail = await prisma.user.findUnique({ where: { email: candidateEmail }, select: { id: true } });
      data.email = dupEmail ? `${uname}-${Date.now()}@imi-banten.local` : candidateEmail;
    }
  }

  // Pastikan hanya ada satu akun Admin Utama (super_admin)
  if (resource.key === "pengguna" && data.role === "super_admin") {
    const existingSuper = await prisma.user.findFirst({
      where: { role: "super_admin", ...(id ? { NOT: { id } } : {}) },
      select: { id: true },
    });
    if (existingSuper) {
      return { ok: false, message: "Hanya boleh ada satu akun Admin Utama dalam sistem." };
    }
  }

  // slug otomatis
  if ("slug" in data && !data.slug) {
    const base = slugifyId(String(data.title ?? data.name ?? "item"));
    data.slug = base || `item-${Date.now()}`;
  }

  // kode pengajuan otomatis
  if (resource.key === "pendaftaran") {
    if (!data.code) data.code = makeCode("IMI");
    data.type = "event";
  }
  if (resource.key === "mitra" && !data.code) data.code = makeCode(data.type === "umkm" ? "UMK" : "SPN");

  // klasemen kejuaraan
  if (resource.key === "hasil") {
    const raw = String(formData.get("entries") ?? "");
    const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    const parsed = lines
      .map((line) => line.split("|").map((p) => p.trim()))
      .filter((parts) => parts.length >= 2)
      .map((parts) => ({
        position: Number(parts[0]) || 0,
        name: parts[1] ?? "",
        club: parts[2] || null,
        points: parts[3] ? Number(parts[3]) : null,
      }))
      .filter((e) => e.name);
    data.entries = { deleteMany: {}, create: parsed };
  }

  // Publikasi otomatis tanggal terbit
  if (resource.key === "berita" && data.published === true && !data.publishedAt) {
    data.publishedAt = new Date();
  }

  // Buang nilai null untuk kolom wajib yang punya nilai bawaan (mis. author).
  // Tanpa ini Prisma menolak nilai null pada kolom non-nullable.
  try {
    const model = Prisma.dmmf.datamodel.models.find((m) => m.name.toLowerCase() === resource.model.toLowerCase());
    if (model) {
      for (const field of model.fields) {
        if (
          field.name in data &&
          data[field.name] === null &&
          field.isRequired &&
          field.hasDefaultValue
        ) {
          delete data[field.name];
        }
      }
    }
  } catch {
    // DMMF tidak tersedia — lanjutkan tanpa pembersihan.
  }

  try {
    let saved;
    if (id) {
      saved = await delegate.update({ where: { id }, data });
      await logAudit({ userId: user.id, userName: user.name, action: "update", entity: resource.key, entityId: id, detail: `Memperbarui ${resource.singular}` });
    } else {
      saved = await delegate.create({ data });
      await logAudit({ userId: user.id, userName: user.name, action: "create", entity: resource.key, entityId: saved.id, detail: `Menambah ${resource.singular}` });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal menyimpan data.";
    if (message.includes("Unique constraint")) {
      return { ok: false, message: "Slug atau kode sudah dipakai. Gunakan nilai lain." };
    }
    return { ok: false, message: `Gagal menyimpan: ${message.slice(0, 140)}` };
  }

  revalidatePath(`/admin/${resource.key}`);
  if (resource.key === "agenda") revalidatePath("/agenda");
  revalidatePath("/mitra");
  revalidatePath("/");
  redirect(`/admin/${resource.key}?saved=1`);
}

export async function deleteResource(formData: FormData) {
  const user = await requireUser();
  const resourceKey = String(formData.get("__resource") ?? "");
  const id = String(formData.get("__id") ?? "");
  const resource = getResource(resourceKey);
  if (!resource || !id) redirect("/admin");
  if (!can(user.role, resource.permission as Permission)) redirect("/admin?denied=1");

  const delegate = (prisma as unknown as Record<string, any>)[resource.model];
  try {
    await delegate.delete({ where: { id } });
    await logAudit({ userId: user.id, userName: user.name, action: "delete", entity: resource.key, entityId: id, detail: `Menghapus ${resource.singular}` });
  } catch {
    // relasi mungkin menahan penghapusan
  }
  revalidatePath(`/admin/${resource.key}`);
  revalidatePath("/");
  redirect(`/admin/${resource.key}?deleted=1`);
}

export async function quickStatusAction(formData: FormData) {
  const user = await requireUser();
  const resourceKey = String(formData.get("__resource") ?? "");
  const id = String(formData.get("__id") ?? "");
  const status = String(formData.get("__status") ?? "");
  const resource = getResource(resourceKey);
  if (!resource || !id || !status) redirect("/admin");
  if (!can(user.role, resource.permission as Permission)) redirect("/admin?denied=1");

  const delegate = (prisma as unknown as Record<string, any>)[resource.model];
  await delegate.update({ where: { id }, data: { status } });
  await logAudit({ userId: user.id, userName: user.name, action: "update", entity: resource.key, entityId: id, detail: `Mengubah status menjadi ${status}` });
  revalidatePath(`/admin/${resource.key}`);
  redirect(`/admin/${resource.key}?updated=1`);
}


/* ----------------------------- pengajuan KIS ----------------------------- */
async function nextKisNumber(category?: string | null) {
  const year = getKisActiveYear();
  const typeCode = kisTypeCode(category);
  const prefix = `KIS-BTN-${year}-${typeCode}-`;
  const existing = await prisma.registration.findMany({
    where: { kisNumber: { startsWith: prefix } },
    select: { kisNumber: true },
  });
  let maxSeq = 0;
  for (const row of existing) {
    const seq = Number(row.kisNumber?.slice(prefix.length) ?? 0);
    if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export async function createKisByAdmin(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) {
    return { ok: false, message: "Anda tidak memiliki izin membuat kartu KIS." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const nik = String(formData.get("nik") ?? "").replace(/\D/g, "");
  const ktaNumber = String(formData.get("ktaNumber") ?? "").trim();
  const birthPlace = String(formData.get("birthPlace") ?? "").trim();
  const birthDate = String(formData.get("birthDate") ?? "").trim();
  const gender = String(formData.get("gender") ?? "Laki-laki").trim();
  const bloodType = String(formData.get("bloodType") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const club = String(formData.get("club") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || `pemohon-${Date.now()}@imi-banten.local`;
  const phone = String(formData.get("phone") ?? "").trim() || "-";
  const categoryCode = String(formData.get("category") ?? "").trim();
  const licenseNo = String(formData.get("licenseNo") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const issueNow = formData.get("issueNow") === "1" || formData.get("issueNow") === "on";

  const errors: Record<string, string> = {};
  if (name.length < 3) errors.name = "Nama minimal 3 karakter.";
  if (nik && nik.length !== 16) errors.nik = "NIK harus tepat 16 digit angka.";
  if (!ktaNumber) errors.ktaNumber = "No. KTA IMI wajib diisi.";
  if (!birthPlace) errors.birthPlace = "Tempat lahir wajib diisi.";
  if (!birthDate) errors.birthDate = "Tanggal lahir wajib diisi.";
  if (!address) errors.address = "Alamat wajib diisi.";
  if (!categoryCode) errors.category = "Pilih jenis KIS.";

  const { findKisCategory } = await import("@/lib/kis");
  const category = findKisCategory(categoryCode);
  if (!category) errors.category = "Jenis KIS tidak valid.";

  const photoFile = formData.get("photo");
  if (!(photoFile instanceof File) || photoFile.size === 0) {
    errors.photo = "Pas foto 3×4 wajib diunggah.";
  } else {
    if (photoFile.size > 8 * 1024 * 1024) errors.photo = "Ukuran foto maksimal 8 MB.";
    if (!(photoFile.type || "").startsWith("image/")) errors.photo = "Pas foto harus berupa gambar.";
  }

  if (Object.keys(errors).length) {
    return { ok: false, message: "Periksa kembali kolom yang ditandai.", errors };
  }

  const code = makeCode("KIS");
  const unique = String(Math.floor(Math.random() * 900) + 100);
  let photoUrl: string | null = null;
  if (photoFile instanceof File && photoFile.size > 0) {
    photoUrl = await saveUploadFile(photoFile, `foto-${code}`);
  }

  const kisNumber = issueNow ? await nextKisNumber(categoryCode) : null;

  const created = await prisma.registration.create({
    data: {
      code,
      type: "kis",
      name,
      email,
      phone,
      club: club || null,
      category: category!.code,
      licenseNo: licenseNo || null,
      notes: notes || null,
      nik: nik || null,
      ktaNumber: ktaNumber || null,
      birthPlace,
      birthDate,
      gender,
      bloodType: bloodType || null,
      address,
      city: city || null,
      photo: photoUrl,
      amount: category!.price,
      paymentCode: unique,
      paymentStatus: issueNow ? "terverifikasi" : "belum-bayar",
      paidAt: issueNow ? new Date() : null,
      status: issueNow ? "disetujui" : "baru",
      kisNumber,
    },
  });

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "create",
    entity: "kis",
    entityId: created.id,
    detail: kisNumber ? `Membuat & menerbitkan KIS ${kisNumber} (${name})` : `Membuat pengajuan KIS ${code} (${name})`,
  });

  revalidatePath("/admin/kis");
  revalidatePath("/admin/pendaftaran");
  revalidatePath("/lacak");

  if (issueNow) {
    redirect(`/kis/cetak/${code}`);
  }
  redirect("/admin/kis?created=1");
}

export async function updateKisByAdmin(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) {
    return { ok: false, message: "Anda tidak memiliki izin mengubah data KIS." };
  }

  const id = String(formData.get("__id") ?? "").trim();
  if (!id) return { ok: false, message: "Data KIS tidak ditemukan." };

  const existing = await prisma.registration.findUnique({ where: { id } });
  if (!existing) return { ok: false, message: "Data KIS tidak ditemukan." };

  const name = String(formData.get("name") ?? "").trim();
  const nik = String(formData.get("nik") ?? "").replace(/\D/g, "");
  const ktaNumber = String(formData.get("ktaNumber") ?? "").trim();
  const birthPlace = String(formData.get("birthPlace") ?? "").trim();
  const birthDate = String(formData.get("birthDate") ?? "").trim();
  const gender = String(formData.get("gender") ?? "Laki-laki").trim();
  const bloodType = String(formData.get("bloodType") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const club = String(formData.get("club") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || existing.email;
  const phone = String(formData.get("phone") ?? "").trim() || existing.phone;
  const categoryCode = String(formData.get("category") ?? "").trim();
  const licenseNo = String(formData.get("licenseNo") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const issueNow = formData.get("issueNow") === "1" || formData.get("issueNow") === "on";

  const errors: Record<string, string> = {};
  if (name.length < 3) errors.name = "Nama minimal 3 karakter.";
  if (nik && nik.length !== 16) errors.nik = "NIK harus tepat 16 digit angka.";
  if (!ktaNumber) errors.ktaNumber = "No. KTA IMI wajib diisi.";
  if (!birthPlace) errors.birthPlace = "Tempat lahir wajib diisi.";
  if (!birthDate) errors.birthDate = "Tanggal lahir wajib diisi.";
  if (!address) errors.address = "Alamat wajib diisi.";

  const { findKisCategory } = await import("@/lib/kis");
  const category = findKisCategory(categoryCode);
  if (!category) errors.category = "Jenis KIS tidak valid.";

  const photoFile = formData.get("photo");
  if (photoFile instanceof File && photoFile.size > 0) {
    if (photoFile.size > 8 * 1024 * 1024) errors.photo = "Ukuran foto maksimal 8 MB.";
    if (!(photoFile.type || "").startsWith("image/")) errors.photo = "Pas foto harus berupa gambar.";
  } else if (!existing.photo) {
    errors.photo = "Pas foto 3×4 wajib diunggah.";
  }

  if (Object.keys(errors).length) {
    return { ok: false, message: "Periksa kembali kolom yang ditandai.", errors };
  }

  let photoUrl = existing.photo;
  if (photoFile instanceof File && photoFile.size > 0) {
    photoUrl = await saveUploadFile(photoFile, `foto-${existing.code}`);
  }

  let kisNumber = existing.kisNumber;
  let paymentStatus = existing.paymentStatus;
  let paidAt = existing.paidAt;
  let status = existing.status;

  if (issueNow && !kisNumber) {
    kisNumber = await nextKisNumber(categoryCode);
    paymentStatus = "terverifikasi";
    paidAt = paidAt ?? new Date();
    status = "disetujui";
  }

  await prisma.registration.update({
    where: { id },
    data: {
      type: "kis",
      name,
      email,
      phone,
      club: club || null,
      category: category!.code,
      licenseNo: licenseNo || null,
      notes: notes || null,
      nik: nik || null,
      ktaNumber: ktaNumber || null,
      birthPlace,
      birthDate,
      gender,
      bloodType: bloodType || null,
      address,
      city: city || null,
      photo: photoUrl,
      amount: category!.price,
      paymentStatus,
      paidAt,
      status,
      kisNumber,
    },
  });

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "update",
    entity: "kis",
    entityId: id,
    detail: `Memperbarui data KIS ${existing.code} (${name})`,
  });

  revalidatePath("/admin/kis");
  revalidatePath(`/kis/cetak/${existing.code}`);
  revalidatePath("/lacak");

  if (issueNow && kisNumber) {
    redirect(`/kis/cetak/${existing.code}`);
  }
  redirect("/admin/kis?saved=1");
}

export async function verifyKisPayment(formData: FormData) {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) redirect("/admin?denied=1");
  const id = String(formData.get("__id") ?? "");
  if (!id) redirect("/admin/kis");

  await prisma.registration.update({
    where: { id },
    data: { paymentStatus: "terverifikasi", paidAt: new Date(), status: "diproses" },
  });
  await logAudit({ userId: user.id, userName: user.name, action: "update", entity: "kis", entityId: id, detail: "Memverifikasi pembayaran KIS" });
  revalidatePath("/admin/kis");
  revalidatePath("/lacak");
  redirect("/admin/kis?verified=1");
}

export async function rejectKisPayment(formData: FormData) {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) redirect("/admin?denied=1");
  const id = String(formData.get("__id") ?? "");
  if (!id) redirect("/admin/kis");

  await prisma.registration.update({
    where: { id },
    data: { paymentStatus: "ditolak" },
  });
  await logAudit({ userId: user.id, userName: user.name, action: "update", entity: "kis", entityId: id, detail: "Menolak bukti pembayaran KIS" });
  revalidatePath("/admin/kis");
  revalidatePath("/lacak");
  redirect("/admin/kis?rejected=1");
}

export async function issueKisNumber(formData: FormData) {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) redirect("/admin?denied=1");
  const id = String(formData.get("__id") ?? "");
  if (!id) redirect("/admin/kis");

  const reg = await prisma.registration.findUnique({ where: { id } });
  if (!reg) redirect("/admin/kis");
  if (reg.paymentStatus !== "terverifikasi") redirect("/admin/kis?needpay=1");

  const number = await nextKisNumber(reg.category);

  await prisma.registration.update({
    where: { id },
    data: { kisNumber: number, status: "disetujui" },
  });
  await logAudit({ userId: user.id, userName: user.name, action: "update", entity: "kis", entityId: id, detail: `Menerbitkan KIS ${number}` });
  revalidatePath("/admin/kis");
  revalidatePath("/lacak");
  redirect("/admin/kis?issued=1");
}

function extractStoredFileId(url: string | null | undefined) {
  if (!url || !url.startsWith("/api/uploads/")) return null;
  const raw = url.slice("/api/uploads/".length).split("?")[0] ?? "";
  return raw.replace(/\.[a-z0-9]{1,8}$/i, "") || null;
}

export async function deleteKisApplication(formData: FormData) {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) redirect("/admin?denied=1");
  const id = String(formData.get("__id") ?? "");
  if (!id) redirect("/admin/kis");

  const existing = await prisma.registration.findUnique({ where: { id } });
  if (!existing || (existing.type !== "kis" && !existing.code.startsWith("KIS-"))) {
    redirect("/admin/kis");
  }

  await prisma.registration.delete({ where: { id } });

  const fileIds = [extractStoredFileId(existing.photo), extractStoredFileId(existing.paymentProof)].filter(
    (v): v is string => Boolean(v)
  );
  if (fileIds.length > 0) {
    try {
      await prisma.storedFile.deleteMany({ where: { id: { in: fileIds } } });
    } catch {
      // Abaikan jika berkas sudah tidak ada
    }
  }

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "delete",
    entity: "kis",
    entityId: id,
    detail: `Menghapus pengajuan KIS ${existing.code} (${existing.name})`,
  });

  revalidatePath("/admin/kis");
  revalidatePath("/admin");
  revalidatePath("/lacak");
  redirect("/admin/kis?deleted=1");
}

/* -------------------------------- settings -------------------------------- */
export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const tStart = performance.now();
  const user = await requireUser();
  if (!can(user.role, "settings.write")) {
    return { ok: false, message: "Anda tidak memiliki izin mengubah pengaturan." };
  }
  const entries: [string, string][] = [];
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("__") || key.endsWith("__file")) continue;
    entries.push([key, String(value)]);
  }

  let uploadMs = Number(formData.get("__uploadMs") ?? 0) || 0;
  const adVideoFile = formData.get("intro_ad_video__file");
  if (adVideoFile instanceof File && adVideoFile.size > 0) {
    if (adVideoFile.size > 20 * 1024 * 1024) {
      return { ok: false, message: "Ukuran video iklan maksimal 20 MB." };
    }
    const tUpload = performance.now();
    const uploadedUrl = await saveUploadFile(adVideoFile, "iklan-intro");
    uploadMs += Math.round(performance.now() - tUpload);
    const idx = entries.findIndex(([k]) => k === "intro_ad_video");
    if (idx >= 0) {
      entries[idx] = ["intro_ad_video", uploadedUrl];
    } else {
      entries.push(["intro_ad_video", uploadedUrl]);
    }
  }

  const tDbStart = performance.now();
  await Promise.all(
    entries.map(([key, value]) =>
      prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
    )
  );
  const dbMs = Math.round(performance.now() - tDbStart);

  await logAudit({ userId: user.id, userName: user.name, action: "update", entity: "settings", detail: `Memperbarui ${entries.length} pengaturan situs` });
  revalidateTag("site-settings");
  revalidatePath("/", "layout");
  revalidatePath("/admin/pengaturan");

  const totalMs = Math.round(performance.now() - tStart);
  console.info(`[saveSettings] entries=${entries.length} uploadMs=${uploadMs}ms dbMs=${dbMs}ms totalMs=${totalMs}ms`);

  const timingNote =
    uploadMs > 0
      ? ` (Upload: ${(uploadMs / 1000).toFixed(2)} dtk · Database: ${(dbMs / 1000).toFixed(2)} dtk)`
      : ` (Database: ${(dbMs / 1000).toFixed(2)} dtk)`;

  return { ok: true, message: `Pengaturan tersimpan dan langsung diterapkan pada situs.${timingNote}` };
}

export async function changeOwnPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword) {
    return { ok: false, message: "Kata sandi saat ini wajib diisi." };
  }
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, passwordHash: true },
  });
  if (!dbUser || !(await bcrypt.compare(currentPassword, dbUser.passwordHash))) {
    return { ok: false, message: "Kata sandi saat ini tidak sesuai." };
  }
  if (password.length < 8) {
    return { ok: false, message: "Kata sandi baru minimal 8 karakter." };
  }
  if (password !== confirmPassword) {
    return { ok: false, message: "Konfirmasi kata sandi baru tidak cocok." };
  }

  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
  await logAudit({ userId: user.id, userName: user.name, action: "update", entity: "user", entityId: user.id, detail: "Memperbarui kata sandi sendiri" });
  return { ok: true, message: "Kata sandi berhasil diperbarui." };
}

export async function syncOfficialStaffAction() {
  const user = await requireUser();
  if (!can(user.role, "staff.write") || isReadOnly(user.role)) {
    redirect("/admin/pengurus?denied=1");
  }

  await prisma.staff.deleteMany({
    where: { slug: { in: PLACEHOLDER_STAFF_SLUGS } },
  });

  for (const s of OFFICIAL_PROVINCE_STAFF) {
    await prisma.staff.upsert({
      where: { slug: s.slug },
      update: {
        name: s.name,
        position: s.position,
        bidang: s.bidang,
        order: s.order,
        period: OFFICIAL_STAFF_PERIOD,
        bio: OFFICIAL_STAFF_BIO,
        published: true,
      },
      create: {
        ...s,
        photo: null,
        period: OFFICIAL_STAFF_PERIOD,
        bio: OFFICIAL_STAFF_BIO,
        published: true,
      },
    });
  }

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "sync",
    entity: "staff",
    detail: `Menyinkronkan ${OFFICIAL_PROVINCE_STAFF.length} pengurus provinsi (SK 065/IMI/KEP/IV/2024)`,
  });

  revalidatePath("/admin/pengurus");
  revalidatePath("/profil");
  redirect("/admin/pengurus?synced=1");
}

