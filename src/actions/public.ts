"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { makeCode } from "@/lib/utils";
import { findKisCategory } from "@/lib/kis";
import { MAX_UPLOAD_BYTES, saveUpload } from "@/lib/upload";
import { rateLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";

export type FormState = {
  ok: boolean;
  message: string;
  code?: string;
  errors?: Record<string, string>;
  // dipakai alur KIS
  fee?: number;
  unique?: string;
  total?: number;
  categoryLabel?: string;
};


async function ip() {
  try {
    const h = await headers();
    return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  } catch {
    return "local";
  }
}

const person = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter").max(80),
  email: z.string().trim().email("Format email tidak valid").max(120),
  phone: z.string().trim().min(8, "Nomor telepon minimal 8 digit").max(24),
  club: z.string().trim().max(100).optional().default(""),
  notes: z.string().trim().max(600).optional().default(""),
});

function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

/* ------------------------------- pendaftaran ------------------------------ */
const registrationSchema = person.extend({
  eventId: z.string().trim().optional().default(""),
  category: z.string().trim().min(2, "Pilih minimal satu kelas / kategori").max(500),
  licenseNo: z.string().trim().max(40).optional().default(""),
  consent: z.string().optional(),
});

export async function submitRegistration(_prev: FormState, formData: FormData): Promise<FormState> {
  const key = `reg:${await ip()}`;
  const limit = rateLimit(key, 6, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { ok: false, message: `Terlalu banyak pengiriman. Coba lagi dalam ${limit.retryAfter} detik.` };
  }
  if (formData.get("_honey")) return { ok: true, message: "Terima kasih." };

  const textEntries: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string") textEntries[k] = v;
  }

  const parsed = registrationSchema.safeParse(textEntries);
  if (!parsed.success) {
    return { ok: false, message: "Periksa kembali data yang diisi.", errors: fieldErrors(parsed.error) };
  }
  if (!parsed.data.consent) {
    return { ok: false, message: "Persetujuan penggunaan data wajib dicentang.", errors: { consent: "Wajib disetujui" } };
  }

  const proofFile = formData.get("proof");
  if (!(proofFile instanceof File) || proofFile.size === 0) {
    return {
      ok: false,
      message: "Bukti transfer wajib diunggah untuk menyelesaikan pendaftaran event.",
      errors: { proof: "Bukti transfer wajib diunggah" },
    };
  }
  if (proofFile.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      message: "Ukuran berkas bukti transfer maksimal 8 MB.",
      errors: { proof: "Ukuran maksimal 8 MB" },
    };
  }
  const proofType = proofFile.type || "";
  if (!proofType.startsWith("image/") && proofType !== "application/pdf") {
    return {
      ok: false,
      message: "Bukti transfer harus berupa gambar (JPG/PNG/WebP) atau PDF.",
      errors: { proof: "Format harus gambar atau PDF" },
    };
  }

  let eventTitle = "Pendaftaran umum";
  let eventFee: number | null = null;
  if (parsed.data.eventId) {
    const event = await prisma.event.findUnique({ where: { id: parsed.data.eventId }, select: { title: true, registrationOpen: true, registrationFee: true } });
    if (!event) return { ok: false, message: "Agenda yang dipilih tidak ditemukan." };
    if (!event.registrationOpen) return { ok: false, message: "Pendaftaran untuk agenda ini sudah ditutup." };
    eventTitle = event.title;
    eventFee = event.registrationFee ?? null;
  }

  const code = makeCode("IMI");
  const proofUrl = await saveUpload(proofFile, `bukti-event-${code}`);
  const classCount = Math.max(
    1,
    parsed.data.category
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean).length
  );
  const totalFee = eventFee != null ? eventFee * classCount : null;

  await prisma.registration.create({
    data: {
      code,
      type: "event",
      eventId: parsed.data.eventId || null,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      club: parsed.data.club || null,
      category: parsed.data.category || null,
      licenseNo: parsed.data.licenseNo || null,
      notes: parsed.data.notes ? `${parsed.data.notes}\n\n[Agenda: ${eventTitle}]` : `[Agenda: ${eventTitle}]`,
      amount: totalFee,
      paymentProof: proofUrl,
      paymentStatus: "menunggu-verifikasi",
      status: "baru",
    },
  });
  revalidatePath("/admin/pendaftaran");
  return {
    ok: true,
    message: "Pendaftaran & bukti transfer diterima. Simpan kode berikut untuk melacak status verifikasi.",
    code,
  };
}

/* --------------------------------- layanan -------------------------------- */
const serviceSchema = person.extend({
  type: z.enum(["lisensi", "klub"]),
  category: z.string().trim().max(80).optional().default(""),
  licenseNo: z.string().trim().max(40).optional().default(""),
  consent: z.string().optional(),
});

export async function submitServiceRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const key = `svc:${await ip()}`;
  const limit = rateLimit(key, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { ok: false, message: `Terlalu banyak pengiriman. Coba lagi dalam ${limit.retryAfter} detik.` };
  }
  if (formData.get("_honey")) return { ok: true, message: "Terima kasih." };

  const parsed = serviceSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Periksa kembali data yang diisi.", errors: fieldErrors(parsed.error) };
  }
  if (!parsed.data.consent) {
    return { ok: false, message: "Persetujuan penggunaan data wajib dicentang.", errors: { consent: "Wajib disetujui" } };
  }

  const code = makeCode("IMI");
  await prisma.registration.create({
    data: {
      code,
      type: parsed.data.type,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      club: parsed.data.club || null,
      category: parsed.data.category || null,
      licenseNo: parsed.data.licenseNo || null,
      notes: parsed.data.notes || null,
      status: "baru",
    },
  });
  revalidatePath("/admin/pendaftaran");
  return {
    ok: true,
    message: "Permohonan diterima. Simpan kode berikut untuk melacak status.",
    code,
  };
}


/* ------------------------- KIS (Kartu Izin Start) ------------------------- */
const kisSchema = person.extend({
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, "NIK harus tepat 16 digit angka"),
  ktaNumber: z.string().trim().min(3, "No. KTA IMI wajib diisi").max(40, "No. KTA maksimal 40 karakter"),
  birthPlace: z.string().trim().min(2, "Tempat lahir wajib diisi").max(60),
  birthDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal lahir tidak valid"),
  gender: z.enum(["Laki-laki", "Perempuan"]),
  bloodType: z.string().trim().min(1, "Pilih golongan darah").max(5),
  address: z.string().trim().min(5, "Alamat lengkap minimal 5 karakter").max(220),
  city: z.string().trim().min(2, "Pilih kabupaten/kota").max(60),
  category: z.string().trim().min(2, "Pilih jenis KIS"),
  licenseNo: z.string().trim().max(40).optional().default(""),
  consent: z.string().optional(),
});

export async function submitKis(_prev: FormState, formData: FormData): Promise<FormState> {
  const key = `kis:${await ip()}`;
  const limit = rateLimit(key, 8, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { ok: false, message: `Terlalu banyak pengiriman. Coba lagi dalam ${limit.retryAfter} detik.` };
  }
  if (formData.get("_honey")) return { ok: true, message: "Terima kasih." };

  const textEntries: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string") textEntries[k] = v;
  }

  const parsed = kisSchema.safeParse(textEntries);
  if (!parsed.success) {
    return { ok: false, message: "Periksa kembali data identitas yang diisi.", errors: fieldErrors(parsed.error) };
  }
  if (!parsed.data.consent) {
    return { ok: false, message: "Persetujuan penggunaan data wajib dicentang.", errors: { consent: "Wajib disetujui" } };
  }

  const category = findKisCategory(parsed.data.category);
  if (!category) {
    return { ok: false, message: "Jenis KIS tidak dikenal. Pilih dari daftar yang tersedia.", errors: { category: "Pilih jenis KIS" } };
  }

  const photoFile = formData.get("photo");
  if (!(photoFile instanceof File) || photoFile.size === 0) {
    return { ok: false, message: "Pas foto 3×4 wajib diunggah.", errors: { photo: "Pas foto wajib diunggah" } };
  }
  if (photoFile.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: "Ukuran pas foto maksimal 8 MB.", errors: { photo: "Maksimal 8 MB" } };
  }
  if (!(photoFile.type || "").startsWith("image/")) {
    return { ok: false, message: "Pas foto harus berupa berkas gambar (JPG/PNG/WebP).", errors: { photo: "Harus gambar" } };
  }

  // Cegah transaksi ganda jika pengguna mengirim ulang pengajuan yang sama dalam 15 detik terakhir
  const recentDup = await prisma.registration.findFirst({
    where: {
      type: "kis",
      nik: parsed.data.nik,
      category: category.code,
      paymentStatus: "belum-bayar",
      createdAt: { gte: new Date(Date.now() - 15_000) },
    },
    orderBy: { createdAt: "desc" },
  });
  if (recentDup) {
    const dupUnique = recentDup.paymentCode ?? "000";
    const dupFee = recentDup.amount ?? category.price;
    return {
      ok: true,
      message: "Pengajuan KIS dibuat. Selesaikan pembayaran sesuai instruksi berikut.",
      code: recentDup.code,
      fee: dupFee,
      unique: dupUnique,
      total: dupFee + Number(dupUnique),
      categoryLabel: category.label,
    };
  }

  // Kode unik 3 digit untuk rekonsiliasi transfer (100–999).
  const unique = String(Math.floor(Math.random() * 900) + 100);
  const code = makeCode("KIS");

  let photoUrl: string | null = null;
  if (photoFile instanceof File && photoFile.size > 0) {
    photoUrl = await saveUpload(photoFile, `foto-${code}`);
  }

  await prisma.registration.create({
    data: {
      code,
      type: "kis",
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      club: parsed.data.club || null,
      category: category.code,
      licenseNo: parsed.data.licenseNo || null,
      notes: parsed.data.notes || null,
      nik: parsed.data.nik,
      ktaNumber: parsed.data.ktaNumber || null,
      birthPlace: parsed.data.birthPlace,
      birthDate: parsed.data.birthDate,
      gender: parsed.data.gender,
      bloodType: parsed.data.bloodType,
      address: parsed.data.address,
      city: parsed.data.city,
      photo: photoUrl,
      status: "baru",
      amount: category.price,
      paymentCode: unique,
      paymentStatus: "belum-bayar",
    },
  });
  revalidatePath("/admin/kis");
  revalidatePath("/admin/pendaftaran");

  return {
    ok: true,
    message: "Pengajuan KIS dibuat. Selesaikan pembayaran sesuai instruksi berikut.",
    code,
    fee: category.price,
    unique,
    total: category.price + Number(unique),
    categoryLabel: category.label,
  };
}

export async function uploadPaymentProof(_prev: FormState, formData: FormData): Promise<FormState> {
  const key = `kisproof:${await ip()}`;
  const limit = rateLimit(key, 6, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { ok: false, message: `Terlalu banyak unggahan. Coba lagi dalam ${limit.retryAfter} detik.` };
  }

  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const file = formData.get("proof");
  if (!code) return { ok: false, message: "Kode pengajuan tidak ditemukan." };
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Pilih berkas bukti transfer terlebih dahulu." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: "Ukuran berkas maksimal 8 MB." };
  }
  const type = file.type || "";
  if (!type.startsWith("image/") && type !== "application/pdf") {
    return { ok: false, message: "Format bukti harus gambar (JPG/PNG) atau PDF." };
  }

  const reg = await prisma.registration.findUnique({ where: { code } });
  if (!reg || reg.type !== "kis") {
    return { ok: false, message: "Pengajuan KIS dengan kode tersebut tidak ditemukan." };
  }

  const url = await saveUpload(file, `bukti-${code}`);
  await prisma.registration.update({
    where: { code },
    data: { paymentProof: url, paymentStatus: "menunggu-verifikasi" },
  });
  revalidatePath("/admin/kis");
  revalidatePath("/lacak");

  return { ok: true, message: "Bukti transfer diterima. Pengurus akan memverifikasi pembayaran Anda." };
}

/* --------------------------------- pesan ---------------------------------- */
const messageSchema = person.extend({
  subject: z.string().trim().min(4, "Subjek minimal 4 karakter").max(120),
  body: z.string().trim().min(20, "Pesan minimal 20 karakter").max(2000),
  consent: z.string().optional(),
});

export async function submitMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const key = `msg:${await ip()}`;
  const limit = rateLimit(key, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { ok: false, message: `Terlalu banyak pengiriman. Coba lagi dalam ${limit.retryAfter} detik.` };
  }
  if (formData.get("_honey")) return { ok: true, message: "Terima kasih." };

  const parsed = messageSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Periksa kembali data yang diisi.", errors: fieldErrors(parsed.error) };
  }
  if (!parsed.data.consent) {
    return { ok: false, message: "Persetujuan penggunaan data wajib dicentang.", errors: { consent: "Wajib disetujui" } };
  }

  await prisma.message.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      subject: parsed.data.subject,
      body: parsed.data.body,
      status: "baru",
    },
  });
  revalidatePath("/admin/pesan");
  return { ok: true, message: "Pesan terkirim. Pengurus akan merespons melalui email yang Anda cantumkan." };
}

/* ------------------------ Open Sponsor & UMKM ----------------------------- */
const partnerSchema = z.object({
  type: z.enum(["sponsor", "umkm"]),
  businessName: z.string().trim().min(2, "Nama perusahaan / usaha minimal 2 karakter").max(120),
  contactName: z.string().trim().min(3, "Nama PIC minimal 3 karakter").max(80),
  email: z.string().trim().email("Format email tidak valid").max(120),
  phone: z.string().trim().min(8, "Nomor WhatsApp minimal 8 digit").max(24),
  city: z.string().trim().max(60).optional().default(""),
  category: z.string().trim().min(2, "Pilih kategori").max(80),
  packageTier: z.string().trim().max(80).optional().default(""),
  eventId: z.string().trim().optional().default(""),
  instagram: z.string().trim().max(180).optional().default(""),
  description: z.string().trim().min(15, "Jelaskan singkat brand/produk & kebutuhan Anda (minimal 15 karakter)").max(1500),
  consent: z.string().optional(),
});

export async function submitPartnerApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const key = `partner:${await ip()}`;
  const limit = rateLimit(key, 6, 10 * 60 * 1000);
  if (!limit.allowed) {
    return { ok: false, message: `Terlalu banyak pengiriman. Coba lagi dalam ${limit.retryAfter} detik.` };
  }
  if (formData.get("_honey")) return { ok: true, message: "Terima kasih." };

  const textEntries: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string") textEntries[k] = v;
  }

  const parsed = partnerSchema.safeParse(textEntries);
  if (!parsed.success) {
    return { ok: false, message: "Periksa kembali data yang diisi.", errors: fieldErrors(parsed.error) };
  }
  if (!parsed.data.consent) {
    return { ok: false, message: "Persetujuan penggunaan data wajib dicentang.", errors: { consent: "Wajib disetujui" } };
  }

  const logoFile = formData.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    if (logoFile.size > MAX_UPLOAD_BYTES) {
      return { ok: false, message: "Ukuran logo/foto maksimal 8 MB.", errors: { logo: "Maksimal 8 MB" } };
    }
    if (!(logoFile.type || "").startsWith("image/")) {
      return { ok: false, message: "Logo/foto produk harus berupa gambar (JPG/PNG/WebP).", errors: { logo: "Harus gambar" } };
    }
  }

  const proposalFile = formData.get("proposal");
  if (proposalFile instanceof File && proposalFile.size > 0) {
    if (proposalFile.size > MAX_UPLOAD_BYTES) {
      return { ok: false, message: "Ukuran proposal/profil usaha maksimal 8 MB.", errors: { proposal: "Maksimal 8 MB" } };
    }
    const pType = proposalFile.type || "";
    if (!pType.startsWith("image/") && pType !== "application/pdf") {
      return { ok: false, message: "Berkas proposal harus berupa PDF atau gambar.", errors: { proposal: "Harus PDF atau gambar" } };
    }
  }

  if (parsed.data.eventId) {
    const exists = await prisma.event.findUnique({ where: { id: parsed.data.eventId }, select: { id: true } });
    if (!exists) return { ok: false, message: "Agenda yang dipilih tidak ditemukan." };
  }

  const prefix = parsed.data.type === "sponsor" ? "SPN" : "UMK";
  const code = makeCode(prefix);

  let logoUrl: string | null = null;
  if (logoFile instanceof File && logoFile.size > 0) {
    logoUrl = await saveUpload(logoFile, `mitra-logo-${code}`);
  }

  let proposalUrl: string | null = null;
  if (proposalFile instanceof File && proposalFile.size > 0) {
    proposalUrl = await saveUpload(proposalFile, `mitra-doc-${code}`);
  }

  await prisma.partnerApplication.create({
    data: {
      code,
      type: parsed.data.type,
      businessName: parsed.data.businessName,
      contactName: parsed.data.contactName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      city: parsed.data.city || null,
      category: parsed.data.category,
      packageTier: parsed.data.packageTier || null,
      eventId: parsed.data.eventId || null,
      instagram: parsed.data.instagram || null,
      logo: logoUrl,
      proposalUrl,
      description: parsed.data.description,
      status: "baru",
      published: false,
    },
  });

  revalidatePath("/admin/mitra");
  revalidatePath("/mitra");

  return {
    ok: true,
    code,
    message:
      parsed.data.type === "sponsor"
        ? "Pengajuan Open Sponsor diterima. Tim kemitraan IMI Banten akan menghubungi Anda melalui WhatsApp/email."
        : "Pendaftaran Tenant UMKM diterima. Panitia akan mengonfirmasi ketersediaan booth dan teknis lokasi.",
  };
}

