import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Users,
  Trophy,
  ExternalLink,
  Check,
  Download,
  MessageCircle,
  Flag,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { buildWaLink, formatWaDisplay } from "@/lib/partners";
import { RichText } from "@/components/ui/rich-text";
import { StatusPill } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = await prisma.event.findUnique({ where: { slug } });
  if (!event) return { title: "Agenda tidak ditemukan" };
  return {
    title: event.title,
    description: event.description.slice(0, 160),
    openGraph: { title: event.title, description: event.description.slice(0, 160), images: [{ url: event.cover ?? "/img/og-default.jpg" }] },
  };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await prisma.event.findUnique({ where: { slug } });
  if (!event || !event.published) notFound();

  const classList = (event.classes ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const reqList = (event.requirements ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const info = [
    { icon: CalendarDays, label: "Tanggal Mulai", value: formatDate(event.startAt, { withDay: true }) },
    ...(event.endAt ? [{ icon: CalendarDays, label: "Tanggal Selesai", value: formatDate(event.endAt, { withDay: true }) }] : []),
    ...(event.deadline ? [{ icon: CalendarDays, label: "Batas Pendaftaran", value: formatDate(event.deadline, { withDay: true }) }] : []),
    { icon: MapPin, label: "Lokasi", value: event.address || event.location || "-" },
    { icon: Trophy, label: "Kategori", value: event.category },
    { icon: Users, label: "Kuota peserta", value: event.quota ? `${event.quota} peserta` : "Tidak dibatasi" },
    { icon: ExternalLink, label: "Penyelenggara", value: event.organizer },
    ...(event.contactPerson
      ? [{ icon: MessageCircle, label: "PIC Panitia", value: event.contactPhone ? `${event.contactPerson} (${formatWaDisplay(event.contactPhone)})` : event.contactPerson }]
      : []),
  ];

  const waPanitiaUrl = event.contactPhone
    ? buildWaLink(event.contactPhone, `Halo ${event.contactPerson || "Panitia"}, saya ingin bertanya mengenai agenda ${event.title}.`)
    : null;

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/10 bg-ink pt-[124px]">
        <div className="absolute inset-0">
          <Image src={event.cover ?? "/img/event-1.jpg"} alt="" fill priority sizes="100vw" className="object-cover opacity-35" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#08090a_5%,rgba(8,9,10,0.9)_48%,rgba(8,9,10,0.6)_100%)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent" />
        </div>
        <div className="wrap relative pb-14 pt-6">
          <Link href="/agenda" className="inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/40 transition hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Semua agenda
          </Link>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <span className="bg-red px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.16em] text-ink">{event.category}</span>
            <StatusPill status={event.status} />
          </div>
          <h1 className="display mt-5 max-w-4xl text-[clamp(30px,4.6vw,58px)] leading-[0.96] text-white">{event.title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-white/55">
            <span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4 text-red" />{formatDate(event.startAt, { withDay: true })}</span>
            <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-red" />{event.address || event.location || "-"}</span>
          </div>
        </div>
      </section>

      <section className="bg-ink py-14 lg:py-16">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
          <div>
            <div className="grid gap-px border border-white/10 bg-white/8 sm:grid-cols-2">
              {info.map(({ icon: Icon, label, value }) => (
                <div key={label} className="bg-ink p-5">
                  <p className="flex items-center gap-2 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/35">
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </p>
                  <p className="mt-2 text-[13.5px] text-white/80">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-8">
              <h2 className="display-sm text-[20px] text-white">Tentang agenda</h2>
              <div className="mt-4 text-white/70">
                <RichText content={event.description} className="prose-imi" />
              </div>
            </div>

            {classList.length > 0 && (
              <div className="mt-8 border-t border-white/10 pt-7">
                <h2 className="display-sm flex items-center gap-2 text-[18px] text-white">
                  <Flag className="h-4 w-4 text-red" /> Kelas yang dipertandingkan ({classList.length})
                </h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {classList.map((cls) => (
                    <span
                      key={cls}
                      className="border border-white/15 bg-white/[0.03] px-3 py-1.5 text-[12px] text-white/80"
                    >
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {reqList.length > 0 && (
              <div className="mt-8 border-t border-white/10 pt-7">
                <h2 className="display-sm text-[18px] text-white">Persyaratan &amp; ketentuan peserta</h2>
                <ul className="mt-4 space-y-2.5">
                  {reqList.map((req) => (
                    <li key={req} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-white/65">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-red" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-6">
              {event.regulationUrl && (
                <a href={event.regulationUrl} download className="btn btn-outline">
                  <Download className="h-3.5 w-3.5" /> Unduh Juknis / Regulasi
                </a>
              )}
              {waPanitiaUrl && (
                <a href={waPanitiaUrl} target="_blank" rel="noreferrer" className="btn !bg-emerald-600 hover:!bg-emerald-500">
                  <MessageCircle className="h-3.5 w-3.5" /> Chat WA Panitia
                </a>
              )}
              <Link href="/kontak" className="btn btn-outline">Tanya sekretariat</Link>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="border border-white/10 bg-[#050608] p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="eyebrow text-red">Poster Kegiatan</p>
                {event.cover && (
                  <a
                    href={event.cover}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/55 hover:text-white"
                  >
                    Perbesar <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <a href={event.cover ?? "/img/hero-event.jpg"} target="_blank" rel="noreferrer" className="block">
                <img
                  src={event.cover ?? "/img/hero-event.jpg"}
                  alt={`Poster ${event.title}`}
                  className="max-h-[540px] w-full object-contain"
                />
              </a>
            </div>

            <div className="border border-white/10 bg-white/[0.02] p-6">
              <p className="eyebrow text-red">Informasi agenda</p>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-[22px] font-700 leading-tight text-white">Kontak panitia</h2>
              {event.contactPerson && (
                <p className="mt-3 text-[13.5px] font-600 text-white/85">{event.contactPerson}</p>
              )}
              {event.contactPhone && (
                <p className="mt-0.5 font-[family-name:var(--font-display)] text-[15px] font-700 text-emerald-300">
                  {formatWaDisplay(event.contactPhone)}
                </p>
              )}
              <p className="mt-3 text-[12.5px] leading-relaxed text-white/50">
                Halaman ini menyajikan informasi resmi agenda kegiatan. Pertanyaan teknis mengenai kelas, regulasi, atau pelaksanaan dapat disampaikan langsung kepada panitia atau sekretariat.
              </p>
              <div className="mt-6 flex flex-col gap-2.5">
                {waPanitiaUrl && (
                  <a href={waPanitiaUrl} target="_blank" rel="noreferrer" className="btn w-full !bg-emerald-600 hover:!bg-emerald-500">
                    <MessageCircle className="h-3.5 w-3.5" /> Hubungi WA Panitia
                  </a>
                )}
                <Link href="/kontak" className="btn btn-outline w-full">Tanya sekretariat</Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
