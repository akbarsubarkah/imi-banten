import { execSync } from "node:child_process";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const newAboutShort =
    "IMI Banten merupakan Pengurus Provinsi Ikatan Motor Indonesia Banten yang menaungi Cabang Olahraga Bermotor, Olahraga Mobil dan Sport Tourism di 8 (Delapan) Kabupaten/Kota yang terdiri dari Kabupaten Lebak, Kabupaten Pandeglang, Kabupaten Serang, Kota Serang, Kota Cilegon, Kabupaten Tangerang, Kota Tangerang dan Kota Tangerang Selatan.";

  // Perbarui about_short bawaan lama pada database yang sudah ter-seed sebelumnya
  await prisma.setting.updateMany({
    where: {
      key: "about_short",
      value: { startsWith: "IMI Provinsi Banten adalah pengurus wilayah Ikatan Motor Indonesia" },
    },
    data: { value: newAboutShort },
  });

  await prisma.setting.updateMany({
    where: {
      key: "kis_signer_name",
      value: { in: ["Ketua Umum IMI Provinsi Banten", "Ketua IMI Provinsi Banten"] },
    },
    data: { value: "TB. Roy Fachroji Basuni" },
  });

  await prisma.setting.updateMany({
    where: {
      key: "kis_signer_title",
      value: "Pengurus Provinsi IMI Banten",
    },
    data: { value: "Ketua IMI Banten" },
  });

  await prisma.setting.updateMany({
    where: {
      key: "hero_eyebrow",
      value: "Federasi Olahraga Otomotif · Provinsi Banten",
    },
    data: { value: "Ikatan Motor Indonesia · Provinsi Banten" },
  });

  // Perbarui nomor KIS lama (KIS-BTN-2026-XXXX) ke format baru (KIS-BTN-2027-JENIS-XXXX)
  const oldKisRows = await prisma.registration.findMany({
    where: { kisNumber: { startsWith: "KIS-BTN-2026-" } },
    select: { id: true, kisNumber: true, category: true },
  });
  for (const row of oldKisRows) {
    const match = /^KIS-BTN-2026-(\d+)$/.exec(row.kisNumber ?? "");
    if (!match) continue;
    const typeCode =
      (row.category ?? "").trim().toUpperCase().split(/\s+/)[0]?.replace(/[^A-Z0-9]/g, "") || "UMUM";
    const nextNo = `KIS-BTN-2027-${typeCode}-${match[1]}`;
    await prisma.registration.update({
      where: { id: row.id },
      data: { kisNumber: nextNo },
    });
  }

  // Pastikan pengaturan tiktok tersedia pada database yang sudah ter-seed
  await prisma.setting.upsert({
    where: { key: "tiktok" },
    update: {},
    create: { key: "tiktok", value: "https://www.tiktok.com/" },
  });

  // Pastikan pengurus 8 bidang & 8 pengcab kabupaten/kota tersedia
  const ensureStaff = [
    { slug: "bidang-1-organisasi", name: "Pengurus Bidang 1", position: "Ketua Bidang Organisasi", bidang: "Bidang Organisasi", order: 5 },
    { slug: "bidang-2-olahraga-motor", name: "Pengurus Bidang 2", position: "Ketua Bidang Olahraga Sepeda Motor", bidang: "Bidang Olahraga Sepeda Motor", order: 6 },
    { slug: "bidang-3-olahraga-mobil", name: "Pengurus Bidang 3", position: "Ketua Bidang Olahraga Mobil", bidang: "Bidang Olahraga Mobil", order: 7 },
    { slug: "bidang-4-sport-tourism", name: "Pengurus Bidang 4", position: "Ketua Bidang Wisata & Sport Tourism", bidang: "Bidang Wisata & Sport Tourism", order: 8 },
    { slug: "bidang-5-teknik-keselamatan", name: "Pengurus Bidang 5", position: "Ketua Bidang Teknik & Keselamatan", bidang: "Bidang Teknik & Keselamatan", order: 9 },
    { slug: "bidang-6-pembinaan-atlet", name: "Pengurus Bidang 6", position: "Ketua Bidang Pembinaan Atlet & Usia Dini", bidang: "Bidang Pembinaan Atlet & Usia Dini", order: 10 },
    { slug: "bidang-7-hukum-regulasi", name: "Pengurus Bidang 7", position: "Ketua Bidang Hukum & Regulasi", bidang: "Bidang Hukum & Regulasi", order: 11 },
    { slug: "bidang-8-media-humas", name: "Pengurus Bidang 8", position: "Ketua Bidang Media, Humas & Kemitraan", bidang: "Bidang Media, Humas & Kemitraan", order: 12 },
    { slug: "badan-pembina", name: "Ketua Badan Pembina", position: "Ketua Badan Pembina", bidang: "Badan Pengurus", order: 13 },
    { slug: "badan-penasihat", name: "Ketua Badan Penasihat", position: "Ketua Badan Penasihat", bidang: "Badan Pengurus", order: 14 },
    { slug: "badan-pengawas", name: "Ketua Badan Pengawas", position: "Ketua Badan Pengawas Organisasi", bidang: "Badan Pengurus", order: 15 },
    { slug: "badan-medis-keselamatan", name: "Ketua Badan Medis", position: "Ketua Badan Medis & Keselamatan", bidang: "Badan Pengurus", order: 16 },
    { slug: "badan-juri-scrutineering", name: "Ketua Badan Juri", position: "Ketua Badan Juri & Scrutineering", bidang: "Badan Pengurus", order: 17 },
    { slug: "pengcab-kab-lebak", name: "Pengurus Pengcab Lebak", position: "Ketua Pengcab Kabupaten Lebak", bidang: "Pengcab Kabupaten/Kota", order: 18 },
    { slug: "pengcab-kab-pandeglang", name: "Pengurus Pengcab Pandeglang", position: "Ketua Pengcab Kabupaten Pandeglang", bidang: "Pengcab Kabupaten/Kota", order: 19 },
    { slug: "pengcab-kab-serang", name: "Pengurus Pengcab Kab. Serang", position: "Ketua Pengcab Kabupaten Serang", bidang: "Pengcab Kabupaten/Kota", order: 20 },
    { slug: "pengcab-kota-serang", name: "Pengurus Pengcab Kota Serang", position: "Ketua Pengcab Kota Serang", bidang: "Pengcab Kabupaten/Kota", order: 21 },
    { slug: "pengcab-kota-cilegon", name: "Pengurus Pengcab Cilegon", position: "Ketua Pengcab Kota Cilegon", bidang: "Pengcab Kabupaten/Kota", order: 22 },
    { slug: "pengcab-kab-tangerang", name: "Pengurus Pengcab Kab. Tangerang", position: "Ketua Pengcab Kabupaten Tangerang", bidang: "Pengcab Kabupaten/Kota", order: 23 },
    { slug: "pengcab-kota-tangerang", name: "Pengurus Pengcab Kota Tangerang", position: "Ketua Pengcab Kota Tangerang", bidang: "Pengcab Kabupaten/Kota", order: 24 },
    { slug: "pengcab-kota-tangerang-selatan", name: "Pengurus Pengcab Tangsel", position: "Ketua Pengcab Kota Tangerang Selatan", bidang: "Pengcab Kabupaten/Kota", order: 25 },
  ];
  for (const s of ensureStaff) {
    await prisma.staff.upsert({
      where: { slug: s.slug },
      update: {},
      create: {
        ...s,
        photo: null,
        period: "Periode kepengurusan menunggu penetapan",
        bio: "Profil pengurus belum tersedia. Data ini adalah placeholder yang dapat diubah melalui dashboard admin.",
        published: true,
      },
    });
  }

  // Pastikan akun pengguna per bidang tersedia
  const bidangPassHash = await bcrypt.hash("Bidang2027!", 10);
  const bidangUsers = [
    { name: "Ketua Bidang Organisasi", email: "bidang.organisasi@imi-banten.example", role: "pengurus" },
    { name: "Ketua Bidang Olahraga Sepeda Motor", email: "bidang.motor@imi-banten.example", role: "operator" },
    { name: "Ketua Bidang Olahraga Mobil", email: "bidang.mobil@imi-banten.example", role: "operator" },
    { name: "Ketua Bidang Wisata & Sport Tourism", email: "bidang.tourism@imi-banten.example", role: "pengurus" },
    { name: "Ketua Bidang Teknik & Keselamatan", email: "bidang.teknik@imi-banten.example", role: "operator" },
    { name: "Ketua Bidang Pembinaan Atlet & Usia Dini", email: "bidang.atlet@imi-banten.example", role: "pengurus" },
    { name: "Ketua Bidang Hukum & Regulasi", email: "bidang.hukum@imi-banten.example", role: "pengurus" },
    { name: "Ketua Bidang Media, Humas & Kemitraan", email: "bidang.humas@imi-banten.example", role: "editor" },
  ];
  for (const u of bidangUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash: bidangPassHash, active: true },
    });
  }

  // Pastikan agenda Mobility tersedia pada kalender agenda
  await prisma.event.upsert({
    where: { slug: "banten-mobility-touring-safety-2027" },
    update: {},
    create: {
      slug: "banten-mobility-touring-safety-2027",
      title: "IMI Banten Mobility Touring & Safety Campaign 2027",
      category: "Mobility",
      description:
        "Agenda kegiatan Mobility dan Sport Tourism IMI Banten yang melibatkan klub motor dan mobil dari 8 kabupaten/kota untuk kampanye keselamatan berkendara serta promosi wisata daerah.",
      cover: "/img/hero-event.jpg",
      location: "Serang – Anyer, Banten",
      address: "Titik Start Sekretariat IMI Banten — Finish Pantai Anyer",
      startAt: new Date("2027-03-14T07:00:00+07:00"),
      endAt: new Date("2027-03-14T16:00:00+07:00"),
      status: "akan-datang",
      organizer: "Bidang Wisata & Sport Tourism (Mobility) IMI Banten",
      registrationFee: 0,
      quota: 250,
      registrationOpen: false,
      published: true,
    },
  });

  const userCount = await prisma.user.count();
  if (userCount > 0) {
    console.log(`[seed-if-empty] Database sudah memiliki ${userCount} pengguna — melewati seed awal.`);
    return;
  }

  console.log("[seed-if-empty] Database masih kosong — menjalankan seed awal IMI Banten...");
  execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });

  // Lengkapi data agenda (biaya, kelas, PIC, syarat, juknis)
  const eventEnrich: Record<string, Record<string, unknown>> = {
    "kejuaraan-daerah-banten-putaran-4": {
      registrationFee: 350000,
      classes:
        "Bebek 4T 150cc Expert (MP1), Bebek 4T 150cc Novice (MP2), Bebek 4T 150cc Rookie (MP3), Matic 130cc Standar, Matic 150cc Tune Up",
      contactPerson: "Panitia Kejurda IMI Banten",
      contactPhone: "6281200001001",
      requirements:
        "Memiliki KIS IMI Banten 2026 yang masih berlaku\nMenggunakan wearpack balap, helm full-face SNI/ECE, sarung tangan & sepatu balap\nMengikuti scrutineering teknis H-1 sebelum balapan\nMengunggah bukti transfer biaya pendaftaran",
      regulationUrl: "/documents/regulasi-keselamatan.pdf",
    },
    "banten-drag-race-desember-session": {
      registrationFee: 450000,
      classes:
        "Drag Race Bracket 9 Detik, Drag Race Bracket 10 Detik, Drag Race Bracket 11 Detik, Bracket 8 Detik (Motor), Sport 2T 155cc Frame Standar, FFA (Free For All) Mobil",
      contactPerson: "Koordinator Drag Race Banten",
      contactPhone: "6281200001002",
      requirements:
        "KIS IMI aktif (Mobil atau Motor sesuai kelas)\nKendaraan lolos uji teknis & keselamatan scrutineering\nHelm full-face wajib bagi seluruh peserta\nBukti transfer pendaftaran sudah diverifikasi panitia",
      regulationUrl: "/documents/regulasi-keselamatan.pdf",
    },
    "motocross-cup-banten-seri-2": {
      registrationFee: 350000,
      classes:
        "MX1 (250cc–450cc Open), MX2 Open, MX 85cc, MX 65cc, Grasstrack Bebek Modifikasi 4T 130cc, Grasstrack Sport & Trail 155cc",
      contactPerson: "Bidang Motocross & GTX IMI Banten",
      contactPhone: "6281200001003",
      requirements:
        "Memiliki KIS Motocross / Grasstrack IMI aktif\nPerlengkapan keselamatan lengkap (helm MX, goggle, body protector, sepatu boots MX)\nSurat izin orang tua untuk peserta usia dini (MX 65cc / MX 85cc)\nMenunjukkan bukti transfer & kartu KIS saat daftar ulang",
      regulationUrl: "/documents/regulasi-keselamatan.pdf",
    },
    "karting-sprint-kartu-cup-banten": {
      registrationFee: 500000,
      classes: "Cadet / Entry Level (60cc), Mini Rok, Junior Rok / X30, Senior Rok / X30, Master / Shifter",
      quota: 60,
      deadline: new Date("2027-02-04T16:59:00.000Z"),
      contactPerson: "Komisi Karting IMI Banten",
      contactPhone: "6281200001004",
      requirements:
        "KIS B4 Karting aktif\nKarting sesuai regulasi kelas & lolos scrutineering\nWearpack karting, rib protector, helm & sarung tangan resmi",
      regulationUrl: "/documents/regulasi-keselamatan.pdf",
    },
    "rally-off-road-banten-terbuka": {
      registrationFee: 600000,
      classes:
        "Speed Off-road G1–G2 (1000cc–2500cc), Speed Off-road G3–G4 (2501cc–Open), Adventure Off-road 4x4 Individual, Sprint Rally (M1 / M2 / F1–F3)",
      quota: 75,
      deadline: new Date("2027-03-10T16:59:00.000Z"),
      contactPerson: "Komisi Off-road & Rally IMI Banten",
      contactPhone: "6281200001005",
      requirements:
        "KIS Off-road / Rally aktif untuk driver & navigator\nRollbar, sabuk pengaman 4 titik, dan APAR wajib terpasang\nBriefing peserta & pengecekan kendaraan dilaksanakan H-1",
      regulationUrl: "/documents/regulasi-keselamatan.pdf",
    },
    "anniversary-race-family-gathering": {
      registrationFee: 150000,
      classes: "Rally Wisata, Adventure Trail / Enduro Open, Matic 130cc Standar",
      quota: 150,
      deadline: new Date("2026-11-12T16:59:00.000Z"),
      contactPerson: "Sekretariat IMI Provinsi Banten",
      contactPhone: "6281200001000",
      requirements:
        "Terbuka untuk seluruh anggota klub, pembalap, dan komunitas otomotif Banten\nMengutamakan keselamatan berkendara & sportivitas",
    },
  };

  for (const [slug, data] of Object.entries(eventEnrich)) {
    await prisma.event.updateMany({ where: { slug }, data });
  }

  // Contoh pengajuan KIS siap cetak kartu KTP
  await prisma.registration.upsert({
    where: { code: "KIS-2026-DEMO02" },
    update: {},
    create: {
      code: "KIS-2026-DEMO02",
      type: "kis",
      name: "Pemohon KIS Terverifikasi",
      email: "kis2@example.org",
      phone: "081200000102",
      club: "Tangerang Speed Club",
      category: "A1 BALAP MOBIL",
      nik: "3673011405960002",
      birthPlace: "Serang",
      birthDate: "1996-05-14",
      gender: "Laki-laki",
      bloodType: "O+",
      address: "Jl. Jenderal Sudirman No. 42, Kel. Sumurpecung, Kec. Serang",
      city: "Kota Serang",
      photo: "/img/athlete-1.jpg",
      status: "disetujui",
      amount: 275000,
      paymentCode: "842",
      paymentStatus: "terverifikasi",
      paidAt: new Date(),
      kisNumber: "KIS-BTN-2026-0001",
    },
  });

  // Contoh Sponsor & UMKM
  const partners = [
    {
      code: "SPN-2026-DEMO01",
      type: "sponsor",
      businessName: "Banten Lubricant Racing",
      contactName: "Hendra Wijaya",
      email: "sponsor1@example.org",
      phone: "081200001001",
      city: "Kota Serang",
      category: "Official Partner",
      packageTier: "Gold Partner",
      instagram: "https://instagram.com/",
      logo: "/brand/partner-1.svg",
      description:
        "Dukungan pelumas balap dan paket servis paddock untuk rangkaian Kejurda Balap Motor & Drag Race IMI Banten 2026.",
      status: "disetujui",
      featured: true,
      published: true,
    },
    {
      code: "SPN-2026-DEMO02",
      type: "sponsor",
      businessName: "Cilegon Steel Motorsport",
      contactName: "Rina Kusuma",
      email: "sponsor2@example.org",
      phone: "081200001002",
      city: "Kota Cilegon",
      category: "Title Sponsor",
      packageTier: "Platinum / Title Sponsor",
      instagram: "https://instagram.com/",
      logo: "/brand/partner-2.svg",
      description: "Sponsor utama fasilitas keselamatan lintasan dan pembinaan pembalap muda Banten musim 2026.",
      status: "disetujui",
      featured: true,
      published: true,
    },
    {
      code: "UMK-2026-DEMO01",
      type: "umkm",
      businessName: "Kopi Paddock Serang",
      contactName: "Dimas Pratama",
      email: "umkm1@example.org",
      phone: "081200002001",
      city: "Kota Serang",
      category: "Kuliner & Minuman",
      packageTier: "Booth Standar 3×3m",
      instagram: "https://instagram.com/",
      logo: "/img/gallery-1.jpg",
      description:
        "Kedai kopi seduh lokal Banten dan minuman dingin siap saji untuk pembalap, kru, dan penonton di area paddock.",
      status: "disetujui",
      featured: true,
      published: true,
    },
    {
      code: "UMK-2026-DEMO02",
      type: "umkm",
      businessName: "Banten Decal & Apparel",
      contactName: "Fajar Nugroho",
      email: "umkm2@example.org",
      phone: "081200002002",
      city: "Kota Tangerang",
      category: "Apparel & Merchandise",
      packageTier: "Tenant Paddock",
      instagram: "https://instagram.com/",
      logo: "/img/gallery-3.jpg",
      description: "Produksi jersey balap, stiker decal motor/mobil, dan merchandise otomotif karya UMKM lokal Tangerang.",
      status: "disetujui",
      featured: false,
      published: true,
    },
  ];

  for (const p of partners) {
    await prisma.partnerApplication.upsert({ where: { code: p.code }, update: {}, create: p });
  }

  console.log("[seed-if-empty] Seed awal selesai.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
