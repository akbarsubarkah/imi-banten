import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { KIS_SIGNER_DEFAULTS } from "@/lib/kis";
import { AdminKisForm } from "@/components/admin/admin-kis-form";

export const dynamic = "force-dynamic";

export default async function AdminBuatKisPage() {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) redirect("/admin?denied=1");

  const settings = await getSettings();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/kis"
          className="inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Pengajuan KIS
        </Link>
        <p className="mt-4 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">
          Penerbitan Langsung · Standar KTP
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
          Buat Kartu Izin Start (KIS)
        </h1>
        <p className="mt-2 max-w-2xl text-[12.5px] text-white/45">
          Input identitas pemohon &amp; pas foto 3×4 untuk langsung menerbitkan dan mencetak kartu KIS ukuran KTP (85,6 × 54 mm).
        </p>
      </div>

      <AdminKisForm
        signerName={settings.kis_signer_name || KIS_SIGNER_DEFAULTS.kis_signer_name}
        signerTitle={settings.kis_signer_title || KIS_SIGNER_DEFAULTS.kis_signer_title}
      />
    </div>
  );
}
