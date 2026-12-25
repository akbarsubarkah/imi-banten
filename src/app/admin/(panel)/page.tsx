import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Plus, Newspaper, CalendarDays, Users, Inbox, Trophy, Building2, Download } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can, canView } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { StatusPill } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const user = await requireUser();
  if (user.role === "petugas") redirect("/admin/scan-kis");
  if (user.role === "petugas_oneday") redirect("/admin/kis-oneday");
  if (user.role === "petugas_scan_kis") redirect("/admin/gate-checkin");
  const now = new Date();

  const [articles, events, partners, athletes, pendingKis, newMsgs, recentKis, recentAudit, statusGroups] = await Promise.all([
    prisma.article.count(),
    prisma.event.count({ where: { startAt: { gte: now } } }),
    prisma.partnerApplication.count(),
    prisma.athlete.count(),
    prisma.registration.count({ where: { OR: [{ type: "kis" }, { code: { startsWith: "KIS-" } }], status: "baru" } }),
    prisma.message.count({ where: { status: "baru" } }),
    prisma.registration.findMany({ where: { OR: [{ type: "kis" }, { code: { startsWith: "KIS-" } }] }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.registration.groupBy({ by: ["status"], where: { OR: [{ type: "kis" }, { code: { startsWith: "KIS-" } }] }, _count: { _all: true } }),
  ]);

  const totalRegs = statusGroups.reduce((a, b) => a + b._count._all, 0);
  const statusColor: Record<string, string> = { baru: "#38bdf8", diproses: "#fbbf24", disetujui: "#34d399", ditolak: "#60a5fa" };

  const stats = [
    { label: "Berita", value: articles, icon: Newspaper, href: "/admin/berita", hint: "artikel tersimpan" },
    { label: "Agenda aktif", value: events, icon: CalendarDays, href: "/admin/agenda", hint: "kegiatan mendatang" },
    { label: "Sponsor & UMKM", value: partners, icon: Building2, href: "/admin/mitra", hint: "pengajuan mitra" },
    { label: "Atlet", value: athletes, icon: Users, href: "/admin/atlet", hint: "terdata" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">Ringkasan</p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-[28px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
            Selamat bekerja, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-2 text-[12.5px] text-white/40">
            {formatDate(now, { withDay: true })} · {pendingKis} pengajuan KIS baru menunggu verifikasi
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can(user.role, "news.write") && (
            <Link href="/admin/berita/new" className="btn !px-4 !py-2.5 text-[11px]"><Plus className="h-3.5 w-3.5" /> Berita</Link>
          )}
          {can(user.role, "events.write") && (
            <Link href="/admin/agenda/new" className="btn btn-outline !px-4 !py-2.5 text-[11px]"><Plus className="h-3.5 w-3.5" /> Agenda</Link>
          )}
          <Link href="/" target="_blank" className="btn btn-outline !px-4 !py-2.5 text-[11px]">Lihat situs <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </div>
      </div>

      {pendingKis > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 border border-red/30 bg-red/[0.07] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center bg-red/15 text-red-2">!</span>
            <div>
              <p className="text-[12.5px] text-white/85">{pendingKis} pengajuan KIS baru menunggu verifikasi</p>
              <p className="text-[11px] text-white/40">Periksa bukti pembayaran lalu terbitkan nomor KIS.</p>
            </div>
          </div>
          <Link href="/admin/kis" className="btn !px-4 !py-2 text-[10.5px]">Kelola KIS sekarang</Link>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="admin-card group p-5 transition hover:border-white/25">
            <div className="flex items-start justify-between">
              <s.icon className="h-4 w-4 text-white/35" strokeWidth={1.5} />
              <ArrowUpRight className="h-3.5 w-3.5 text-white/10 transition group-hover:text-red" />
            </div>
            <p className="mt-5 font-[family-name:var(--font-display)] text-[34px] font-800 leading-none text-white">{s.value}</p>
            <p className="mt-1.5 text-[11.5px] text-white/50">{s.label}</p>
            <p className="mt-0.5 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.14em] text-white/25">{s.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="admin-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40">Pengajuan KIS terbaru</p>
            <Link href="/admin/kis" className="text-[11px] text-white/35 hover:text-white">Lihat semua</Link>
          </div>
          <div className="mt-4 divide-y divide-white/6">
            {recentKis.map((r) => (
              <Link key={r.id} href={`/admin/kis/${r.id}`} className="flex items-center gap-3 py-3 transition hover:bg-white/[0.02]">
                <span className="grid h-8 w-8 shrink-0 place-items-center bg-white/5 font-[family-name:var(--font-display)] text-[10px] text-white/60">
                  {r.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] text-white/80">{r.name}</p>
                  <p className="mt-0.5 truncate text-[10.5px] text-white/30">{r.code} · {r.category ?? "Pengajuan KIS"}</p>
                </div>
                <StatusPill status={r.status} />
              </Link>
            ))}
            {recentKis.length === 0 && <p className="py-6 text-[12.5px] text-white/35">Belum ada pengajuan KIS.</p>}
          </div>
        </div>

        <div className="admin-card p-5">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40">Status pengajuan</p>
          <div className="mt-5 space-y-3">
            {statusGroups.map((g) => {
              const pct = totalRegs ? Math.round((g._count._all / totalRegs) * 100) : 0;
              return (
                <div key={g.status}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="capitalize text-white/55">{g.status}</span>
                    <span className="font-[family-name:var(--font-cond)] text-white/40">{g._count._all}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-white/6">
                    <div className="h-full" style={{ width: `${pct}%`, background: statusColor[g.status] ?? "#fff" }} />
                  </div>
                </div>
              );
            })}
            {statusGroups.length === 0 && <p className="text-[12.5px] text-white/35">Belum ada data.</p>}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/8 pt-5">
            <Link href="/admin/kis" className="border border-white/10 p-3 transition hover:border-white/25">
              <p className="font-[family-name:var(--font-display)] text-[22px] font-800 leading-none text-white">{pendingKis}</p>
              <p className="mt-1 text-[10px] text-white/40">Pengajuan KIS baru</p>
            </Link>
            <Link href="/admin/pesan" className="border border-white/10 p-3 transition hover:border-white/25">
              <p className="font-[family-name:var(--font-display)] text-[22px] font-800 leading-none text-white">{newMsgs}</p>
              <p className="mt-1 text-[10px] text-white/40">Pesan belum dibaca</p>
            </Link>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40">Aktivitas terakhir</p>
          {can(user.role, "audit.read") && <Link href="/admin/audit" className="text-[11px] text-white/35 hover:text-white">Audit log</Link>}
        </div>
        <div className="divide-y divide-white/6">
          {recentAudit.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div className="flex items-center gap-3">
                <span className="grid h-6 w-6 place-items-center bg-white/5 text-[9px] uppercase text-white/40">{a.action.slice(0, 3)}</span>
                <p className="text-[12px] text-white/70">{a.detail}</p>
              </div>
              <p className="text-[10.5px] text-white/25">{a.userName} · {formatDate(a.createdAt)}</p>
            </div>
          ))}
          {recentAudit.length === 0 && <p className="px-5 py-6 text-[12.5px] text-white/35">Belum ada aktivitas.</p>}
        </div>
      </div>

      <div className="admin-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-red">Ekspor data pendaftar</p>
            <p className="mt-1 text-[12px] text-white/45">Unduh rekap seluruh pendaftar dalam format PDF, Excel (.xls), atau CSV (UTF-8).</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: "Pengajuan KIS", type: "kis" },
              { label: "Sponsor & UMKM", type: "mitra" },
            ]
              .filter((item) => canView(user.role, item.type))
              .map((item) => (
              <div key={item.type} className="inline-flex border border-white/12">
                <a
                  href={`/admin/export/${item.type}?format=pdf`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/85 transition hover:bg-red hover:text-ink"
                >
                  <Download className="h-3 w-3" /> {item.label} (PDF)
                </a>
                <a
                  href={`/admin/export/${item.type}?format=excel`}
                  className="border-l border-white/12 px-2.5 py-2 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/55 transition hover:bg-white/10 hover:text-white"
                >
                  Excel
                </a>
                <a
                  href={`/admin/export/${item.type}?format=csv`}
                  className="border-l border-white/12 px-2.5 py-2 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/45 transition hover:bg-white/10 hover:text-white"
                >
                  CSV
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/admin/hasil", label: "Publikasikan hasil", icon: Trophy },
          { href: "/admin/kis", label: "Kelola pengajuan KIS", icon: Inbox },
          { href: "/admin/galeri", label: "Unggah galeri", icon: Newspaper },
          { href: "/admin/pengaturan", label: "Pengaturan situs", icon: CalendarDays },
        ]
          .filter((q) => (q.href === "/admin/pengaturan" ? can(user.role, "settings.write") : true))
          .map((q) => (
            <Link key={q.href} href={q.href} className="admin-card group flex items-center justify-between p-4 transition hover:border-white/25">
              <span className="flex items-center gap-2.5 text-[12px] text-white/60 group-hover:text-white">
                <q.icon className="h-4 w-4 text-white/25" strokeWidth={1.5} /> {q.label}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-white/15 group-hover:text-red" />
            </Link>
          ))}
      </div>
    </div>
  );
}
