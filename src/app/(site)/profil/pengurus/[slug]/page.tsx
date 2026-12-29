import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { prisma } from "@/lib/db";
import { Chip } from "@/components/ui/badge";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.staff.findUnique({ where: { slug } });
  if (!p) return { title: "Pengurus tidak ditemukan" };
  return { title: `${p.name} — ${p.position}` };
}

export default async function StaffPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const person = await prisma.staff.findUnique({ where: { slug } });
  if (!person || !person.published) notFound();

  const others = await prisma.staff.findMany({ where: { published: true, id: { not: person.id } }, orderBy: { order: "asc" }, take: 4 });

  return (
    <section className="bg-ink pb-16 pt-[124px]">
      <div className="wrap">
        <Link href="/profil#struktur" className="inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/40 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> Struktur kepengurusan
        </Link>

        <div className="mt-10 grid gap-10 lg:grid-cols-[360px_1fr] lg:gap-16">
          <div className="relative aspect-[4/5] overflow-hidden border border-white/10 bg-ink-3">
            {person.photo ? (
              <Image
                src={person.photo}
                alt={person.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 360px"
                className="object-cover object-top"
              />
            ) : (
              <div className="grid h-full w-full place-items-center">
                <span className="font-[family-name:var(--font-display)] text-[120px] font-900 leading-none text-white/[0.07]">
                  {person.name.split(" ").slice(-2).map((w) => w[0]).join("")}
                </span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5">
              <Chip>{person.period}</Chip>
            </div>
          </div>

          <div>
            <p className="eyebrow text-red">{person.position}</p>
            <h1 className="display mt-4 text-[clamp(30px,4.6vw,54px)] leading-[0.96] text-white">{person.name}</h1>
            <p className="mt-2 text-[13px] text-white/40">{person.bidang}</p>
            <p className="mt-7 max-w-2xl text-[14.5px] leading-relaxed text-white/60">{person.bio}</p>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-6">
              <a href="mailto:sekretariat.imibanten@gmail.com" className="btn btn-outline"><Mail className="h-3.5 w-3.5" /> Email sekretariat</a>
              <a href="tel:+620000000000" className="btn btn-outline"><Phone className="h-3.5 w-3.5" /> Telepon</a>
            </div>

            <div className="mt-10">
              <p className="eyebrow text-white/35">Pengurus lainnya</p>
              <div className="mt-4 divide-y divide-white/8 border-y border-white/8">
                {others.map((o) => (
                  <Link key={o.id} href={`/profil/pengurus/${o.slug}`} className="group flex items-center justify-between gap-4 py-3.5">
                    <div>
                      <p className="text-[13.5px] text-white/80 group-hover:text-white">{o.name}</p>
                      <p className="text-[11px] text-white/35">{o.position}</p>
                    </div>
                    <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/20 group-hover:text-red">Profil</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
