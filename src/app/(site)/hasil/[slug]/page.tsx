import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Trophy, MapPin, CalendarDays, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await prisma.championship.findUnique({ where: { slug } });
  if (!c) return { title: "Hasil tidak ditemukan" };
  return { title: c.title, description: c.description.slice(0, 160) };
}

export default async function ResultPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await prisma.championship.findUnique({
    where: { slug },
    include: { entries: { orderBy: { position: "asc" } } },
  });
  if (!c || !c.published) notFound();

  const podium = c.entries.slice(0, 3);
  const totalPoints = c.entries.reduce((acc, e) => acc + (e.points ?? 0), 0);
  const clubs = new Set(c.entries.map((e) => e.club).filter(Boolean));

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/10 bg-ink pt-[124px]">
        <div className="absolute inset-0">
          <Image src={c.cover ?? "/img/result-1.jpg"} alt="" fill priority sizes="100vw" className="object-cover opacity-30" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#08090a_5%,rgba(8,9,10,0.92)_50%,rgba(8,9,10,0.65)_100%)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
        </div>
        <div className="wrap relative pb-12 pt-6">
          <Link href="/hasil" className="inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/40 transition hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Semua hasil
          </Link>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <span className="bg-red px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.16em] text-white">{c.category}</span>
          </div>
          <h1 className="display mt-5 max-w-4xl text-[clamp(30px,4.6vw,56px)] leading-[0.96] text-white">{c.title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-white/55">
            <span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4 text-red" />{formatDate(c.date, { withDay: true })}</span>
            <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-red" />{c.location}</span>
            <span className="inline-flex items-center gap-2"><Users className="h-4 w-4 text-red" />{c.entries.length} peserta</span>
          </div>
        </div>
      </section>

      <section className="bg-ink py-14 lg:py-16">
        <div className="wrap">
          <p className="max-w-3xl text-[14.5px] leading-relaxed text-white/60">{c.description}</p>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {podium.map((e) => (
              <div key={e.id} className={`relative border p-6 ${e.position === 1 ? "border-amber-400/35 bg-amber-400/[0.06]" : "border-white/10 bg-white/[0.02]"}`}>
                <div className="flex items-center justify-between">
                  <span className="font-[family-name:var(--font-display)] text-[42px] font-900 leading-none text-white/12">P{e.position}</span>
                  <Trophy className={`h-5 w-5 ${e.position === 1 ? "text-amber-300" : "text-white/25"}`} />
                </div>
                <p className="mt-4 font-[family-name:var(--font-display)] text-[18px] font-700 text-white">{e.name}</p>
                <p className="mt-1 text-[12px] text-white/45">{e.club ?? "—"}</p>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/35">Poin</span>
                  <span className="font-[family-name:var(--font-display)] text-lg font-700 text-white">{e.points ?? "-"}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 overflow-hidden border border-white/10">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03]">
                  {["Pos", "Peserta", "Klub", "Poin", "Catatan"].map((h) => (
                    <th key={h} className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/40">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {c.entries.map((e) => (
                  <tr key={e.id} className="border-b border-white/6 last:border-0 hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5">
                      <span className={`grid h-7 w-7 place-items-center font-[family-name:var(--font-display)] text-[12px] font-700 ${e.position <= 3 ? "bg-red text-white" : "bg-white/8 text-white/70"}`}>{e.position}</span>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-white/85">{e.name}</td>
                    <td className="px-4 py-3.5 text-[12.5px] text-white/45">{e.club ?? "—"}</td>
                    <td className="px-4 py-3.5 font-[family-name:var(--font-cond)] text-[13px] text-white/70">{e.points ?? "-"}</td>
                    <td className="px-4 py-3.5 text-[11.5px] text-white/35">{e.notes ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 grid gap-px border border-white/10 bg-white/8 sm:grid-cols-3">
            {[
              ["Total peserta", c.entries.length],
              ["Klub terlibat", clubs.size],
              ["Total poin", totalPoints],
            ].map(([label, value]) => (
              <div key={label as string} className="bg-ink p-5">
                <p className="font-[family-name:var(--font-display)] text-[30px] font-800 leading-none text-white">{value as number}</p>
                <p className="mt-2 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/35">{label as string}</p>
              </div>
            ))}
          </div>

          <p className="mt-8 border-t border-white/8 pt-5 text-[11px] leading-relaxed text-white/30">
            Catatan: hasil pada halaman ini merupakan data contoh untuk demonstrasi. Hasil resmi diverifikasi oleh panitia dan pengurus wilayah sebelum dipublikasikan.
          </p>
        </div>
      </section>
    </>
  );
}
