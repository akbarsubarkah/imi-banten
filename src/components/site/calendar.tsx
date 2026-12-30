"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type CalEvent = { id: string; title: string; slug: string; category: string; date: string; location: string };

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

export function EventCalendar({ events }: { events: CalEvent[] }) {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("Semua");

  const categories = useMemo(() => ["Semua", ...Array.from(new Set(events.map((e) => e.category)))], [events]);
  const visible = useMemo(() => (filter === "Semua" ? events : events.filter((e) => e.category === filter)), [events, filter]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const e of visible) {
      const d = new Date(e.date);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      map.set(key, [...(map.get(key) ?? []), e]);
    }
    return map;
  }, [visible]);

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const startOffset = (first.getDay() + 6) % 7; // Senin = 0
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const keyFor = (day: number) => `${cursor.getFullYear()}-${cursor.getMonth()}-${day}`;
  const selectedEvents = selected
    ? visible.filter((e) => {
        const d = new Date(e.date);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` === selected;
      })
    : [];

  return (
    <div className="border border-white/10 bg-white/[0.02]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            aria-label="Bulan sebelumnya"
            className="grid h-8 w-8 place-items-center border border-white/12 text-white/60 transition hover:border-white/35 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <p className="font-[family-name:var(--font-display)] text-[15px] font-700 uppercase tracking-[0.04em] text-white">
            {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
          </p>
          <button
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            aria-label="Bulan berikutnya"
            className="grid h-8 w-8 place-items-center border border-white/12 text-white/60 transition hover:border-white/35 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={cn(
                "border px-2.5 py-1 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] transition",
                filter === c ? "border-red bg-red text-ink" : "border-white/12 text-white/50 hover:border-white/30 hover:text-white"
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-white/8">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-2 text-center font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/35">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((day, i) => {
          if (!day) return <div key={`e-${i}`} className="aspect-square border-b border-r border-white/5" />;
          const key = keyFor(day);
          const dayEvents = byDay.get(key) ?? [];
          const isToday =
            today.getDate() === day && today.getMonth() === cursor.getMonth() && today.getFullYear() === cursor.getFullYear();
          const isSelected = selected === key;
          return (
            <button
              key={key}
              onClick={() => setSelected(dayEvents.length ? key : null)}
              className={cn(
                "group relative aspect-square border-b border-r border-white/5 p-1.5 text-left transition sm:p-2",
                dayEvents.length ? "cursor-pointer hover:bg-white/[0.05]" : "cursor-default",
                isSelected && "bg-white/[0.07]"
              )}
            >
              <span
                className={cn(
                  "font-[family-name:var(--font-cond)] text-[11.5px] font-600",
                  isToday ? "text-red" : dayEvents.length ? "text-white" : "text-white/35"
                )}
              >
                {String(day).padStart(2, "0")}
              </span>
              {dayEvents.length > 0 && (
                <span className="absolute bottom-1.5 left-1.5 flex gap-1">
                  {dayEvents.slice(0, 3).map((e) => (
                    <span key={e.id} className="h-1 w-1 bg-[#f5e400]" />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="px-5 py-4">
        {selectedEvents.length === 0 ? (
          <p className="text-[12px] text-white/35">
            {visible.length === 0 ? "Belum ada agenda pada kategori ini." : "Pilih tanggal bertanda kuning untuk melihat detail agenda."}
          </p>
        ) : (
          <div className="space-y-2.5">
            {selectedEvents.map((e) => (
              <Link key={e.id} href={`/agenda/${e.slug}`} className="group flex items-center justify-between gap-4 border border-white/10 px-4 py-3 transition hover:border-white/25">
                <div>
                  <p className="font-[family-name:var(--font-display)] text-[14px] font-600 text-white">{e.title}</p>
                  <p className="mt-0.5 text-[11px] text-white/40">{e.category} · {e.location}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-white/30 transition group-hover:text-red" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
