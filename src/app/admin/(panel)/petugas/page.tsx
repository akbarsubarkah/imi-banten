import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { OfficerManager } from "@/components/admin/officer-manager";

export const dynamic = "force-dynamic";

export default async function OfficersPage() {
  const user = await requireUser();
  if (user.role !== "super_admin" || !can(user.role, "officers.manage")) {
    redirect("/admin?denied=1");
  }

  const [officers, scanLogs, oneDayLogs, oneDayCounts] = await Promise.all([
    prisma.user.findMany({
      where: { role: "petugas_scan_kis" },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { kisScans: true } } },
    }),
    prisma.kisScanLog.findMany({
      orderBy: { scannedAt: "desc" },
      take: 200,
    }),
    prisma.kisCheckin.findMany({
      orderBy: { checkinTime: "desc" },
      take: 200,
    }),
    prisma.kisCheckin.groupBy({
      by: ["scannerUserId"],
      _count: { _all: true },
    }),
  ]);

  const officerMap = new Map(officers.map((o) => [o.id, o]));
  const oneDayCountMap = new Map(oneDayCounts.map((c) => [c.scannerUserId, c._count._all]));

  const combinedLogs = [
    ...scanLogs.map((l) => ({
      id: l.id,
      source: "kis" as const,
      officerId: l.officerId,
      officerName: l.officerName,
      officerUsername: l.officerUsername,
      kisNumber: l.kisNumber,
      participantName: l.participantName,
      eventName: l.eventName,
      result: l.result,
      notes: l.notes,
      scannedAt: l.scannedAt.toISOString(),
    })),
    ...oneDayLogs.map((c) => {
      const officer = officerMap.get(c.scannerUserId);
      return {
        id: c.id,
        source: "oneday" as const,
        officerId: c.scannerUserId,
        officerName: c.scannerName,
        officerUsername: officer?.username ?? officer?.email ?? "",
        kisNumber: c.registrationNumber,
        participantName: c.participantName,
        eventName: c.eventName,
        result: c.checkinStatus,
        notes: c.reason,
        scannedAt: c.checkinTime.toISOString(),
      };
    }),
  ].sort((a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime());

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">
          Admin Utama · Kontrol Akses Lapangan
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
          Manajemen Petugas Pemeriksaan
        </h1>
        <p className="mt-2 text-[12.5px] text-white/45">
          Kelola akun petugas pemindai QR Code KIS, atur status aktif, ganti kata sandi, dan pantau seluruh riwayat pemeriksaan.
        </p>
      </div>

      <OfficerManager
        officers={officers.map((o) => ({
          id: o.id,
          name: o.name,
          username: o.username ?? o.email,
          active: o.active,
          lastLoginAt: o.lastLoginAt ? o.lastLoginAt.toISOString() : null,
          createdAt: o.createdAt.toISOString(),
          scanCount: o._count.kisScans + (oneDayCountMap.get(o.id) ?? 0),
        }))}
        scanLogs={combinedLogs}
      />
    </div>
  );
}
