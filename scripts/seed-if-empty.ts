import { execSync } from "node:child_process";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import {
  OFFICIAL_PROVINCE_STAFF,
  OFFICIAL_STAFF_BIO,
  OFFICIAL_STAFF_PERIOD,
  PLACEHOLDER_STAFF_SLUGS,
} from "../src/lib/official-staff";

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

  // Sinkronkan nomor KIS lama (tanpa jenis atau tahun 2027 padahal terbit 2026) ke format real-time KIS-BTN-TAHUN-JENIS-URUT
  const kisRows = await prisma.registration.findMany({
    where: {
      OR: [{ kisNumber: { startsWith: "KIS-BTN-2026-" } }, { kisNumber: { startsWith: "KIS-BTN-2027-" } }],
    },
    select: { id: true, kisNumber: true, category: true, paidAt: true, updatedAt: true },
  });
  for (const row of kisRows) {
    const issuedYear = (row.paidAt ?? row.updatedAt).getFullYear();
    const typeCode =
      (row.category ?? "").trim().toUpperCase().split(/\s+/)[0]?.replace(/[^A-Z0-9]/g, "") || "UMUM";

    const legacyMatch = /^KIS-BTN-\d{4}-(\d+)$/.exec(row.kisNumber ?? "");
    if (legacyMatch) {
      await prisma.registration.update({
        where: { id: row.id },
        data: { kisNumber: `KIS-BTN-${issuedYear}-${typeCode}-${legacyMatch[1]}` },
      });
      continue;
    }

    const typedMatch = /^KIS-BTN-(\d{4})-([A-Z0-9]+)-(\d+)$/.exec(row.kisNumber ?? "");
    if (typedMatch && Number(typedMatch[1]) !== issuedYear) {
      await prisma.registration.update({
        where: { id: row.id },
        data: { kisNumber: `KIS-BTN-${issuedYear}-${typedMatch[2]}-${typedMatch[3]}` },
      });
    }
  }

  // Pastikan pengaturan tiktok tersedia pada database yang sudah ter-seed
  await prisma.setting.upsert({
    where: { key: "tiktok" },
    update: {},
    create: { key: "tiktok", value: "https://www.tiktok.com/" },
  });

  await prisma.setting.updateMany({
    where: {
      key: "founded_note",
      value: "Data sejarah dan kepengurusan menunggu verifikasi pengurus.",
    },
    data: { value: "Pengurus Provinsi Ikatan Motor Indonesia (IMI) Banten — Masa Bakti 2022–2027 (SK 065/IMI/KEP/IV/2024)." },
  });

  // Pastikan 12 foto galeri pilihan X-File Drag tersedia di database production
  const xfileGallery = [
    ["Pembalap & Mekanik di Grid Start", "/img/xfile-drag-01.jpg", "Kegiatan"],
    ["Selebrasi Podium Juara 1–5", "/img/xfile-drag-02.jpg", "Prestasi"],
    ["Persiapan Helm Pembalap Sebelum Start", "/img/xfile-drag-03.jpg", "Kejuaraan"],
    ["Pembalap di Garis Start Kelas Bebek", "/img/xfile-drag-04.jpg", "Kejuaraan"],
    ["Konsentrasi Pembalap di Grid Drag", "/img/xfile-drag-05.jpg", "Kejuaraan"],
    ["Persiapan Start Kelas Sport / Bebek", "/img/xfile-drag-06.jpg", "Kejuaraan"],
    ["Aksi Lepas Start di Lintasan Lurus", "/img/xfile-drag-07.jpg", "Kejuaraan"],
    ["Persiapan Tim di Area Paddock", "/img/xfile-drag-08.jpg", "Kegiatan"],
    ["Penyerahan Trofi Juara Drag Series", "/img/xfile-drag-09.jpg", "Prestasi"],
    ["Foto Bersama Juara & Ofisial Podium", "/img/xfile-drag-10.jpg", "Prestasi"],
    ["Start Drag Bike di Bawah Lampu Start", "/img/xfile-drag-11.jpg", "Kejuaraan"],
    ["Koordinasi Pembalap & Petugas Start", "/img/xfile-drag-12.jpg", "Kegiatan"],
    ["Briefing & Penyerahan Penghargaan di Panggung Utama", "/img/xfile-drag-13.jpg", "Kegiatan"],
    ["Pembalap Matic Bersiap di Grid Start", "/img/xfile-drag-14.jpg", "Kejuaraan"],
    ["Close-Up Pembalap Motor Sport di Area Start", "/img/xfile-drag-15.jpg", "Kejuaraan"],
    ["Pembalap Kelas Bebek Siap Meluncur di Lintasan", "/img/xfile-drag-16.jpg", "Kejuaraan"],
    ["Persiapan Pembalap Kelas Matic di Paddock", "/img/xfile-drag-17.jpg", "Kegiatan"],
    ["Dua Pembalap Juara di Panggung Podium", "/img/xfile-drag-18.jpg", "Prestasi"],
    ["Koordinasi Akhir Pembalap & Panitia Start", "/img/xfile-drag-19.jpg", "Kegiatan"],
  ] as const;

  const existingGalleryUrls = new Set(
    (await prisma.galleryItem.findMany({ select: { url: true } })).map((g) => g.url)
  );
  for (const [title, url, category] of xfileGallery) {
    if (!existingGalleryUrls.has(url)) {
      await prisma.galleryItem.create({
        data: {
          title,
          url,
          type: "photo",
          category,
          thumbnail: url,
          eventName: "Aspira Premio Drag Series — X-File Auto Sport",
        },
      });
    }
  }

  // Pastikan 9 foto galeri pilihan Rakernas & Seminar IMI 2026 tersedia di production
  const rakernasGallery = [
    ["Foto Bersama Peserta Seminar IMI 2026", "/img/rakernas-01.jpg", "Kegiatan", "Seminar & Rakernas IMI 2026"],
    ["Pemaparan GP Mandalika 2026 pada Rakernas IMI", "/img/rakernas-02.jpg", "Kegiatan", "Rakernas IMI 2026 — Pekanbaru"],
    ["Pelantikan Pengurus pada Rakernas IMI 2026", "/img/rakernas-03.jpg", "Kegiatan", "Rakernas IMI 2026 — Pekanbaru"],
    ["Sidang Bidang Organisasi IMI Pusat — Rakernas 2026", "/img/rakernas-04.jpg", "Kegiatan", "Rakernas IMI 2026 — Pekanbaru"],
    ["Deretan Pataka IMI Provinsi Termasuk IMI Banten", "/img/rakernas-05.jpg", "Dokumentasi", "Rakernas IMI 2026 — Pekanbaru"],
    ["Suasana Sidang Pleno Rakernas IMI 2026", "/img/rakernas-06.jpg", "Kegiatan", "Rakernas IMI 2026 — Pekanbaru"],
    ["Pengurus & Peserta di Backdrop Rakernas IMI 2026", "/img/rakernas-07.jpg", "Kegiatan", "Rakernas IMI 2026 — Pekanbaru"],
    ["Meja Delegasi IMI Banten pada Rakernas IMI 2026", "/img/rakernas-08.jpg", "Dokumentasi", "Rakernas IMI 2026 — Pekanbaru"],
    ["Delegasi IMI Banten di Rakernas IMI 2026 Pekanbaru", "/img/rakernas-09.jpg", "Kegiatan", "Rakernas IMI 2026 — Pekanbaru"],
  ] as const;

  for (const [title, url, category, eventName] of rakernasGallery) {
    if (!existingGalleryUrls.has(url)) {
      await prisma.galleryItem.create({
        data: { title, url, type: "photo", category, thumbnail: url, eventName },
      });
    }
  }

  // Pastikan 11 foto galeri pilihan PBS tersedia di production
  const pbsGallery = [
    ["Petugas Lintasan Bertugas di Area Start", "/img/pbs-01.jpg", "Kegiatan"],
    ["Foto Bersama Panitia di Panggung Utama", "/img/pbs-02.jpg", "Kegiatan"],
    ["Dokumentasi Ofisial di Area Kejuaraan", "/img/pbs-03.jpg", "Kegiatan"],
    ["Koordinasi Panitia di Start Line B", "/img/pbs-04.jpg", "Kegiatan"],
    ["Tim Panitia Penyelenggara Drag Series", "/img/pbs-05.jpg", "Kegiatan"],
    ["Pimpinan & Panitia di Panggung KP3B Serang", "/img/pbs-06.jpg", "Kegiatan"],
    ["Pembalap & Kru di Area Persiapan Start", "/img/pbs-07.jpg", "Kejuaraan"],
    ["Pengawasan Area Grid Start oleh Panitia", "/img/pbs-08.jpg", "Kegiatan"],
    ["Koordinasi Panitia & Keamanan Lintasan", "/img/pbs-09.jpg", "Kegiatan"],
    ["Petugas & Ofisial di Area Paddock", "/img/pbs-10.jpg", "Kegiatan"],
    ["Petugas Lintasan di Jalur Drag Bike", "/img/pbs-11.jpg", "Kegiatan"],
  ] as const;

  for (const [title, url, category] of pbsGallery) {
    if (!existingGalleryUrls.has(url)) {
      await prisma.galleryItem.create({
        data: { title, url, type: "photo", category, thumbnail: url, eventName: "PBS — Aspira Premio Drag Series" },
      });
    }
  }

  // Perbarui nomor WhatsApp resmi KIS, Sekretariat, serta Sponsor & UMKM
  const whatsappSettings: Record<string, string> = {
    phone: "+62 878-1118-8012",
    whatsapp: "6287811188012",
    kis_whatsapp: "62818744050",
    sponsor_whatsapp: "6282111043287",
    umkm_whatsapp: "6282111043287",
  };
  for (const [key, value] of Object.entries(whatsappSettings)) {
    await prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  // Migrasi role lama "petugas" menjadi "petugas_scan_kis"
  await prisma.user.updateMany({
    where: { role: "petugas" },
    data: { role: "petugas_scan_kis" },
  });

  // Sinkronkan susunan Pengurus Provinsi IMI Banten Masa Bakti 2022–2027 (SK 065/IMI/KEP/IV/2024)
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

  // Pastikan 8 pengcab kabupaten/kota tersedia
  const ensurePengcab = [
    { slug: "pengcab-kab-lebak", name: "Pengurus Pengcab Lebak", position: "Ketua Pengcab Kabupaten Lebak", bidang: "Pengcab Kabupaten/Kota", order: 76 },
    { slug: "pengcab-kab-pandeglang", name: "Pengurus Pengcab Pandeglang", position: "Ketua Pengcab Kabupaten Pandeglang", bidang: "Pengcab Kabupaten/Kota", order: 77 },
    { slug: "pengcab-kab-serang", name: "Pengurus Pengcab Kab. Serang", position: "Ketua Pengcab Kabupaten Serang", bidang: "Pengcab Kabupaten/Kota", order: 78 },
    { slug: "pengcab-kota-serang", name: "Pengurus Pengcab Kota Serang", position: "Ketua Pengcab Kota Serang", bidang: "Pengcab Kabupaten/Kota", order: 79 },
    { slug: "pengcab-kota-cilegon", name: "Pengurus Pengcab Cilegon", position: "Ketua Pengcab Kota Cilegon", bidang: "Pengcab Kabupaten/Kota", order: 80 },
    { slug: "pengcab-kab-tangerang", name: "Pengurus Pengcab Kab. Tangerang", position: "Ketua Pengcab Kabupaten Tangerang", bidang: "Pengcab Kabupaten/Kota", order: 81 },
    { slug: "pengcab-kota-tangerang", name: "Pengurus Pengcab Kota Tangerang", position: "Ketua Pengcab Kota Tangerang", bidang: "Pengcab Kabupaten/Kota", order: 82 },
    { slug: "pengcab-kota-tangerang-selatan", name: "Pengurus Pengcab Tangsel", position: "Ketua Pengcab Kota Tangerang Selatan", bidang: "Pengcab Kabupaten/Kota", order: 83 },
  ];
  for (const s of ensurePengcab) {
    await prisma.staff.upsert({
      where: { slug: s.slug },
      update: { order: s.order },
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
