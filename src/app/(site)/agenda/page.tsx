import Link from "next/link";
import { prisma } from "@/lib/db";
import { EVENT_CATEGORIES, WORK_AGENDAS } from "@/lib/site";
import { PageHero } from "@/components/ui/page-hero";
import { SectionHeading } from "@/components/ui/section-heading";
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
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const where = {
    published: true,
    ...(kategori ? { category: kategori } : {}),
  };

  const events = await prisma.event.findMany({ where, orderBy: { startAt: "asc" } });
  const upcoming = events.filter((e) => (e.endAt ?? e.startAt) >= todayStart);
  const past = events.filter((e) => (e.endAt ?? e.startAt) < todayStart).reverse();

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
                  location: e.address || e.location || "-",
                }))}
              />
            </div>
            <div>
              <p className="eyebrow text-white/35">Agenda mendatang</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {upcoming.length > 0 ? (
                  upcoming.map((e) => <EventCard key={e.id} event={e} />)
                ) : (
                  <div className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
                    <EmptyState
                      title="Belum ada agenda mendatang"
                      description="Agenda baru akan dipublikasikan melalui halaman ini. Silakan periksa kembali atau hubungi sekretariat untuk informasi kegiatan terdekat."
                      action={<Link href="/kontak" className="btn btn-outline">Hubungi sekretariat</Link>}
                    />
                  </div>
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
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {past.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="agenda-kerja" className="border-t border-white/10 bg-ink-2 py-16 lg:py-20">
        <div className="wrap">
          <SectionHeading
            index="02"
            label="Program kerja"
            title="Agenda kerja per bidang & komisi"
            description="Fokus kegiatan operasional tiap bidang dan komisi teknis di lingkungan Pengurus Provinsi IMI Banten (termasuk sektor Mobility & Sport Tourism)."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WORK_AGENDAS.map((item) => (
              <div key={item.code} className="border border-white/10 bg-white/[0.02] p-5 transition hover:border-white/25">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-red">
                    {item.group} · {item.code}
                  </span>
                </div>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-[17px] font-700 text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-[12.5px] leading-relaxed text-white/50">{item.focus}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
