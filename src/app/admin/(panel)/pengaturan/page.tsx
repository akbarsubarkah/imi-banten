import { Download } from "lucide-react";
import { CleanupDummyButton } from "@/components/admin/cleanup-dummy-button";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { getSettings } from "@/lib/site";
import { prisma } from "@/lib/db";
import { SettingsForm } from "./settings-form";
import { ROLE_DESCRIPTION, ROLE_LABEL } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  if (!can(user.role, "settings.write")) redirect("/admin?denied=1");
  const settings = await getSettings();
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, role: true, active: true } });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">Pengaturan</p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">Identitas &amp; kontak situs</h1>
          <p className="mt-2 max-w-2xl text-[12px] text-white/40">
            Perubahan pada halaman ini langsung memengaruhi header, footer, halaman kontak, dan metadata situs publik.
          </p>
        </div>
        {user.role === "super_admin" && (
          <div className="flex flex-wrap items-start gap-2">
            <a
              href="/api/admin/backup-db"
              download
              className="btn btn-outline !px-4 !py-2.5 text-[10.5px]"
            >
              <Download className="h-3.5 w-3.5" /> Backup Database (JSON)
            </a>
            <CleanupDummyButton />
          </div>
        )}
      </div>

      <SettingsForm settings={settings} />

      <div className="admin-card">
        <div className="border-b border-white/8 px-5 py-4">
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40">Akun &amp; hak akses</p>
        </div>
        <div className="divide-y divide-white/6">
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <p className="text-[12.5px] text-white/80">{u.name}</p>
                <p className="text-[10.5px] text-white/30">{u.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="border border-white/10 px-2 py-1 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.14em] text-white/45">{ROLE_LABEL[u.role]}</span>
                <span className={`h-1.5 w-1.5 rounded-full ${u.active ? "bg-emerald-400" : "bg-white/20"}`} />
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-white/8 px-5 py-4 text-[11px] leading-relaxed text-white/30">
          Peran dan izin: {Object.entries(ROLE_DESCRIPTION).map(([role, desc]) => `${ROLE_LABEL[role]} — ${desc}`).join(" · ")}
        </div>
      </div>
    </div>
  );
}
