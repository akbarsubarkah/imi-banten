import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  if (!can(user.role, "audit.read")) redirect("/admin?denied=1");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const size = 30;

  const [total, logs] = await Promise.all([
    prisma.auditLog.count(),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * size, take: size }),
  ]);

  const actionColor: Record<string, string> = {
    create: "text-emerald-300 border-emerald-400/30",
    update: "text-sky-300 border-sky-400/30",
    delete: "text-red-2 border-red/30",
    login: "text-white/50 border-white/15",
    logout: "text-white/50 border-white/15",
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">Sistem</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">Audit log</h1>
        <p className="mt-2 text-[12px] text-white/40">{total} aktivitas tercatat. Catatan tidak dapat diubah dari dashboard.</p>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-white/8 bg-white/[0.02]">
                {["Waktu", "Pengguna", "Aksi", "Entitas", "Keterangan", "IP"].map((h) => (
                  <th key={h} className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/35">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b border-white/6 last:border-0">
                  <td className="whitespace-nowrap px-4 py-3 text-[11px] text-white/40">{formatDate(l.createdAt)}</td>
                  <td className="px-4 py-3 text-[11.5px] text-white/70">{l.userName}</td>
                  <td className="px-4 py-3">
                    <span className={`border px-2 py-1 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.12em] ${actionColor[l.action] ?? "border-white/15 text-white/50"}`}>{l.action}</span>
                  </td>
                  <td className="px-4 py-3 text-[11.5px] text-white/50">{l.entity}</td>
                  <td className="px-4 py-3 text-[11.5px] text-white/60">{l.detail ?? "—"}</td>
                  <td className="px-4 py-3 font-[family-name:var(--font-cond)] text-[10.5px] text-white/25">{l.ip ?? "—"}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-[12.5px] text-white/35">Belum ada aktivitas tercatat.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-white/30">
        <span>Halaman {page}</span>
        <div className="flex gap-2">
          {page > 1 && <a href={`/admin/audit?page=${page - 1}`} className="border border-white/10 px-3 py-2 hover:text-white">Sebelumnya</a>}
          {logs.length === size && <a href={`/admin/audit?page=${page + 1}`} className="border border-white/10 px-3 py-2 hover:text-white">Berikutnya</a>}
        </div>
      </div>
    </div>
  );
}
