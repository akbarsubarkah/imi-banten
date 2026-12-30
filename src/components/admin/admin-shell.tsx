"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, X, LogOut, ExternalLink, ChevronDown, Bell, CheckCircle2, ArrowUpRight, KeyRound } from "lucide-react";
import { ADMIN_NAV } from "@/lib/resources";
import { ROLE_LABEL, can, canView } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { SmartAutocomplete } from "@/components/ui/smart-autocomplete";
import type { OperationalCounts, OperationalNotifications } from "@/lib/admin-notifications";

const ICONS: Record<string, string> = {
  berita: "M4 5h16v14H4z M8 9h8 M8 13h5",
  agenda: "M4 6h16v14H4z M8 3v4 M16 3v4 M4 10h16",
  galeri: "M3 5h18v14H3z M3 15l5-5 4 4 3-3 6 6",
  dokumen: "M6 3h8l4 4v14H6z M14 3v4h4",
  klub: "M4 20v-2a6 6 0 0 1 12 0v2 M10 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M20 20v-2a4 4 0 0 0-3-3.8",
  atlet: "M12 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5 M5 20v-3a7 7 0 0 1 14 0v3",
  prestasi: "M8 4h8v5a4 4 0 0 1-8 0V4z M8 6H5v2a3 3 0 0 0 3 3 M16 6h3v2a3 3 0 0 1-3 3 M12 13v4 M9 20h6",
  hasil: "M4 20V8 M10 20V4 M16 20v-7 M22 20H2",
  pengurus: "M4 20v-2a5 5 0 0 1 10 0v2 M9 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M17 20v-2a4 4 0 0 0-2-3.4 M16 9.5a3 3 0 1 0 0-6",
  kis: "M3 6h18v12H3z M7 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3 M5 16c.5-1.4 3.5-1.4 4 0 M13 10h5 M13 13.5h5",
  "kis-oneday": "M3 6h18v12H3z M7 11h4 M7 14h6 M15 10l2 2 3-3",
  "scan-kis": "M4 8V4h4 M16 4h4v4 M4 16v4h4 M16 20h4v-4 M8 8h3v3H8z M13 8h3v3h-3z M8 13h3v3H8z M13 13h3v3h-3z",
  lisensi: "M4 4h16v12H4z M8 8h8 M8 12h5 M15 16v5l2-1.5 2 1.5v-5",
  mitra: "M3 9l2-5h14l2 5 M4 9h16v11H4z M9 20v-6h6v6",
  pesan: "M3 6h18v12H3z M3 6l9 7 9-7",
  petugas: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0 M3 21v-1a7 7 0 0 1 11-5.8 M19 16v6 M16 19h6",
  pengguna: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21v-1a8 8 0 0 1 16 0v1",
  persuratan: "M4 5h16v14H4z M4 7l8 6 8-6 M8 15h8",
  rekomendasi: "M6 3h9l5 5v13H6z M15 3v5h5 M9 13h6 M9 17h4 M9 9h3",
  pengaturan: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.6H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9.4A1.7 1.7 0 0 0 10.6 3V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.6 1h.1a2 2 0 1 1 0 4H21a1.7 1.7 0 0 0-1.6 1z",
  audit: "M9 11l2 2 4-4 M4 5h16v16H4z",
};

const TAG_STYLE: Record<string, string> = {
  kis: "border-red/40 bg-red/15 text-red-2",
  mitra: "border-amber-400/35 bg-amber-400/10 text-amber-300",
  pesan: "border-emerald-400/35 bg-emerald-400/10 text-emerald-300",
};

function shortTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function AdminShell({
  user,
  initialNotifications,
  children,
}: {
  user: { name: string; username?: string | null; email: string; role: string };
  initialNotifications: OperationalNotifications;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<OperationalNotifications>(initialNotifications);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    setNotifs(initialNotifications);
  }, [initialNotifications]);

  const refreshNotifs = useCallback(async () => {
    try {
      const res = await fetch("/admin/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as OperationalNotifications;
        setNotifs(data);
      }
    } catch {
      // abaikan error jaringan sementara
    }
  }, []);

  // Tutup sidebar mobile & dropdown saat berpindah halaman; hindari fetch ganda pada mount awal
  useEffect(() => {
    setOpen(false);
    setNotifOpen(false);
    setUserMenu(false);
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    void refreshNotifs();
  }, [pathname, refreshNotifs]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshNotifs();
    }, 30000);
    return () => {
      window.clearInterval(id);
    };
  }, [refreshNotifs]);

  // Tutup dropdown notifikasi saat klik/tap di luar
  useEffect(() => {
    if (!notifOpen) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
    };
  }, [notifOpen]);

  const nav = ADMIN_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.key === "pengaturan") return can(user.role, "settings.write");
      if (item.key === "audit") return can(user.role, "audit.read");
      if (item.key === "pengguna") return user.role === "super_admin";
      if (item.key === "petugas") return can(user.role, "officers.manage");
      if (item.key === "scan-kis") return can(user.role, "kis.scan") || can(user.role, "kis_oneday.checkin");
      if (item.key === "kis-oneday") return can(user.role, "kis_oneday.serve") || can(user.role, "kis_oneday.manage");
      if (item.key === "persuratan") return can(user.role, "letters.write");
      if (item.key === "rekomendasi") return can(user.role, "recommendations.write");
      return canView(user.role, item.key);
    }),
  })).filter((g) => g.items.length > 0);

  const badgeFor = (key: string) => {
    if (key in notifs.counts) {
      return notifs.counts[key as keyof OperationalCounts];
    }
    return 0;
  };

  return (
    <div className="admin-shell min-h-screen text-white">
      {/* sidebar */}
      <aside
        className={cn(
          "no-print fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-white/8 bg-[#07080a] transition-transform duration-300 xl:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/8 px-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            <img src="/brand/imi-banten.png" alt="Logo IMI Banten" className="h-9 w-9 shrink-0 object-contain" />
            <span className="flex flex-col leading-none">
              <span className="font-[family-name:var(--font-cond)] text-[12px] font-700 uppercase tracking-[0.14em] text-white">Dashboard</span>
              <span className="mt-0.5 font-[family-name:var(--font-cond)] text-[8.5px] uppercase tracking-[0.18em] text-white/35">IMI Banten</span>
            </span>
          </Link>
          <button onClick={() => setOpen(false)} className="text-white/40 xl:hidden" aria-label="Tutup menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {user.role !== "petugas_oneday" && user.role !== "petugas_scan_kis" && (
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className={cn(
                "mb-4 flex items-center gap-2.5 px-3 py-2.5 text-[12.5px] transition",
                pathname === "/admin" ? "bg-white/[0.07] text-white" : "text-white/50 hover:bg-white/[0.03] hover:text-white"
              )}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 4h7v7H4z M13 4h7v4h-7z M13 11h7v9h-7z M4 13h7v7H4z" />
              </svg>
              Ringkasan
            </Link>
          )}

          {nav.map((group) => {
            const isOps = group.group === "Operasional";
            return (
              <div key={group.group} className="mb-4">
                <div className="flex items-center justify-between px-3 pb-2">
                  <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.2em] text-white/40">
                    {group.group}
                  </p>
                  {isOps && notifs.total > 0 && (
                    <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[9px] font-700 uppercase tracking-[0.12em] text-red-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-red pulse-dot" />
                      {notifs.total} baru
                    </span>
                  )}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = pathname === `/admin/${item.key}` || pathname.startsWith(`/admin/${item.key}/`);
                    const icon = ICONS[item.key] ?? ICONS.berita;
                    const count = badgeFor(item.key);
                    return (
                      <Link
                        key={item.key}
                        href={`/admin/${item.key}`}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "group flex items-center gap-2.5 border-l-2 px-3 py-2 text-[12.5px] transition",
                          active
                            ? "border-red bg-white/[0.06] text-white"
                            : "border-transparent text-white/45 hover:border-white/20 hover:bg-white/[0.03] hover:text-white/80"
                        )}
                      >
                        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                          <path d={icon} />
                        </svg>
                        <span className="flex-1 truncate">{item.label}</span>
                        {count > 0 && (
                          <span className="inline-flex min-w-[20px] items-center justify-center rounded-sm bg-red px-1.5 py-0.5 font-[family-name:var(--font-cond)] text-[10px] font-700 leading-none text-ink">
                            {count > 99 ? "99+" : count}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/8 p-3">
          <Link href="/" target="_blank" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-[11.5px] text-white/40 transition hover:text-white">
            <ExternalLink className="h-3.5 w-3.5" /> Lihat situs publik
          </Link>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-40 bg-black/60 xl:hidden" onClick={() => setOpen(false)} />}

      {/* main */}
      <div className="admin-shell-content xl:pl-[248px]">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/8 bg-[#0a0b0d]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="text-white/60 xl:hidden" aria-label="Buka menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 border border-white/10 bg-black/30 px-3 py-2 sm:flex">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-white/30" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
              </svg>
              <SmartAutocomplete
                scope="admin_global"
                navigateOnSelect
                placeholder="Cari data…"
                className="w-[200px] lg:w-[240px]"
                inputClassName="w-full bg-transparent text-[12px] text-white outline-none placeholder:text-white/25"
                dropdownClassName="min-w-[320px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Lonceng notifikasi operasional */}
            {user.role !== "petugas_oneday" && user.role !== "petugas_scan_kis" && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserMenu(false);
                }}
                aria-label="Notifikasi operasional"
                className={cn(
                  "relative grid h-9 w-9 place-items-center border transition",
                  notifOpen
                    ? "border-red bg-red/15 text-white"
                    : "border-white/10 bg-black/30 text-white/60 hover:border-white/30 hover:text-white"
                )}
              >
                <Bell className="h-4 w-4" strokeWidth={1.6} />
                {notifs.total > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red px-1 font-[family-name:var(--font-cond)] text-[9.5px] font-700 leading-none text-ink">
                    {notifs.total > 99 ? "99+" : notifs.total}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-[68px] z-50 max-h-[calc(100dvh-84px)] overflow-y-auto overflow-x-hidden border border-white/12 bg-[#0e1014] shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:max-h-none sm:w-[340px] sm:max-w-[92vw] sm:overflow-visible">
                  <div className="flex items-center justify-between gap-2 border-b border-white/8 px-3.5 py-2.5 sm:px-4 sm:py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-red">
                        Notifikasi Operasional
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/40">
                        {notifs.total > 0 ? `${notifs.total} item perlu ditindaklanjuti` : "Semua antrean sudah ditangani"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void refreshNotifs()}
                      className="shrink-0 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] text-white/45 transition hover:text-white"
                    >
                      Muat ulang
                    </button>
                  </div>

                  {/* Ringkasan per modul operasional */}
                  <div className="grid grid-cols-2 gap-px border-b border-white/8 bg-white/8">
                    {[
                      { key: "kis" as const, label: "KIS", href: "/admin/kis" },
                      { key: "mitra" as const, label: "Sponsor/UMKM", href: "/admin/mitra?status=baru" },
                      { key: "pesan" as const, label: "Pesan", href: "/admin/pesan?status=baru" },
                    ]
                      .filter((m) => canView(user.role, m.key))
                      .map((m) => {
                        const c = notifs.counts[m.key];
                        return (
                          <Link
                            key={m.key}
                            href={m.href}
                            onClick={() => setNotifOpen(false)}
                            className="flex min-w-0 items-center justify-between gap-2 bg-[#0e1014] px-3 py-2.5 transition hover:bg-white/[0.04] sm:px-3.5"
                          >
                            <span className="truncate text-[11px] text-white/60">{m.label}</span>
                            <span
                              className={cn(
                                "shrink-0 font-[family-name:var(--font-display)] text-[12px] font-700",
                                c > 0 ? "text-red-2" : "text-white/25"
                              )}
                            >
                              {c}
                            </span>
                          </Link>
                        );
                      })}
                  </div>

                  {/* Daftar item terbaru */}
                  <div className="max-h-[45vh] divide-y divide-white/6 overflow-y-auto overflow-x-hidden sm:max-h-[300px]">
                    {notifs.items.length > 0 ? (
                      notifs.items.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={() => setNotifOpen(false)}
                          className="group flex items-start gap-3 px-4 py-3 transition hover:bg-white/[0.03]"
                        >
                          <span
                            className={cn(
                              "mt-0.5 shrink-0 border px-1.5 py-0.5 font-[family-name:var(--font-cond)] text-[8.5px] font-700 uppercase tracking-[0.12em]",
                              TAG_STYLE[item.key] ?? "border-white/15 text-white/60"
                            )}
                          >
                            {item.tag}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-600 text-white/85 group-hover:text-white">
                              {item.title}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-white/45">{item.subtitle}</p>
                            <p className="mt-1 text-[9.5px] text-white/25">{shortTime(item.createdAt)}</p>
                          </div>
                          <ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0 text-white/15 transition group-hover:text-red" />
                        </Link>
                      ))
                    ) : (
                      <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                        <CheckCircle2 className="h-5 w-5 text-emerald-400/60" />
                        <p className="text-[12px] text-white/50">Tidak ada notifikasi tertunda.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            )}

            <span className="hidden border border-white/10 px-2.5 py-1 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40 sm:inline-block">
              {ROLE_LABEL[user.role] ?? user.role}
            </span>
            <div className="relative">
              <button
                onClick={() => {
                  setUserMenu((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-red/15 font-[family-name:var(--font-display)] text-[11px] font-700 text-red-2">
                  {user.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </span>
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block text-[12px] text-white/85">{user.name}</span>
                  <span className="block text-[10px] text-white/30">{user.username || user.email.split("@")[0]}</span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-white/30" />
              </button>
              {userMenu && (
                <div className="absolute right-0 top-11 w-52 border border-white/10 bg-[#0e1013] p-1.5 shadow-2xl">
                  <Link
                    href="/admin/akun"
                    onClick={() => setUserMenu(false)}
                    className="flex items-center gap-2 px-3 py-2 text-[12px] text-white/75 hover:bg-white/5 hover:text-white"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-red" /> Perbarui kata sandi
                  </Link>
                  {can(user.role, "settings.write") && (
                    <Link
                      href="/admin/pengaturan"
                      onClick={() => setUserMenu(false)}
                      className="block px-3 py-2 text-[12px] text-white/60 hover:bg-white/5 hover:text-white"
                    >
                      Pengaturan situs
                    </Link>
                  )}
                  <form action="/admin/logout" method="post">
                    <button type="submit" className="flex w-full items-center gap-2 px-3 py-2 text-left text-[12px] text-red-2 hover:bg-white/5">
                      <LogOut className="h-3.5 w-3.5" /> Keluar
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="admin-shell-inner px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </div>
    </div>
  );
}
