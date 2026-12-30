import Link from "next/link";
import { ArrowLeft, SearchCheck } from "lucide-react";
import { PageHero } from "@/components/ui/page-hero";
import { RecommendationApplicationForm } from "@/components/site/recommendation-application-form";

export const metadata = {
  title: "Ajukan Rekomendasi Kegiatan",
  description:
    "Formulir pengajuan surat rekomendasi kegiatan otomotif resmi Ikatan Motor Indonesia (IMI) Provinsi Banten.",
};

export default function AjukanRekomendasiPage() {
  return (
    <>
      <PageHero
        eyebrow="Persuratan & perizinan"
        title={
          <>
            Ajukan
            <br />
            <span className="outline-text">rekomendasi</span>
          </>
        }
        description="Lengkapi data pemohon, informasi kegiatan, serta dokumen persyaratan untuk mengajukan surat rekomendasi kegiatan resmi dari Pengurus Provinsi IMI Banten."
        image="/img/hero-event.jpg"
        crumbs={[
          { label: "Rekomendasi", href: "/rekomendasi" },
          { label: "Ajukan Rekomendasi" },
        ]}
      >
        <Link href="/rekomendasi/status" className="btn btn-outline">
          <SearchCheck className="h-4 w-4" /> Cek Status Pengajuan
        </Link>
      </PageHero>

      <section className="bg-ink py-12 lg:py-16">
        <div className="wrap max-w-4xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/rekomendasi"
              className="inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/50 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar Rekomendasi
            </Link>
            <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/40">
              Nomor surat resmi diterbitkan oleh Admin IMI Banten
            </span>
          </div>

          <RecommendationApplicationForm />
        </div>
      </section>
    </>
  );
}
