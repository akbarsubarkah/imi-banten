"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { X, ChevronLeft, ChevronRight, Play, Download } from "lucide-react";
import { cn } from "@/lib/utils";

export type GalleryEntry = {
  id: string;
  title: string;
  type: string;
  url: string;
  thumbnail: string | null;
  category: string;
  eventName: string | null;
};

function embedUrl(url: string) {
  const match = url.match(/(?:youtu\.be\/|v=)([\w-]{6,})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export function GalleryGrid({ items }: { items: GalleryEntry[] }) {
  const [filter, setFilter] = useState("Semua");
  const [active, setActive] = useState<number | null>(null);

  const categories = useMemo(() => ["Semua", ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const visible = useMemo(() => (filter === "Semua" ? items : items.filter((i) => i.category === filter)), [items, filter]);

  const current = active !== null ? visible[active] : null;

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-2">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => { setFilter(c); setActive(null); }}
            className={cn(
              "border px-4 py-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] transition",
              filter === c ? "border-red bg-red text-ink" : "border-white/12 text-white/55 hover:border-white/35 hover:text-white"
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {visible.map((item, i) => (
          <button
            key={item.id}
            onClick={() => setActive(i)}
            className={cn(
              "group relative overflow-hidden border border-white/8 bg-ink-3 text-left",
              i % 7 === 0 ? "col-span-2 row-span-2 aspect-[4/3]" : "aspect-square"
            )}
          >
            <Image
              src={item.thumbnail ?? item.url}
              alt={item.title}
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="zoom object-cover opacity-90 transition group-hover:opacity-100"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
            {item.type === "video" && (
              <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/40 backdrop-blur">
                <Play className="h-4 w-4 fill-white text-white" />
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 p-3">
              <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-red">{item.category}</p>
              <p className="mt-0.5 line-clamp-2 text-[12.5px] font-500 text-white">{item.title}</p>
            </div>
          </button>
        ))}
      </div>

      {current && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/92 p-4 backdrop-blur-sm" onClick={() => setActive(null)}>
          <button onClick={() => setActive(null)} aria-label="Tutup" className="absolute right-4 top-4 z-20 grid h-11 w-11 place-items-center border border-white/20 bg-black/60 text-white hover:bg-white hover:text-black sm:right-5 sm:top-5">
            <X className="h-5 w-5" />
          </button>
          {active! > 0 && (
            <button onClick={(e) => { e.stopPropagation(); setActive(active! - 1); }} aria-label="Sebelumnya" className="absolute left-3 z-20 grid h-11 w-11 place-items-center border border-white/20 bg-black/60 text-white hover:bg-white hover:text-black md:left-8">
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          {active! < visible.length - 1 && (
            <button onClick={(e) => { e.stopPropagation(); setActive(active! + 1); }} aria-label="Berikutnya" className="absolute right-3 z-20 grid h-11 w-11 place-items-center border border-white/20 bg-black/60 text-white hover:bg-white hover:text-black md:right-8">
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
          <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            {current.type === "video" && embedUrl(current.url) ? (
              <div className="aspect-video w-full bg-black">
                <iframe src={embedUrl(current.url)!} title={current.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="h-full w-full" />
              </div>
            ) : (
              <div className="relative h-[62vh] w-full bg-black sm:h-[74vh]">
                <Image src={current.url} alt={current.title} fill sizes="95vw" className="object-contain" />
              </div>
            )}
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <div>
                <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-red">{current.category}</p>
                <p className="mt-1 text-sm text-white">{current.title}</p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                {current.type !== "video" && (
                  <a
                    href={`/api/galeri/download/${current.id}`}
                    download
                    className="btn !px-4 !py-2.5 text-[11px]"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Foto
                  </a>
                )}
                <p className="text-[11px] text-white/40">{active! + 1} / {visible.length}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
