import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { PageHero } from "@/components/ui/page-hero";
import {
  PublicRecommendationList,
  type PublicFinalLetter,
} from "@/components/site/public-recommendation-list";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Rekomendasi Kegiatan",
  description:
    "Daftar surat rekomendasi resmi dan layanan pengajuan rekomendasi kegiatan otomotif Pengurus Provinsi IMI Banten.",
};

export default async function PublicRekomendasiPage() {
  const [finalApps, legacyRecs] = await Promise.all([
    prisma.recommendationApplication.findMany({
      where: { status: "final", letterNumber: { not: null } },
      orderBy: [{ letterDate: "desc" }, { finalizedAt: "desc" }],
      select: {
        id: true,
        letterNumber: true,
        eventName: true,
        organizerName: true,
        startDate: true,
        endDate: true,
        eventLocation: true,
        letterDate: true,
        finalPdfFileId: true,
        recommendationId: true,
      },
    }),
    prisma.recommendation.findMany({
      where: { status: "final" },
      orderBy: [{ issuedDate: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        letterNumber: true,
        eventName: true,
        organizerName: true,
        eventDaysDate: true,
        eventLocation: true,
        issuedDate: true,
      },
    }),
  ]);

  const linkedRecIds = new Set(
    finalApps.map((a) => a.recommendationId).filter((v): v is string => Boolean(v))
  );

  const appItems: PublicFinalLetter[] = finalApps.map((a) => {
    const startStr = formatDate(a.startDate);
    const endStr = formatDate(a.endDate);
    const eventDateText = startStr === endStr ? startStr : `${startStr} – ${endStr}`;
    const viewHref = a.finalPdfFileId
      ? `/api/rekomendasi/surat/${a.id}`
      : `/rekomendasi/cetak/${a.recommendationId ?? a.id}`;
    const downloadHref = a.finalPdfFileId
      ? `/api/rekomendasi/surat/${a.id}?download=1`
      : `/rekomendasi/cetak/${a.recommendationId ?? a.id}`;

    return {
      id: `app-${a.id}`,
      letterNumber: a.letterNumber ?? "-",
      eventName: a.eventName,
      organizerName: a.organizerName,
      eventDateText,
      eventLocation: a.eventLocation,
      issuedDate: (a.letterDate ?? a.startDate).toISOString(),
      viewHref,
      downloadHref,
    };
  });

  const legacyItems: PublicFinalLetter[] = legacyRecs
    .filter((r) => !linkedRecIds.has(r.id))
    .map((r) => ({
      id: `rec-${r.id}`,
      letterNumber: r.letterNumber,
      eventName: r.eventName,
      organizerName: r.organizerName,
      eventDateText: r.eventDaysDate,
      eventLocation: r.eventLocation,
      issuedDate: r.issuedDate.toISOString(),
      viewHref: `/rekomendasi/cetak/${r.id}`,
      downloadHref: `/rekomendasi/cetak/${r.id}`,
    }));

  const items = [...appItems, ...legacyItems].sort(
    (a, b) => new Date(b.issuedDate).getTime() - new Date(a.issuedDate).getTime()
  );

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
        description="Daftar surat rekomendasi resmi yang telah diterbitkan serta layanan pengajuan rekomendasi kegiatan otomotif IMI Provinsi Banten."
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
