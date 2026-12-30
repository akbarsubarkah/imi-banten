import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { getEventDays } from "@/lib/kis-oneday";
import { KisOneDayWorkspace, type OneDayDayReportRow } from "@/components/admin/kis-oneday-workspace";

export const dynamic = "force-dynamic";

const ALLOWED_TABS = ["dashboard", "registrasi", "data", "cetak", "riwayat", "laporan"] as const;
type TabKey = (typeof ALLOWED_TABS)[number];

export default async function KisOneDayPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; saved?: string; updated?: string; deleted?: string }>;
}) {
  const user = await requireUser();
  const isManager = can(user.role, "kis_oneday.manage");
  const canServe = can(user.role, "kis_oneday.serve") || isManager;
  if (!canServe) redirect("/admin?denied=1");

  const sp = await searchParams;
  const rawTab = sp.tab as TabKey | undefined;
  const initialTab: TabKey =
    rawTab && ALLOWED_TABS.includes(rawTab) && (rawTab !== "laporan" || isManager)
      ? rawTab
      : "dashboard";

  const now = new Date();
  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const startOfToday = new Date(`${todayStr}T00:00:00+07:00`);

  const [settings, events, records, histories, checkins] = await Promise.all([
    getSettings(),
    prisma.event.findMany({
      where: { published: true, status: { not: "selesai" } },
      orderBy: { startAt: "asc" },
      select: { id: true, title: true, address: true, location: true, startAt: true, endAt: true, status: true },
      take: 40,
    }),
    prisma.kisOneDay.findMany({
      where: isManager ? {} : { registeredById: user.id },
      orderBy: { createdAt: "desc" },
      take: 300,
      include: {
        registeredBy: { select: { name: true } },
        approvedBy: { select: { name: true } },
        _count: { select: { passes: true } },
      },
    }),
    prisma.kisStatusHistory.findMany({
      where: isManager ? {} : { changedById: user.id },
      orderBy: { createdAt: "desc" },
      take: 150,
      include: {
        kisOneDay: { select: { registrationNumber: true, fullName: true, eventName: true } },
      },
    }),
    isManager
      ? prisma.kisCheckin.findMany({
          orderBy: { checkinTime: "desc" },
          take: 500,
          select: { eventId: true, eventName: true, dayNumber: true, checkinStatus: true },
        })
      : Promise.resolve([]),
  ]);

  const todayCount = records.filter((r) => r.createdAt >= startOfToday).length;
  const totalCount = records.length;
  const approvedCount = records.filter((r) => r.status === "disetujui" || r.status === "selesai").length;
  const printedCount = records.filter((r) => r.printCount > 0).length;
  const unfinishedCount = records.filter((r) => r.status === "draft" || r.status === "disetujui").length;
  const completedCount = records.filter((r) => r.status === "selesai").length;
  const unprintedCount = records.filter((r) => r.status === "disetujui" && r.printCount === 0).length;

  // Grafik harian (7 hari terakhir) & bulanan (6 bulan terakhir)
  const dailySeries: { label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    const label = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short" }).format(d);
    const count = records.filter((r) =>
      new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(r.createdAt) === key
    ).length;
    dailySeries.push({ label, count });
  }

  const monthlySeries: { label: string; count: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit" }).format(d);
    const count = records.filter((r) => r.createdAt.toISOString().startsWith(ym)).length;
    monthlySeries.push({ label, count });
  }

  const officerMap = new Map<string, { id: string; name: string; count: number }>();
  for (const r of records) {
    const cur = officerMap.get(r.registeredById) ?? { id: r.registeredById, name: r.registeredBy.name, count: 0 };
    cur.count += 1;
    officerMap.set(r.registeredById, cur);
  }
  const officerStats = Array.from(officerMap.values());
  const officers = officerStats.map(({ id, name }) => ({ id, name }));

  const dayReports: OneDayDayReportRow[] = [];
  if (isManager) {
    for (const ev of events) {
      const days = getEventDays(ev.startAt, ev.endAt);
      const registeredCount = records.filter(
        (r) =>
          (r.eventId === ev.id || r.eventName === ev.title) &&
          (r.status === "disetujui" || r.status === "selesai")
      ).length;
      for (const d of days) {
        const dayCheckins = checkins.filter(
          (c) => (c.eventId === ev.id || c.eventName === ev.title) && (c.dayNumber ?? 1) === d.dayNumber
        );
        const scannedCount = dayCheckins.filter((c) => c.checkinStatus === "valid").length;
        const rejectedCount = dayCheckins.filter((c) => c.checkinStatus === "ditolak").length;
        dayReports.push({
          eventId: ev.id,
          eventName: ev.title,
          dayNumber: d.dayNumber,
          dayLabel: d.label,
          registeredCount,
          scannedCount,
          notScannedCount: Math.max(0, registeredCount - scannedCount),
          rejectedCount,
        });
      }
    }
  }

  const bannerMsg = sp.saved
    ? "Data KIS One Day berhasil disimpan."
    : sp.updated
    ? "Status KIS One Day berhasil diperbarui."
    : sp.deleted
    ? "Data KIS One Day berhasil dihapus."
    : undefined;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">
          Offline Walk-In Registration · One-Stop Service
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
          Kartu Izin Start (KIS) One Day
        </h1>
        <p className="mt-2 text-[12.5px] text-white/45">
          Pelayanan pendaftaran langsung di lokasi event, persetujuan instan, penerbitan QR verifikasi, dan cetak kartu.
        </p>
      </div>

      <KisOneDayWorkspace
        initialTab={initialTab}
        isManager={isManager}
        bannerMsg={bannerMsg}
        events={events.map((e) => ({
          id: e.id,
          title: e.title,
          location: e.address || e.location || "-",
          startAt: e.startAt.toISOString(),
          endAt: e.endAt ? e.endAt.toISOString() : null,
          status: e.status,
        }))}
        records={records.map((r) => ({
          id: r.id,
          registrationNumber: r.registrationNumber,
          verifyToken: r.verifyToken,
          active: r.active,
          passCount: r._count.passes,
          fullName: r.fullName,
          nik: r.nik,
          phone: r.phone,
          birthPlace: r.birthPlace,
          birthDate: r.birthDate,
          gender: r.gender,
          institution: r.institution,
          purpose: r.purpose,
          eventId: r.eventId,
          eventDate: r.eventDate.toISOString(),
          eventName: r.eventName,
          eventLocation: r.eventLocation,
          notes: r.notes,
          photoUrl: r.photoUrl,
          status: r.status,
          registeredById: r.registeredById,
          registeredByName: r.registeredBy.name,
          approvedByName: r.approvedBy?.name ?? null,
          approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
          issuedAt: r.issuedAt ? r.issuedAt.toISOString() : null,
          printedAt: r.printedAt ? r.printedAt.toISOString() : null,
          printCount: r.printCount,
          createdAt: r.createdAt.toISOString(),
        }))}
        histories={histories.map((h) => ({
          id: h.id,
          registrationNumber: h.kisOneDay.registrationNumber,
          fullName: h.kisOneDay.fullName,
          eventName: h.kisOneDay.eventName,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          changedByName: h.changedByName,
          notes: h.notes,
          createdAt: h.createdAt.toISOString(),
        }))}
        stats={{
          todayCount,
          totalCount,
          approvedCount,
          printedCount,
          unfinishedCount,
          completedCount,
          unprintedCount,
        }}
        dailySeries={dailySeries}
        monthlySeries={monthlySeries}
        officerStats={officerStats}
        officers={officers}
        dayReports={dayReports}
        cardSettings={{
          cardSize: settings.kis_oneday_card_size || "id1",
          orgName: settings.kis_oneday_org_name || "IMI Provinsi Banten",
        }}
      />
    </div>
  );
}
