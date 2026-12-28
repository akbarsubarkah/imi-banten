import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/site";
import { KIS_SIGNER_DEFAULTS } from "@/lib/kis";
import { PrintToolbar } from "@/components/admin/print-toolbar";
import { RecommendationLetterTemplate } from "@/components/shared/recommendation-letter-template";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cetak Surat Rekomendasi — IMI Banten",
  robots: { index: false, follow: false },
};

export default async function PublicPrintRecommendationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [rec, settings] = await Promise.all([
    prisma.recommendation.findUnique({ where: { id } }),
    getSettings(),
  ]);
  // Hanya surat berstatus Final yang boleh dicetak/dilihat secara publik
  if (!rec || rec.status !== "final") notFound();

  const signerName = settings.kis_signer_name || KIS_SIGNER_DEFAULTS.kis_signer_name;

  return (
    <div className="min-h-screen bg-slate-200 text-black print:min-h-0 print:bg-white">
      <PrintToolbar
        backHref="/rekomendasi"
        title={`Rekomendasi ${rec.letterNumber} · A4 Portrait (210 × 297 mm)`}
      />
      <RecommendationLetterTemplate
        rec={rec}
        signerName={signerName}
        secretariatAddress={settings.address || "Sekretariat IMI Provinsi Banten"}
      />
    </div>
  );
}
