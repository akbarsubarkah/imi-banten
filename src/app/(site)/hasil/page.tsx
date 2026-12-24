import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/db";
import { getHasilBidang } from "@/lib/site";
import { PageHero } from "@/components/ui/page-hero";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/utils";
import { Trophy, ArrowUpRight, Bike, Car } from "lucide-react";

export const metadata = {
  title: "Hasil Kejuaraan",
  description: "Hasil resmi dan klasemen kejuaraan otomotif daerah Provinsi Banten.",
};

export default async function HasilPage({
  searchParams,
}: {
  searchParams: Promise<{ komisi?: string }>;
}) {
  const sp = await searchParams;
  const komisi = sp.komisi === "motor" || sp.komisi === "mobil" ? sp.komisi : "";

  const allChampionships = await prisma.championship.findMany({
    where: { published: true },
    orderBy: { date: "desc" },
    include: { entries: { orderBy: { position: "asc" } } },
  });

  const motorList = allChampionships.filter((c) => getHasilBidang(c.category) === "motor");
  const mobilList = allChampionships.filter((c) => getHasilBidang(c.category) === "mobil");
  const championships = komisi === "motor" ? motorList : komisi === "mobil" ? mobilList : allChampionships;

  return (
    <>
      <PageHero
        eyebrow="Hasil & klasemen"
        title={<>Catatan<br /><span className="outline-text">kompetisi</span></>}
        description="Hasil resmi kejuaraan daerah yang telah dipublikasikan, lengkap dengan klasemen peserta dan statistik kompetisi."
        image="/img/hero-event.jpg"
        crumbs={[{ label: "Hasil" }]}
      >
        <Link href="/agenda" className="btn btn-outline">Lihat agenda</Link>
      </PageHero>

      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap">
          {/* Komisi: Bidang Motor & Bidang Mobil */}
          <div className="mb-10 border border-white/10 bg-white/[0.02] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="eyebrow text-red">Komisi Olahraga</p>
                <h2 className="mt-1.5 font-[family-name:var(--font-display)] text-[20px] font-700 uppercase text-white">
                  Komisi · Bidang Motor &amp; Bidang Mobil
                </h2>
              </div>
              <Link
                href="/hasil"
                className={`border px-3.5 py-2 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.16em] transition ${
                  !komisi ? "border-red bg-red text-ink" : "border-white/15 text-white/60 hover:border-white/35 hover:text-white"
                }`}
              >
                Semua ({allChampionships.length})
              </Link>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Link
                href="/hasil?komisi=motor"
                className={`group flex items-center justify-between border p-4 transition ${
                  komisi === "motor"
                    ? "border-red bg-red/10"
                    : "border-white/10 bg-black/20 hover:border-white/25"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className={`grid h-10 w-10 place-items-center border ${komisi === "motor" ? "border-red bg-red text-ink" : "border-white/15 text-red"}`}>
                    <Bike className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-red">
                      Komisi
                    </p>
                    <p className="font-[family-name:var(--font-display)] text-[16px] font-700 uppercase text-white">
                      Bidang Motor
                    </p>
                    <p className="text-[11px] text-white/45">Road Race, Drag Bike, Motocross, Grasstrack</p>
                  </div>
                </div>
                <span className="font-[family-name:var(--font-display)] text-[20px] font-800 text-white/80">
                  {motorList.length}
                </span>
              </Link>

              <Link
                href="/hasil?komisi=mobil"
                className={`group flex items-center justify-between border p-4 transition ${
                  komisi === "mobil"
                    ? "border-red bg-red/10"
                    : "border-white/10 bg-black/20 hover:border-white/25"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className={`grid h-10 w-10 place-items-center border ${komisi === "mobil" ? "border-red bg-red text-ink" : "border-white/15 text-red"}`}>
                    <Car className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-red">
                      Komisi
                    </p>
                    <p className="font-[family-name:var(--font-display)] text-[16px] font-700 uppercase text-white">
                      Bidang Mobil
                    </p>
                    <p className="text-[11px] text-white/45">Balap Mobil, Drag Race, Karting, Off-road, Slalom</p>
                  </div>
                </div>
                <span className="font-[family-name:var(--font-display)] text-[20px] font-800 text-white/80">
                  {mobilList.length}
                </span>
              </Link>
            </div>
          </div>

          {championships.length > 0 ? (
            <div className="space-y-6">
              {championships.map((c) => (
                <Link
                  key={c.id}
                  href={`/hasil/${c.slug}`}
                  className="group grid gap-6 border border-white/10 bg-white/[0.02] p-5 transition hover:border-white/25 lg:grid-cols-[220px_1fr_auto] lg:items-center"
                >
                  <div className="relative aspect-[16/10] overflow-hidden lg:aspect-[4/3]">
                    <Image src={c.cover ?? "/img/result-1.jpg"} alt={c.title} fill sizes="220px" className="zoom object-cover" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-red">{c.category}</span>
                      <span className="h-1 w-1 rounded-full bg-white/20" />
                      <span className="text-[11px] text-white/35">{formatDate(c.date)}</span>
                      <span className="text-[11px] text-white/25">·</span>
                      <span className="text-[11px] text-white/35">{c.location}</span>
                    </div>
                    <h2 className="mt-2 font-[family-name:var(--font-display)] text-[22px] font-700 leading-tight text-white">{c.title}</h2>
                    <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-white/45">{c.description}</p>
                    <div className="mt-4 flex flex-wrap gap-4">
                      {c.entries.slice(0, 3).map((e) => (
                        <span key={e.id} className="inline-flex items-center gap-2 text-[11.5px] text-white/55">
                          <span className="grid h-5 w-5 place-items-center bg-white/8 font-[family-name:var(--font-cond)] text-[10px] text-white">{e.position}</span>
                          {e.name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 lg:flex-col lg:items-end">
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-white/35"><Trophy className="h-3.5 w-3.5" />{c.entries.length} peserta</span>
                    <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-red">
                      Klasemen <ArrowUpRight className="h-3 w-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="Belum ada hasil kejuaraan" description="Hasil kompetisi akan dipublikasikan setelah verifikasi panitia dan pengurus provinsi." />
          )}
        </div>
      </section>
    </>
  );
}
