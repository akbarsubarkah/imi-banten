import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";
import { getSettings } from "@/lib/site";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata = { title: "Masuk Dashboard", robots: { index: false, follow: false } };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/admin");
  const s = await getSettings();

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-ink">
      <div className="relative hidden w-[52%] flex-col justify-between border-r border-white/8 p-12 lg:flex">
        <div className="absolute inset-0">
          <img src="/img/hero-main.jpg" alt="" className="h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,9,10,0.85),rgba(8,9,10,0.95))]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,9,10,0.9),transparent)]" />
        </div>
        <div className="relative flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center bg-red font-[family-name:var(--font-display)] text-[13px] font-900 text-white">IMI</span>
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[13px] font-700 uppercase tracking-[0.16em] text-white">IMI Banten</p>
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.2em] text-white/40">Platform digital</p>
          </div>
        </div>
        <div className="relative">
          <p className="eyebrow text-red">Dashboard pengurus</p>
          <h1 className="display mt-4 max-w-lg text-[46px] leading-[0.95] text-white">
            Kelola data<br /><span className="outline-text">organisasi</span>
          </h1>
          <p className="mt-5 max-w-sm text-[13.5px] leading-relaxed text-white/50">
            Akses terbatas untuk pengurus. Seluruh aktivitas penting dicatat pada audit log dan diatur berdasarkan peran pengguna.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-px border border-white/10 bg-white/8">
            {[["5", "Peran akses"], ["13", "Modul data"], ["100%", "Tercatat"]].map(([v, l]) => (
              <div key={l} className="bg-ink px-4 py-3">
                <p className="font-[family-name:var(--font-display)] text-[22px] font-800 leading-none text-white">{v}</p>
                <p className="mt-1 font-[family-name:var(--font-cond)] text-[8.5px] uppercase tracking-[0.14em] text-white/35">{l}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-[10.5px] text-white/25">{s.placeholder_notice}</p>
      </div>

      <div className="relative flex flex-1 items-center justify-center px-6 py-14">
        <div className="grid-lines absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="relative w-full max-w-[400px]">
          <Link href="/" className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="grid h-9 w-9 place-items-center bg-red font-[family-name:var(--font-display)] text-[12px] font-900 text-white">IMI</span>
            <span className="font-[family-name:var(--font-cond)] text-[12px] font-700 uppercase tracking-[0.16em] text-white">IMI Banten</span>
          </Link>
          <p className="eyebrow text-red">Akses terbatas</p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-[30px] font-800 uppercase leading-none tracking-[-0.02em] text-white">Masuk dashboard</h2>
          <p className="mt-3 text-[13px] leading-relaxed text-white/45">
            Gunakan akun pengurus yang diberikan administrator.
          </p>
          <LoginForm />
          <p className="mt-8 border-t border-white/8 pt-5 text-[11px] leading-relaxed text-white/25">
            Percobaan masuk dibatasi untuk mencegah penyalahgunaan. Hubungi Super Admin bila akun Anda tidak dapat digunakan.
          </p>
          <Link href="/" className="mt-4 inline-flex text-[11px] text-white/35 transition hover:text-white">← Kembali ke situs publik</Link>
        </div>
      </div>
    </div>
  );
}
