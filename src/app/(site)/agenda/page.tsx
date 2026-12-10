import Link from "next/link";
import { prisma } from "@/lib/db";
import { EVENT_CATEGORIES, getSettings } from "@/lib/site";
import { KIS_BANK_DEFAULTS } from "@/lib/kis";
import { PageHero } from "@/components/ui/page-hero";
import { EventCalendar } from "@/components/site/calendar";
import { EventCard } from "@/components/site/cards";
import { FilterChips } from "@/components/site/filters";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { RegistrationForm } from "@/components/forms/forms";

export const metadata = {
  title: "Agenda & Kalender Kejuaraan",
  description: "Kalender kegiatan, jadwal kejuaraan, dan pendaftaran event otomotif IMI Provinsi Banten.",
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

  const [events, openEvents, settings] = await Promise.all([
    prisma.event.findMany({ where, orderBy: { startAt: "asc" } }),
    prisma.event.findMany({
      where: { published: true, registrationOpen: true, startAt: { gte: now } },
      orderBy: { startAt: "asc" },
      select: {
        id: true,
        title: true,
        category: true,
        registrationFee: true,
        classes: true,
        paymentBank: true,
        paymentAccount: true,
        paymentHolder: true,
      },
    }),
    getSettings(),
  ]);
  const bank = {
    name: settings.kis_bank_name ?? KIS_BANK_DEFAULTS.kis_bank_name,
    account: settings.kis_bank_account ?? KIS_BANK_DEFAULTS.kis_bank_account,
    holder: settings.kis_bank_holder ?? KIS_BANK_DEFAULTS.kis_bank_holder,
    note: settings.kis_transfer_note ?? KIS_BANK_DEFAULTS.kis_transfer_note,
  };
  const upcoming = events.filter((e) => e.startAt >= now);
  const past = events.filter((e) => e.startAt < now).reverse();

  return (
    <>
      <PageHero
        eyebrow="Agenda & kejuaraan"
        title={<>Kalender otomotif<br /><span className="outline-text">Provinsi Banten</span></>}
        description="Jadwal kejuaraan, latihan bersama, dan kegiatan organisasi. Pendaftaran peserta dibuka daring untuk agenda yang ditandai."
        crumbs={[{ label: "Agenda" }]}
      >
        <a href="#daftar" className="btn">Daftar event</a>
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

      {/* Pendaftaran Event */}
      <section id="daftar" className="border-t border-white/10 bg-[#050607] py-14 lg:py-20">
        <div className="wrap max-w-3xl">
          <SectionHeading
            index="01"
            label="Pendaftaran event"
            title="Daftar peserta kejuaraan"
            description="Pilih agenda yang pendaftarannya sedang dibuka, lengkapi data peserta, dan simpan kode unik untuk melacak status."
          />
          <div className="mt-8 border border-white/10 bg-white/[0.02] p-6 lg:p-8">
            {openEvents.length > 0 ? (
              <RegistrationForm events={openEvents} bank={bank} />
            ) : (
              <div className="border border-dashed border-white/15 p-8 text-center">
                <p className="text-[14px] text-white/70">Belum ada agenda dengan pendaftaran terbuka</p>
                <p className="mx-auto mt-2 max-w-md text-[12.5px] leading-relaxed text-white/40">
                  Pantau kalender agenda di atas. Pendaftaran dibuka paling cepat dua pekan sebelum hari pelaksanaan.
                </p>
                <Link href="/kontak" className="btn btn-outline mt-5">Hubungi sekretariat</Link>
              </div>
            )}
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
