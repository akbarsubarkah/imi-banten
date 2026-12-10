import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { DISCIPLINES } from "@/lib/site";
import { PageHero } from "@/components/ui/page-hero";
import { AthleteCard } from "@/components/site/cards";
import { FilterChips } from "@/components/site/filters";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = {
  title: "Direktori Atlet & Pembalap",
  description: "Database atlet dan pembalap binaan klub anggota IMI Provinsi Banten beserta riwayat prestasi.",
};

export default async function AtletPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; disiplin?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const disiplin = sp.disiplin ?? "";

  const athletes = await prisma.athlete.findMany({
    where: {
      published: true,
      ...(disiplin ? { discipline: disiplin } : {}),
      ...(q ? { OR: [{ name: { contains: q } }, { city: { contains: q } }] } : {}),
    },
    orderBy: [{ featured: "desc" }, { name: "asc" }],
    include: { club: true },
  });

  const stats = DISCIPLINES.map((d) => ({ ...d, total: 0 }));

  return (
    <>
      <PageHero
        eyebrow="Atlet & pembalap"
        title={<>Direktori atlet<br /><span className="outline-text">binaan daerah</span></>}
        description="Profil pembalap dan atlet yang terdata melalui klub anggota, lengkap dengan disiplin, nomor pembalap, dan riwayat prestasi."
        crumbs={[{ label: "Atlet" }]}
      />

      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap">
          <div className="flex flex-col gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-center lg:justify-between">
            <FilterChips options={DISCIPLINES.map((d) => d.name)} current={disiplin || undefined} basePath="/atlet" param="disiplin" extra={{ q: q || undefined }} />
            <form action="/atlet" className="flex w-full max-w-xs items-center gap-2 border border-white/12 px-3">
              <Search className="h-4 w-4 shrink-0 text-white/35" />
              <input name="q" defaultValue={q} placeholder="Cari nama atlet…" className="w-full bg-transparent py-2.5 text-[13px] text-white outline-none placeholder:text-white/30" />
              {disiplin && <input type="hidden" name="disiplin" value={disiplin} />}
              <button type="submit" className="shrink-0 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/50 hover:text-white">Cari</button>
            </form>
          </div>

          <p className="mt-6 text-[12px] text-white/35">{athletes.length} atlet ditemukan</p>

          {athletes.length > 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {athletes.map((a) => (
                <AthleteCard key={a.id} athlete={a} clubName={a.club?.name} />
              ))}
            </div>
          ) : (
            <div className="mt-8">
              <EmptyState
                title="Atlet tidak ditemukan"
                description="Belum ada atlet yang cocok dengan filter tersebut. Coba pilih disiplin lain atau reset pencarian."
                action={<Link href="/atlet" className="btn btn-outline">Reset filter</Link>}
              />
            </div>
          )}

          <p className="mt-10 border-t border-white/8 pt-5 text-[11px] leading-relaxed text-white/30">
            Catatan: data atlet pada direktori ini merupakan data contoh untuk demonstrasi sistem. Data pribadi sensitif tidak dipublikasikan.
          </p>
        </div>
      </section>
    </>
  );
}
