import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "./db";

export const DEFAULT_SETTINGS: Record<string, string> = {
  site_name: "Ikatan Motor Indonesia Provinsi Banten",
  site_short: "IMI Banten",
  tagline: "Membangun Prestasi, Mengembangkan Otomotif, Memajukan Banten",
  hero_eyebrow: "Federasi Olahraga Otomotif · Provinsi Banten",
  hero_title: "Ikatan Motor Indonesia Provinsi Banten",
  hero_desc:
    "Rumah bagi klub, atlet, penyelenggara, dan pecinta otomotif di seluruh Banten.",
  address: "Sekretariat IMI Provinsi Banten — alamat resmi belum dipublikasikan",
  city: "Serang, Banten",
  phone: "+62 000 0000 0000",
  whatsapp: "620000000000",
  email: "sekretariat@imi-banten.example",
  instagram: "https://www.instagram.com/",
  facebook: "https://www.facebook.com/",
  youtube: "https://www.youtube.com/",
  tiktok: "https://www.tiktok.com/",
  maps_query: "Banten, Indonesia",
  office_hours: "Senin–Jumat, 09.00–16.00 WIB",
  about_short:
    "IMI Banten merupakan Pengurus Provinsi Ikatan Motor Indonesia Banten yang menaungi Cabang Olahraga Bermotor, Olahraga Mobil dan Sport Tourism di 8 (Delapan) Kabupaten/Kota yang terdiri dari Kabupaten Lebak, Kabupaten Pandeglang, Kabupaten Serang, Kota Serang, Kota Cilegon, Kabupaten Tangerang, Kota Tangerang dan Kota Tangerang Selatan.",
  placeholder_notice:
    "Sebagian informasi resmi pada situs ini masih berupa data contoh dan dapat diubah oleh pengurus melalui dashboard.",
  founded_note: "Data sejarah dan kepengurusan menunggu verifikasi pengurus.",
  kis_bank_name: "Bank BJB (PT Bank Pembangunan Jawa Barat dan Banten)",
  kis_bank_account: "0070010036045",
  kis_bank_holder: "IMI IKATAN MOTOR INDONESIA PROVINSI BANTEN",
  kis_transfer_note:
    "Transfer tepat sesuai total, termasuk 3 digit kode unik, agar pembayaran mudah diverifikasi.",
  kis_signer_name: "TB. Roy Fachroji Basuni",
  kis_signer_title: "Ketua IMI Banten",
  sponsor_pic_name: "PIC Kemitraan & Open Sponsor IMI Banten",
  sponsor_whatsapp: "6281200000001",
  umkm_pic_name: "PIC Tenant & Bazar UMKM IMI Banten",
  umkm_whatsapp: "6281200000002",
  intro_ad_enabled: "1",
  intro_ad_title: "IMI Provinsi Banten",
  intro_ad_video: "/video/imi-intro.mp4",
  intro_ad_skip_seconds: "10",
};

export type SiteSettings = Record<string, string>;

const loadSettingsCached = unstable_cache(
  async (): Promise<SiteSettings> => {
    try {
      const rows = await prisma.setting.findMany();
      const map: SiteSettings = { ...DEFAULT_SETTINGS };
      for (const row of rows) map[row.key] = row.value;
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
  "Kegiatan",
];
