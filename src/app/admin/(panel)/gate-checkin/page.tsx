import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { GateCheckinStudio } from "@/components/admin/gate-checkin-studio";

export const dynamic = "force-dynamic";

export default async function GateCheckinPage() {
  const user = await requireUser();
  const isMonitor = can(user.role, "kis_oneday.checkin_monitor");
  const canCheckin = can(user.role, "kis_oneday.checkin");
  if (!canCheckin && !isMonitor) redirect("/admin?denied=1");

  const [events, checkins, participants] = await Promise.all([
    prisma.event.findMany({
      where: { published: true, status: { not: "selesai" } },
      orderBy: { startAt: "asc" },
      select: { id: true, title: true, startAt: true },
      take: 30,
    }),
    prisma.kisCheckin.findMany({
      where: isMonitor ? {} : { scannerUserId: user.id },
      orderBy: { checkinTime: "desc" },
      take: 200,
    }),
    prisma.kisOneDay.findMany({
      where: { registrationNumber: { not: null }, status: { in: ["disetujui", "selesai"] } },
      orderBy: { createdAt: "desc" },
      take: 300,
      include: {
        checkins: {
          where: { checkinStatus: "valid" },
          select: { checkinTime: true },
          take: 1,
        },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-sky-300">
          {isMonitor ? "Admin Monitoring · KIS One Day" : "Petugas Scan KIS · Gerbang Event"}
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
          {isMonitor ? "Monitoring Gate Check-In" : "Gate Check-In KIS One Day"}
        </h1>
        <p className="mt-2 text-[12.5px] text-white/45">
          Pemindaian QR Code kartu KIS One Day untuk validasi masuk peserta, pencegahan duplikasi check-in, dan pantauan kehadiran event.
        </p>
      </div>

      <GateCheckinStudio
        isMonitor={isMonitor}
        events={events.map((e) => ({
          id: e.id,
          title: e.title,
          startAt: e.startAt.toISOString(),
        }))}
        initialCheckins={checkins.map((c) => ({
          id: c.id,
          kisOneDayId: c.kisOneDayId,
          eventId: c.eventId,
          eventName: c.eventName,
          scannerName: c.scannerName,
          registrationNumber: c.registrationNumber,
          participantName: c.participantName,
          checkinTime: c.checkinTime.toISOString(),
          checkinStatus: c.checkinStatus,
          reason: c.reason,
        }))}
        participants={participants.map((p) => ({
          id: p.id,
          registrationNumber: p.registrationNumber!,
          fullName: p.fullName,
          institution: p.institution,
          purpose: p.purpose,
          eventId: p.eventId,
          eventName: p.eventName,
          photoUrl: p.photoUrl,
          checkedIn: p.checkins.length > 0,
          checkinTime: p.checkins[0]?.checkinTime ? p.checkins[0].checkinTime.toISOString() : null,
        }))}
      />
    </div>
  );
}
