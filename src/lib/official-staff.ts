export type OfficialStaffSeed = {
  slug: string;
  name: string;
  position: string;
  bidang: string;
  order: number;
  photo?: string;
};

export const OFFICIAL_STAFF_PERIOD = "Masa Bakti 2022 – 2027 (SK 065/IMI/KEP/IV/2024)";
export const OFFICIAL_STAFF_BIO =
  "Pengurus Ikatan Motor Indonesia Provinsi Banten berdasarkan Surat Keputusan IMI Pusat Nomor 065/IMI/KEP/IV/2024 tentang Kepengurusan IMI Banten Masa Bakti 2022 – 2027.";

export const OFFICIAL_PROVINCE_STAFF: OfficialStaffSeed[] = [
  // Badan Pengurus Inti & Ketua Bidang (tampil di bagian Pengurus Provinsi)
  { slug: "ketua-tubagus-roy-fachroji-basuni", name: "Tubagus Roy Fachroji Basuni", position: "Ketua", bidang: "Pimpinan", order: 1 },
  { slug: "ketua-harian-h-tubagus-tusabih", name: "H. Tubagus Tusabih", position: "Ketua Harian", bidang: "Pimpinan", order: 2 },
  { slug: "sekretaris-asep-hilmi", name: "Asep Hilmi", position: "Sekretaris", bidang: "Sekretariat", order: 3 },
  { slug: "wakil-sekretaris-syamsul-rizal", name: "Syamsul Rizal", position: "Wakil Sekretaris", bidang: "Sekretariat", order: 4 },
  { slug: "bendahara-erwindo", name: "Erwindo", position: "Bendahara", bidang: "Keuangan", order: 5 },
  { slug: "wakil-bendahara-fauzi", name: "Fauzi", position: "Wakil Bendahara", bidang: "Keuangan", order: 6 },
  { slug: "ketua-bidang-organisasi-maman-abdurohman", name: "Maman Abdurohman", position: "Ketua Bidang Organisasi", bidang: "Bidang Organisasi", order: 7 },
  { slug: "ketua-bidang-motor-tubagus-bai-mahdi", name: "Tubagus Bai Mahdi", position: "Ketua Bidang Olahraga Sepeda Motor", bidang: "Bidang Olahraga Sepeda Motor", order: 8 },
  { slug: "ketua-bidang-mobil-eko-ryanto", name: "Eko Ryanto", position: "Ketua Bidang Olahraga Mobil", bidang: "Bidang Olahraga Mobil", order: 9 },
  { slug: "ketua-bidang-mobilitas-h-dedi-romdoni", name: "H. Dedi Romdoni", position: "Ketua Bidang Mobilitas", bidang: "Bidang Mobilitas", order: 10 },
  { slug: "ketua-bidang-it-digital-tubagus-udrasengsana", name: "Tubagus Udrasengsana", position: "Ketua Bidang IT & Digital", bidang: "Bidang IT & Digital", order: 11 },
  { slug: "ketua-bidang-hub-lembaga-h-tamimi", name: "H. Tamimi", position: "Ketua Bidang Hubungan Antar Lembaga", bidang: "Bidang Hubungan Antar Lembaga", order: 12 },
  { slug: "ketua-bidang-advokasi-hukum-h-muhammad-idris", name: "H. Muhammad Idris", position: "Ketua Bidang Advokasi & Hukum", bidang: "Bidang Advokasi & Hukum", order: 13 },
  { slug: "ketua-bidang-komunikasi-medsos-h-tubagus-samsul-marif", name: "H. Tubagus Samsul Marif", position: "Ketua Bidang Komunikasi & Media Sosial", bidang: "Bidang Komunikasi & Media Sosial", order: 14 },

  // Komisi Organisasi
  { slug: "komisi-org-keanggotaan-adi-bagus-setiadi", name: "Adi Bagus Setiadi", position: "Ketua Komisi Organisasi - Keanggotaan", bidang: "Komisi Organisasi", order: 15 },
  { slug: "komisi-org-pembinaan-h-tubagus-baenurzaman", name: "H. Tubagus Baenurzaman", position: "Ketua Komisi Organisasi - Pembinaan & Pengembangan", bidang: "Komisi Organisasi", order: 16 },
  { slug: "komisi-org-pembinaan-tommy-sutisna", name: "Tommy Sutisna", position: "Anggota Komisi Organisasi - Pembinaan & Pengembangan", bidang: "Komisi Organisasi", order: 17 },
  { slug: "komisi-org-medis-dr-ratu-biru-nabila", name: "dr. Ratu Biru Nabila", position: "Ketua Komisi Organisasi - Medis", bidang: "Komisi Organisasi", order: 18 },
  { slug: "komisi-org-medis-anggi-setiawan", name: "Anggi Setiawan", position: "Anggota Komisi Organisasi - Medis", bidang: "Komisi Organisasi", order: 19 },
  { slug: "komisi-org-lisensi-tafsiri", name: "Tafsiri", position: "Ketua Komisi Organisasi - Lisensi & Sertifikasi", bidang: "Komisi Organisasi", order: 20 },

  // Komisi Olahraga Sepeda Motor
  { slug: "komisi-motor-balap-h-dedi-mulyana", name: "H. Dedi Mulyana, S.Sos", position: "Ketua Komisi Olahraga Sepeda Motor - Balap Motor", bidang: "Komisi Olahraga Sepeda Motor", order: 21 },
  { slug: "komisi-motor-balap-rizaludin-sidqi", name: "Rizaludin Sidqi", position: "Anggota Komisi Olahraga Sepeda Motor - Balap Motor", bidang: "Komisi Olahraga Sepeda Motor", order: 22 },
  { slug: "komisi-motor-drag-bike-hendra-irawan", name: "Hendra Irawan", position: "Ketua Komisi Olahraga Sepeda Motor - Drag Bike", bidang: "Komisi Olahraga Sepeda Motor", order: 23 },
  { slug: "komisi-motor-motocross-ahmad-izzal-labiba", name: "Ahmad Izzal Labiba", position: "Ketua Komisi Olahraga Sepeda Motor - Motocross", bidang: "Komisi Olahraga Sepeda Motor", order: 24 },
  { slug: "komisi-motor-motocross-gerry-sena", name: "Gerry Sena", position: "Anggota Komisi Olahraga Sepeda Motor - Motocross", bidang: "Komisi Olahraga Sepeda Motor", order: 25 },
  { slug: "komisi-motor-motocross-dikeu-suryadi", name: "Dikeu Suryadi", position: "Anggota Komisi Olahraga Sepeda Motor - Motocross", bidang: "Komisi Olahraga Sepeda Motor", order: 26 },
  { slug: "komisi-motor-grasstrack-adi-humaedi", name: "Adi Humaedi", position: "Ketua Komisi Olahraga Sepeda Motor - Grasstrack", bidang: "Komisi Olahraga Sepeda Motor", order: 27 },
  { slug: "komisi-motor-grasstrack-ujang-hambali", name: "Ujang Hambali", position: "Anggota Komisi Olahraga Sepeda Motor - Grasstrack", bidang: "Komisi Olahraga Sepeda Motor", order: 28 },
  { slug: "komisi-motor-supermoto-irman-sopandi", name: "Irman Sopandi", position: "Ketua Komisi Olahraga Sepeda Motor - Supermoto", bidang: "Komisi Olahraga Sepeda Motor", order: 29 },
  { slug: "komisi-motor-adventure-h-riski-erpina-lestari", name: "H. Riski Erpina Lestari", position: "Ketua Komisi Olahraga Sepeda Motor - Adventure", bidang: "Komisi Olahraga Sepeda Motor", order: 30 },
  { slug: "komisi-motor-teknik-onroad-nurdin", name: "Nurdin", position: "Ketua Komisi Teknik & Safety Sepeda Motor (On The Road)", bidang: "Komisi Olahraga Sepeda Motor", order: 31 },
  { slug: "komisi-motor-teknik-offroad-chail-amin", name: "Chail Amin", position: "Ketua Komisi Teknik & Safety Sepeda Motor (Off The Road)", bidang: "Komisi Olahraga Sepeda Motor", order: 32 },

  // Komisi Olahraga Mobil
  { slug: "komisi-mobil-balap-irfan-mujani", name: "Irfan Mujani", position: "Ketua Komisi Olahraga Mobil - Balap Mobil", bidang: "Komisi Olahraga Mobil", order: 33 },
  { slug: "komisi-mobil-drag-race-tubagus-bambang-saifullah", name: "Tubagus Bambang Saifullah", position: "Ketua Komisi Olahraga Mobil - Drag Race", bidang: "Komisi Olahraga Mobil", order: 34 },
  { slug: "komisi-mobil-drag-race-herdian-widiatama", name: "Herdian Widiatama, SE", position: "Anggota Komisi Olahraga Mobil - Drag Race", bidang: "Komisi Olahraga Mobil", order: 35 },
  { slug: "komisi-mobil-slalom-ricky-kusuma", name: "Ricky Kusuma", position: "Ketua Komisi Olahraga Mobil - Slalom", bidang: "Komisi Olahraga Mobil", order: 36 },
  { slug: "komisi-mobil-karting-reza-apriansyah", name: "Reza Apriansyah", position: "Ketua Komisi Olahraga Mobil - Karting", bidang: "Komisi Olahraga Mobil", order: 37 },
  { slug: "komisi-mobil-drifting-gagan-sofiana-martadiredja", name: "Gagan Sofiana Martadiredja", position: "Ketua Komisi Olahraga Mobil - Drifting", bidang: "Komisi Olahraga Mobil", order: 38 },
  { slug: "komisi-mobil-rally-m-idas-maulana", name: "M. Idas Maulana", position: "Ketua Komisi Olahraga Mobil - Rally & Sprint Rally", bidang: "Komisi Olahraga Mobil", order: 39 },
  { slug: "komisi-mobil-speed-offroad-tubagus-aria-mandalika", name: "Tubagus Aria Mandalika", position: "Ketua Komisi Olahraga Mobil - Speed Off Road", bidang: "Komisi Olahraga Mobil", order: 40 },
  { slug: "komisi-mobil-adventure-offroad-ruli-fadillah", name: "Ruli Fadillah", position: "Ketua Komisi Olahraga Mobil - Adventure Off Road", bidang: "Komisi Olahraga Mobil", order: 41 },
  { slug: "komisi-mobil-teknik-safety-roni-handayani", name: "Roni Handayani", position: "Ketua Komisi Teknik & Safety Olahraga Mobil", bidang: "Komisi Olahraga Mobil", order: 42 },

  // Komisi Mobilitas
  { slug: "komisi-mobilitas-wisata-muhammad-faisal-abduh", name: "Muhammad Faisal Abduh", position: "Ketua Komisi Mobilitas - Wisata", bidang: "Komisi Mobilitas", order: 43 },
  { slug: "komisi-mobilitas-sosial-wahyu-yolan", name: "Wahyu Yolan", position: "Ketua Komisi Mobilitas - Sosial", bidang: "Komisi Mobilitas", order: 44 },
  { slug: "komisi-mobilitas-lingkungan-ali-nurdin", name: "Ali Nurdin", position: "Ketua Komisi Mobilitas - Lingkungan Hidup", bidang: "Komisi Mobilitas", order: 45 },
  { slug: "komisi-mobilitas-touring-mobil-agus-dahlan", name: "Agus Dahlan", position: "Ketua Komisi Mobilitas - Touring Mobil", bidang: "Komisi Mobilitas", order: 46 },
  { slug: "komisi-mobilitas-touring-motor-fikar-yudhistira", name: "Fikar Yudhistira", position: "Ketua Komisi Mobilitas - Touring Sepeda Motor", bidang: "Komisi Mobilitas", order: 47 },
  { slug: "komisi-mobilitas-touring-motor-ahmad-nurul-hadi", name: "Ahmad Nurul Hadi", position: "Anggota Komisi Mobilitas - Touring Sepeda Motor", bidang: "Komisi Mobilitas", order: 48 },
  { slug: "komisi-mobilitas-keselamatan-dedi-supriyadi", name: "Dedi Supriyadi", position: "Ketua Komisi Mobilitas - Keselamatan Berkendaraan", bidang: "Komisi Mobilitas", order: 49 },
  { slug: "komisi-mobilitas-keselamatan-acun-wimali", name: "Acun Wimali", position: "Anggota Komisi Mobilitas - Keselamatan Berkendaraan", bidang: "Komisi Mobilitas", order: 50 },
  { slug: "komisi-mobilitas-modifikasi-hendri-setiawan", name: "Hendri Setiawan", position: "Ketua Komisi Mobilitas - Modifikasi", bidang: "Komisi Mobilitas", order: 51 },
  { slug: "komisi-mobilitas-listrik-mohammad-novi-f", name: "Mohammad Novi F", position: "Ketua Komisi Mobilitas - Kendaraan Listrik", bidang: "Komisi Mobilitas", order: 52 },

  // Komisi IT & Digital
  { slug: "komisi-it-buche-darajatun", name: "Buche Darajatun", position: "Ketua Komisi IT & Digital - Informasi Teknologi (IT)", bidang: "Komisi IT & Digital", order: 53 },
  { slug: "komisi-it-digital-marketing-ahmad-suhandi", name: "Ahmad Suhandi, S.E., M.M.", position: "Ketua Komisi IT & Digital - Digital Marketing", bidang: "Komisi IT & Digital", order: 54 },
  { slug: "komisi-it-digital-motorsport-tubagus-ibrahim", name: "Tubagus Ibrahim", position: "Ketua Komisi IT & Digital - Digital Motorsport", bidang: "Komisi IT & Digital", order: 55 },
  { slug: "komisi-it-mini-4wd-ivan-krisdiyanto", name: "Ivan Krisdiyanto", position: "Ketua Komisi IT & Digital - Mini 4WD", bidang: "Komisi IT & Digital", order: 56 },

  // Komisi Advokasi & Hukum
  { slug: "komisi-advokasi-hukum-mas-nana-jumena", name: "Mas Nana Jumena", position: "Ketua Komisi Advokasi & Hukum", bidang: "Komisi Advokasi & Hukum", order: 57 },
  { slug: "komisi-advokasi-hukum-chandra-efana", name: "Chandra Efana", position: "Anggota Komisi Advokasi & Hukum", bidang: "Komisi Advokasi & Hukum", order: 58 },

  // Komisi Komunikasi & Media Sosial
  { slug: "komisi-komunikasi-medsos-muhammad-farid", name: "Muhammad Farid", position: "Ketua Komisi Komunikasi & Media Sosial", bidang: "Komisi Komunikasi & Media Sosial", order: 59 },

  // Badan Pembina (tampil di bagian Badan Pengurus)
  { slug: "badan-pembina-gubernur-banten", name: "Andra Soni, S.M., M.AP.", position: "Gubernur Provinsi Banten", bidang: "Badan Pembina", order: 60, photo: "/img/pembina/gubernur-banten.jpg" },
  { slug: "badan-pembina-ketua-dprd-banten", name: "H. Fahmi Hakim, S.E.", position: "Ketua DPRD Prov. Banten", bidang: "Badan Pembina", order: 61, photo: "/img/pembina/ketua-dprd-banten.jpg" },
  { slug: "badan-pembina-kapolda-banten", name: "Irjen Pol. Hendra Kurniawan, S.I.K., M.M., M.H.", position: "Kapolda Banten", bidang: "Badan Pembina", order: 62 },
  { slug: "badan-pembina-kajati-banten", name: "Herry Hermanus Horo, S.H.", position: "Kajati Banten", bidang: "Badan Pembina", order: 63, photo: "/img/pembina/kajati-banten.jpg" },
  { slug: "badan-pembina-danrem-maulana-yusuf", name: "Brigjen TNI Daru Cahyadi Soeprapto, S.Sos., M.M.", position: "Danrem Maulana Yusuf", bidang: "Badan Pembina", order: 64, photo: "/img/pembina/danrem-maulana-yusuf.jpg" },

  // Badan Penasehat (tampil di bagian Badan Pengurus)
  { slug: "badan-penasehat-ketua-koni-banten", name: "Kombes Pol (Purn) Dr. H. Agus Rasyid, S.H., M.H.", position: "Ketua Umum KONI Prov. Banten", bidang: "Badan Penasehat", order: 65 },
  { slug: "badan-penasehat-dirlantas-polda-banten", name: "Kombes Pol Oki Bagus Setiaji", position: "Dir. Lantas Polda Banten", bidang: "Badan Penasehat", order: 66 },
  { slug: "badan-penasehat-dirintelkam-polda-banten", name: "Kombes Pol Wirasto Adi Nugroho, S.I.K.", position: "Dir. Intelkam Polda Banten", bidang: "Badan Penasehat", order: 67 },
  { slug: "badan-penasehat-kadishub-banten", name: "Endad Haryanto, S.E., M.Si.", position: "Plt. Kepala Dinas Perhubungan Prov. Banten", bidang: "Badan Penasehat", order: 68 },
  { slug: "badan-penasehat-kadispora-banten", name: "Dr. Drs. H. Ahmad Syaukani, M.Si.", position: "Kepala Dinas Pemuda dan Olahraga Prov. Banten", bidang: "Badan Penasehat", order: 69 },
  { slug: "badan-penasehat-kaban-pendapatan-banten", name: "Rd. Berly Rizki Natakusumah, S.H., M.Si.", position: "Kepala Badan Pendapatan Provinsi Banten", bidang: "Badan Penasehat", order: 70 },
  { slug: "badan-penasehat-hj-ratu-atut-chosiyah", name: "Hj. Ratu Atut Chosiyah", position: "Anggota Badan Penasihat", bidang: "Badan Penasehat", order: 71 },
  { slug: "badan-penasehat-h-tubagus-haerul-jaman", name: "H. Tubagus Haerul Jaman", position: "Anggota Badan Penasihat", bidang: "Badan Penasehat", order: 72 },
  { slug: "badan-penasehat-h-andika-hazrumy", name: "H. Andika Hazrumy", position: "Anggota Badan Penasihat", bidang: "Badan Penasehat", order: 73 },
  { slug: "badan-penasehat-drs-suyadi-wiraatmaja", name: "Drs. Suyadi Wiraatmaja", position: "Anggota Badan Penasihat", bidang: "Badan Penasehat", order: 74 },
  { slug: "badan-penasehat-cecep-mulyadi", name: "Cecep Mulyadi, S.E., M.M.", position: "Anggota Badan Penasihat", bidang: "Badan Penasehat", order: 75 },
];

export const PLACEHOLDER_STAFF_SLUGS = [
  "tb-roy-fachroji-basuni",
  "pengurus-1",
  "pengurus-2",
  "pengurus-3",
  "pengurus-4",
  "pengurus-5",
  "pengurus-6",
  "pengurus-7",
  "pengurus-8",
  "pengurus-9",
  "bidang-1-organisasi",
  "bidang-2-olahraga-motor",
  "bidang-3-olahraga-mobil",
  "bidang-4-sport-tourism",
  "bidang-5-teknik-keselamatan",
  "bidang-6-pembinaan-atlet",
  "bidang-7-hukum-regulasi",
  "bidang-8-media-humas",
  "badan-pembina",
  "badan-penasihat",
  "badan-pengawas",
  "badan-medis-keselamatan",
  "badan-juri-scrutineering",
];
