import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { OFFICIAL_PROVINCE_STAFF, OFFICIAL_STAFF_BIO, OFFICIAL_STAFF_PERIOD } from "../src/lib/official-staff";

const prisma = new PrismaClient();

const now = new Date("2026-12-09T08:00:00+07:00");
const d = (iso: string) => new Date(iso);

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.resultEntry.deleteMany();
  await prisma.championship.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.event.deleteMany();
  await prisma.athlete.deleteMany();
  await prisma.club.deleteMany();
  await prisma.article.deleteMany();
  await prisma.galleryItem.deleteMany();
  await prisma.staff.deleteMany();
  await prisma.document.deleteMany();
  await prisma.message.deleteMany();
  await prisma.user.deleteMany();
  await prisma.setting.deleteMany();

  /* ------------------------------- SETTINGS ------------------------------ */
  const settings: Record<string, string> = {
    site_name: "Ikatan Motor Indonesia Provinsi Banten",
    site_short: "IMI Banten",
    tagline: "Membangun Prestasi, Mengembangkan Otomotif, Memajukan Banten",
    hero_eyebrow: "Ikatan Motor Indonesia · Provinsi Banten",
    hero_title: "Ikatan Motor Indonesia Provinsi Banten",
    hero_desc:
      "Rumah bagi klub, atlet, penyelenggara, dan pecinta otomotif di delapan kabupaten dan kota. Satu pintu untuk informasi kejuaraan, lisensi, dan pembinaan prestasi.",
    address: "Sekretariat IMI Provinsi Banten — alamat resmi belum dipublikasikan",
    city: "Serang, Banten",
    phone: "+62 878-1118-8012",
    whatsapp: "6287811188012",
    kis_whatsapp: "62818744050",
    sponsor_whatsapp: "6282111043287",
    umkm_whatsapp: "6282111043287",
    email: "sekretariat@imi-banten.example",
    instagram: "https://www.instagram.com/",
    facebook: "https://www.facebook.com/",
    youtube: "https://www.youtube.com/",
    tiktok: "https://www.tiktok.com/",
    maps_query: "-6.1233488,106.1671335",
    maps_url: "https://maps.app.goo.gl/pBmLSmMoXdTsKNgR9",
    office_hours: "Senin–Jumat, 09.00–16.00 WIB",
    about_short:
      "IMI Banten merupakan Pengurus Provinsi Ikatan Motor Indonesia Banten yang menaungi Cabang Olahraga Bermotor, Olahraga Mobil dan Sport Tourism di 8 (Delapan) Kabupaten/Kota yang terdiri dari Kabupaten Lebak, Kabupaten Pandeglang, Kabupaten Serang, Kota Serang, Kota Cilegon, Kabupaten Tangerang, Kota Tangerang dan Kota Tangerang Selatan.",
    placeholder_notice:
      "Sebagian informasi resmi pada situs ini masih berupa data contoh dan dapat diubah oleh pengurus melalui dashboard.",
    founded_note: "Data sejarah dan kepengurusan menunggu verifikasi pengurus.",
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.create({ data: { key, value } });
  }

  /* -------------------------------- USERS -------------------------------- */
  const pass = async (p: string) => bcrypt.hash(p, 10);
  await prisma.user.createMany({
    data: [
      { name: "Super Admin", email: "superadmin@imi-banten.example", passwordHash: await pass("SuperAdmin2026!"), role: "super_admin" },
      { name: "Administrator", email: "admin@imi-banten.example", passwordHash: await pass("Admin2026!"), role: "admin" },
      { name: "Editor Redaksi", email: "editor@imi-banten.example", passwordHash: await pass("Editor2026!"), role: "editor" },
      { name: "Pengurus Provinsi", email: "pengurus@imi-banten.example", passwordHash: await pass("Pengurus2026!"), role: "pengurus" },
      { name: "Operator Event", email: "operator@imi-banten.example", passwordHash: await pass("Operator2026!"), role: "operator" },
      { name: "Staff Persuratan", email: "persuratan@imi-banten.example", passwordHash: await pass("Persuratan2026!"), role: "persuratan" },
      { name: "Ketua Bidang Organisasi", email: "bidang.organisasi@imi-banten.example", passwordHash: await pass("Bidang2027!"), role: "pengurus" },
      { name: "Ketua Bidang Olahraga Sepeda Motor", email: "bidang.motor@imi-banten.example", passwordHash: await pass("Bidang2027!"), role: "operator" },
      { name: "Ketua Bidang Olahraga Mobil", email: "bidang.mobil@imi-banten.example", passwordHash: await pass("Bidang2027!"), role: "operator" },
      { name: "Ketua Bidang Wisata & Sport Tourism", email: "bidang.tourism@imi-banten.example", passwordHash: await pass("Bidang2027!"), role: "pengurus" },
      { name: "Ketua Bidang Teknik & Keselamatan", email: "bidang.teknik@imi-banten.example", passwordHash: await pass("Bidang2027!"), role: "operator" },
      { name: "Ketua Bidang Pembinaan Atlet & Usia Dini", email: "bidang.atlet@imi-banten.example", passwordHash: await pass("Bidang2027!"), role: "pengurus" },
      { name: "Ketua Bidang Hukum & Regulasi", email: "bidang.hukum@imi-banten.example", passwordHash: await pass("Bidang2027!"), role: "pengurus" },
      { name: "Ketua Bidang Media, Humas & Kemitraan", email: "bidang.humas@imi-banten.example", passwordHash: await pass("Bidang2027!"), role: "editor" },
    ],
  });

  /* ------------------------------- ARTICLES ------------------------------ */
  const articles = [
    {
      title: "IMI Banten Buka Kalender Kejuaraan Daerah 2027",
      slug: "imi-banten-buka-kalender-kejuaraan-daerah-2027",
      category: "Kejuaraan",
      cover: "/img/news-1.jpg",
      featured: true,
      excerpt:
        "Sebanyak delapan putaran kejuaraan daerah direncanakan berlangsung di empat sirkuit, dengan penambahan kelas pemula untuk pembalap usia 13–16 tahun.",
      content: `Kalender kejuaraan daerah 2027 resmi dibuka. Penyusunan agenda tahun depan menempatkan pembinaan usia dini sebagai prioritas, dengan kelas pemula yang dijalankan di setiap putaran.

## Delapan putaran, empat lokasi
Rangkaian kejuaraan direncanakan berlangsung di empat lokasi yang telah digunakan pada musim sebelumnya, dengan jeda antar-putaran minimal tiga pekan agar tim memiliki waktu untuk persiapan teknis.

Setiap putaran akan memakai format dua hari: sesi latihan resmi pada hari pertama dan balapan pada hari kedua. Format ini dipilih untuk memberi ruang bagi tim kecil agar tidak perlu mengeluarkan biaya tambahan.

## Kelas pemula dan sertifikasi
Kelas pemula dibuka untuk pembalap usia 13–16 tahun yang telah lulus sertifikasi keselamatan. Materi sertifikasi mencakup teknik berkendara, prosedur start, pemahaman bendera, dan penanganan insiden di lintasan.

> Keselamatan bukan pelengkap acara. Ia bagian dari kompetisi itu sendiri.

## Pendaftaran
Pendaftaran peserta dibuka secara daring melalui portal ini. Setiap peserta wajib melampirkan nomor lisensi yang masih berlaku, surat izin orang tua bagi peserta di bawah umur, dan bukti pembayaran biaya administrasi.

Jadwal lengkap, regulasi teknis, dan daftar kelas akan diumumkan bertahap melalui kanal resmi IMI Banten.`,
    },
    {
      title: "Tiga Pembalap Banten Tembus Podium Nasional",
      slug: "tiga-pembalap-banten-tembus-podium-nasional",
      category: "Prestasi",
      cover: "/img/news-3.jpg",
      featured: false,
      excerpt:
        "Hasil putaran nasional menempatkan tiga pembalap binaan daerah pada posisi podium, capaian terbaik dalam lima musim terakhir.",
      content: `Tiga pembalap yang dibina melalui klub anggota IMI Banten menutup putaran nasional dengan hasil podium. Capaian ini menjadi yang terbaik dalam lima musim terakhir.

## Konsistensi sepanjang musim
Dua dari tiga pembalap mencatatkan finis di sepuluh besar pada seluruh putaran, sementara satu pembalap lain mencatat kemenangan pertamanya pada kelas yang diikuti.

## Dampak bagi pembinaan daerah
Hasil ini memperkuat argumen bahwa pembinaan berbasis klub di daerah dapat menghasilkan pembalap kompetitif di level nasional, tanpa harus memindahkan pusat latihan ke luar provinsi.

Pengurus provinsi mencatat bahwa dukungan mekanik, logistik, dan pendampingan administrasi lisensi memainkan peran besar dalam pencapaian tersebut.`,
    },
    {
      title: "Standar Keselamatan Baru untuk Sirkuit Daerah",
      slug: "standar-keselamatan-baru-untuk-sirkuit-daerah",
      category: "Regulasi",
      cover: "/img/news-5.jpg",
      featured: false,
      excerpt:
        "Penilaian kelayakan lintasan mencakup run-off area, proteksi barrier, akses medis, dan prosedur evakuasi yang diperbarui.",
      content: `Penilaian kelayakan lintasan untuk musim mendatang memasukkan sejumlah pembaruan pada aspek keselamatan, mulai dari run-off area hingga prosedur evakuasi medis.

## Fokus penilaian
Penilaian menitikberatkan pada empat hal: lebar run-off area pada tikungan berkecepatan tinggi, kondisi barrier dan pagar pengaman, waktu respons tim medis, serta jalur evakuasi yang tidak memotong area balapan.

## Kewajiban penyelenggara
Setiap penyelenggara wajib menyerahkan dokumen kesiapan paling lambat 14 hari sebelum hari balapan, termasuk daftar tenaga medis dan ketersediaan ambulans.

Dokumen panduan lengkap tersedia pada halaman layanan digital dan dapat diunduh oleh klub maupun penyelenggara.`,
    },
    {
      title: "Direktori Klub: Delapan Kabupaten dan Kota Terpetakan",
      slug: "direktori-klub-delapan-kabupaten-kota-terpetakan",
      category: "Organisasi",
      cover: "/img/news-6.jpg",
      featured: false,
      excerpt:
        "Pemetaan klub dan komunitas otomotif di seluruh wilayah Banten menjadi dasar pembinaan dan penyaluran bantuan fasilitas.",
      content: `Pemetaan klub dan komunitas otomotif kini mencakup seluruh kabupaten dan kota di Provinsi Banten. Data ini menjadi dasar pembinaan, penyaluran bantuan fasilitas, dan penentuan lokasi kegiatan.

## Kategori keanggotaan
Klub dikelompokkan menjadi tiga status: terdaftar, anggota penuh, dan dalam verifikasi. Status ditentukan berdasarkan kelengkapan dokumen, struktur kepengurusan, dan aktivitas minimal satu tahun.

## Pembaruan data
Pengurus klub dapat mengajukan pembaruan data melalui dashboard. Perubahan akan ditinjau oleh operator sebelum dipublikasikan pada direktori.`,
    },
    {
      title: "Karting Masuk Kurikulum Pembinaan Usia Dini",
      slug: "karting-masuk-kurikulum-pembinaan-usia-dini",
      category: "Pembinaan",
      cover: "/img/news-7.jpg",
      featured: false,
      excerpt:
        "Program pembinaan usia dini menjadikan karting sebagai pintu masuk sebelum pembalap beralih ke kelas balap motor atau mobil.",
      content: `Karting ditetapkan sebagai pintu masuk pembinaan usia dini. Alasannya sederhana: biaya lebih terkendali, risiko lebih terukur, dan dasar teknik berkendara yang terbentuk lebih kuat.

## Tahapan pembinaan
Program dibagi menjadi tiga tahap: pengenalan keselamatan, penguasaan garis balap, dan kompetisi tingkat daerah. Setiap tahap memiliki indikator kelulusan yang jelas.

## Peran klub
Klub berperan sebagai penyelenggara sesi latihan rutin. IMI Banten menyediakan standar kurikulum dan pendampingan wasit agar kualitas pembinaan tetap seragam.`,
    },
    {
      title: "Drag Race Daerah Kembali Digelar Akhir Tahun",
      slug: "drag-race-daerah-kembali-digelar-akhir-tahun",
      category: "Kejuaraan",
      cover: "/img/news-4.jpg",
      featured: false,
      excerpt:
        "Kelas 201–400 meter dibuka untuk peserta umum dengan syarat kelengkapan keselamatan dan lisensi dasar.",
      content: `Kompetisi drag race daerah kembali digelar pada akhir tahun. Selain kelas utama, panitia membuka kelas terbuka bagi peserta umum dengan syarat kelengkapan keselamatan.

## Syarat peserta
Peserta wajib memakai perlengkapan keselamatan lengkap, memiliki lisensi dasar yang masih berlaku, dan lulus pemeriksaan teknis kendaraan. Pemeriksaan mencakup sistem rem, ban, sabuk pengaman, dan struktur rangka.

## Format lomba
Setiap peserta mendapat dua kesempatan lari resmi. Waktu terbaik dipakai untuk menentukan posisi pada babak gugur.`,
    },
    {
      title: "Panduan Perpanjangan Lisensi 2027 Telah Terbit",
      slug: "panduan-perpanjangan-lisensi-2027-telah-terbit",
      category: "Layanan",
      cover: "/img/news-8.jpg",
      featured: false,
      excerpt:
        "Alur perpanjangan kini sepenuhnya daring, dengan pelacakan status pengajuan menggunakan kode unik.",
      content: `Panduan perpanjangan lisensi diperbarui untuk musim 2027. Seluruh alur pengajuan kini dapat diselesaikan secara daring melalui portal ini.

## Alur pengajuan
Pemohon mengisi formulir digital, mengunggah dokumen pendukung, dan menerima kode unik untuk melacak status. Verifikasi dilakukan maksimal tujuh hari kerja.

## Dokumen yang diperlukan
Dokumen utama meliputi identitas, surat keterangan klub, hasil pemeriksaan kesehatan, dan bukti kepesertaan asuransi bila dipersyaratkan kelas tertentu.`,
    },
    {
      title: "Sinergi dengan Pemerintah Daerah untuk Fasilitas Latihan",
      slug: "sinergi-dengan-pemerintah-daerah-untuk-fasilitas-latihan",
      category: "Organisasi",
      cover: "/img/news-2.jpg",
      featured: false,
      excerpt:
        "Pembahasan bersama pemerintah daerah menyoroti kebutuhan fasilitas latihan permanen dan pengelolaan bersama.",
      content: `Pengurus provinsi membahas rencana penyediaan fasilitas latihan permanen bersama pemerintah daerah, termasuk skema pengelolaan bersama yang melibatkan klub.

## Kebutuhan utama
Fasilitas yang diusulkan mencakup lintasan latihan multi-disiplin, area paddock, ruang medis, dan akomodasi sederhana untuk pembalap luar kota.

## Tahap lanjut
Pembahasan teknis mengenai lahan, akses jalan, dan anggaran akan dilanjutkan dengan perangkat daerah terkait.`,
    },
  ];

  for (let i = 0; i < articles.length; i++) {
    const a = articles[i];
    await prisma.article.create({
      data: {
        ...a,
        author: "Redaksi IMI Banten",
        published: true,
        publishedAt: new Date(now.getTime() - (i + 1) * 36 * 3600 * 1000),
        views: 320 + i * 47,
      },
    });
  }

  /* -------------------------------- EVENTS ------------------------------- */
  const events = [
    {
      title: "Kejuaraan Daerah Banten — Putaran 4",
      slug: "kejuaraan-daerah-banten-putaran-4",
      category: "Kejuaraan",
      cover: "/img/event-1.jpg",
      location: "Sirkuit Daerah, Serang",
      address: "Kawasan Sirkuit Daerah, Kabupaten Serang",
      startAt: d("2026-12-14T07:00:00+07:00"),
      endAt: d("2026-12-15T17:00:00+07:00"),
      status: "dibuka",
      registrationOpen: true,
      quota: 120,
      deadline: d("2026-12-11T23:59:00+07:00"),
      description: `Putaran keempat kejuaraan daerah mempertemukan pembalap terbaik dari seluruh wilayah Banten. Kelas yang dipertandingkan mencakup balap motor standar, bebek modifikasi, dan kelas pemula yang baru dibuka musim ini.

Peserta wajib memakai perlengkapan keselamatan lengkap dan membawa lisensi yang masih berlaku. Pemeriksaan teknis kendaraan dilaksanakan sehari sebelum balapan.`,
    },
    {
      title: "Banten Drag Race — Desember Session",
      slug: "banten-drag-race-desember-session",
      category: "Drag Race",
      cover: "/img/event-2.jpg",
      location: "Landasan Udara, Kabupaten Serang",
      address: "Area Runway, Kabupaten Serang",
      startAt: d("2026-12-20T08:00:00+07:00"),
      endAt: d("2026-12-20T18:00:00+07:00"),
      status: "dibuka",
      registrationOpen: true,
      quota: 90,
      deadline: d("2026-12-18T23:59:00+07:00"),
      description: `Kompetisi akselerasi 201 meter dan 400 meter dengan kelas terbuka. Peserta umum diperbolehkan mengikuti kelas pemula dengan syarat kelengkapan keselamatan dan lisensi dasar.`,
    },
    {
      title: "Motocross Cup Banten — Seri 2",
      slug: "motocross-cup-banten-seri-2",
      category: "Motocross",
      cover: "/img/event-3.jpg",
      location: "Sirkuit Sekunder, Kabupaten Lebak",
      address: "Kawasan Latihan Motocross, Kabupaten Lebak",
      startAt: d("2027-01-17T08:00:00+07:00"),
      endAt: d("2027-01-17T17:00:00+07:00"),
      status: "akan-datang",
      registrationOpen: true,
      quota: 80,
      deadline: d("2027-01-14T23:59:00+07:00"),
      description: `Seri kedua motocross cup mempertandingkan kelas expert, intermediate, dan pemula di lintasan tanah dengan lebar 1,2 kilometer.`,
    },
    {
      title: "Karting Sprint — Kartu Cup Banten",
      slug: "karting-sprint-kartu-cup-banten",
      category: "Karting",
      cover: "/img/event-4.jpg",
      location: "Sirkuit Kart, Kota Tangerang Selatan",
      address: "Sirkuit Kart, Kota Tangerang Selatan",
      startAt: d("2027-02-07T08:00:00+07:00"),
      endAt: d("2027-02-07T16:00:00+07:00"),
      status: "akan-datang",
      registrationOpen: false,
      quota: 60,
      description: `Kompetisi karting untuk kategori cadet, junior, dan senior. Merupakan bagian dari program pembinaan usia dini yang dijalankan bersama klub anggota.`,
    },
    {
      title: "Rally Off-road Banten Terbuka",
      slug: "rally-off-road-banten-terbuka",
      category: "Off-road",
      cover: "/img/event-5.jpg",
      location: "Rute Selatan Banten",
      address: "Rute Selatan, Kabupaten Pandeglang",
      startAt: d("2027-03-14T07:00:00+07:00"),
      endAt: d("2027-03-15T17:00:00+07:00"),
      status: "akan-datang",
      registrationOpen: false,
      description: `Rally terbuka dengan rute tanah sepanjang 42 kilometer. Peserta terbagi dalam kelas mobil produksi, modifikasi, dan 4x4.`,
    },
    {
      title: "Anniversary Race & Family Gathering",
      slug: "anniversary-race-family-gathering",
      category: "Kegiatan",
      cover: "/img/event-3.jpg",
      location: "Serang",
      address: "Kawasan Serang, Banten",
      startAt: d("2026-11-15T09:00:00+07:00"),
      endAt: d("2026-11-15T15:00:00+07:00"),
      status: "selesai",
      registrationOpen: false,
      description: `Kegiatan resmi organisasi berupa anniversary race dan temu keluarga besar pecinta otomotif Banten.`,
    },
  ];
  const createdEvents: Record<string, string> = {};
  for (const e of events) {
    const c = await prisma.event.create({ data: e });
    createdEvents[e.slug] = c.id;
  }

  /* -------------------------------- CLUBS -------------------------------- */
  const clubs = [
    { name: "Serang Motor Sport", city: "Kota Serang", chairman: "Contoh Pengurus Klub", foundedYear: 2009, members: 128, affiliation: "Anggota Penuh", description: "Klub pembina balap motor jalan raya dan road race untuk wilayah Kota Serang, aktif menyelenggarakan latihan rutin bulanan." },
    { name: "Baramuda Racing Club", city: "Kabupaten Serang", chairman: "Contoh Pengurus Klub", foundedYear: 2013, members: 94, affiliation: "Anggota Penuh", description: "Klub drag race dan pengembangan mesin yang menaungi pembalap kelas 201 meter di wilayah Kabupaten Serang." },
    { name: "Cilegon Auto Owners", city: "Kota Cilegon", chairman: "Contoh Pengurus Klub", foundedYear: 2011, members: 210, affiliation: "Anggota Penuh", description: "Klub otomotif industri dengan kegiatan touring, touring trail, dan pengembangan motorsport." },
    { name: "Pandeglang Rally Team", city: "Kabupaten Pandeglang", chairman: "Contoh Pengurus Klub", foundedYear: 2016, members: 62, affiliation: "Terdaftar", description: "Fokus pada rally dan off-road dengan rute latihan di wilayah selatan Banten." },
    { name: "Lebak Dirt Rider", city: "Kabupaten Lebak", chairman: "Contoh Pengurus Klub", foundedYear: 2018, members: 77, affiliation: "Terdaftar", description: "Komunitas motor trail dan motocross yang membina pembalap pemula usia 12 tahun ke atas." },
    { name: "Tangerang Speed Club", city: "Kabupaten Tangerang", chairman: "Contoh Pengurus Klub", foundedYear: 2007, members: 165, affiliation: "Anggota Penuh", description: "Klub balap mobil dan karting dengan program pembinaan pembalap muda." },
    { name: "Kota Tangerang Racing", city: "Kota Tangerang", chairman: "Contoh Pengurus Klub", foundedYear: 2012, members: 143, affiliation: "Anggota Penuh", description: "Klub balap motor dengan fokus kelas bebek dan sport produksi." },
    { name: "Tangerang Selatan Kart Club", city: "Kota Tangerang Selatan", chairman: "Contoh Pengurus Klub", foundedYear: 2015, members: 58, affiliation: "Dalam Verifikasi", description: "Komunitas karting dengan program pembinaan usia dini dan kurikulum latihan berjenjang." },
  ];
  const createdClubs: Record<string, string> = {};
  for (const [i, c] of clubs.entries()) {
    const created = await prisma.club.create({
      data: {
        ...c,
        slug: c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        logo: `/img/club-${(i % 4) + 1}.svg`,
        phone: "+62 000 0000 00" + (i + 1),
        email: `klub${i + 1}@example.org`,
        published: true,
      },
    });
    createdClubs[created.slug] = created.id;
  }

  /* ------------------------------- ATHLETES ------------------------------ */
  const athletes = [
    { name: "Atlet Contoh 01", discipline: "Balap Motor", club: "Serang Motor Sport", number: 21, photo: "/img/athlete-1.jpg", city: "Kota Serang", featured: true, bio: "Pembalap kelas sport produksi, juara daerah dua musim berturut-turut. Data profil ini merupakan contoh untuk demonstrasi." },
    { name: "Atlet Contoh 02", discipline: "Balap Mobil", club: "Tangerang Speed Club", number: 44, photo: "/img/athlete-2.jpg", city: "Kabupaten Tangerang", featured: true, bio: "Pembalap touring car yang memulai karier dari karting. Data profil ini merupakan contoh." },
    { name: "Atlet Contoh 03", discipline: "Motocross", club: "Lebak Dirt Rider", number: 17, photo: "/img/athlete-3.jpg", city: "Kabupaten Lebak", featured: false, bio: "Pembalap motocross kelas intermediate dengan spesialisasi lintasan tanah. Data profil ini merupakan contoh." },
    { name: "Atlet Contoh 04", discipline: "Drag Race", club: "Baramuda Racing Club", number: 9, photo: "/img/athlete-4.jpg", city: "Kabupaten Serang", featured: false, bio: "Pembalap drag race kelas 201 meter. Data profil ini merupakan contoh." },
    { name: "Atlet Contoh 05", discipline: "Karting", club: "Tangerang Selatan Kart Club", number: 5, photo: "/img/athlete-5.jpg", city: "Kota Tangerang Selatan", featured: false, bio: "Pembalap karting kategori junior hasil pembinaan usia dini. Data profil ini merupakan contoh." },
    { name: "Atlet Contoh 06", discipline: "Off-road", club: "Pandeglang Rally Team", number: 33, photo: "/img/athlete-6.jpg", city: "Kabupaten Pandeglang", featured: false, bio: "Navigator dan pembalap rally off-road. Data profil ini merupakan contoh." },
  ];
  const createdAthletes: Record<string, string> = {};
  for (const [i, a] of athletes.entries()) {
    const clubId = createdClubs[
      clubs.find((c) => c.name === a.club)!.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    ];
    const created = await prisma.athlete.create({
      data: {
        name: a.name,
        slug: `atlet-contoh-0${i + 1}`,
        discipline: a.discipline,
        clubId,
        number: a.number,
        photo: a.photo,
        city: a.city,
        bio: a.bio,
        featured: a.featured,
        published: true,
      },
    });
    createdAthletes[created.id] = created.name;
    const ach = [
      { title: "Kejuaraan Daerah Banten", position: "Juara 1", year: 2026, level: "Daerah" },
      { title: "Kejuaraan Nasional", position: "Peringkat 5", year: 2025, level: "Nasional" },
      { title: "Kejuaraan Daerah Banten", position: "Juara 2", year: 2024, level: "Daerah" },
    ];
    for (const item of ach.slice(0, i % 3 === 0 ? 3 : 2)) {
      await prisma.achievement.create({
        data: { athleteId: created.id, ...item, eventName: item.title },
      });
    }
  }

  /* ---------------------------- CHAMPIONSHIPS ---------------------------- */
  const championships = [
    {
      title: "Kejuaraan Daerah Banten 2026 — Putaran 3",
      slug: "kejuaraan-daerah-banten-2026-putaran-3",
      category: "Balap Motor",
      location: "Sirkuit Daerah, Serang",
      date: d("2026-11-08T08:00:00+07:00"),
      cover: "/img/result-1.jpg",
      description: "Hasil resmi putaran ketiga kejuaraan daerah untuk kelas balap motor standar dan bebek modifikasi.",
      entries: [
        { position: 1, name: "Atlet Contoh 01", club: "Serang Motor Sport", points: 25, notes: "Waktu terbaik 18:42.115" },
        { position: 2, name: "Atlet Contoh 07", club: "Kota Tangerang Racing", points: 20 },
        { position: 3, name: "Atlet Contoh 08", club: "Serang Motor Sport", points: 16 },
        { position: 4, name: "Atlet Contoh 09", club: "Baramuda Racing Club", points: 13 },
        { position: 5, name: "Atlet Contoh 10", club: "Cilegon Auto Owners", points: 11 },
      ],
    },
    {
      title: "Motocross Cup Banten — Seri 1",
      slug: "motocross-cup-banten-seri-1",
      category: "Motocross",
      location: "Sirkuit Sekunder, Kabupaten Lebak",
      date: d("2026-10-18T08:00:00+07:00"),
      cover: "/img/result-2.jpg",
      description: "Klasemen akhir seri pertama motocross cup untuk kelas expert dan intermediate.",
      entries: [
        { position: 1, name: "Atlet Contoh 03", club: "Lebak Dirt Rider", points: 25 },
        { position: 2, name: "Atlet Contoh 11", club: "Pandeglang Rally Team", points: 20 },
        { position: 3, name: "Atlet Contoh 12", club: "Lebak Dirt Rider", points: 16 },
      ],
    },
    {
      title: "Karting Sprint Cup — Seri Akhir",
      slug: "karting-sprint-cup-seri-akhir",
      category: "Karting",
      location: "Sirkuit Kart, Kota Tangerang Selatan",
      date: d("2026-09-06T08:00:00+07:00"),
      cover: "/img/result-3.jpg",
      description: "Hasil seri akhir karting sprint cup kategori junior dan senior.",
      entries: [
        { position: 1, name: "Atlet Contoh 05", club: "Tangerang Selatan Kart Club", points: 25 },
        { position: 2, name: "Atlet Contoh 13", club: "Tangerang Speed Club", points: 20 },
        { position: 3, name: "Atlet Contoh 14", club: "Tangerang Selatan Kart Club", points: 16 },
      ],
    },
  ];
  for (const c of championships) {
    const { entries, ...rest } = c;
    await prisma.championship.create({
      data: { ...rest, published: true, entries: { create: entries } },
    });
  }

  /* ------------------------------ STAFF ---------------------------------- */
  for (const s of OFFICIAL_PROVINCE_STAFF) {
    await prisma.staff.create({
      data: {
        ...s,
        photo: null,
        period: OFFICIAL_STAFF_PERIOD,
        bio: OFFICIAL_STAFF_BIO,
        published: true,
      },
    });
  }

  const pengcabStaff = [
    { slug: "pengcab-kab-lebak", name: "Pengurus Pengcab Lebak", position: "Ketua Pengcab Kabupaten Lebak", bidang: "Pengcab Kabupaten/Kota", order: 76 },
    { slug: "pengcab-kab-pandeglang", name: "Pengurus Pengcab Pandeglang", position: "Ketua Pengcab Kabupaten Pandeglang", bidang: "Pengcab Kabupaten/Kota", order: 77 },
    { slug: "pengcab-kab-serang", name: "Pengurus Pengcab Kab. Serang", position: "Ketua Pengcab Kabupaten Serang", bidang: "Pengcab Kabupaten/Kota", order: 78 },
    { slug: "pengcab-kota-serang", name: "Pengurus Pengcab Kota Serang", position: "Ketua Pengcab Kota Serang", bidang: "Pengcab Kabupaten/Kota", order: 79 },
    { slug: "pengcab-kota-cilegon", name: "Pengurus Pengcab Cilegon", position: "Ketua Pengcab Kota Cilegon", bidang: "Pengcab Kabupaten/Kota", order: 80 },
    { slug: "pengcab-kab-tangerang", name: "Pengurus Pengcab Kab. Tangerang", position: "Ketua Pengcab Kabupaten Tangerang", bidang: "Pengcab Kabupaten/Kota", order: 81 },
    { slug: "pengcab-kota-tangerang", name: "Pengurus Pengcab Kota Tangerang", position: "Ketua Pengcab Kota Tangerang", bidang: "Pengcab Kabupaten/Kota", order: 82 },
    { slug: "pengcab-kota-tangerang-selatan", name: "Pengurus Pengcab Tangsel", position: "Ketua Pengcab Kota Tangerang Selatan", bidang: "Pengcab Kabupaten/Kota", order: 83 },
  ];
  for (const s of pengcabStaff) {
    await prisma.staff.create({
      data: {
        ...s,
        photo: null,
        period: "Periode kepengurusan menunggu penetapan",
        bio: "Profil pengurus belum tersedia. Data ini adalah placeholder yang dapat diubah melalui dashboard admin.",
        published: true,
      },
    });
  }

  /* ------------------------------ GALLERY -------------------------------- */
  const gallery = [
    ["Grid start putaran daerah", "/img/gallery-1.jpg", "Kejuaraan"],
    ["Podium juara umum", "/img/gallery-2.jpg", "Prestasi"],
    ["Persiapan tim di paddock", "/img/gallery-3.jpg", "Kegiatan"],
    ["Detail roda dan ban balap", "/img/gallery-4.jpg", "Dokumentasi"],
    ["Aerodinamika mobil formula", "/img/gallery-5.jpg", "Dokumentasi"],
    ["Start massal motocross", "/img/gallery-6.jpg", "Kejuaraan"],
    ["Balapan touring car", "/img/gallery-7.jpg", "Kejuaraan"],
    ["Selebrasi podium", "/img/gallery-8.jpg", "Prestasi"],
    ["Mobil formula klasik", "/img/gallery-9.jpg", "Dokumentasi"],
    ["Sirkuit dari udara", "/img/gallery-10.jpg", "Lokasi"],
    ["Aksi tikungan cepat", "/img/gallery-11.jpg", "Kejuaraan"],
    ["Drag car di lintasan", "/img/gallery-12.jpg", "Kejuaraan"],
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
    ["Foto Bersama Peserta Seminar IMI 2026", "/img/rakernas-01.jpg", "Kegiatan"],
    ["Pemaparan GP Mandalika 2026 pada Rakernas IMI", "/img/rakernas-02.jpg", "Kegiatan"],
    ["Pelantikan Pengurus pada Rakernas IMI 2026", "/img/rakernas-03.jpg", "Kegiatan"],
    ["Sidang Bidang Organisasi IMI Pusat — Rakernas 2026", "/img/rakernas-04.jpg", "Kegiatan"],
    ["Deretan Pataka IMI Provinsi Termasuk IMI Banten", "/img/rakernas-05.jpg", "Dokumentasi"],
    ["Suasana Sidang Pleno Rakernas IMI 2026", "/img/rakernas-06.jpg", "Kegiatan"],
    ["Pengurus & Peserta di Backdrop Rakernas IMI 2026", "/img/rakernas-07.jpg", "Kegiatan"],
    ["Meja Delegasi IMI Banten pada Rakernas IMI 2026", "/img/rakernas-08.jpg", "Dokumentasi"],
    ["Delegasi IMI Banten di Rakernas IMI 2026 Pekanbaru", "/img/rakernas-09.jpg", "Kegiatan"],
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
  ];
  for (const [title, url, category] of gallery) {
    const isXfile = url.includes("xfile-drag-");
    const isRakernas = url.includes("rakernas-");
    const isPbs = url.includes("pbs-");
    await prisma.galleryItem.create({
      data: {
        title,
        url,
        type: "photo",
        category,
        thumbnail: url,
        eventName: isXfile
          ? "Aspira Premio Drag Series — X-File Auto Sport"
          : isRakernas
            ? "Rakernas IMI 2026 — Pekanbaru"
            : isPbs
              ? "PBS — Aspira Premio Drag Series"
              : "Dokumentasi contoh",
      },
    });
  }

  /* ------------------------------ DOCUMENTS ------------------------------ */
  const docs = [
    ["Formulir Pendaftaran Peserta Kejuaraan", "Formulir", "/documents/formulir-pendaftaran-peserta.pdf", "184 KB"],
    ["Panduan Perpanjangan Lisensi 2027", "Panduan", "/documents/panduan-lisensi.pdf", "212 KB"],
    ["Formulir Registrasi Klub", "Formulir", "/documents/formulir-registrasi-klub.pdf", "168 KB"],
    ["Ringkasan Regulasi Keselamatan Lintasan", "Regulasi", "/documents/regulasi-keselamatan.pdf", "246 KB"],
  ];
  for (const [title, category, fileUrl, size] of docs) {
    await prisma.document.create({
      data: { title, category, fileUrl, size, description: "Dokumen contoh — ganti dengan berkas resmi melalui dashboard.", published: true, downloads: Math.floor(Math.random() * 80) + 12 },
    });
  }

  /* --------------------------- REGISTRATIONS ----------------------------- */
  const regs = [
    { code: "IMI-2026-A7K2QX", type: "event", eventId: createdEvents["kejuaraan-daerah-banten-putaran-4"], name: "Peserta Contoh 01", email: "peserta1@example.org", phone: "6280000000001", club: "Serang Motor Sport", category: "Balap Motor Standar", licenseNo: "IMI-D-000123", status: "disetujui" },
    { code: "IMI-2026-B3M8ZT", type: "event", eventId: createdEvents["banten-drag-race-desember-session"], name: "Peserta Contoh 02", email: "peserta2@example.org", phone: "6280000000002", club: "Baramuda Racing Club", category: "201 Meter", licenseNo: "IMI-D-000456", status: "diproses" },
    { code: "IMI-2026-C9P4RW", type: "lisensi", name: "Pemohon Contoh 03", email: "pemohon3@example.org", phone: "6280000000003", club: "Lebak Dirt Rider", category: "Lisensi Dasar", status: "baru" },
    { code: "IMI-2026-D1N7VK", type: "klub", name: "Perwakilan Klub Contoh", email: "klub@example.org", phone: "6280000000004", club: "Tangerang Selatan Kart Club", category: "Registrasi Klub Baru", status: "disetujui" },
    { code: "IMI-2026-E5Q2HY", type: "event", eventId: createdEvents["motocross-cup-banten-seri-2"], name: "Peserta Contoh 05", email: "peserta5@example.org", phone: "6280000000005", club: "Lebak Dirt Rider", category: "Motocross Intermediate", licenseNo: "IMI-D-000789", status: "baru" },
  ];
  for (const r of regs) {
    await prisma.registration.create({ data: { ...r, notes: null } });
  }

  /* ------------------------------ MESSAGES ------------------------------- */
  await prisma.message.createMany({
    data: [
      { name: "Pengirim Contoh 01", email: "pengirim1@example.org", phone: "6280000000011", subject: "Informasi lisensi pemula", body: "Selamat pagi, saya ingin menanyakan persyaratan lisensi untuk pembalap pemula usia 14 tahun. Terima kasih.", status: "baru" },
      { name: "Pengirim Contoh 02", email: "pengirim2@example.org", phone: "6280000000012", subject: "Pendaftaran klub baru", body: "Kami komunitas otomotif di Kabupaten Lebak dan ingin mendaftar sebagai klub anggota. Mohon informasi alurnya.", status: "dibaca" },
      { name: "Pengirim Contoh 03", email: "pengirim3@example.org", phone: "6280000000013", subject: "Kerja sama media partner", body: "Kami media lokal yang fokus pada otomotif dan ingin mengajukan kerja sama peliputan agenda kejuaraan.", status: "dibalas" },
    ],
  });

  /* ------------------------------- AUDIT --------------------------------- */
  await prisma.auditLog.createMany({
    data: [
      { userName: "Super Admin", action: "login", entity: "auth", detail: "Login berhasil", ip: "127.0.0.1" },
      { userName: "Administrator", action: "create", entity: "article", detail: "Membuat artikel: IMI Banten Buka Kalender Kejuaraan Daerah 2027", ip: "127.0.0.1" },
      { userName: "Operator Event", action: "update", entity: "registration", detail: "Mengubah status pendaftaran IMI-2026-A7K2QX menjadi disetujui", ip: "127.0.0.1" },
    ],
  });

  console.log("Seed selesai.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
