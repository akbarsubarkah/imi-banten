import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import QRCode from "qrcode";
import { ArrowLeft, Pencil } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { getKisValidUntilYear, KIS_SIGNER_DEFAULTS } from "@/lib/kis";
import { KisPrintStudio } from "@/components/kis/print-studio";
import type { KisCardData } from "@/components/kis/kis-card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cetak Kartu KIS (Ukuran KTP)",
  robots: { index: false, follow: false },
};

export default async function PrintKisPage({ params }: { params: Promise<{ kode: string }> }) {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) redirect("/admin?denied=1");

  const { kode } = await params;
  const reg = await prisma.registration.findUnique({ where: { code: decodeURIComponent(kode).toUpperCase() } });
  if (!reg || (reg.type !== "kis" && !reg.code.startsWith("KIS-"))) notFound();

  const settings = await getSettings();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://imibanten.brfx.my.id";
  const verifyUrl = `${site}/lacak?kode=${reg.code}`;

  const [qrSvg, qrDataUrl] = await Promise.all([
    QRCode.toString(verifyUrl, {
      type: "svg",
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0c1747", light: "#ffffff" },
    }),
    QRCode.toDataURL(verifyUrl, {
      margin: 1,
      width: 240,
      errorCorrectionLevel: "M",
      color: { dark: "#0c1747", light: "#ffffff" },
    }),
  ]);

  const issuedAt = reg.paidAt ?? reg.updatedAt;
  const validUntil = new Date(getKisValidUntilYear(issuedAt), 11, 31);
  const issued = Boolean(reg.kisNumber);

  const cardData: KisCardData = {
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
    photo: reg.photo,
    issuedAt: issuedAt.toISOString(),
    validUntil: validUntil.toISOString(),
    signerName: settings.kis_signer_name || KIS_SIGNER_DEFAULTS.kis_signer_name,
    signerTitle: settings.kis_signer_title || KIS_SIGNER_DEFAULTS.kis_signer_title,
    siteHost: site,
    officeAddress: settings.address || "Jl. Saribanon Cluster De'Casa Blok A, Kota Serang, Banten",
    officeContact: "imibanten.com",
    qrSvg,
    qrDataUrl,
  };

  return (
    <div className="min-h-screen bg-[#0a0b0d] py-10 print:min-h-0 print:bg-white print:py-0">
      <div className="mx-auto w-full max-w-4xl px-5 print:max-w-none print:px-0">
        {/* Header toolbar */}
        <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              href="/admin/kis"
              className="inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/40 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Pengajuan KIS
            </Link>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-[28px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
              Cetak Kartu Izin Start (KIS)
            </h1>
            <p className="mt-2 text-[12.5px] text-white/45">
              {reg.code} · {reg.name} {reg.kisNumber ? `· ${reg.kisNumber}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href={`/admin/kis/${reg.id}`} className="btn btn-outline !px-3.5 !py-2 text-[10.5px]">
              <Pencil className="h-3 w-3" /> Lengkapi Data
            </Link>
            <Link href="/admin/kis" className="btn btn-outline !px-3.5 !py-2 text-[10.5px]">
              Dashboard KIS
            </Link>
          </div>
        </div>

        {!issued && (
          <div className="no-print mb-6 border border-amber-400/30 bg-amber-400/[0.08] px-4 py-3 text-[12.5px] text-amber-200">
            Nomor KIS belum diterbitkan. Tombol cetak &amp; unduh aktif otomatis setelah pengurus memverifikasi pembayaran dan menerbitkan nomor KIS.
          </div>
        )}

        <KisPrintStudio data={cardData} issued={issued} />
      </div>
    </div>
  );
}
