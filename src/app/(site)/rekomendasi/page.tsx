import Link from "next/link";
import { prisma } from "@/lib/db";
import { PageHero } from "@/components/ui/page-hero";
import {
  PublicRecommendationList,
  type PublicRecommendationItem,
} from "@/components/site/public-recommendation-list";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Rekomendasi Kegiatan",
  description:
    "Daftar surat rekomendasi resmi dan pengajuan rekomendasi penyelenggaraan kegiatan otomotif Pengurus Provinsi IMI Banten.",
};

const ROMAN_MONTHS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export default async function PublicRekomendasiPage() {
  const [rows, totalCount] = await Promise.all([
    prisma.recommendation.findMany({
      where: { status: "final" },
      orderBy: [{ issuedDate: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        letterNumber: true,
        issuedDate: true,
        issuedPlace: true,
        status: true,
        eventName: true,
        eventDaysDate: true,
        eventTime: true,
        eventLocation: true,
        organizerName: true,
        clubName: true,
        tktNumber: true,
        ioLicenseNumber: true,
        ocName: true,
        rcName: true,
        secName: true,
        scrutName: true,
        juryName: true,
        juryProvince: true,
      },
    }),
    prisma.recommendation.count(),
  ]);

  const now = new Date();
  const seq = String(totalCount + 1).padStart(3, "0");
  const romanMonth = ROMAN_MONTHS[now.getUTCMonth()] ?? "I";
  const suggestedLetterNumber = `${seq}/IMI-BTN/REK/A/${romanMonth}/${now.getUTCFullYear()}`;

  const items: PublicRecommendationItem[] = rows.map((r) => ({
    ...r,
    issuedDate: r.issuedDate.toISOString(),
  }));

  return (
    <>
      <PageHero
        eyebrow="Persuratan & perizinan"
        title={
          <>
            Surat
            <br />
            <span className="outline-text">rekomendasi</span>
          </>
        }
        description="Daftar surat rekomendasi resmi yang telah diterbitkan serta formulir pengajuan rekomendasi penyelenggaraan kegiatan otomotif IMI Provinsi Banten."
        image="/img/hero-event.jpg"
        crumbs={[{ label: "Rekomendasi" }]}
      >
        <Link href="/agenda" className="btn btn-outline">
          Lihat agenda
        </Link>
      </PageHero>

      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap">
          <PublicRecommendationList items={items} suggestedLetterNumber={suggestedLetterNumber} />
        </div>
      </section>
    </>
  );
}
