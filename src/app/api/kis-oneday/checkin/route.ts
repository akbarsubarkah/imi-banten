import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";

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

  const selectedDayNumber = Math.max(1, Number(body.dayNumber ?? 1) || 1);

  let activeEventId: string | null = null;
  let activeEventName = (body.eventName ?? "").trim();
  if (body.eventId) {
    const ev = await prisma.event.findUnique({
      where: { id: body.eventId },
      select: { id: true, title: true },
    });
    if (ev) {
      activeEventId = ev.id;
      activeEventName = ev.title;
    }
  }
  if (!activeEventName) {
    return NextResponse.json({ error: "Pilih event yang sedang berlangsung terlebih dahulu." }, { status: 400 });
  }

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

  const regNo = pass?.passNumber ?? card.registrationNumber ?? "DRAFT";
  const passDayNumber = pass?.dayNumber ?? 1;
  const passDate = pass?.passDate ?? card.eventDate;
  const eventKey = activeEventId || activeEventName;
  const uniqueKey = `${card.id}::H${selectedDayNumber}::${eventKey}`;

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

  // Aturan C & D: QR Hari ke-X dipindai pada scanner Hari ke-Y
  if (passDayNumber !== selectedDayNumber) {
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
        reason: `DITOLAK – KARTU BUKAN UNTUK HARI INI (Kartu Hari ke-${passDayNumber}, scanner aktif Hari ke-${selectedDayNumber}).`,
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  // Cek tanggal berlaku kartu
  if (jakartaYmd(passDate) < jakartaYmd(new Date())) {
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
        reason: `KARTU KEDALUWARSA — Masa berlaku Hari ke-${passDayNumber} (${jakartaYmd(passDate)}) telah berakhir.`,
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
          dayNumber: selectedDayNumber,
          eventId: activeEventId,
          eventName: activeEventName,
          scannerUserId: user.id,
          scannerName: user.name,
          registrationNumber: regNo,
          participantName: card.fullName,
          checkinStatus: "valid",
          reason: `IZIN MASUK VALID — Hari ke-${selectedDayNumber}`,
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
          dayNumber: selectedDayNumber,
          eventId: activeEventId,
          eventName: activeEventName,
          scannerUserId: user.id,
          scannerName: user.name,
          registrationNumber: regNo,
          participantName: card.fullName,
          checkinStatus: "sudah-checkin",
          reason: `KARTU SUDAH DIGUNAKAN — Dipindai sebelumnya pada ${fmtDateTime(validCheckin.duplicate.checkinTime)} (${validCheckin.duplicate.scannerName}).`,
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
