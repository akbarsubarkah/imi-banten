import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { KisScanner, type ScanLogRow } from "@/components/admin/kis-scanner";

export const dynamic = "force-dynamic";

export default async function ScanKisPage() {
  const user = await requireUser();
  const canScan = can(user.role, "kis.scan") || can(user.role, "kis_oneday.checkin");
  if (!canScan) redirect("/admin?denied=1");

  const isSuperAdmin = user.role === "super_admin" || can(user.role, "kis_oneday.checkin_monitor");

  const [events, kisLogs, oneDayLogs] = await Promise.all([
    prisma.event.findMany({
      where: { published: true },
      orderBy: { startAt: "desc" },
      select: { id: true, title: true },
      take: 25,
    }),
    prisma.kisScanLog.findMany({
      where: isSuperAdmin ? {} : { officerId: user.id },
      orderBy: { scannedAt: "desc" },
      take: 50,
    }),
    prisma.kisCheckin.findMany({
      where: isSuperAdmin ? {} : { scannerUserId: user.id },
      orderBy: { checkinTime: "desc" },
      take: 50,
    }),
  ]);

  const combinedLogs: ScanLogRow[] = [
    ...kisLogs.map((l) => ({
      id: l.id,
      source: "kis" as const,
      officerName: l.officerName,
      officerUsername: l.officerUsername,
      kisNumber: l.kisNumber,
      participantName: l.participantName,
      eventName: l.eventName,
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
      eventName: c.eventName,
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
          Pindai QR Code KIS Tahunan maupun KIS One Day untuk memvalidasi keaktifan kartu dan mencatat check-in event.
        </p>
      </div>

      <KisScanner
        events={events}
        isSuperAdmin={isSuperAdmin}
        initialLogs={combinedLogs}
      />
    </div>
  );
}
