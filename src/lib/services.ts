export type ServiceDef = {
  slug: string;
  title: string;
  short: string;
  description: string;
  icon: "license" | "club" | "event" | "download";
  requirements: string[];
  steps: { title: string; desc: string }[];
  cta: string;
};

export const SERVICES: ServiceDef[] = [
  {
    slug: "lisensi",
    title: "Lisensi & Perpanjangan",
    short: "Pembuatan lisensi baru dan perpanjangan lisensi atlet.",
    description:
      "Setiap peserta kejuaraan wajib memiliki lisensi IMI yang masih berlaku. Pengajuan lisensi baru maupun perpanjangan dilakukan secara daring melalui formulir di bawah. Setelah dokumen diverifikasi, kode lisensi akan diterbitkan dan dapat dilacak statusnya.",
    icon: "license",
    requirements: [
      "Identitas diri (KTP/kartu pelajar) yang masih berlaku",
      "Surat keterangan dari klub anggota",
      "Hasil pemeriksaan kesehatan",
      "Pas foto terbaru",
      "Bukti kepesertaan asuransi (untuk kelas tertentu)",
    ],
    steps: [
      { title: "Isi formulir", desc: "Lengkapi data pemohon dan unggah keterangan pendukung melalui sekretariat." },
      { title: "Verifikasi", desc: "Operator memeriksa kelengkapan dokumen maksimal 7 hari kerja." },
      { title: "Penerbitan", desc: "Lisensi diterbitkan dan status dapat dilacak dengan kode pengajuan." },
    ],
    cta: "Ajukan lisensi",
  },
  {
    slug: "registrasi-klub",
    title: "Registrasi Klub",
    short: "Pendaftaran klub dan komunitas otomotif sebagai anggota.",
    description:
      "Klub dan komunitas otomotif dapat mengajukan registrasi sebagai anggota IMI Provinsi Banten. Registrasi mencakup verifikasi struktur kepengurusan, domisili, dan rencana kegiatan. Klub terdaftar berhak mengikuti kejuaraan daerah dan mengajukan atlet.",
    icon: "club",
    requirements: [
      "Nama dan domisili klub",
      "Susunan kepengurusan",
      "Daftar anggota aktif",
      "Rencana kegiatan satu tahun",
      "Rekomendasi dari klub terdaftar (bila ada)",
    ],
    steps: [
      { title: "Pengajuan", desc: "Kirim data klub melalui formulir registrasi." },
      { title: "Verifikasi", desc: "Pengurus memeriksa kelengkapan dan status keanggotaan." },
      { title: "Penetapan", desc: "Klub ditetapkan sebagai terdaftar atau anggota penuh." },
    ],
    cta: "Daftarkan klub",
  },
  {
    slug: "pendaftaran-event",
    title: "Pendaftaran Event",
    short: "Pendaftaran peserta untuk agenda dan kejuaraan yang dibuka.",
    description:
      "Pendaftaran peserta kejuaraan dilakukan secara daring. Pastikan lisensi masih berlaku dan perlengkapan keselamatan memenuhi ketentuan kelas yang diikuti. Panitia melakukan pemeriksaan teknis sebelum hari balapan.",
    icon: "event",
    requirements: [
      "Lisensi IMI yang masih berlaku",
      "Data kendaraan dan kelas yang diikuti",
      "Surat izin orang tua (peserta di bawah umur)",
      "Bukti pembayaran biaya administrasi",
    ],
    steps: [
      { title: "Pilih agenda", desc: "Tentukan agenda yang pendaftarannya sedang dibuka." },
      { title: "Lengkapi data", desc: "Isi data peserta, kelas, dan nomor lisensi." },
      { title: "Konfirmasi", desc: "Simpan kode pendaftaran untuk pelacakan status." },
    ],
    cta: "Daftar event",
  },
  {
    slug: "unduhan",
    title: "Unduhan Dokumen",
    short: "Formulir, panduan, dan dokumen resmi organisasi.",
    description:
      "Formulir pendaftaran, panduan lisensi, regulasi keselamatan, dan dokumen organisasi tersedia untuk diunduh. Berkas resmi diperbarui oleh pengurus melalui dashboard.",
    icon: "download",
    requirements: [],
    steps: [],
    cta: "Lihat dokumen",
  },
];

export function getService(slug: string) {
  return SERVICES.find((s) => s.slug === slug);
}
