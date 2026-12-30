export const ROLES = ["super_admin", "admin", "editor", "pengurus", "operator", "persuratan", "petugas_oneday", "petugas_scan_kis"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<string, string> = {
  super_admin: "Admin Utama",
  admin: "Administrator",
  editor: "Editor",
  pengurus: "Pengurus",
  operator: "Operator",
  persuratan: "Persuratan",
  petugas_oneday: "Petugas KIS One Day",
  petugas_scan_kis: "Petugas Scan KIS",
};

export const ROLE_DESCRIPTION: Record<string, string> = {
  super_admin: "Akses penuh termasuk pengguna, petugas pemeriksaan, pengaturan, dan audit log.",
  admin: "Mengelola seluruh konten, pendaftaran, KIS One Day, persuratan, manajemen petugas, dan pesan masuk.",
  editor: "Mengelola berita, artikel, dan galeri multimedia.",
  pengurus: "Melihat berita, agenda, galeri, hasil kejuaraan, pengurus, dan sponsor/UMKM (baca saja).",
  operator: "Mengelola agenda, event, dan pendaftaran peserta.",
  persuratan: "Mengelola surat masuk, surat keluar, dan arsip persuratan.",
  petugas_oneday: "Melayani registrasi walk-in, persetujuan, penerbitan, dan cetak kartu KIS One Day.",
  petugas_scan_kis: "Melakukan pemindaian QR Code KIS & check-in peserta di gerbang event.",
};

export type Permission =
  | "news.write"
  | "events.write"
  | "clubs.write"
  | "results.write"
  | "gallery.write"
  | "staff.write"
  | "registrations.write"
  | "messages.write"
  | "letters.write"
  | "recommendations.write"
  | "recommendations.approve"
  | "recommendations.finalize"
  | "licenses.write"
  | "kis.scan"
  | "kis_oneday.serve"
  | "kis_oneday.manage"
  | "kis_oneday.checkin"
  | "kis_oneday.checkin_monitor"
  | "officers.manage"
  | "users.write"
  | "settings.write"
  | "audit.read";

const MATRIX: Record<Role, Permission[]> = {
  super_admin: [
    "news.write", "events.write", "clubs.write", "results.write",
    "gallery.write", "staff.write", "registrations.write",
    "messages.write", "letters.write", "recommendations.write", "recommendations.approve", "recommendations.finalize", "licenses.write", "kis.scan", "kis_oneday.serve", "kis_oneday.manage",
    "kis_oneday.checkin", "kis_oneday.checkin_monitor",
    "officers.manage", "users.write", "settings.write", "audit.read",
  ],
  admin: [
    "news.write", "events.write", "clubs.write", "results.write",
    "gallery.write", "staff.write", "registrations.write",
    "messages.write", "letters.write", "recommendations.write", "recommendations.approve", "recommendations.finalize", "licenses.write", "kis.scan", "kis_oneday.serve", "kis_oneday.manage",
    "kis_oneday.checkin", "kis_oneday.checkin_monitor", "officers.manage", "audit.read",
  ],
  editor: ["news.write", "gallery.write"],
  pengurus: ["recommendations.approve"],
  operator: ["events.write", "registrations.write"],
  persuratan: ["letters.write", "recommendations.write", "recommendations.finalize"],
  petugas_oneday: ["kis_oneday.serve"],
  petugas_scan_kis: ["kis.scan", "kis_oneday.checkin"],
};

export function can(role: string, permission: Permission) {
  const list = MATRIX[role as Role];
  return list ? list.includes(permission) : false;
}

export function isReadOnly(role: string) {
  return (MATRIX[role as Role] ?? []).length === 0;
}

export function roleLabel(role: string) {
  return ROLE_LABEL[role] ?? role;
}
/**
 * Izin melihat modul dashboard.
 * Penulisan data tetap diatur oleh `can()`; ini hanya menentukan modul
 * apa yang boleh dibuka pengguna sesuai perannya.
 */
const VIEW: Record<Role, string[] | "*"> = {
  super_admin: "*",
  admin: "*",
  editor: ["berita", "galeri"],
  operator: ["agenda", "kis", "mitra", "pesan", "berita"],
  pengurus: ["berita", "agenda", "galeri", "hasil", "pengurus", "mitra", "rekomendasi"],
  persuratan: ["persuratan", "rekomendasi"],
  petugas_oneday: ["kis-oneday"],
  petugas_scan_kis: ["scan-kis"],
};

export function canView(role: string, resourceKey: string) {
  const allowed = VIEW[role as Role];
  if (!allowed) return false;
  return allowed === "*" || allowed.includes(resourceKey);
}
