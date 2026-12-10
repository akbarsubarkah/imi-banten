import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, MapPin, CalendarDays, MoveRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings, DISCIPLINES, CITIES } from "@/lib/site";
import { Reveal } from "@/components/ui/reveal";
import { Counter } from "@/components/ui/counter";
import { Marquee } from "@/components/ui/marquee";
import { SectionHeading } from "@/components/ui/section-heading";
import { EventCard } from "@/components/site/cards";
import { EventCalendar } from "@/components/site/calendar";
import { formatDate } from "@/lib/utils";

export const metadata = {
  title: { absolute: "IMI Banten — Ikatan Motor Indonesia Provinsi Banten" },
  description:
    "Portal digital resmi IMI Provinsi Banten: berita, agenda kejuaraan, direktori klub, profil atlet, hasil kompetisi, dan layanan lisensi.",
};

export default async function HomePage() {
  const s = await getSettings();
  const now = new Date();

  const [articles, upcoming, calendarEvents, partnerCount, athleteCount, eventCount, licenseCount, gallery, championships, featuredAthletes] =
    await Promise.all([
      prisma.article.findMany({ where: { published: true }, orderBy: [{ featured: "desc" }, { publishedAt: "desc" }], take: 4 }),
      prisma.event.findMany({ where: { published: true, startAt: { gte: now } }, orderBy: { startAt: "asc" }, take: 3 }),
      prisma.event.findMany({ where: { published: true, startAt: { gte: new Date(2026, 0, 1) } }, orderBy: { startAt: "asc" }, take: 20 }),
      prisma.partnerApplication.count({ where: { published: true, status: "disetujui" } }),
      prisma.athlete.count({ where: { published: true } }),
      prisma.event.count({ where: { startAt: { gte: new Date(2026, 0, 1), lt: new Date(2027, 0, 1) } } }),
      prisma.registration.count(),
      prisma.galleryItem.findMany({ where: { type: "photo" }, orderBy: { createdAt: "desc" }, take: 6 }),
      prisma.championship.findMany({ where: { published: true }, orderBy: { date: "desc" }, take: 2, include: { entries: { orderBy: { position: "asc" }, take: 3 } } }),
      prisma.athlete.findMany({ where: { published: true }, orderBy: [{ featured: "desc" }], take: 4, include: { club: true } }),
    ]);

  const [lead, ...rest] = articles;

  return (
    <>
      {/* ============================== HERO ============================== */}
      <section className="relative min-h-[92svh] overflow-hidden bg-ink">
        <div className="absolute inset-0">
          <Image
            src="/img/hero-main.jpg"
            alt="Pembalap melintasi tikungan dalam kejuaraan otomotif"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[68%_center]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#08090a_0%,rgba(8,9,10,0.97)_38%,rgba(8,9,10,0.72)_62%,rgba(8,9,10,0.28)_100%)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-black/50" />
        </div>
        <div className="speed-stripes absolute right-0 top-0 h-[46%] w-[110px] opacity-25" aria-hidden="true" />
        <div className="grid-lines absolute inset-0 opacity-25" aria-hidden="true" />

        <div className="wrap relative flex min-h-[92svh] flex-col justify-end pb-14 pt-[190px]">
          <div className="max-w-[900px]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-2 border border-red/40 bg-red/10 px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.2em] text-red-2">
                <span className="h-1.5 w-1.5 rounded-full bg-red pulse-dot" />
                Musim 2026 / 2027
              </span>
              <span className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.24em] text-white/45">
                {s.hero_eyebrow}
              </span>
            </div>

            <h1 className="display mt-7 text-[clamp(42px,7.4vw,96px)] text-white">
              Ikatan Motor
              <br />
              Indonesia
              <br />
              <span className="outline-text">Provinsi Banten</span>
            </h1>

            <p className="mt-7 max-w-xl text-[15px] leading-relaxed text-white/70 sm:text-base">
              {s.tagline}. Satu pintu informasi kejuaraan, pembinaan atlet, lisensi, dan direktori klub di delapan kabupaten dan kota.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/profil" className="btn btn-lg">
                Profil Organisasi <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/berita" className="btn btn-lg btn-outline">Berita Terkini</Link>
              <Link
                href="/agenda"
                className="group inline-flex items-center gap-2 px-2 py-3 font-[family-name:var(--font-cond)] text-[11.5px] uppercase tracking-[0.18em] text-white/55 transition hover:text-white"
              >
                Agenda Kegiatan
                <MoveRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <div className="mt-14 flex flex-wrap items-end justify-between gap-6 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              {[
                ["Atlet terdata", athleteCount],
                ["Agenda 2026", eventCount],
                ["Sponsor & UMKM", partnerCount],
              ].map(([label, value]) => (
                <div key={label as string} className="flex items-baseline gap-2.5">
                  <span className="font-[family-name:var(--font-display)] text-[26px] font-800 leading-none text-white">
                    <Counter value={value as number} />
                  </span>
                  <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/55">
                    {label}
                  </span>
                </div>
              ))}
            </div>
            <p className="flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-white/35">
              <MapPin className="h-3.5 w-3.5" /> {s.city}
            </p>
          </div>
        </div>
      </section>

      {/* ============================ TICKER ============================== */}
      <div className="relative border-y border-white/10 bg-[#050607] py-3">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#050607] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#050607] to-transparent" />
        <Marquee className="ticker-mask">
          {upcoming.length > 0 ? (
            upcoming.map((e) => (
              <Link key={e.id} href={`/agenda/${e.slug}`} className="group flex items-center gap-3 px-8">
                <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-red">
                  {formatDate(e.startAt)}
                </span>
                <span className="text-[12.5px] text-white/70 transition group-hover:text-white">{e.title}</span>
                <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/30">·</span>
                <span className="text-[11px] text-white/35">{e.location}</span>
              </Link>
            ))
          ) : (
            <span className="px-8 text-[12px] text-white/40">Belum ada agenda mendatang.</span>
          )}
        </Marquee>
      </div>

      {/* ============================= PROFIL ============================= */}
      <section className="relative overflow-hidden bg-ink py-20 lg:py-28">
        <div className="wrap grid gap-14 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
          <div>
            <SectionHeading
              index="01"
              label="Profil organisasi"
              title={<>Bukan sekadar organisasi.<br /><span className="text-white/40">Ekosistem otomotif Banten.</span></>}
              description={s.about_short}
            />
            <div className="mt-10 space-y-5">
              {[
                ["Pembinaan", "Dari karting usia dini hingga kelas nasional, melalui klub anggota di setiap kabupaten dan kota."],
                ["Regulasi", "Standar keselamatan, kelas pertandingan, dan sertifikasi yang berlaku di seluruh wilayah Banten."],
                ["Layanan", "Lisensi, registrasi klub, pendaftaran event, dan dokumen resmi dalam satu alur digital."],
              ].map(([title, desc], i) => (
                <Reveal key={title} delay={i * 0.06} className="flex gap-5 border-t border-white/8 pt-5">
                  <span className="mt-1 font-[family-name:var(--font-cond)] text-[11px] tracking-[0.16em] text-red">0{i + 1}</span>
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-[15px] font-700 uppercase tracking-[0.02em] text-white">{title}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-steel">{desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
            <Link href="/profil" className="btn btn-outline mt-10">
              Selengkapnya tentang IMI Banten <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <Reveal className="relative">
            <div className="relative aspect-[4/5] overflow-hidden border border-white/10">
              <Image src="/img/profile-visi.jpg" alt="Sirkuit balap dari udara" fill sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="eyebrow text-red">Wilayah kerja</p>
                <p className="display-sm mt-2 text-[30px] text-white">8 kabupaten &amp; kota</p>
              </div>
            </div>
            <div className="absolute -left-4 -top-5 hidden border border-white/12 bg-ink-2/95 px-5 py-4 backdrop-blur lg:block">
              <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/40">Sejak</p>
              <p className="font-[family-name:var(--font-display)] text-2xl font-800 text-white">1948</p>
              <p className="mt-1 max-w-[130px] text-[10px] leading-snug text-white/35">Induk olahraga otomotif Indonesia</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
              {CITIES.map((c) => (
                <div key={c} className="flex items-center gap-2 border-b border-white/6 pb-1.5 text-[11px] text-white/45">
                  <span className="h-1 w-1 bg-red/70" /> {c}
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ============================ STATS =============================== */}
      <section className="relative border-y border-white/10 bg-paper py-14 text-ink">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_2fr] lg:items-center">
          <div>
            <p className="eyebrow text-ink/40">Rekap data</p>
            <h2 className="display-sm mt-3 text-[26px] text-ink">Angka yang dikelola pengurus</h2>
            <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-ink/55">
              Data pada halaman ini ditarik langsung dari dashboard pengurus, bukan angka statis.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-y-8 sm:grid-cols-4">
            {[
              ["Atlet terdata", athleteCount, ""],
              ["Agenda tahun ini", eventCount, ""],
              ["Sponsor & UMKM", partnerCount, ""],
              ["Pendaftaran masuk", licenseCount, ""],
            ].map(([label, value], i) => (
              <div key={label as string} className={`px-2 ${i > 0 ? "sm:border-l sm:border-ink/10 sm:pl-6" : ""}`}>
                <p className="font-[family-name:var(--font-display)] text-[46px] font-800 leading-none tracking-[-0.04em] text-ink">
                  <Counter value={value as number} />
                </p>
                <p className="mt-2 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-ink/45">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================= BERITA ============================= */}
      <section className="bg-paper pb-20 pt-20 lg:pb-28 lg:pt-24">
        <div className="wrap">
          <SectionHeading
            tone="light"
            index="02"
            label="Berita & informasi"
            title={<>Kabar dari lintasan<br />dan ruang kerja pengurus</>}
            action={
              <Link href="/berita" className="btn btn-ghost-dark">
                Semua berita <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-12 grid gap-6 border-t border-ink/10 pt-8 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
            {lead ? (
              <Link href={`/berita/${lead.slug}`} className="group card-hover">
                <div className="relative aspect-[16/10] overflow-hidden bg-ink-3">
                  <Image src={lead.cover ?? "/img/news-1.jpg"} alt={lead.title} fill sizes="(max-width: 1024px) 100vw, 55vw" className="zoom object-cover" />
                  <span className="absolute left-0 top-0 bg-red px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.16em] text-white">
                    {lead.category}
                  </span>
                </div>
                <div className="mt-5">
                  <div className="flex items-center gap-2.5 text-[11px] text-ink/45">
                    <time>{formatDate(lead.publishedAt ?? lead.createdAt)}</time>
                    <span className="h-1 w-1 rounded-full bg-ink/25" />
                    <span>{lead.author}</span>
                  </div>
                  <h3 className="mt-2.5 font-[family-name:var(--font-display)] text-[26px] font-700 leading-[1.1] tracking-[-0.025em] text-ink sm:text-[32px]">
                    {lead.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-ink/60">{lead.excerpt}</p>
                  <span className="mt-5 inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-ink/45 transition group-hover:text-red">
                    Baca artikel <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ) : (
              <p className="text-sm text-ink/50">Belum ada berita yang dipublikasikan.</p>
            )}

            <div className="divide-y divide-ink/10">
              {rest.map((a, i) => (
                <Link key={a.id} href={`/berita/${a.slug}`} className="group flex gap-5 py-5 first:pt-0">
                  <div className="relative h-[84px] w-[118px] shrink-0 overflow-hidden bg-ink-3">
                    <Image src={a.cover ?? "/img/news-1.jpg"} alt={a.title} fill sizes="120px" className="zoom object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-red">{a.category}</span>
                      <span className="text-[10px] text-ink/35">{formatDate(a.publishedAt ?? a.createdAt, { short: true })}</span>
                    </div>
                    <h4 className="mt-1.5 line-clamp-2 font-[family-name:var(--font-display)] text-[15px] font-700 leading-snug text-ink transition group-hover:text-ink/70">
                      {a.title}
                    </h4>
                  </div>
                </Link>
              ))}
              {rest.length === 0 && <p className="py-6 text-sm text-ink/50">Belum ada artikel lain.</p>}
            </div>
          </div>
        </div>
      </section>

      {/* ============================= AGENDA ============================= */}
      <section className="relative overflow-hidden bg-ink py-20 lg:py-28">
        <div className="wrap">
          <SectionHeading
            index="03"
            label="Agenda & kejuaraan"
            title="Kalender kegiatan otomotif Banten"
            description="Jadwal kejuaraan, latihan bersama, dan kegiatan organisasi. Pendaftaran peserta dibuka daring untuk agenda yang ditandai."
            action={<Link href="/agenda" className="btn btn-outline">Buka kalender <ArrowRight className="h-4 w-4" /></Link>}
          />
          <div className="mt-12 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            <Reveal>
              <EventCalendar
                events={calendarEvents.map((e) => ({
                  id: e.id,
                  title: e.title,
                  slug: e.slug,
                  category: e.category,
                  date: e.startAt.toISOString(),
                  location: e.location,
                }))}
              />
            </Reveal>
            <div>
              <p className="mb-4 flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-white/35">
                <CalendarDays className="h-3.5 w-3.5" /> Agenda terdekat
              </p>
              <div className="space-y-3">
                {upcoming.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
                {upcoming.length === 0 && (
                  <p className="border border-dashed border-white/12 p-6 text-sm text-white/40">
                    Belum ada agenda mendatang yang dipublikasikan.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================== CABANG OLAHRAGA ======================= */}
      <section className="border-y border-white/10 bg-[#050607] py-20 lg:py-28">
        <div className="wrap">
          <SectionHeading
            index="04"
            label="Cabang olahraga"
            title="Enam disiplin, satu federasi"
            description="Setiap disiplin memiliki struktur kelas, regulasi keselamatan, dan jalur pembinaan yang dikelola bersama klub anggota."
          />
        </div>
        <div className="mt-12 grid grid-cols-2 gap-px bg-white/10 md:grid-cols-3 xl:grid-cols-6">
          {DISCIPLINES.map((d, i) => (
            <Link key={d.slug} href={`/agenda?kategori=${encodeURIComponent(d.name)}`} className="group relative aspect-[3/4] overflow-hidden bg-ink">
              <Image src={d.image} alt={d.name} fill sizes="(max-width: 768px) 50vw, 17vw" className="zoom object-cover opacity-70 grayscale-[0.35] transition group-hover:opacity-95 group-hover:grayscale-0" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/10" />
              <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
                <span className="font-[family-name:var(--font-cond)] text-[10px] tracking-[0.2em] text-white/45">{d.count}</span>
                <ArrowUpRight className="h-4 w-4 text-white/0 transition group-hover:text-red" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <h3 className="display-sm text-[19px] text-white">{d.name}</h3>
                <p className="mt-1.5 text-[10.5px] uppercase tracking-[0.1em] text-white/40">{d.short}</p>
                <span className="mt-3 block h-[2px] w-0 bg-red transition-all duration-500 group-hover:w-10" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============================ PRESTASI ============================ */}
      <section className="relative overflow-hidden bg-paper py-20 text-ink lg:py-28">
        <span className="pointer-events-none absolute -right-6 top-1/2 hidden -translate-y-1/2 rotate-90 font-[family-name:var(--font-display)] text-[130px] font-900 uppercase leading-none tracking-[-0.04em] text-ink/[0.05] lg:block" aria-hidden="true">
          Prestasi
        </span>
        <div className="wrap relative">
          <SectionHeading
            tone="light"
            index="05"
            label="Prestasi & hasil"
            title="Catatan dari kompetisi"
            description="Hasil kejuaraan dan capaian atlet binaan daerah yang terdokumentasi pada sistem."
            action={<Link href="/hasil" className="btn btn-ghost-dark">Semua hasil <ArrowRight className="h-4 w-4" /></Link>}
          />

          <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
            <div className="space-y-8">
              {championships.map((c) => (
                <div key={c.id} className="border-t border-ink/15 pt-5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-red">{c.category}</span>
                    <span className="text-[10.5px] text-ink/40">{formatDate(c.date)}</span>
                  </div>
                  <h3 className="mt-2 font-[family-name:var(--font-display)] text-[19px] font-700 leading-tight text-ink">{c.title}</h3>
                  <div className="mt-4 space-y-1.5">
                    {c.entries.map((e) => (
                      <div key={e.id} className="flex items-center gap-3 text-[12.5px]">
                        <span className="w-5 font-[family-name:var(--font-display)] text-[13px] font-800 text-red">{e.position}</span>
                        <span className="flex-1 text-ink/75">{e.name}</span>
                        <span className="text-ink/40">{e.club}</span>
                        <span className="w-8 text-right font-[family-name:var(--font-cond)] text-[11px] text-ink/55">{e.points ?? "-"}</span>
                      </div>
                    ))}
                  </div>
                  <Link href={`/hasil/${c.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-600 uppercase tracking-[0.14em] text-ink/45 transition hover:text-red">
                    Klasemen lengkap <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
              {championships.length === 0 && <p className="text-sm text-ink/50">Belum ada hasil kejuaraan.</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {featuredAthletes.map((a, i) => (
                <Link key={a.id} href={`/atlet/${a.slug}`} className={`group card-hover relative overflow-hidden bg-ink ${i % 3 === 0 ? "col-span-2 aspect-[16/9]" : "aspect-[4/5]"}`}>
                  <Image src={a.photo ?? "/img/athlete-1.jpg"} alt={a.name} fill sizes="(max-width: 768px) 100vw, 30vw" className="zoom object-cover grayscale-[0.3]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <span className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.18em] text-red">{a.discipline}</span>
                    <p className="mt-1 font-[family-name:var(--font-display)] text-[15px] font-700 uppercase text-white">{a.name}</p>
                    <p className="text-[10.5px] text-white/45">{a.club?.name}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============================= GALERI ============================= */}
      <section className="bg-ink py-20 lg:py-28">
        <div className="wrap">
          <SectionHeading
            index="06"
            label="Galeri multimedia"
            title="Dokumentasi kegiatan"
            action={<Link href="/galeri" className="btn btn-outline">Buka galeri <ArrowRight className="h-4 w-4" /></Link>}
          />
        </div>
        <div className="mt-12 grid grid-cols-2 gap-px bg-white/10 md:grid-cols-4">
          {gallery.map((g, i) => (
            <Link
              key={g.id}
              href="/galeri"
              className={`group relative overflow-hidden bg-ink ${i === 0 ? "col-span-2 row-span-2 aspect-square md:aspect-auto" : "aspect-square"}`}
            >
              <Image src={g.url} alt={g.title} fill sizes="(max-width: 768px) 50vw, 25vw" className="zoom object-cover opacity-85 transition group-hover:opacity-100" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent opacity-70 transition group-hover:opacity-90" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-red">{g.category}</p>
                <p className="mt-0.5 line-clamp-1 text-[11.5px] text-white/80">{g.title}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============================= MITRA ============================== */}
      <section className="border-y border-white/10 bg-[#050607] py-12">
        <div className="wrap flex flex-col gap-6 lg:flex-row lg:items-center">
          <div className="shrink-0 lg:w-[250px]">
            <p className="eyebrow text-white/35">Mitra, Sponsor &amp; UMKM</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/45">
              Terbuka bagi brand sponsor dan tenant bazar UMKM lokal Banten.
            </p>
            <Link
              href="/mitra"
              className="mt-3 inline-flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-red transition hover:text-white"
            >
              Open Sponsor &amp; UMKM <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="relative flex-1 overflow-hidden">
            <Marquee>
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex h-12 w-[190px] items-center justify-center border-r border-white/6 px-6">
                  <Image src={`/brand/partner-${i + 1}.svg`} alt={`Mitra ${i + 1}`} width={170} height={40} className="h-8 w-auto opacity-45" />
                </div>
              ))}
            </Marquee>
            <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#050607] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#050607] to-transparent" />
          </div>
        </div>
      </section>

      {/* ============================== CTA =============================== */}
      <section className="relative overflow-hidden bg-red">
        <div className="absolute inset-0 opacity-15" aria-hidden="true">
          <svg viewBox="0 0 1200 300" className="h-full w-full" preserveAspectRatio="none">
            <path d="M0 260 L1200 40" stroke="#fff" strokeWidth="2" />
            <path d="M0 300 L1200 80" stroke="#fff" strokeWidth="1" />
            <path d="M0 220 L1200 0" stroke="#fff" strokeWidth="1" />
          </svg>
        </div>
        <div className="wrap relative flex flex-col gap-8 py-14 md:flex-row md:items-center md:justify-between md:py-16">
          <div>
            <p className="eyebrow text-white/70">Layanan digital</p>
            <h2 className="display mt-3 text-[34px] text-white sm:text-[46px]">Siap turun ke lintasan?</h2>
            <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-white/75">
              Ajukan Kartu Izin Start (KIS), ikuti agenda kejuaraan berikutnya, atau kolaborasi sebagai sponsor &amp; UMKM — seluruh proses tercatat dan dapat dilacak.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/kis" className="btn btn-lg !bg-white !text-ink hover:!bg-ink hover:!text-white">
              Buat Kartu KIS <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/agenda#daftar" className="btn btn-lg !border !border-white/70 !bg-transparent text-white hover:!bg-white hover:!text-ink">
              Daftar event
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
