export type PartnerType = "sponsor" | "umkm";

export const SPONSOR_CATEGORIES = [
  "Title Sponsor",
  "Official Partner",
  "Supporting Sponsor",
  "Media Partner",
  "Sponsor Produk / Barter",
] as const;

export const UMKM_CATEGORIES = [
  "Kuliner & Minuman",
  "Otomotif & Aksesoris",
  "Apparel & Merchandise",
  "Jasa & Bengkel",
  "Kriya & Produk Lokal",
] as const;

export const SPONSOR_TIERS = [
  {
    name: "Platinum / Title Sponsor",
    badge: "Utama",
    summary: "Hak penamaan kejuaraan & eksposur maksimal di seluruh rangkaian musim 2026.",
    perks: [
      "Penyebutan nama brand pada judul resmi kejuaraan",
      "Logo ukuran utama di gerbang start/finish, podium, & backdrop konferensi pers",
      "Slot booth eksklusif di area utama paddock & VIP lounge",
      "Eksposur penuh di website, media sosial, & materi siaran pers IMI Banten",
    ],
  },
  {
    name: "Gold Partner",
    badge: "Populer",
    summary: "Kemitraan strategis untuk kejuaraan daerah & pembinaan pembalap Banten.",
    perks: [
      "Logo di backdrop podium, spanduk lintasan, & nomor start peserta",
      "Ruang aktivasi brand (booth 3×6 m) di area event",
      "Publikasi artikel profil mitra & logo di situs resmi IMI Banten",
      "Penyebutan rutin oleh MC selama kejuaraan berlangsung",
    ],
  },
  {
    name: "Silver / Supporting",
    badge: "Fleksibel",
    summary: "Dukungan per event, media partner, atau dukungan produk/operasional.",
    perks: [
      "Logo pada materi promosi digital & spanduk area paddock",
      "Opsi dukungan produk, hadiah podium, atau layanan teknis",
      "Tercantum di direktori resmi Mitra & Sponsor IMI Banten",
      "Akses dokumentasi foto/video resmi untuk keperluan promosi brand",
    ],
  },
] as const;

export const UMKM_BOOTHS = [
  {
    name: "Booth Standar 3×3m",
    tag: "Area Bazar",
    desc: "Tenda sarnafil / booth standar ukuran 3×3 meter lengkap titik listrik untuk kuliner, minuman, apparel, atau produk lokal.",
  },
  {
    name: "Tenant Paddock",
    tag: "Zona Pembalap",
    desc: "Lokasi dekat paddock tim & mekanik, ideal untuk aksesoris motor/mobil, sparepart, decal, helm, dan perlengkapan balap.",
  },
  {
    name: "Food Truck / Gerobak",
    tag: "Area Penonton",
    desc: "Kapling khusus kendaraan kuliner / gerobak mandiri di zona tribun penonton dengan arus pengunjung tinggi.",
  },
  {
    name: "Bazar Komunitas",
    tag: "UMKM Binaan",
    desc: "Slot kolektif terjangkau bagi pelaku UMKM pemula, koperasi, dan produk unggulan kabupaten/kota di Banten.",
  },
] as const;

export const SPONSOR_PACKAGES = [
  "Platinum / Title Sponsor",
  "Gold Partner",
  "Silver / Supporting",
  "Custom / Event Tertentu",
] as const;

export const UMKM_PACKAGES = UMKM_BOOTHS.map((b) => b.name);

export function normalizeWaNumber(raw?: string | null) {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  return digits;
}

export function formatWaDisplay(raw?: string | null) {
  const digits = normalizeWaNumber(raw);
  if (!digits) return "Belum diatur";
  if (digits.startsWith("62")) {
    const rest = digits.slice(2);
    return `+62 ${rest.replace(/(\d{3})(\d{4})(\d+)/, "$1-$2-$3")}`;
  }
  return `+${digits}`;
}

export function buildWaLink(raw?: string | null, message?: string) {
  const digits = normalizeWaNumber(raw);
  if (!digits) return "#";
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${text}`;
}
