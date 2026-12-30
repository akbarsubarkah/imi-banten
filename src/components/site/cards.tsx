import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, MapPin, CalendarDays } from "lucide-react";
import { cn, formatDate, statusLabel } from "@/lib/utils";
import type { Article, Club, Athlete, Event } from "@prisma/client";

export function NewsCard({ article, large = false, index }: { article: Article; large?: boolean; index?: number }) {
  return (
    <Link href={`/berita/${article.slug}`} className="group card-hover flex flex-col">
      <div className={cn("tile-frame relative", large ? "aspect-[16/10]" : "aspect-[4/3]")}>
        <Image
          src={article.cover ?? "/img/news-1.jpg"}
          alt={article.title}
          fill
          sizes={large ? "(max-width: 768px) 100vw, 60vw" : "(max-width: 768px) 100vw, 33vw"}
          className="zoom object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
        <div className="absolute left-0 top-0 flex items-center gap-0">
          <span className="bg-red px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.16em] text-ink">
            {article.category}
          </span>
          {index !== undefined && (
            <span className="border-r border-white/20 bg-black/45 px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10px] tracking-[0.16em] text-white/70 backdrop-blur">
              {String(index + 1).padStart(2, "0")}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <div className="flex items-center gap-2.5 text-[11px] text-white/40">
          <time dateTime={new Date(article.publishedAt ?? article.createdAt).toISOString()}>
            {formatDate(article.publishedAt ?? article.createdAt)}
          </time>
          <span className="h-1 w-1 rounded-full bg-white/25" />
          <span>{article.author}</span>
        </div>
        <h3 className={cn("mt-2.5 font-[family-name:var(--font-display)] font-700 leading-snug tracking-[-0.02em] text-white transition group-hover:text-white/80", large ? "text-2xl sm:text-[30px]" : "text-[17px]")}>
          {article.title}
        </h3>
        {large && <p className="mt-3 max-w-xl text-sm leading-relaxed text-steel">{article.excerpt}</p>}
        <span className="mt-4 inline-flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/45 transition group-hover:text-red">
          Baca selengkapnya <ArrowUpRight className="h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}

export function EventCard({ event, compact = false }: { event: Event; compact?: boolean }) {
  const start = new Date(event.startAt);
  const poster = event.cover?.trim() || "/img/hero-event.jpg";
  return (
    <Link
      href={`/agenda/${event.slug}`}
      className={cn(
        "group relative flex overflow-hidden border border-white/10 bg-white/[0.02] transition hover:border-white/25 hover:bg-white/[0.04]",
        compact ? "flex-row items-center gap-4 p-4" : "flex-col"
      )}
    >
      {!compact && (
        <div className="relative flex w-full items-center justify-center border-b border-white/10 bg-[#050608] p-3">
          <img
            src={poster}
            alt={`Poster ${event.title}`}
            loading="lazy"
            className="max-h-[320px] w-full object-contain transition duration-300 group-hover:scale-[1.02]"
          />
          {!event.cover?.trim() && (
            <span className="absolute bottom-2 right-2 border border-white/15 bg-black/70 px-2 py-0.5 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.14em] text-white/60">
              IMI Banten
            </span>
          )}
        </div>
      )}

      <div className={cn("flex flex-1 items-start gap-4", compact ? "p-0" : "p-5")}>
        <div className="flex w-[58px] shrink-0 flex-col items-center border border-white/12 py-2">
          <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-red">
            {start.toLocaleDateString("id-ID", { month: "short" })}
          </span>
          <span className="font-[family-name:var(--font-display)] text-[24px] font-800 leading-none text-white">
            {String(start.getDate()).padStart(2, "0")}
          </span>
          <span className="mt-1 font-[family-name:var(--font-cond)] text-[9.5px] tracking-[0.1em] text-white/40">
            {start.getFullYear()}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-red">{event.category}</span>
            <span className="h-1 w-1 rounded-full bg-white/25" />
            <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/40">
              {statusLabel(event.status)}
            </span>
          </div>
          <h3 className="mt-2 font-[family-name:var(--font-display)] text-[18px] font-700 leading-snug tracking-[-0.02em] text-white group-hover:text-white/85">
            {event.title}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-white/45">
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-3 w-3" />{event.address || event.location || "-"}</span>
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3 w-3" />{formatDate(event.startAt)}</span>
          </div>
        </div>
        <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-white/25 transition group-hover:text-red" />
      </div>
    </Link>
  );
}

export function ClubCard({ club }: { club: Club }) {
  return (
    <Link href={`/klub/${club.slug}`} className="group flex flex-col border border-white/10 bg-white/[0.02] p-6 transition hover:border-white/25 hover:bg-white/[0.04]">
      <div className="flex items-start justify-between">
        <div className="h-14 w-14 overflow-hidden border border-white/10">
          <Image src={club.logo ?? "/img/club-1.svg"} alt={`Logo ${club.name}`} width={56} height={56} className="h-full w-full object-cover" />
        </div>
        <span className="border border-white/12 px-2 py-1 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] text-white/50">
          {club.affiliation}
        </span>
      </div>
      <h3 className="mt-5 font-[family-name:var(--font-display)] text-[19px] font-700 leading-tight tracking-[-0.02em] text-white group-hover:text-white/85">
        {club.name}
      </h3>
      <p className="mt-1.5 text-[12.5px] text-white/40">{club.city}</p>
      <p className="mt-4 line-clamp-3 flex-1 text-[12.5px] leading-relaxed text-steel">{club.description}</p>
      <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-4">
        <span className="text-[11px] text-white/40">{club.members ?? 0} anggota</span>
        <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-red">Profil klub</span>
      </div>
    </Link>
  );
}

export function AthleteCard({ athlete, clubName }: { athlete: Athlete & { club?: { name: string } | null }; clubName?: string }) {
  return (
    <Link href={`/atlet/${athlete.slug}`} className="group card-hover relative block overflow-hidden border border-white/10 bg-ink-3">
      <div className="relative aspect-[4/5]">
        <Image
          src={athlete.photo ?? "/img/athlete-1.jpg"}
          alt={athlete.name}
          fill
          sizes="(max-width: 768px) 50vw, 25vw"
          className="zoom object-cover grayscale-[0.25]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
        {athlete.number != null && (
          <span className="absolute right-2 top-1 font-[family-name:var(--font-display)] text-[54px] font-900 leading-none text-white/15 transition group-hover:text-white/25">
            {String(athlete.number).padStart(2, "0")}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 p-4">
          <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-red">{athlete.discipline}</p>
          <h3 className="mt-1 font-[family-name:var(--font-display)] text-[17px] font-700 uppercase leading-tight tracking-[-0.01em] text-white">
            {athlete.name}
          </h3>
          <p className="mt-1 text-[11px] text-white/50">{clubName ?? athlete.club?.name ?? athlete.city ?? "—"}</p>
        </div>
      </div>
    </Link>
  );
}
