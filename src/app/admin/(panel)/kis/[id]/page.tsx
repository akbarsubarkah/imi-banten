import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { KIS_SIGNER_DEFAULTS } from "@/lib/kis";
import { AdminKisForm } from "@/components/admin/admin-kis-form";

export const dynamic = "force-dynamic";

export default async function AdminEditKisPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) redirect("/admin?denied=1");

  const { id } = await params;
  const reg = await prisma.registration.findUnique({ where: { id } });
  if (!reg) notFound();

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
          Ubah Data Kartu KIS · {reg.code}
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
          {reg.name}
        </h1>
        <p className="mt-2 max-w-2xl text-[12.5px] text-white/45">
          Perbarui biodata KTP, pas foto 3×4, atau kategori KIS lalu langsung cetak kartu ukuran KTP.
        </p>
      </div>

      <AdminKisForm
        signerName={settings.kis_signer_name || KIS_SIGNER_DEFAULTS.kis_signer_name}
        signerTitle={settings.kis_signer_title || KIS_SIGNER_DEFAULTS.kis_signer_title}
        existing={{
          id: reg.id,
          code: reg.code,
          kisNumber: reg.kisNumber,
          name: reg.name,
          nik: reg.nik,
          ktaNumber: reg.ktaNumber,
          birthPlace: reg.birthPlace,
          birthDate: reg.birthDate,
          gender: reg.gender,
          bloodType: reg.bloodType,
          address: reg.address,
          city: reg.city,
          club: reg.club,
          category: reg.category,
          email: reg.email,
          phone: reg.phone,
          licenseNo: reg.licenseNo,
          notes: reg.notes,
          photo: reg.photo,
        }}
      />
    </div>
  );
}
