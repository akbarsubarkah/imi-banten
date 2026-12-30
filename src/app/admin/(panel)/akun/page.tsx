import { requireUser } from "@/lib/auth";
import { ROLE_DESCRIPTION, ROLE_LABEL } from "@/lib/rbac";
import { PasswordForm } from "./password-form";

export const dynamic = "force-dynamic";

export default async function AccountPasswordPage() {
  const user = await requireUser();

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">
          Keamanan Akun
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
          Akun &amp; Kata Sandi
        </h1>
        <p className="mt-2 max-w-2xl text-[12px] text-white/45">
          Perbarui kata sandi akun Anda secara berkala untuk menjaga keamanan akses dashboard.
        </p>
      </div>

      <div className="admin-card max-w-xl p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/40">
              Nama Pengguna
            </p>
            <p className="mt-1 text-[13px] font-600 text-white">{user.name}</p>
          </div>
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/40">
              Role Akses
            </p>
            <p className="mt-1 text-[13px] font-600 text-red">
              {ROLE_LABEL[user.role] ?? user.role}
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/40">
              Username
            </p>
            <p className="mt-1 font-mono text-[12px] text-white/75">{user.username || user.email.split("@")[0]}</p>
            {ROLE_DESCRIPTION[user.role] && (
              <p className="mt-2 text-[11.5px] text-white/40">{ROLE_DESCRIPTION[user.role]}</p>
            )}
          </div>
        </div>
      </div>

      <PasswordForm />
    </div>
  );
}
