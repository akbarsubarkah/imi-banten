import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getEventDays } from "@/lib/kis-oneday";
import { KisScanner, type ScanEventOption, type ScanLogRow } from "@/components/admin/kis-scanner";

export const dynamic = "force-dynamic";

export default async function ScanKisPage() {
  const user = await requireUser();
  const canScan = can(user.role, "kis.scan") || can(user.role, "kis_oneday.checkin");
  if (!canScan) redirect("/admin?denied=1");

  const isSuperAdmin = user.role === "super_admin" || can(user.role, "kis_oneday.checkin_monitor");

  const [events, regCounts, kisLogs, oneDayLogs] = await Promise.all([
    prisma.event.findMany({
      where: { published: true, status: { notIn: ["selesai", "dibatalkan"] } },
      orderBy: { startAt: "asc" },
      select: { id: true, title: true, startAt: true, endAt: true, status: true },
      take: 100,
    }),
    prisma.kisOneDay.groupBy({
      by: ["eventId"],
      where: { status: { in: ["disetujui", "selesai"] }, eventId: { not: null } },
      _count: { _all: true },
    }),
    prisma.kisScanLog.findMany({
      where: isSuperAdmin ? {} : { officerId: user.id },
      orderBy: { scannedAt: "desc" },
      take: 50,
    }),
    prisma.kisCheckin.findMany({
      where: isSuperAdmin ? {} : { scannerUserId: user.id },
      orderBy: { checkinTime: "desc" },
      take: 100,
    }),
  ]);

  const countMap = new Map(regCounts.map((c) => [c.eventId ?? "", c._count._all]));

  const eventOptions: ScanEventOption[] = events.map((ev) => ({
    id: ev.id,
    title: ev.title,
    startAt: ev.startAt.toISOString(),
    endAt: ev.endAt ? ev.endAt.toISOString() : null,
    status: ev.status,
    days: getEventDays(ev.startAt, ev.endAt).map((d) => ({
      dayNumber: d.dayNumber,
      ymd: d.ymd,
      label: d.label,
    })),
    registeredCount: countMap.get(ev.id) ?? 0,
  }));

  const combinedLogs: ScanLogRow[] = [
    ...kisLogs.map((l) => ({
      id: l.id,
      source: "kis" as const,
      officerName: l.officerName,
      officerUsername: l.officerUsername,
      kisNumber: l.kisNumber,
      participantName: l.participantName,
      eventId: l.eventId,
      eventName: l.eventName,
      dayNumber: null,
      result: l.result,
      notes: l.notes,
      scannedAt: l.scannedAt.toISOString(),
    })),
    ...oneDayLogs.map((c) => ({
      id: c.id,
      source: "oneday" as const,
      officerName: c.scannerName,
      officerUsername: "",
      kisNumber: c.registrationNumber,
      participantName: c.participantName,
      eventId: c.eventId,
      eventName: c.eventName,
      dayNumber: c.dayNumber ?? 1,
      result: c.checkinStatus,
      notes: c.reason,
      scannedAt: c.checkinTime.toISOString(),
    })),
  ].sort((a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime());

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">
          Pemeriksaan Lapangan &amp; Gate Check-In
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
          Scan QR Code KIS
        </h1>
        <p className="mt-2 text-[12.5px] text-white/45">
          Pilih event dan hari pelaksanaan, lalu pindai QR Code KIS Tahunan maupun KIS One Day untuk memvalidasi izin masuk.
        </p>
      </div>

      <KisScanner
        events={eventOptions}
        isSuperAdmin={isSuperAdmin}
        initialLogs={combinedLogs}
        serverNowMs={Date.now()}
      />
    </div>
  );
}
