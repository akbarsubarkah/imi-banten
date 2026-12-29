export type EventDayInfo = {
  dayNumber: number;
  date: Date;
  ymd: string;
  label: string;
};

export function toJakartaYmd(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function fmtShortDateId(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Menghasilkan daftar hari pelaksanaan event (Hari ke-1 s.d. Hari ke-N) berdasarkan startAt dan endAt. */
export function getEventDays(startAt: Date | string, endAt?: Date | string | null): EventDayInfo[] {
  const start = startAt instanceof Date ? startAt : new Date(startAt);
  if (Number.isNaN(start.getTime())) return [];

  const startYmd = toJakartaYmd(start);
  const startMidnight = new Date(`${startYmd}T08:00:00+07:00`);

  let totalDays = 1;
  if (endAt) {
    const end = endAt instanceof Date ? endAt : new Date(endAt);
    if (!Number.isNaN(end.getTime())) {
      const endYmd = toJakartaYmd(end);
      const endMidnight = new Date(`${endYmd}T08:00:00+07:00`);
      const diffDays = Math.round((endMidnight.getTime() - startMidnight.getTime()) / (24 * 60 * 60 * 1000)) + 1;
      if (diffDays >= 1) totalDays = Math.min(diffDays, 14);
    }
  }

  const days: EventDayInfo[] = [];
  for (let i = 0; i < totalDays; i++) {
    const dt = new Date(startMidnight.getTime() + i * 24 * 60 * 60 * 1000);
    const ymd = toJakartaYmd(dt);
    days.push({
      dayNumber: i + 1,
      date: dt,
      ymd,
      label: `Hari ke-${i + 1} (${fmtShortDateId(dt)})`,
    });
  }
  return days;
}

export type ResolvableEvent = {
  id: string;
  startAt: Date | string;
  endAt?: Date | string | null;
  status?: string | null;
  registeredCount?: number;
};

/** Menentukan event yang sedang aktif pada tanggal WIB tertentu (default: hari ini). */
export function resolveActiveEventForDate<T extends ResolvableEvent>(
  events: T[],
  ymd: string = toJakartaYmd()
): { event: T; day: EventDayInfo; days: EventDayInfo[] } | null {
  const candidates: Array<{ event: T; day: EventDayInfo; days: EventDayInfo[] }> = [];

  for (const ev of events) {
    if (ev.status === "selesai" || ev.status === "dibatalkan") continue;
    const days = getEventDays(ev.startAt, ev.endAt);
    const matchedDay = days.find((d) => d.ymd === ymd);
    if (matchedDay) {
      candidates.push({ event: ev, day: matchedDay, days });
    }
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const aLive = a.event.status === "berlangsung" ? 1 : 0;
    const bLive = b.event.status === "berlangsung" ? 1 : 0;
    if (aLive !== bLive) return bLive - aLive;

    const aReg = a.event.registeredCount ?? 0;
    const bReg = b.event.registeredCount ?? 0;
    if (aReg !== bReg) return bReg - aReg;

    return new Date(a.event.startAt).getTime() - new Date(b.event.startAt).getTime();
  });

  return candidates[0];
}
