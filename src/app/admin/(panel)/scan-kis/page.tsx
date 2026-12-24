import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { KisScanner } from "@/components/admin/kis-scanner";

export const dynamic = "force-dynamic";

export default async function ScanKisPage() {
  const user = await requireUser();
  if (!can(user.role, "kis.scan")) redirect("/admin?denied=1");

  const isSuperAdmin = user.role === "super_admin";

  const [events, logs] = await Promise.all([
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
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">
          Pemeriksaan Lapangan
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
          Scan QR Code KIS
        </h1>
        <p className="mt-2 text-[12.5px] text-white/45">
          Pindai QR Code Kartu Izin Start peserta untuk memvalidasi keaktifan kartu dan mencatat kehadiran event.
        </p>
      </div>

      <KisScanner
        events={events}
        isSuperAdmin={isSuperAdmin}
        initialLogs={logs.map((l) => ({
          id: l.id,
          officerName: l.officerName,
          officerUsername: l.officerUsername,
          kisNumber: l.kisNumber,
          participantName: l.participantName,
          eventName: l.eventName,
          result: l.result,
          notes: l.notes,
          scannedAt: l.scannedAt.toISOString(),
        }))}
      />
    </div>
  );
}
