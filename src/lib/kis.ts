// Tabel biaya & tahun KIS Banten (mengikuti tahun berjalan secara real-time)
export function getKisActiveYear(date: Date = new Date()): number {
  return date.getFullYear();
}

export function getKisValidUntilYear(date: Date = new Date()): number {
  return getKisActiveYear(date);
}

export const KIS_ACTIVE_YEAR = getKisActiveYear();
export const KIS_VALID_UNTIL_YEAR = getKisValidUntilYear();

export type KisGroup = "Mobil" | "Motor";

export type KisCategory = { code: string; label: string; group: KisGroup; price: number };

export const KIS_CATEGORIES: KisCategory[] = [
  { code: "A1 BALAP MOBIL", label: "A1 Balap Mobil", group: "Mobil", price: 350000 },
  { code: "A2 DRAGRACE", label: "A2 Drag Race", group: "Mobil", price: 350000 },
  { code: "B1 RALLY", label: "B1 Rally", group: "Mobil", price: 350000 },
  { code: "B1 SPRINT RALLY", label: "B1 Sprint Rally", group: "Mobil", price: 350000 },
  { code: "B2 ADVENTURE OFF ROAD", label: "B2 Adventure Off Road", group: "Mobil", price: 350000 },
  { code: "B2 SPEED OFF ROAD", label: "B2 Speed Off Road", group: "Mobil", price: 350000 },
  { code: "B3 TIME RALLY", label: "B3 Time Rally", group: "Mobil", price: 350000 },
  { code: "B4 KARTING", label: "B4 Karting", group: "Mobil", price: 350000 },
  { code: "B5 SLALOM", label: "B5 Slalom", group: "Mobil", price: 350000 },
  { code: "B6 DRIFTING", label: "B6 Drifting", group: "Mobil", price: 350000 },
  { code: "C1 BALAP MOTOR", label: "C1 Balap Motor", group: "Motor", price: 200000 },
  { code: "C1 DRAGBIKE", label: "C1 Drag Bike", group: "Motor", price: 200000 },
  { code: "C1 SLALOM", label: "C1 Slalom", group: "Motor", price: 200000 },
  { code: "C1 FREESTYLE", label: "C1 Freestyle", group: "Motor", price: 200000 },
  { code: "C2 MOTOCROSS/SUPERCROSS", label: "C2 Motocross / Supercross", group: "Motor", price: 200000 },
  { code: "C2 ENDURO", label: "C2 Enduro", group: "Motor", price: 200000 },
  { code: "C2 SUPERMOTO", label: "C2 Supermoto", group: "Motor", price: 200000 },
  { code: "C2 GRASSTRACK", label: "C2 Grass Track", group: "Motor", price: 200000 },
  { code: "C1/C2 RALLY", label: "C1/C2 Rally", group: "Motor", price: 200000 },
  { code: "C2 ADVENTURE", label: "C2 Adventure", group: "Motor", price: 200000 },
];

export function findKisCategory(code: string) {
  return KIS_CATEGORIES.find((c) => c.code === code);
}

export function getKisGroup(category?: string | null): KisGroup | null {
  const raw = (category ?? "").trim().toUpperCase();
  if (!raw) return null;
  const matched = KIS_CATEGORIES.find((c) => c.code.toUpperCase() === raw);
  if (matched) return matched.group;
  if (/^C\d/.test(raw)) return "Motor";
  if (/^(A\d|B\d)/.test(raw)) return "Mobil";
  if (raw.includes("MOBIL") || raw.includes("KARTING") || raw.includes("SLALOM") || raw.includes("DRIFT") || raw.includes("RALLY") || raw.includes("DRAGRACE")) {
    return "Mobil";
  }
  if (raw.includes("MOTOR") || raw.includes("MOTOCROSS") || raw.includes("SUPERCROSS") || raw.includes("GRASSTRACK") || raw.includes("SUPERMOTO") || raw.includes("DRAGBIKE") || raw.includes("TRAIL") || raw.includes("ENDURO") || raw.includes("FREESTYLE")) {
    return "Motor";
  }
  return null;
}

export function kisGroupWhere(group?: string | null) {
  if (group !== "Motor" && group !== "Mobil") return null;
  const codes = KIS_CATEGORIES.filter((c) => c.group === group).map((c) => c.code);
  const prefixes = group === "Motor" ? ["C1", "C2", "C3"] : ["A1", "A2", "B1", "B2", "B3", "B4", "B5", "B6"];
  return {
    OR: [
      { category: { in: codes } },
      ...prefixes.map((p) => ({ category: { startsWith: p } })),
    ],
  };
}

export function kisTypeCode(category?: string | null): string {
  const raw = (category ?? "").trim().toUpperCase();
  if (!raw) return "UMUM";
  const prefix = raw.split(/\s+/)[0] ?? "UMUM";
  return prefix.replace(/[^A-Z0-9]/g, "") || "UMUM";
}

export function splitKisCategory(category?: string | null): { code: string; name: string } {
  const cat = category ? findKisCategory(category) : undefined;
  const source = (cat?.label ?? category ?? "").trim();
  if (!source) return { code: "KIS", name: "KATEGORI KIS" };
  const match = source.match(/^([A-Za-z]\d+(?:\/[A-Za-z]\d+)?)\s+(.+)$/);
  if (match) {
    return {
      code: match[1].toUpperCase(),
      name: match[2].trim().toUpperCase(),
    };
  }
  return {
    code: kisTypeCode(category),
    name: source.toUpperCase(),
  };
}

export const KIS_BANK_DEFAULTS = {
  kis_bank_name: "Bank BJB (PT Bank Pembangunan Jawa Barat dan Banten)",
  kis_bank_account: "0070010036045",
  kis_bank_holder: "IMI IKATAN MOTOR INDONESIA PROVINSI BANTEN",
  kis_transfer_note:
    "Transfer tepat sesuai total, termasuk 3 digit kode unik, agar pembayaran mudah diverifikasi.",
};

export function rupiah(n: number) {
  return "Rp" + n.toLocaleString("id-ID");
}

export function kisTotal(fee: number, code?: string | null) {
  return fee + (code ? Number(code) : 0);
}

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  "belum-bayar": "Belum bayar",
  "menunggu-verifikasi": "Menunggu verifikasi",
  terverifikasi: "Terverifikasi",
  ditolak: "Bukti ditolak",
};

export const BLOOD_TYPES = ["-", "A", "B", "AB", "O", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export const GENDERS = ["Laki-laki", "Perempuan"] as const;

export const KIS_SIGNER_DEFAULTS = {
  kis_signer_name: "TB. Roy Fachroji Basuni",
  kis_signer_title: "Ketua IMI Banten",
};

export function formatTtl(birthPlace?: string | null, birthDate?: string | null) {
  const place = birthPlace?.trim();
  let formattedDate = "";
  if (birthDate?.trim()) {
    const parsed = new Date(`${birthDate.trim()}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      formattedDate = new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(parsed);
    } else {
      formattedDate = birthDate.trim();
    }
  }
  if (place && formattedDate) return `${place}, ${formattedDate}`;
  return place || formattedDate || "—";
}

export function formatNik(nik?: string | null) {
  const clean = (nik ?? "").replace(/\D/g, "");
  if (!clean) return "—";
  return clean;
}
