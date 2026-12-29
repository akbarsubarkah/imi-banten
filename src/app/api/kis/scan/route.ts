import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { resolveActiveEventForDate, toJakartaYmd } from "@/lib/kis-oneday";

export const dynamic = "force-dynamic";

function extractKisLookup(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const url = new URL(trimmed);
      const kode = url.searchParams.get("kode") ?? url.searchParams.get("code");
      if (kode) return kode.trim().toUpperCase();
    }
  } catch {
    // bukan URL valid — gunakan teks mentah
  }
  const match = /[?&](?:kode|code)=([^&\s]+)/i.exec(trimmed);
  if (match?.[1]) return decodeURIComponent(match[1]).trim().toUpperCase();
  return trimmed.toUpperCase();
}

function fmtWaktu(d: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.active) {
    return NextResponse.json({ error: "Sesi tidak valid atau akun dinonaktifkan." }, { status: 401 });
  }
  if (!can(user.role, "kis.scan")) {
    return NextResponse.json({ error: "Anda tidak memiliki izin untuk melakukan scan QR KIS." }, { status: 403 });
  }

  let body: { qrValue?: string; eventId?: string; eventName?: string };
  try {
    body = (await req.json()) as { qrValue?: string; eventId?: string; eventName?: string };
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const lookup = extractKisLookup(body.qrValue ?? "");
  if (!lookup) {
    return NextResponse.json({ error: "Kode atau QR KIS tidak boleh kosong." }, { status: 400 });
  }

  let eventId: string | null = null;
  let eventName = (body.eventName ?? "").trim();
  if (body.eventId) {
    const ev = await prisma.event.findUnique({
      where: { id: body.eventId },
      select: { id: true, title: true },
    });
    if (ev) {
      eventId = ev.id;
      eventName = ev.title;
    }
  } else {
    const publishedEvents = await prisma.event.findMany({
      where: { published: true, status: { notIn: ["selesai", "dibatalkan"] } },
      select: { id: true, title: true, startAt: true, endAt: true, status: true },
    });
    const resolved = resolveActiveEventForDate(publishedEvents, toJakartaYmd());
    if (resolved) {
      eventId = resolved.event.id;
      eventName = resolved.event.title;
    }
  }
  if (!eventName) {
    eventName = "Pemeriksaan Umum IMI Banten";
  }

  const reg = await prisma.registration.findFirst({
    where: {
      AND: [
        { OR: [{ type: "kis" }, { code: { startsWith: "KIS-" } }] },
        { OR: [{ code: lookup }, { kisNumber: lookup }] },
      ],
    },
    select: {
      id: true,
      code: true,
      kisNumber: true,
      name: true,
      club: true,
      category: true,
      photo: true,
      city: true,
      status: true,
      paymentStatus: true,
    },
  });

  let result: "valid" | "ditolak" | "sudah-diperiksa" = "valid";
  let notes = "Kartu Izin Start valid dan terverifikasi.";

  if (!reg) {
    result = "ditolak";
    notes = `Kartu dengan kode/nomor "${lookup}" tidak ditemukan di database KIS.`;
  } else if (reg.status !== "disetujui" || reg.paymentStatus !== "terverifikasi" || !reg.kisNumber) {
    result = "ditolak";
    notes = `Kartu belum aktif (Status: ${reg.status}, Pembayaran: ${reg.paymentStatus}).`;
  } else {
    const existing = await prisma.kisScanLog.findFirst({
      where: {
        registrationId: reg.id,
        eventName,
        result: "valid",
      },
      orderBy: { scannedAt: "desc" },
    });
    if (existing) {
      result = "sudah-diperiksa";
      notes = `Kartu ini sudah pernah diperiksa pada ${fmtWaktu(existing.scannedAt)} oleh ${existing.officerName}. Tidak perlu scan ulang.`;
    }
  }

  const officerUsername = user.username ?? user.email;
  const kisNumber = reg?.kisNumber ?? reg?.code ?? lookup;
  const participantName = reg?.name ?? "Tidak Terdaftar";

  const scan = await prisma.kisScanLog.create({
    data: {
      officerId: user.id,
      officerName: user.name,
      officerUsername,
      registrationId: reg?.id ?? null,
      kisNumber,
      participantName,
      eventId,
      eventName,
      result,
      notes,
    },
  });

  return NextResponse.json({
    scan,
    participant: reg,
  });
}
