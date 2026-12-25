import type { Permission } from "./rbac";
import { ALL_EVENT_CLASSES } from "./event-classes";

export type FieldType =
  | "text" | "textarea" | "richtext" | "number" | "date" | "datetime"
  | "select" | "multiselect" | "switch" | "image" | "file" | "password" | "relation";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  help?: string;
  rows?: number;
  span?: 1 | 2;
  placeholder?: string;
  relation?: { table: "club" | "athlete" | "event"; labelField: string };
};

export type ColumnType = "text" | "date" | "bool" | "image" | "file" | "status" | "number";

export type Column = { key: string; label: string; type?: ColumnType };

export type Resource = {
  key: string;
  label: string;
  singular: string;
  model: string;
  permission: Permission;
  description: string;
  columns: Column[];
  fields: Field[];
  search: string[];
  orderBy: Record<string, "asc" | "desc"> | { createdAt: "desc" };
  include?: Record<string, unknown>;
  baseWhere?: Record<string, unknown>;
  superOnly?: boolean;
  permissionOnly?: boolean;
  quickStatus?: string[];
};

export const RESOURCES: Resource[] = [
  {
    key: "berita",
    label: "Berita",
    singular: "Berita",
    model: "article",
    permission: "news.write",
    description: "Kelola artikel, kategori, dan publikasi berita organisasi.",
    columns: [
      { key: "cover", label: "", type: "image" },
      { key: "title", label: "Judul" },
      { key: "category", label: "Kategori" },
      { key: "publishedAt", label: "Terbit", type: "date" },
      { key: "published", label: "Status", type: "bool" },
      { key: "views", label: "Dilihat", type: "number" },
    ],
    fields: [
      { name: "title", label: "Judul artikel", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug URL", type: "text", help: "Dibuat otomatis dari judul bila dikosongkan." },
      { name: "category", label: "Kategori", type: "select", options: ["Kejuaraan", "Prestasi", "Regulasi", "Organisasi", "Pembinaan", "Layanan"], required: true },
      { name: "excerpt", label: "Ringkasan", type: "textarea", rows: 3, required: true, span: 2 },
      { name: "content", label: "Isi artikel", type: "richtext", rows: 16, required: true, span: 2, help: "Gunakan ## untuk subjudul, - untuk daftar, > untuk kutipan." },
      { name: "cover", label: "Gambar sampul", type: "image", span: 2 },
      { name: "author", label: "Penulis", type: "text" },
      { name: "publishedAt", label: "Tanggal terbit", type: "datetime" },
      { name: "featured", label: "Jadikan unggulan", type: "switch" },
      { name: "published", label: "Publikasikan", type: "switch" },
    ],
    search: ["title", "excerpt", "category"],
    orderBy: { createdAt: "desc" },
  },
  {
    key: "agenda",
    label: "Agenda",
    singular: "Agenda",
    model: "event",
    permission: "events.write",
    description: "Jadwal kegiatan, kejuaraan, dan pengaturan pendaftaran.",
    columns: [
      { key: "title", label: "Agenda" },
      { key: "category", label: "Kategori" },
      { key: "startAt", label: "Mulai", type: "date" },
      { key: "location", label: "Lokasi" },
      { key: "registrationFee", label: "Biaya (Rp)", type: "number" },
      { key: "status", label: "Status", type: "status" },
      { key: "registrationOpen", label: "Daftar", type: "bool" },
    ],
    fields: [
      { name: "title", label: "Nama agenda", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug URL", type: "text", help: "Dibuat otomatis dari nama agenda bila dikosongkan." },
      { name: "category", label: "Kategori", type: "select", options: ["Kejuaraan", "Balap Motor", "Balap Mobil", "Drag Race", "Drag Bike", "Motocross", "Karting", "Off-road", "Mobility", "Agenda Kerja Bidang", "Agenda Kerja Komisi", "Kegiatan"], required: true },
      { name: "description", label: "Deskripsi agenda", type: "richtext", rows: 8, required: true, span: 2 },
      { name: "cover", label: "Gambar poster / banner", type: "image", span: 2 },
      { name: "location", label: "Lokasi singkat (sirkuit / kota)", type: "text", required: true },
      { name: "address", label: "Alamat lengkap lokasi", type: "text" },
      { name: "startAt", label: "Tanggal & jam mulai", type: "datetime", required: true },
      { name: "endAt", label: "Tanggal & jam selesai", type: "datetime" },
      { name: "status", label: "Status agenda", type: "select", options: ["akan-datang", "dibuka", "ditutup", "selesai"], required: true },
      { name: "organizer", label: "Penyelenggara", type: "text", placeholder: "IMI Provinsi Banten" },
      { name: "registrationFee", label: "Biaya pendaftaran (Rp)", type: "number", placeholder: "350000", help: "Masukkan angka Rupiah tanpa titik (isi 0 bila gratis)." },
      { name: "quota", label: "Kuota peserta", type: "number", placeholder: "100" },
      { name: "deadline", label: "Batas akhir pendaftaran", type: "datetime" },
      { name: "contactPerson", label: "Nama PIC / Panitia", type: "text", placeholder: "Panitia Kejurda IMI Banten" },
      { name: "contactPhone", label: "Nomor WhatsApp Panitia (62…)", type: "text", placeholder: "62812xxxxxxxx" },
      { name: "classes", label: "Kelas yang dipertandingkan", type: "multiselect", options: ALL_EVENT_CLASSES, span: 2, help: "Pilih kelas yang dibuka untuk agenda ini. Jika kosong, formulir peserta otomatis menyesuaikan kategori agenda." },
      { name: "requirements", label: "Persyaratan & ketentuan peserta", type: "textarea", rows: 4, span: 2, help: "Tulis satu persyaratan per baris." },
      { name: "regulationUrl", label: "Dokumen Juknis / Regulasi (PDF)", type: "file", span: 2, help: "Unggah berkas PDF Buku Peraturan / Supplementary Regulation." },
      { name: "paymentBank", label: "Bank rekening event (opsional)", type: "text", placeholder: "Kosongkan untuk memakai rekening resmi IMI Banten" },
      { name: "paymentAccount", label: "Nomor rekening event (opsional)", type: "text", placeholder: "Kosongkan bila memakai rekening default" },
      { name: "paymentHolder", label: "Atas nama rekening event (opsional)", type: "text", span: 2, placeholder: "Kosongkan bila memakai rekening default" },
      { name: "registrationOpen", label: "Buka pendaftaran daring", type: "switch" },
      { name: "published", label: "Publikasikan di situs", type: "switch" },
    ],
    search: ["title", "location", "category"],
    orderBy: { startAt: "desc" },
  },
  {
    key: "klub",
    label: "Klub",
    singular: "Klub",
    model: "club",
    permission: "clubs.write",
    description: "Direktori klub dan komunitas otomotif terdaftar.",
    columns: [
      { key: "logo", label: "", type: "image" },
      { key: "name", label: "Nama klub" },
      { key: "city", label: "Kabupaten/Kota" },
      { key: "chairman", label: "Ketua" },
      { key: "affiliation", label: "Status" },
      { key: "published", label: "Tampil", type: "bool" },
    ],
    fields: [
      { name: "name", label: "Nama klub", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug URL", type: "text" },
      { name: "city", label: "Kabupaten/Kota", type: "select", required: true, options: ["Kota Serang", "Kabupaten Serang", "Kota Cilegon", "Kabupaten Pandeglang", "Kabupaten Lebak", "Kabupaten Tangerang", "Kota Tangerang", "Kota Tangerang Selatan"] },
      { name: "affiliation", label: "Status keanggotaan", type: "select", options: ["Terdaftar", "Anggota Penuh", "Dalam Verifikasi"], required: true },
      { name: "chairman", label: "Ketua klub", type: "text" },
      { name: "foundedYear", label: "Tahun berdiri", type: "number" },
      { name: "members", label: "Jumlah anggota", type: "number" },
      { name: "phone", label: "Telepon", type: "text" },
      { name: "email", label: "Email", type: "text" },
      { name: "logo", label: "Logo klub", type: "image", span: 2 },
      { name: "description", label: "Deskripsi", type: "textarea", rows: 4, required: true, span: 2 },
      { name: "published", label: "Tampilkan di direktori", type: "switch" },
    ],
    search: ["name", "city", "chairman"],
    orderBy: { name: "asc" },
  },
  {
    key: "atlet",
    label: "Atlet",
    singular: "Atlet",
    model: "athlete",
    permission: "athletes.write",
    description: "Database atlet, disiplin, dan klub asal.",
    columns: [
      { key: "photo", label: "", type: "image" },
      { key: "name", label: "Nama atlet" },
      { key: "discipline", label: "Disiplin" },
      { key: "club.name", label: "Klub" },
      { key: "number", label: "No.", type: "number" },
      { key: "published", label: "Tampil", type: "bool" },
    ],
    fields: [
      { name: "name", label: "Nama atlet", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug URL", type: "text" },
      { name: "discipline", label: "Disiplin", type: "select", required: true, options: ["Balap Motor", "Balap Mobil", "Karting", "Drag Race", "Motocross", "Off-road"] },
      { name: "clubId", label: "Klub", type: "relation", relation: { table: "club", labelField: "name" } },
      { name: "number", label: "Nomor pembalap", type: "number" },
      { name: "city", label: "Domisili", type: "text" },
      { name: "birthDate", label: "Tanggal lahir", type: "date" },
      { name: "photo", label: "Foto atlet", type: "image", span: 2 },
      { name: "bio", label: "Profil singkat", type: "textarea", rows: 4, span: 2 },
      { name: "featured", label: "Atlet unggulan", type: "switch" },
      { name: "published", label: "Tampilkan di direktori", type: "switch" },
    ],
    search: ["name", "discipline", "city"],
    orderBy: { name: "asc" },
    include: { club: { select: { name: true } } },
  },
  {
    key: "prestasi",
    label: "Prestasi Atlet",
    singular: "Prestasi",
    model: "achievement",
    permission: "athletes.write",
    description: "Riwayat prestasi dan kejuaraan setiap atlet.",
    columns: [
      { key: "athlete.name", label: "Atlet" },
      { key: "title", label: "Kejuaraan" },
      { key: "position", label: "Peringkat" },
      { key: "level", label: "Tingkat" },
      { key: "year", label: "Tahun", type: "number" },
    ],
    fields: [
      { name: "athleteId", label: "Atlet", type: "relation", required: true, relation: { table: "athlete", labelField: "name" }, span: 2 },
      { name: "title", label: "Nama kejuaraan", type: "text", required: true, span: 2 },
      { name: "position", label: "Peringkat", type: "text", required: true, placeholder: "Juara 1 / Peringkat 5" },
      { name: "level", label: "Tingkat", type: "select", options: ["Daerah", "Nasional", "Internasional"], required: true },
      { name: "year", label: "Tahun", type: "number", required: true },
      { name: "eventName", label: "Keterangan event", type: "text" },
    ],
    search: ["title", "position"],
    orderBy: { year: "desc" },
    include: { athlete: { select: { name: true } } },
  },
  {
    key: "hasil",
    label: "Hasil Kejuaraan",
    singular: "Hasil",
    model: "championship",
    permission: "results.write",
    description: "Publikasi hasil kompetisi beserta klasemen peserta.",
    columns: [
      { key: "cover", label: "", type: "image" },
      { key: "title", label: "Kejuaraan" },
      { key: "category", label: "Kategori" },
      { key: "date", label: "Tanggal", type: "date" },
      { key: "location", label: "Lokasi" },
      { key: "published", label: "Tampil", type: "bool" },
    ],
    fields: [
      { name: "title", label: "Nama kejuaraan", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug URL", type: "text" },
      { name: "category", label: "Kategori", type: "select", required: true, options: ["Balap Motor", "Drag Bike", "Motocross", "Komisi Motor", "Balap Mobil", "Karting", "Drag Race", "Off-road", "Rally", "Slalom", "Drifting", "Komisi Mobil"] },
      { name: "location", label: "Lokasi", type: "text", required: true },
      { name: "date", label: "Tanggal", type: "datetime", required: true },
      { name: "cover", label: "Gambar", type: "image", span: 2 },
      { name: "description", label: "Deskripsi", type: "textarea", rows: 4, required: true, span: 2 },
      { name: "entries", label: "Klasemen peserta", type: "textarea", rows: 10, span: 2, help: "Satu baris per peserta: posisi|nama|klub|poin. Contoh: 1|Nama Pembalap|Klub|25" },
      { name: "published", label: "Publikasikan", type: "switch" },
    ],
    search: ["title", "location", "category"],
    orderBy: { date: "desc" },
  },
  {
    key: "galeri",
    label: "Galeri",
    singular: "Item galeri",
    model: "galleryItem",
    permission: "gallery.write",
    description: "Kelola foto dan video dokumentasi kegiatan.",
    columns: [
      { key: "url", label: "", type: "image" },
      { key: "title", label: "Judul" },
      { key: "type", label: "Jenis" },
      { key: "category", label: "Kategori" },
      { key: "createdAt", label: "Diunggah", type: "date" },
    ],
    fields: [
      { name: "title", label: "Judul", type: "text", required: true, span: 2 },
      { name: "type", label: "Jenis media", type: "select", options: ["photo", "video"], required: true },
      { name: "category", label: "Kategori", type: "select", options: ["Kejuaraan", "Prestasi", "Kegiatan", "Dokumentasi", "Lokasi"], required: true },
      { name: "url", label: "Berkas foto / URL video", type: "image", span: 2, help: "Unggah foto, atau tempelkan URL YouTube untuk video." },
      { name: "thumbnail", label: "Thumbnail video (URL)", type: "text", span: 2 },
      { name: "eventName", label: "Nama event", type: "text", span: 2 },
    ],
    search: ["title", "category"],
    orderBy: { createdAt: "desc" },
  },
  {
    key: "pengurus",
    label: "Pengurus",
    singular: "Pengurus",
    model: "staff",
    permission: "staff.write",
    description: "Susunan kepengurusan dan profil pengurus provinsi.",
    columns: [
      { key: "name", label: "Nama" },
      { key: "position", label: "Jabatan" },
      { key: "bidang", label: "Bidang" },
      { key: "order", label: "Urutan", type: "number" },
      { key: "published", label: "Tampil", type: "bool" },
    ],
    fields: [
      { name: "name", label: "Nama lengkap", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug URL", type: "text" },
      { name: "position", label: "Jabatan", type: "text", required: true },
      { name: "bidang", label: "Bidang", type: "text" },
      { name: "order", label: "Urutan tampil", type: "number" },
      { name: "period", label: "Periode", type: "text" },
      { name: "photo", label: "Foto", type: "image", span: 2 },
      { name: "bio", label: "Profil singkat", type: "textarea", rows: 4, span: 2 },
      { name: "published", label: "Tampilkan", type: "switch" },
    ],
    search: ["name", "position", "bidang"],
    orderBy: { order: "asc" },
  },
  {
    key: "dokumen",
    label: "Dokumen",
    singular: "Dokumen",
    model: "document",
    permission: "documents.write",
    description: "Formulir, panduan, dan berkas resmi yang dapat diunduh.",
    columns: [
      { key: "title", label: "Judul" },
      { key: "category", label: "Kategori" },
      { key: "size", label: "Ukuran" },
      { key: "downloads", label: "Unduhan", type: "number" },
      { key: "published", label: "Tampil", type: "bool" },
    ],
    fields: [
      { name: "title", label: "Judul dokumen", type: "text", required: true, span: 2 },
      { name: "category", label: "Kategori", type: "select", options: ["Formulir", "Panduan", "Regulasi", "Organisasi"], required: true },
      { name: "size", label: "Ukuran berkas", type: "text", placeholder: "184 KB" },
      { name: "fileUrl", label: "Berkas", type: "file", span: 2, help: "Unggah PDF atau tempelkan URL berkas." },
      { name: "description", label: "Keterangan", type: "textarea", rows: 3, span: 2 },
      { name: "published", label: "Tampilkan", type: "switch" },
    ],
    search: ["title", "category"],
    orderBy: { createdAt: "desc" },
  },
  {
    key: "mitra",
    label: "Sponsor & UMKM",
    singular: "Sponsor / UMKM",
    model: "partnerApplication",
    permission: "registrations.write",
    description: "Kelola pengajuan Open Sponsor, kemitraan brand, dan pendaftaran tenant bazar UMKM.",
    columns: [
      { key: "logo", label: "", type: "image" },
      { key: "code", label: "Kode" },
      { key: "businessName", label: "Brand / UMKM" },
      { key: "type", label: "Jenis" },
      { key: "category", label: "Kategori" },
      { key: "status", label: "Status", type: "status" },
      { key: "published", label: "Tampil", type: "bool" },
    ],
    fields: [
      { name: "code", label: "Kode pengajuan", type: "text", help: "Dibuat otomatis (SPN-/UMK-) bila kosong." },
      { name: "type", label: "Jenis kemitraan", type: "select", options: ["sponsor", "umkm"], required: true },
      { name: "businessName", label: "Nama perusahaan / UMKM", type: "text", required: true, span: 2 },
      { name: "contactName", label: "Nama PIC / Pemilik", type: "text", required: true },
      { name: "phone", label: "WhatsApp", type: "text", required: true },
      { name: "email", label: "Email", type: "text", required: true },
      { name: "city", label: "Kota / Domisili", type: "text" },
      { name: "category", label: "Kategori", type: "text", required: true, placeholder: "Official Partner / Kuliner & Minuman" },
      { name: "packageTier", label: "Paket / Pilihan booth", type: "text", placeholder: "Gold Partner / Booth Standar 3×3m" },
      { name: "instagram", label: "Instagram / Website", type: "text", span: 2 },
      { name: "logo", label: "Logo brand / foto produk", type: "image", span: 2 },
      { name: "proposalUrl", label: "Proposal / Katalog (PDF/Gambar)", type: "file", span: 2 },
      { name: "description", label: "Deskripsi & dukungan / kebutuhan booth", type: "textarea", rows: 4, required: true, span: 2 },
      { name: "status", label: "Status kurasi", type: "select", options: ["baru", "diproses", "disetujui", "ditolak"], required: true },
      { name: "featured", label: "Mitra unggulan", type: "switch" },
      { name: "published", label: "Tampilkan di direktori publik /mitra", type: "switch" },
    ],
    search: ["code", "businessName", "contactName", "category", "city"],
    orderBy: { createdAt: "desc" },
    quickStatus: ["baru", "diproses", "disetujui", "ditolak"],
  },
  {
    key: "pesan",
    label: "Pesan Masuk",
    singular: "Pesan",
    model: "message",
    permission: "messages.write",
    description: "Pesan dan pertanyaan yang dikirim melalui formulir kontak.",
    columns: [
      { key: "name", label: "Pengirim" },
      { key: "subject", label: "Subjek" },
      { key: "email", label: "Email" },
      { key: "createdAt", label: "Masuk", type: "date" },
      { key: "status", label: "Status", type: "status" },
    ],
    fields: [
      { name: "name", label: "Nama", type: "text", required: true },
      { name: "email", label: "Email", type: "text", required: true },
      { name: "phone", label: "Telepon", type: "text" },
      { name: "subject", label: "Subjek", type: "text", required: true, span: 2 },
      { name: "body", label: "Isi pesan", type: "textarea", rows: 6, required: true, span: 2 },
      { name: "status", label: "Status", type: "select", options: ["baru", "dibaca", "dibalas"], required: true },
    ],
    search: ["name", "subject", "email", "body"],
    orderBy: { createdAt: "desc" },
    quickStatus: ["baru", "dibaca", "dibalas"],
  },
  {
    key: "pengguna",
    label: "Pengguna",
    singular: "Pengguna",
    model: "user",
    permission: "users.write",
    description: "Akun pengurus dan hak akses dashboard.",
    columns: [
      { key: "name", label: "Nama" },
      { key: "email", label: "Email" },
      { key: "role", label: "Peran" },
      { key: "lastLoginAt", label: "Login terakhir", type: "date" },
      { key: "active", label: "Aktif", type: "bool" },
    ],
    fields: [
      { name: "name", label: "Nama", type: "text", required: true },
      { name: "email", label: "Email", type: "text", required: true },
      { name: "password", label: "Kata sandi", type: "password", help: "Kosongkan bila tidak ingin mengubah. Minimal 8 karakter." },
      { name: "role", label: "Peran", type: "select", required: true, options: ["super_admin", "admin", "editor", "pengurus", "operator", "persuratan", "petugas", "petugas_oneday", "petugas_scan_kis"] },
      { name: "active", label: "Akun aktif", type: "switch" },
    ],
    search: ["name", "email", "role"],
    orderBy: { createdAt: "desc" },
    superOnly: true,
  },
  {
    key: "persuratan",
    label: "Persuratan",
    singular: "Surat",
    model: "letter",
    permission: "letters.write",
    permissionOnly: true,
    description: "Kelola surat masuk, surat keluar, disposisi, dan arsip persuratan organisasi.",
    columns: [
      { key: "letterNumber", label: "No. Surat" },
      { key: "type", label: "Jenis" },
      { key: "subject", label: "Perihal" },
      { key: "sender", label: "Pengirim" },
      { key: "recipient", label: "Penerima" },
      { key: "letterDate", label: "Tanggal", type: "date" },
      { key: "status", label: "Status", type: "status" },
    ],
    fields: [
      { name: "letterNumber", label: "Nomor surat", type: "text", required: true, placeholder: "001/IMI-BTN/XII/2026" },
      { name: "type", label: "Jenis surat", type: "select", required: true, options: ["masuk", "keluar"] },
      { name: "category", label: "Kategori", type: "select", required: true, options: ["Umum", "Undangan", "Rekomendasi", "Tugas", "Keputusan", "Pemberitahuan", "Lainnya"] },
      { name: "status", label: "Status", type: "select", required: true, options: ["baru", "diproses", "disetujui", "selesai"] },
      { name: "subject", label: "Perihal", type: "text", required: true, span: 2 },
      { name: "sender", label: "Pengirim", type: "text", required: true },
      { name: "recipient", label: "Penerima / Tujuan", type: "text", required: true },
      { name: "letterDate", label: "Tanggal surat", type: "date", required: true },
      { name: "receivedAt", label: "Tanggal diterima / dikirim", type: "date" },
      { name: "fileUrl", label: "Lampiran surat (PDF / Gambar)", type: "file", span: 2 },
      { name: "summary", label: "Ringkasan / Catatan disposisi", type: "textarea", rows: 4, span: 2 },
    ],
    search: ["letterNumber", "subject", "sender", "recipient", "category"],
    orderBy: { letterDate: "desc" },
    quickStatus: ["baru", "diproses", "disetujui", "selesai"],
  },
];

export function getResource(key: string) {
  return RESOURCES.find((r) => r.key === key);
}

export const ADMIN_NAV: { group: string; items: { key: string; label: string }[] }[] = [
  {
    group: "Publikasi",
    items: [
      { key: "berita", label: "Berita" },
      { key: "agenda", label: "Agenda" },
      { key: "galeri", label: "Galeri" },
      { key: "dokumen", label: "Dokumen" },
    ],
  },
  {
    group: "Data organisasi",
    items: [
      { key: "atlet", label: "Atlet" },
      { key: "prestasi", label: "Prestasi" },
      { key: "hasil", label: "Hasil kejuaraan" },
      { key: "pengurus", label: "Pengurus" },
    ],
  },
  {
    group: "Operasional",
    items: [
      { key: "kis", label: "Pengajuan KIS" },
      { key: "kis-oneday", label: "KIS One Day" },
      { key: "gate-checkin", label: "Gate Check-In" },
      { key: "scan-kis", label: "Scan QR KIS" },
      { key: "mitra", label: "Sponsor & UMKM" },
      { key: "pesan", label: "Pesan masuk" },
    ],
  },
  {
    group: "Sistem",
    items: [
      { key: "persuratan", label: "Persuratan" },
      { key: "petugas", label: "Manajemen Petugas" },
      { key: "pengguna", label: "Pengguna" },
      { key: "pengaturan", label: "Pengaturan" },
      { key: "audit", label: "Audit log" },
    ],
  },
];
