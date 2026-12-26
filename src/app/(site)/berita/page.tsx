import Link from "next/link";
import { Search } from "lucide-react";
import { SmartAutocomplete } from "@/components/ui/smart-autocomplete";
import { ciContains, prisma } from "@/lib/db";
import { NEWS_CATEGORIES } from "@/lib/site";
import { PageHero } from "@/components/ui/page-hero";
import { NewsCard } from "@/components/site/cards";
import { FilterChips, Pagination } from "@/components/site/filters";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = {
  title: "Berita & Informasi",
  description: "Kabar terbaru seputar kejuaraan, prestasi, regulasi, dan kegiatan IMI Provinsi Banten.",
};

const PAGE_SIZE = 9;

export default async function BeritaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kategori?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const kategori = sp.kategori ?? "";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  const where = {
    published: true,
    ...(kategori ? { category: kategori } : {}),
    ...(q
      ? {
          OR: [
            { title: ciContains(q) },
            { excerpt: ciContains(q) },
            { content: ciContains(q) },
          ],
        }
      : {}),
  };

  const [total, articles, latest] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({
      where,
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.article.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" }, take: 4, select: { id: true, title: true, slug: true, publishedAt: true } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHero
        eyebrow="Berita & informasi"
        title={<>Kabar dari lintasan<br /><span className="outline-text">dan ruang kerja</span></>}
        description="Publikasi resmi IMI Provinsi Banten: kejuaraan, prestasi atlet, regulasi, dan kegiatan organisasi."
        image="/img/hero-news.jpg"
        crumbs={[{ label: "Berita" }]}
      />

      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap">
          <div className="flex flex-col gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-center lg:justify-between">
            <FilterChips options={NEWS_CATEGORIES} current={kategori || undefined} basePath="/berita" extra={{ q: q || undefined }} />
            <form action="/berita" className="flex w-full max-w-sm items-center gap-2 border border-white/12 px-3">
              <Search className="h-4 w-4 shrink-0 text-white/35" />
              <SmartAutocomplete
                scope="berita"
                name="q"
                defaultValue={q}
                navigateOnSelect
                placeholder="Cari berita…"
                className="flex-1"
                inputClassName="w-full bg-transparent py-2.5 text-[13px] text-white outline-none placeholder:text-white/30"
              />
              {kategori && <input type="hidden" name="kategori" value={kategori} />}
              <button type="submit" className="shrink-0 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/50 hover:text-white">Cari</button>
            </form>
          </div>

          <p className="mt-6 text-[12px] text-white/35">
            {q ? <>Hasil pencarian untuk &ldquo;<span className="text-white/70">{q}</span>&rdquo; — </> : null}
            {total} artikel ditemukan
          </p>

          {articles.length > 0 ? (
            <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {articles.map((a, i) => (
                <NewsCard key={a.id} article={a} index={i} />
              ))}
            </div>
          ) : (
            <div className="mt-8">
              <EmptyState
                title="Tidak ada berita yang cocok"
                description="Coba kata kunci lain atau pilih kategori berbeda. Publikasi terbaru selalu tersedia di halaman utama."
                action={<Link href="/berita" className="btn btn-outline">Reset pencarian</Link>}
              />
            </div>
          )}

          <Pagination page={page} totalPages={totalPages} basePath="/berita" params={{ q: q || undefined, kategori: kategori || undefined }} />
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#050607] py-14">
        <div className="wrap">
          <p className="eyebrow text-white/35">Publikasi terbaru</p>
          <div className="mt-6 grid gap-px bg-white/8 sm:grid-cols-2 lg:grid-cols-4">
            {latest.map((a) => (
              <Link key={a.id} href={`/berita/${a.slug}`} className="group bg-[#050607] p-5 transition hover:bg-white/[0.03]">
                <p className="text-[10.5px] text-white/30">{new Date(a.publishedAt ?? Date.now()).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</p>
                <p className="mt-2 line-clamp-2 text-[13.5px] leading-snug text-white/70 transition group-hover:text-white">{a.title}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
