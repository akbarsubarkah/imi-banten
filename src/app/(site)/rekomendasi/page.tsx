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
    "Daftar surat rekomendasi resmi penyelenggaraan kegiatan otomotif yang diterbitkan oleh Pengurus Provinsi IMI Banten.",
};

export default async function PublicRekomendasiPage() {
  const rows = await prisma.recommendation.findMany({
    where: { status: "final" },
    orderBy: [{ issuedDate: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      letterNumber: true,
      issuedDate: true,
      issuedPlace: true,
      eventName: true,
      eventDaysDate: true,
      eventTime: true,
      eventLocation: true,
      organizerName: true,
      clubName: true,
      ocName: true,
      rcName: true,
      secName: true,
      scrutName: true,
      juryName: true,
      juryProvince: true,
    },
  });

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
        description="Daftar surat rekomendasi resmi penyelenggaraan kegiatan otomotif yang telah diterbitkan oleh Pengurus Provinsi IMI Banten."
        image="/img/hero-event.jpg"
        crumbs={[{ label: "Rekomendasi" }]}
      >
        <Link href="/agenda" className="btn btn-outline">
          Lihat agenda
        </Link>
      </PageHero>

      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap">
          <PublicRecommendationList items={items} />
        </div>
      </section>
    </>
  );
}
