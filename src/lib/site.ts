import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "./db";

export const DEFAULT_SETTINGS: Record<string, string> = {
  site_name: "Ikatan Motor Indonesia Provinsi Banten",
  site_short: "IMI Banten",
  tagline: "Membangun Prestasi, Mengembangkan Otomotif, Memajukan Banten",
  hero_eyebrow: "Ikatan Motor Indonesia · Provinsi Banten",
  hero_title: "Ikatan Motor Indonesia Provinsi Banten",
  hero_desc:
    "Rumah bagi klub, atlet, penyelenggara, dan pecinta otomotif di seluruh Banten.",
  address: "Jl. Saribanon Cluster De'Casa Blok A, Kota Serang, Banten",
  city: "Serang, Banten",
  phone: "08135556662",
  whatsapp: "628135556662",
  email: "sekretariat.imibanten@gmail.com",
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
  founded_note: "Pengurus Provinsi Ikatan Motor Indonesia (IMI) Banten — Masa Bakti 2022–2027 (SK 065/IMI/KEP/IV/2024).",
  history_text:
    "Ikatan Motor Indonesia (IMI) merupakan induk organisasi olahraga otomotif nasional yang berdiri sejak 27 Maret 1906 (berawal dari Javasche Motor Club) dan berafiliasi dengan FIA serta FIM. Seiring terbentuknya Provinsi Banten pada tahun 2000, kepengurusan IMI di wilayah Banten hadir sebagai Pengurus Provinsi (Pengprov IMI Banten) untuk mewadahi klub, atlet, promotor, serta komunitas otomotif di daerah.\n\nDalam perjalanannya, IMI Banten menaungi pembinaan olahraga sepeda motor, olahraga mobil, dan bidang mobilitas/sport tourism di delapan kabupaten dan kota, meliputi Kabupaten Lebak, Kabupaten Pandeglang, Kabupaten Serang, Kota Serang, Kota Cilegon, Kabupaten Tangerang, Kota Tangerang, dan Kota Tangerang Selatan.\n\nPada Masa Bakti 2022–2027 di bawah kepemimpinan Tubagus Roy Fachroji Basuni berdasarkan Surat Keputusan IMI Pusat Nomor 065/IMI/KEP/IV/2024, IMI Banten terus memperkuat tata kelola organisasi, standardisasi keselamatan lintasan, penyelenggaraan kejuaraan daerah dan nasional, serta digitalisasi layanan Kartu Izin Start (KIS) dan persuratan.",
  kis_bank_name: "Bank BJB (PT Bank Pembangunan Jawa Barat dan Banten)",
  kis_bank_account: "0070010036045",
  kis_bank_holder: "IMI IKATAN MOTOR INDONESIA PROVINSI BANTEN",
  kis_transfer_note:
    "Transfer tepat sesuai total, termasuk 3 digit kode unik, agar pembayaran mudah diverifikasi.",
  kis_signer_name: "TB. Roy Fachroji Basuni",
  kis_signer_title: "Ketua IMI Banten",
  kis_pic_name: "Pengurus KIS IMI Banten",
  kis_whatsapp: "628135556661",
  sponsor_pic_name: "PIC Kemitraan & Open Sponsor IMI Banten",
  sponsor_whatsapp: "628135556662",
  umkm_pic_name: "PIC Tenant & Bazar UMKM IMI Banten",
  umkm_whatsapp: "628135556662",
  intro_ad_enabled: "1",
  intro_ad_title: "IMI Provinsi Banten",
  intro_ad_video: "/video/imi-intro.mp4",
  intro_ad_skip_seconds: "10",
};

export type SiteSettings = Record<string, string>;

export function buildWhatsappUrl(rawPhone?: string, text?: string): string {
  const digits = (rawPhone ?? "").replace(/\D/g, "");
  if (!digits) return "/kontak";
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${normalized}${query}`;
}

export const OFFICE_MAPS_URL = "https://maps.app.goo.gl/pBmLSmMoXdTsKNgR9";
export const OFFICE_MAPS_COORDS = "-6.1233488,106.1671335";

export function buildOfficeMapsUrl(settings: SiteSettings): string {
  const url = (settings.maps_url ?? "").trim();
  if (/^https?:\/\//i.test(url)) return url;
  const q = (settings.maps_query ?? "").trim();
  if (/^https?:\/\//i.test(q)) return q;
  if (!q || q.toLowerCase() === "banten, indonesia") return OFFICE_MAPS_URL;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function buildOfficeMapsEmbedQuery(settings: SiteSettings): string {
  const q = (settings.maps_query ?? "").trim();
  if (!q || q.toLowerCase() === "banten, indonesia") return OFFICE_MAPS_COORDS;
  return q;
}

const LEGACY_SETTING_VALUES: Record<string, string[]> = {
  address: ["Sekretariat IMI Provinsi Banten — alamat resmi belum dipublikasikan"],
  phone: ["+62 878-1118-8012"],
  whatsapp: ["6287811188012"],
  kis_whatsapp: ["62818744050"],
  sponsor_whatsapp: ["6282111043287"],
  umkm_whatsapp: ["6282111043287"],
  email: ["sekretariat@imi-banten.example"],
  maps_query: ["Banten, Indonesia"],
};

const loadSettingsCached = unstable_cache(
  async (): Promise<SiteSettings> => {
    try {
      const rows = await prisma.setting.findMany();
      const map: SiteSettings = { ...DEFAULT_SETTINGS };
      for (const row of rows) {
        if (LEGACY_SETTING_VALUES[row.key]?.includes(row.value)) continue;
        map[row.key] = row.value;
      }
      return map;
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },
  ["site-settings"],
  { revalidate: 60, tags: ["site-settings"] }
);

export const getSettings = cache(async (): Promise<SiteSettings> => loadSettingsCached());

export const NAV = [
  { href: "/profil", label: "Profil" },
  { href: "/berita", label: "Berita" },
  { href: "/agenda", label: "Agenda" },
  { href: "/hasil", label: "Hasil" },
  { href: "/kis", label: "KIS" },
  { href: "/rekomendasi", label: "Rekomendasi" },
  { href: "/mitra", label: "Sponsor & UMKM" },
  { href: "/galeri", label: "Galeri" },
  { href: "/kontak", label: "Kontak" },
];

export const CITIES = [
  "Kota Serang",
  "Kabupaten Serang",
  "Kota Cilegon",
  "Kabupaten Pandeglang",
  "Kabupaten Lebak",
  "Kabupaten Tangerang",
  "Kota Tangerang",
  "Kota Tangerang Selatan",
];

export const DISCIPLINES = [
  { slug: "balap-motor", name: "Balap Motor", short: "Road race, bebek, sport produksi", image: "/img/disc-balap-motor.jpg", count: "01" },
  { slug: "balap-mobil", name: "Balap Mobil", short: "Touring car, formula, slalom", image: "/img/disc-balap-mobil.jpg", count: "02" },
  { slug: "karting", name: "Karting", short: "Cadet, junior, senior", image: "/img/disc-karting.jpg", count: "03" },
  { slug: "drag-race", name: "Drag Race", short: "201 m dan 400 m", image: "/img/disc-drag.jpg", count: "04" },
  { slug: "off-road", name: "Off-road & Rally", short: "Rally, 4x4, trail", image: "/img/disc-offroad.jpg", count: "05" },
  { slug: "motocross", name: "Motocross", short: "Expert, intermediate, pemula", image: "/img/disc-motocross.jpg", count: "06" },
];

export const NEWS_CATEGORIES = ["Kejuaraan", "Prestasi", "Regulasi", "Organisasi", "Pembinaan", "Layanan"];
export const EVENT_CATEGORIES = [
  "Kejuaraan",
  "Balap Motor",
  "Balap Mobil",
  "Drag Race",
  "Drag Bike",
  "Motocross",
  "Karting",
  "Off-road",
  "Mobility",
  "Agenda Kerja Bidang",
  "Agenda Kerja Komisi",
  "Kegiatan",
];

export const WORK_AGENDAS = [
  {
    code: "01",
    group: "Bidang",
    title: "Bidang Organisasi",
    focus: "Konsolidasi 8 Pengcab Kabupaten/Kota, verifikasi keanggotaan klub, serta tata kelola administrasi organisasi.",
  },
  {
    code: "02",
    group: "Bidang",
    title: "Bidang Olahraga Sepeda Motor",
    focus: "Penyelenggaraan Kejurda Road Race, Drag Bike, Motocross, Grasstrack, dan pembinaan pembalap roda dua.",
  },
  {
    code: "03",
    group: "Bidang",
    title: "Bidang Olahraga Mobil",
    focus: "Kalender kejuaraan Balap Mobil, Drag Race, Karting, Slalom, Drifting, dan Off-road/Rally tingkat daerah.",
  },
  {
    code: "04",
    group: "Bidang",
    title: "Bidang Wisata & Sport Tourism (Mobility)",
    focus: "Touring resmi klub, jambore otomotif, kampanye keselamatan berkendara (safety riding/driving), dan event wisata daerah.",
  },
  {
    code: "05",
    group: "Bidang",
    title: "Bidang Teknik & Keselamatan",
    focus: "Standarisasi scrutineering kendaraan, inspeksi kelayakan sirkuit, serta pelatihan petugas keselamatan lintasan.",
  },
  {
    code: "06",
    group: "Bidang",
    title: "Bidang Pembinaan Atlet & Usia Dini",
    focus: "Seleksi atlet PON/Pra-PON, akademi balap usia dini, dan pemantauan prestasi pembalap Banten di level nasional.",
  },
  {
    code: "07",
    group: "Bidang",
    title: "Bidang Hukum & Regulasi",
    focus: "Harmonisasi peraturan lomba (PNOKB/PPK), perizinan rekomendasi event, dan pendampingan hukum olahraga bermotor.",
  },
  {
    code: "08",
    group: "Bidang",
    title: "Bidang Media, Humas & Kemitraan",
    focus: "Publikasi resmi portal digital, kemitraan Open Sponsor & UMKM, serta dokumentasi seluruh kegiatan IMI Banten.",
  },
  {
    code: "K1",
    group: "Komisi",
    title: "Komisi Olahraga Sepeda Motor",
    focus: "Komisi teknis Road Race, Drag Bike, Motocross, Supermoto, dan Adventure Trail/Enduro.",
  },
  {
    code: "K2",
    group: "Komisi",
    title: "Komisi Olahraga Mobil",
    focus: "Komisi teknis Touring/Balap Mobil, Drag Race, Karting, Slalom, Drifting, Rally, dan Speed/Adventure Off-road.",
  },
];

export const HASIL_MOTOR_CATEGORIES = [
  "Komisi Motor",
  "Balap Motor",
  "Drag Bike",
  "Motocross",
  "Grass Track",
  "Supermoto",
  "Adventure Trail",
];

export const HASIL_MOBIL_CATEGORIES = [
  "Komisi Mobil",
  "Balap Mobil",
  "Drag Race",
  "Karting",
  "Off-road",
  "Rally",
  "Slalom",
  "Drifting",
];

export function getHasilBidang(category: string): "motor" | "mobil" | "lainnya" {
  const c = category.toLowerCase();
  if (c.includes("motor") || c.includes("motocross") || c.includes("drag bike") || c.includes("grass") || c.includes("supermoto") || c.includes("trail")) {
    return "motor";
  }
  if (c.includes("mobil") || c.includes("karting") || c.includes("drag race") || c.includes("off-road") || c.includes("rally") || c.includes("slalom") || c.includes("drift")) {
    return "mobil";
  }
  return "lainnya";
}
