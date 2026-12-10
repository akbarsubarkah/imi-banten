import { prisma } from "./db";
import { canView } from "./rbac";

export type OperationalCounts = {
  pendaftaran: number;
  kis: number;
  mitra: number;
  pesan: number;
};

export type OperationalItem = {
  id: string;
  key: keyof OperationalCounts;
  tag: string;
  title: string;
  subtitle: string;
  href: string;
  createdAt: string;
};

export type OperationalNotifications = {
  counts: OperationalCounts;
  total: number;
  items: OperationalItem[];
};

const KIS_PENDING_WHERE = {
  AND: [
    { OR: [{ type: "kis" }, { code: { startsWith: "KIS-" } }] },
    {
      OR: [
        { paymentStatus: "menunggu-verifikasi" },
        { paymentStatus: "terverifikasi", kisNumber: null },
        { status: "baru" },
      ],
    },
  ],
};

export async function getOperationalNotifications(role: string): Promise<OperationalNotifications> {
  const allowEvent = canView(role, "pendaftaran");
  const allowKis = canView(role, "kis");
  const allowMitra = canView(role, "mitra");
  const allowPesan = canView(role, "pesan");

  const [
    eventCount,
    kisCount,
    mitraCount,
    pesanCount,
    latestEvents,
    latestKis,
    latestMitra,
    latestPesan,
  ] = await Promise.all([
    allowEvent ? prisma.registration.count({ where: { type: "event", status: "baru" } }) : Promise.resolve(0),
    allowKis ? prisma.registration.count({ where: KIS_PENDING_WHERE }) : Promise.resolve(0),
    allowMitra ? prisma.partnerApplication.count({ where: { status: "baru" } }) : Promise.resolve(0),
    allowPesan ? prisma.message.count({ where: { status: "baru" } }) : Promise.resolve(0),
    allowEvent
      ? prisma.registration.findMany({
          where: { type: "event", status: "baru" },
          orderBy: { createdAt: "desc" },
          take: 4,
          include: { event: { select: { title: true } } },
        })
      : Promise.resolve([]),
    allowKis
      ? prisma.registration.findMany({
          where: KIS_PENDING_WHERE,
          orderBy: { updatedAt: "desc" },
          take: 4,
        })
      : Promise.resolve([]),
    allowMitra
      ? prisma.partnerApplication.findMany({
          where: { status: "baru" },
          orderBy: { createdAt: "desc" },
          take: 4,
        })
      : Promise.resolve([]),
    allowPesan
      ? prisma.message.findMany({
          where: { status: "baru" },
          orderBy: { createdAt: "desc" },
          take: 4,
        })
      : Promise.resolve([]),
  ]);

  const items: OperationalItem[] = [
    ...latestEvents.map((r) => ({
      id: `evt-${r.id}`,
      key: "pendaftaran" as const,
      tag: "Event",
      title: r.name,
      subtitle: `${r.code} · ${r.event?.title ?? r.category ?? "Pendaftaran event baru"}`,
      href: `/admin/pendaftaran/${r.id}`,
      createdAt: r.createdAt.toISOString(),
    })),
    ...latestKis.map((k) => ({
      id: `kis-${k.id}`,
      key: "kis" as const,
      tag: "KIS",
      title: k.name,
      subtitle:
        k.paymentStatus === "menunggu-verifikasi"
          ? `${k.code} · Bukti transfer menunggu verifikasi`
          : k.paymentStatus === "terverifikasi" && !k.kisNumber
          ? `${k.code} · Pembayaran lunas, siap terbitkan KIS`
          : `${k.code} · Pengajuan KIS baru`,
      href: `/admin/kis?q=${encodeURIComponent(k.code)}`,
      createdAt: k.updatedAt.toISOString(),
    })),
    ...latestMitra.map((m) => ({
      id: `mitra-${m.id}`,
      key: "mitra" as const,
      tag: m.type === "sponsor" ? "Sponsor" : "UMKM",
      title: m.businessName,
      subtitle: `${m.code} · ${m.category}${m.packageTier ? ` · ${m.packageTier}` : ""}`,
      href: `/admin/mitra/${m.id}`,
      createdAt: m.createdAt.toISOString(),
    })),
    ...latestPesan.map((p) => ({
      id: `msg-${p.id}`,
      key: "pesan" as const,
      tag: "Pesan",
      title: p.name,
      subtitle: p.subject,
      href: `/admin/pesan/${p.id}`,
      createdAt: p.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  const counts: OperationalCounts = {
    pendaftaran: eventCount,
    kis: kisCount,
    mitra: mitraCount,
    pesan: pesanCount,
  };

  return {
    counts,
    total: eventCount + kisCount + mitraCount + pesanCount,
    items,
  };
}
