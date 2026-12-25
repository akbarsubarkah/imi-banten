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
  return `${y}${m}${d}`;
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
  if (/^KIS-BTN-/i.test(trimmed) || /^KIS-\d{8}-\d+$/i.test(trimmed)) {
    return { regNo: trimmed.toUpperCase() };
  }
  // Anggap sebagai token mentah jika bukan format nomor registrasi
  return { token: trimmed };
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.active) {
    return NextResponse.json({ error: "Sesi tidak valid atau akun dinonaktifkan." }, { status: 401 });
  }
  if (!can(user.role, "kis_oneday.checkin")) {
    return NextResponse.json({ error: "Anda tidak memiliki izin untuk melakukan Gate Check-In." }, { status: 403 });
  }

  let body: { qrValue?: string; eventId?: string; eventName?: string };
  try {
    body = (await req.json()) as { qrValue?: string; eventId?: string; eventName?: string };
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const parsed = parseInput(body.qrValue ?? "");
  if (!parsed.token && !parsed.regNo) {
    return NextResponse.json({ error: "QR Code atau nomor registrasi wajib diisi." }, { status: 400 });
  }

  // Ambil data event yang sedang dijaga petugas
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

  const card = await prisma.kisOneDay.findFirst({
    where: parsed.regNo
      ? { registrationNumber: parsed.regNo }
      : { verifyToken: parsed.token },
    select: {
      id: true,
      registrationNumber: true,
      fullName: true,
      purpose: true,
      institution: true,
      photoUrl: true,
      status: true,
      eventId: true,
      eventName: true,
      eventDate: true,
    },
  });

  // 1. Apakah terdaftar di database?
  if (!card) {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: null,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: parsed.regNo ?? "QR-TIDAK-DIKENAL",
        participantName: "Tidak Terdaftar",
        checkinStatus: "ditolak",
        reason: "QR Code atau nomor registrasi tidak terdaftar di database KIS One Day.",
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: null });
  }

  const regNo = card.registrationNumber ?? "DRAFT";
  const eventKey = activeEventId || activeEventName;
  const uniqueKey = `${card.id}::${eventKey}`;

  // 2 & 3. Apakah kartu disetujui & belum dibatalkan?
  if (card.status === "dibatalkan") {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "ditolak",
        reason: "Kartu telah dibatalkan oleh petugas/admin.",
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  if (card.status !== "disetujui" && card.status !== "selesai") {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "ditolak",
        reason: `Kartu belum disetujui (Status saat ini: ${card.status}).`,
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  // 4. Apakah masa berlaku masih aktif? (Event One Day berlaku pada tanggal event >= hari ini)
  if (jakartaYmd(card.eventDate) < jakartaYmd(new Date())) {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "ditolak",
        reason: `Masa berlaku KIS One Day sudah habis (Tanggal event: ${jakartaYmd(card.eventDate)}).`,
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  // 5. Apakah kartu sesuai dengan event yang sedang berlangsung?
  const eventMatches =
    activeEventId && card.eventId
      ? card.eventId === activeEventId
      : card.eventName.trim().toLowerCase() === activeEventName.trim().toLowerCase();

  if (!eventMatches) {
    const rejected = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "ditolak",
        reason: `Kartu terdaftar untuk event "${card.eventName}", tidak sesuai dengan "${activeEventName}".`,
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: rejected, participant: card });
  }

  // 6. Cek duplikasi & simpan check-in atomik dalam database transaction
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
          eventId: activeEventId,
          eventName: activeEventName,
          scannerUserId: user.id,
          scannerName: user.name,
          registrationNumber: regNo,
          participantName: card.fullName,
          checkinStatus: "valid",
          reason: "VALID - PESERTA DIIZINKAN MASUK",
          uniqueCheckinKey: uniqueKey,
        },
      });
      return { duplicate: null, created };
    });

    if (validCheckin.duplicate) {
      const dupLog = await prisma.kisCheckin.create({
        data: {
          kisOneDayId: card.id,
          eventId: activeEventId,
          eventName: activeEventName,
          scannerUserId: user.id,
          scannerName: user.name,
          registrationNumber: regNo,
          participantName: card.fullName,
          checkinStatus: "sudah-checkin",
          reason: `Peserta sudah melakukan check-in sebelumnya pada ${fmtDateTime(validCheckin.duplicate.checkinTime)} (${validCheckin.duplicate.scannerName}).`,
          uniqueCheckinKey: null,
        },
      });
      return NextResponse.json({ checkin: dupLog, participant: card });
    }

    return NextResponse.json({ checkin: validCheckin.created, participant: card });
  } catch {
    // Jika terjadi race condition bersamaan dari dua scanner, uniqueCheckinKey menjamin hanya satu yang masuk
    const prev = await prisma.kisCheckin.findUnique({ where: { uniqueCheckinKey: uniqueKey } });
    const dupLog = await prisma.kisCheckin.create({
      data: {
        kisOneDayId: card.id,
        eventId: activeEventId,
        eventName: activeEventName,
        scannerUserId: user.id,
        scannerName: user.name,
        registrationNumber: regNo,
        participantName: card.fullName,
        checkinStatus: "sudah-checkin",
        reason: prev
          ? `Peserta sudah melakukan check-in sebelumnya pada ${fmtDateTime(prev.checkinTime)}.`
          : "Peserta sudah melakukan check-in pada event ini.",
        uniqueCheckinKey: null,
      },
    });
    return NextResponse.json({ checkin: dupLog, participant: card });
  }
}
