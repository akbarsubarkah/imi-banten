import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Eye } from "lucide-react";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { RichText } from "@/components/ui/rich-text";
import { NewsCard } from "@/components/site/cards";
import { formatDate, readingTime } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await prisma.article.findUnique({ where: { slug } });
  if (!article) return { title: "Artikel tidak ditemukan" };
  return {
    title: article.title,
    description: article.excerpt,
    openGraph: {
      type: "article",
      title: article.title,
      description: article.excerpt,
      publishedTime: (article.publishedAt ?? article.createdAt).toISOString(),
      images: [{ url: article.cover ?? "/img/og-default.jpg" }],
    },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await prisma.article.findUnique({ where: { slug } });
  if (!article || !article.published) notFound();

  const related = await prisma.article.findMany({
    where: { published: true, id: { not: article.id }, category: article.category },
    orderBy: { publishedAt: "desc" },
    take: 3,
  });
  const fallback = related.length ? related : await prisma.article.findMany({
    where: { published: true, id: { not: article.id } },
    orderBy: { publishedAt: "desc" },
    take: 3,
  });

  await prisma.article.update({ where: { id: article.id }, data: { views: { increment: 1 } } }).catch(() => {});

  const published = article.publishedAt ?? article.createdAt;
  const shareUrl = encodeURIComponent(`${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/berita/${article.slug}`);
  const shareText = encodeURIComponent(article.title);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt,
    image: [article.cover ?? "/img/og-default.jpg"],
    datePublished: published.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    author: { "@type": "Organization", name: article.author },
    publisher: { "@type": "Organization", name: "IMI Provinsi Banten" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <article className="bg-ink pt-[124px]">
        <div className="wrap">
          <Link href="/berita" className="inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/40 transition hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Semua berita
          </Link>

          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_320px] lg:gap-16">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="bg-red px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.16em] text-white">{article.category}</span>
                <time className="text-[11.5px] text-white/40" dateTime={published.toISOString()}>{formatDate(published, { withDay: true })}</time>
                <span className="h-1 w-1 rounded-full bg-white/20" />
                <span className="inline-flex items-center gap-1.5 text-[11.5px] text-white/40"><Eye className="h-3.5 w-3.5" />{article.views + 1}</span>
                <span className="text-[11.5px] text-white/40">{readingTime(article.content)} menit baca</span>
              </div>

              <h1 className="display mt-5 text-[clamp(30px,4.4vw,54px)] leading-[0.98] text-white">{article.title}</h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-steel">{article.excerpt}</p>

              <div className="mt-8 flex items-center justify-between gap-4 border-y border-white/10 py-4">
                <p className="text-[12px] text-white/45">Oleh <span className="text-white/75">{article.author}</span></p>
                <div className="flex items-center gap-2">
                  <span className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/30">Bagikan</span>
                  {[
                    ["WA", `https://wa.me/?text=${shareText}%20${shareUrl}`],
                    ["FB", `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`],
                    ["X", `https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`],
                  ].map(([label, href]) => (
                    <a key={label} href={href} target="_blank" rel="noreferrer" className="grid h-8 w-9 place-items-center border border-white/12 text-[10px] font-600 text-white/55 transition hover:border-red hover:bg-red hover:text-white">
                      {label}
                    </a>
                  ))}
                </div>
              </div>

              <div className="relative mt-8 aspect-[16/9] overflow-hidden border border-white/10">
                <Image src={article.cover ?? "/img/news-1.jpg"} alt={article.title} fill priority sizes="(max-width: 1024px) 100vw, 70vw" className="object-cover" />
              </div>

              <div className="mt-10 max-w-3xl">
                <RichText content={article.content} />
              </div>

              <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border border-white/10 bg-white/[0.02] p-6">
                <div>
                  <p className="eyebrow text-white/35">Layanan terkait</p>
                  <p className="mt-2 text-[14px] text-white/75">Butuh lisensi atau ingin mengikuti agenda kejuaraan?</p>
                </div>
                <Link href="/layanan" className="btn">Buka layanan <ArrowUpRight className="h-3.5 w-3.5" /></Link>
              </div>
            </div>

            <aside className="lg:border-l lg:border-white/10 lg:pl-8">
              <p className="eyebrow text-white/35">Artikel terkait</p>
              <div className="mt-5 space-y-5">
                {fallback.map((a) => (
                  <Link key={a.id} href={`/berita/${a.slug}`} className="group block border-b border-white/8 pb-5">
                    <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-red">{a.category}</p>
                    <p className="mt-1.5 font-[family-name:var(--font-display)] text-[14px] font-600 leading-snug text-white/80 transition group-hover:text-white">{a.title}</p>
                    <p className="mt-1.5 text-[10.5px] text-white/30">{formatDate(a.publishedAt ?? a.createdAt, { short: true })}</p>
                  </Link>
                ))}
              </div>

              <div className="mt-8 border border-white/10 p-5">
                <p className="eyebrow text-white/35">Sekretariat</p>
                <p className="mt-3 text-[12.5px] leading-relaxed text-white/55">
                  Informasi resmi hanya disampaikan melalui kanal IMI Banten. Verifikasi setiap undangan yang mengatasnamakan organisasi.
                </p>
                <Link href="/kontak" className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-600 uppercase tracking-[0.14em] text-red">
                  Hubungi pengurus <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </aside>
          </div>
        </div>

        <section className="mt-16 border-t border-white/10 bg-[#050607] py-14">
          <div className="wrap">
            <p className="eyebrow text-white/35">Baca juga</p>
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {fallback.map((a, i) => (
                <NewsCard key={a.id} article={a} index={i} />
              ))}
            </div>
          </div>
        </section>
      </article>
    </>
  );
}
