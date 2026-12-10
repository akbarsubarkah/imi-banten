import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Trophy, MapPin, Hash, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { Chip } from "@/components/ui/badge";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const athlete = await prisma.athlete.findUnique({ where: { slug } });
  if (!athlete) return { title: "Atlet tidak ditemukan" };
  return { title: athlete.name, description: athlete.bio?.slice(0, 160) ?? `Profil atlet ${athlete.name}` };
}

export default async function AthletePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const athlete = await prisma.athlete.findUnique({
    where: { slug },
    include: { club: true, achievements: { orderBy: [{ year: "desc" }, { id: "desc" }] } },
  });
  if (!athlete || !athlete.published) notFound();

  const medal: Record<string, string> = { "Juara 1": "Juara 1", "Juara 2": "Juara 2", "Juara 3": "Juara 3" };

  return (
    <>
      <section className="relative overflow-hidden bg-ink pt-[112px]">
        <div className="grid-lines absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="wrap relative pb-12">
          <Link href="/atlet" className="inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/40 transition hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Semua atlet
          </Link>

          <div className="mt-8 grid gap-8 lg:grid-cols-[380px_1fr] lg:gap-14">
            <div className="relative aspect-[4/5] overflow-hidden border border-white/10 bg-ink-3">
              <Image src={athlete.photo ?? "/img/athlete-1.jpg"} alt={athlete.name} fill priority sizes="(max-width: 1024px) 100vw, 380px" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              {athlete.number != null && (
                <span className="absolute bottom-3 right-4 font-[family-name:var(--font-display)] text-[100px] font-900 leading-none text-white/12">
                  {String(athlete.number).padStart(2, "0")}
                </span>
              )}
            </div>

            <div className="flex flex-col justify-end">
              <div className="flex flex-wrap items-center gap-2">
                <Chip className="!border-red/40 !text-red-2">{athlete.discipline}</Chip>
                {athlete.city && <Chip>{athlete.city}</Chip>}
                {athlete.featured && <Chip className="!border-amber-400/40 !text-amber-300">Atlet unggulan</Chip>}
              </div>
              <h1 className="display mt-4 text-[clamp(34px,5.4vw,68px)] leading-[0.94] text-white">{athlete.name}</h1>

              <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
                {athlete.number != null && (
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-red" />
                    <div>
                      <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/35">Nomor pembalap</p>
                      <p className="font-[family-name:var(--font-display)] text-lg font-700 text-white">{athlete.number}</p>
                    </div>
                  </div>
                )}
                {athlete.club && (
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-red" />
                    <div>
                      <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/35">Tim / Komunitas</p>
                      <p className="text-[13.5px] text-white/80">{athlete.club.name}</p>
                    </div>
                  </div>
                )}
                {athlete.city && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-red" />
                    <div>
                      <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/35">Domisili</p>
                      <p className="text-[13.5px] text-white/80">{athlete.city}</p>
                    </div>
                  </div>
                )}
              </div>

              {athlete.bio && <p className="mt-6 max-w-2xl text-[14px] leading-relaxed text-white/60">{athlete.bio}</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-ink py-14 lg:py-16">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_360px] lg:gap-16">
          <div>
            <h2 className="display-sm text-[20px] text-white">Riwayat prestasi</h2>
            {athlete.achievements.length > 0 ? (
              <div className="mt-6 space-y-3">
                {athlete.achievements.map((a) => (
                  <div key={a.id} className="flex items-start gap-4 border border-white/10 bg-white/[0.02] p-5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center border border-amber-400/25 text-amber-300">
                      <Trophy className="h-4 w-4" />
                    </span>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-red">{a.year}</span>
                        <span className="h-1 w-1 rounded-full bg-white/20" />
                        <span className="text-[10.5px] uppercase tracking-[0.1em] text-white/35">{a.level}</span>
                      </div>
                      <p className="mt-1.5 text-[14px] text-white/85">{a.eventName ?? a.title}</p>
                      <p className="mt-1 text-[12px] text-white/45">{medal[a.position] ?? a.position}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-5 text-[13px] text-white/40">Belum ada prestasi yang tercatat.</p>
            )}
          </div>

          <aside className="space-y-4">
            <div className="border border-white/10 p-6">
              <p className="eyebrow text-white/35">Pembinaan</p>
              <p className="mt-3 text-[12.5px] leading-relaxed text-white/50">
                Perubahan data atlet dan riwayat prestasi dilakukan melalui verifikasi operator sekretariat IMI Banten.
              </p>
              <Link href="/kontak" className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-600 uppercase tracking-[0.14em] text-red">
                Hubungi sekretariat
              </Link>
            </div>
            <div className="border border-white/10 p-6">
              <p className="eyebrow text-white/35">Kartu Izin Start (KIS)</p>
              <p className="mt-3 text-[12.5px] leading-relaxed text-white/50">
                Pastikan KIS masih berlaku sebelum mengikuti kejuaraan daerah maupun nasional.
              </p>
              <Link href="/kis" className="btn btn-outline mt-5 w-full">Buat Kartu KIS</Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
