import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getEventDays, resolveActiveEventForDate } from "@/lib/kis-oneday";

export const dynamic = "force-dynamic";

function jakartaYmd(date: Date = new Date()): string {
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

function fmtDateTime(d: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(d);
}

function parseInput(raw: string): { token?: string; regNo?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  const tokenMatch = /\/verifikasi\/oneday\/([a-zA-Z0-9_-]+)/i.exec(trimmed);
  if (tokenMatch?.[1]) {
    return { token: tokenMatch[1] };
  }
  if (/^KIS-BTN-/i.test(trimmed) || /^KIS-\d{8}-\d+/i.test(trimmed)) {
    return { regNo: trimmed.toUpperCase() };
  }
  return { token: trimmed };
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.active) {
    return NextResponse.json({ error: "Sesi tidak valid atau akun dinonaktifkan." }, { status: 401 });
  }
  if (!can(user.role, "kis_oneday.checkin")) {
    return NextResponse.json({ error: "Anda tidak memiliki izin untuk melakukan pemindaian QR KIS." }, { status: 403 });
  }

  let body: { qrValue?: string; eventId?: string; eventName?: string; dayNumber?: number };
  try {
    body = (await req.json()) as { qrValue?: string; eventId?: string; eventName?: string; dayNumber?: number };
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const parsed = parseInput(body.qrValue ?? "");
  if (!parsed.token && !parsed.regNo) {
    return NextResponse.json({ error: "QR Code atau nomor registrasi wajib diisi." }, { status: 400 });
  }

  const todayYmd = jakartaYmd(new Date());
  let activeEventId: string | null = null;
  let activeEventName = (body.eventName ?? "").trim();
  let activeEventStartAt: Date | null = null;
  let activeEventEndAt: Date | null = null;
  if (body.eventId) {
    const ev = await prisma.event.findUnique({
      where: { id: body.eventId },
      select: { id: true, title: true, startAt: true, endAt: true, status: true },
    });
    if (ev && ev.status !== "selesai" && ev.status !== "dibatalkan") {
      activeEventId = ev.id;
      activeEventName = ev.title;
      activeEventStartAt = ev.startAt;
      activeEventEndAt = ev.endAt ?? null;
    }
  } else {
    const publishedEvents = await prisma.event.findMany({
      where: { published: true, status: { notIn: ["selesai", "dibatalkan"] } },
      select: { id: true, title: true, startAt: true, endAt: true, status: true },
    });
    const resolved = resolveActiveEventForDate(publishedEvents, todayYmd);
    if (resolved) {
      activeEventId = resolved.event.id;
      activeEventName = resolved.event.title;
      activeEventStartAt = resolved.event.startAt;
      activeEventEndAt = resolved.event.endAt ?? null;
    }
  }
  if (!activeEventName) {
    return NextResponse.json({ error: "Tidak Ada Event Aktif yang sedang berlangsung hari ini." }, { status: 400 });
  }

  // Deteksi hari pelaksanaan otomatis berdasarkan tanggal event di server (Asia/Jakarta), tanpa input manual
  const eventDays = activeEventStartAt ? getEventDays(activeEventStartAt, activeEventEndAt) : [];
  const matchedDay = eventDays.find((d) => d.ymd === todayYmd);
  if (!matchedDay) {
    return NextResponse.json(
      { error: `Tidak Ada Event Aktif pada ${todayYmd} (WIB). Event "${activeEventName}" tidak berlangsung hari ini.` },
      { status: 400 }
    );
  }
  const selectedDayNumber = matchedDay.dayNumber;

  // 1. Cari pada KisOneDayPass (per-hari) terlebih dahulu, lalu fallback ke KisOneDay (kartu lama/single-day)
  const pass = await prisma.kisOneDayPass.findFirst({
    where: parsed.regNo ? { passNumber: parsed.regNo } : { verifyToken: parsed.token },
    include: {
      kisOneDay: {
        select: {
          id: true,
          registrationNumber: true,
          fullName: true,
          purpose: true,
          institution: true,
          photoUrl: true,
          status: true,
          active: true,
          eventId: true,
          eventName: true,
          eventDate: true,
          event: { select: { startAt: true, endAt: true } },
        },
      },
    },
  });

  const card =
    pass?.kisOneDay ??
    (await prisma.kisOneDay.findFirst({
      where: parsed.regNo ? { registrationNumber: parsed.regNo } : { verifyToken: parsed.token },
      select: {
        id: true,
        registrationNumber: true,
        fullName: true,
        purpose: true,
        institution: true,
        photoUrl: true,
        status: true,
        active: true,
        eventId: true,
        eventName: true,
        eventDate: true,
        event: { select: { startAt: true, endAt: true } },
      },
    }));

  // Aturan F: QR tidak ditemukan di database
  if (!card) {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: null,
        passId: null,
        dayNumber: selectedDayNumber,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: parsed.regNo ?? "QR-TIDAK-DIKENAL",
        participantName: "Tidak Terdaftar",
        checkinStatus: "ditolak",
        reason: "QR CODE TIDAK VALID — QR Code atau nomor KIS tidak ditemukan di database.",
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: null });
  }

  const regNo = card.registrationNumber ?? pass?.passNumber ?? "DRAFT";
  const effectiveStartDate = card.event?.startAt ?? activeEventStartAt ?? card.eventDate;
  const effectiveEndDate = card.event?.endAt ?? activeEventEndAt ?? card.eventDate;
  const effectiveDays = getEventDays(effectiveStartDate, effectiveEndDate);
  const startYmd = effectiveDays[0]?.ymd ?? jakartaYmd(effectiveStartDate);
  const endYmd = effectiveDays[effectiveDays.length - 1]?.ymd ?? jakartaYmd(effectiveEndDate);
  const resolvedDayNumber =
    effectiveDays.find((d) => d.ymd === todayYmd)?.dayNumber ?? selectedDayNumber;
  const eventKey = activeEventId || activeEventName;
  const uniqueKey = `${card.id}::H${resolvedDayNumber}::${eventKey}`;

  // Aturan G: KIS dinonaktifkan admin atau dibatalkan
  if (!card.active || (pass && !pass.active) || card.status === "dibatalkan") {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        passId: pass?.id ?? null,
        dayNumber: selectedDayNumber,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "ditolak",
        reason:
          card.status === "dibatalkan"
            ? "KARTU TIDAK AKTIF — Kartu telah dibatalkan oleh admin."
            : "KARTU TIDAK AKTIF — Kartu dinonaktifkan oleh admin.",
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  if (card.status !== "disetujui" && card.status !== "selesai") {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        passId: pass?.id ?? null,
        dayNumber: selectedDayNumber,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "ditolak",
        reason: `KARTU BELUM DISETUJUI — Status saat ini: ${card.status}.`,
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  // Cek kesesuaian event
  const eventMatches =
    activeEventId && card.eventId
      ? card.eventId === activeEventId
      : card.eventName.trim().toLowerCase() === activeEventName.trim().toLowerCase();

  if (!eventMatches) {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        passId: pass?.id ?? null,
        dayNumber: selectedDayNumber,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "ditolak",
        reason: `DITOLAK — Kartu terdaftar untuk event "${card.eventName}", bukan "${activeEventName}".`,
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  // Cek periode berlaku event (Asia/Jakarta): scan di luar periode event ditolak
  if (todayYmd < startYmd) {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        passId: pass?.id ?? null,
        dayNumber: resolvedDayNumber,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "ditolak",
        reason: `DITOLAK — Event "${card.eventName}" belum dimulai (mulai ${startYmd}).`,
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  if (todayYmd > endYmd) {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        passId: pass?.id ?? null,
        dayNumber: resolvedDayNumber,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "ditolak",
        reason: `KARTU KEDALUWARSA — Periode event "${card.eventName}" telah berakhir (s.d. ${endYmd}).`,
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  // Aturan A, B, & E: Validasi & simpan check-in atomik dalam database transaction
  try {
    const validCheckin = await prisma.$transaction(async (tx) => {
      const existing = await tx.kisCheckin.findUnique({
        where: { uniqueCheckinKey: uniqueKey },
      });
      if (existing) {
        return { duplicate: existing, created: null };
      }
      const created = await tx.kisCheckin.create({
        data: {
          kisOneDayId: card.id,
          passId: pass?.id ?? null,
          dayNumber: resolvedDayNumber,
          eventId: activeEventId,
          eventName: activeEventName,
          scannerUserId: user.id,
          scannerName: user.name,
          registrationNumber: regNo,
          participantName: card.fullName,
          checkinStatus: "valid",
          reason: `IZIN MASUK VALID — Hadir Hari ke-${resolvedDayNumber}`,
          uniqueCheckinKey: uniqueKey,
        },
      });
      return { duplicate: null, created };
    });

    if (validCheckin.duplicate) {
      const dupLog = await prisma.kisCheckin.create({
        data: {
          kisOneDayId: card.id,
          passId: pass?.id ?? null,
          dayNumber: resolvedDayNumber,
          eventId: activeEventId,
          eventName: activeEventName,
          scannerUserId: user.id,
          scannerName: user.name,
          registrationNumber: regNo,
          participantName: card.fullName,
          checkinStatus: "sudah-checkin",
          reason: `KARTU SUDAH DIGUNAKAN — Sudah check-in Hari ke-${resolvedDayNumber} pada ${fmtDateTime(validCheckin.duplicate.checkinTime)} (${validCheckin.duplicate.scannerName}).`,
          uniqueCheckinKey: null,
        },
      });
      return NextResponse.json({ checkin: dupLog, participant: card });
    }

    return NextResponse.json({ checkin: validCheckin.created, participant: card });
  } catch {
    const prev = await prisma.kisCheckin.findUnique({ where: { uniqueCheckinKey: uniqueKey } });
    const dupLog = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        passId: pass?.id ?? null,
        dayNumber: selectedDayNumber,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "sudah-checkin",
        reason: prev
          ? `KARTU SUDAH DIGUNAKAN — Dipindai sebelumnya pada ${fmtDateTime(prev.checkinTime)}.`
          : "KARTU SUDAH DIGUNAKAN pada hari ini.",
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: dupLog, participant: card });
  }
}
