import Link from "next/link";
import { prisma } from "@/lib/db";
import { EVENT_CATEGORIES } from "@/lib/site";
import { PageHero } from "@/components/ui/page-hero";
import { EventCalendar } from "@/components/site/calendar";
import { EventCard } from "@/components/site/cards";
import { FilterChips } from "@/components/site/filters";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = {
  title: "Agenda & Kalender Kejuaraan",
  description: "Kalender kegiatan dan jadwal kejuaraan otomotif IMI Provinsi Banten.",
};

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string; status?: string }>;
}) {
  const sp = await searchParams;
  const kategori = sp.kategori ?? "";
  const now = new Date();

  const where = {
    published: true,
    ...(kategori ? { category: kategori } : {}),
  };

  const events = await prisma.event.findMany({ where, orderBy: { startAt: "asc" } });
  const upcoming = events.filter((e) => e.startAt >= now);
  const past = events.filter((e) => e.startAt < now).reverse();

  return (
    <>
      <PageHero
        eyebrow="Agenda & kejuaraan"
        title={<>Kalender otomotif<br /><span className="outline-text">Provinsi Banten</span></>}
        description="Jadwal kejuaraan, latihan bersama, dan kegiatan organisasi IMI Provinsi Banten."
        crumbs={[{ label: "Agenda" }]}
      >
        <Link href="/hasil" className="btn btn-outline">Lihat hasil kejuaraan</Link>
      </PageHero>

      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap">
          <FilterChips options={EVENT_CATEGORIES} current={kategori || undefined} basePath="/agenda" />

          <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <EventCalendar
                events={events.map((e) => ({
                  id: e.id,
                  title: e.title,
                  slug: e.slug,
                  category: e.category,
                  date: e.startAt.toISOString(),
                  location: e.location,
                }))}
              />
            </div>
            <div>
              <p className="eyebrow text-white/35">Agenda mendatang</p>
              <div className="mt-5 space-y-3">
                {upcoming.length > 0 ? (
                  upcoming.map((e) => <EventCard key={e.id} event={e} />)
                ) : (
                  <EmptyState
                    title="Belum ada agenda mendatang"
                    description="Agenda baru akan dipublikasikan melalui halaman ini. Silakan periksa kembali atau hubungi sekretariat untuk informasi kegiatan terdekat."
                    action={<Link href="/kontak" className="btn btn-outline">Hubungi sekretariat</Link>}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {past.length > 0 && (
        <section className="border-t border-white/10 bg-ink py-14 lg:py-16">
          <div className="wrap">
            <p className="eyebrow text-white/35">Agenda yang telah berlangsung</p>
            <div className="mt-6 grid gap-3 md:grid-cols-2">
              {past.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
