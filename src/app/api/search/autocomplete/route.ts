import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can, canView } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export type AutocompleteIcon =
  | "news"
  | "event"
  | "trophy"
  | "staff"
  | "kis"
  | "oneday"
  | "officer"
  | "scan"
  | "partner"
  | "letter"
  | "message"
  | "user"
  | "club";

export type AutocompleteItem = {
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  icon: AutocompleteIcon;
  href?: string;
  value: string;
};

const MAX_ITEMS = 10;

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  const scope = (sp.get("scope") ?? "site_global").trim();

  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }

  const items: AutocompleteItem[] = [];

  try {
    /* -------------------------- PUBLIC SCOPES -------------------------- */
    if (scope === "site_global" || scope === "berita") {
      const articles = await prisma.article.findMany({
        where: {
          published: true,
          OR: [{ title: { contains: q } }, { category: { contains: q } }, { excerpt: { contains: q } }],
        },
        orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
        take: scope === "berita" ? 10 : 4,
        select: { id: true, title: true, slug: true, category: true },
      });
      for (const a of articles) {
        items.push({
          id: `art-${a.id}`,
          title: a.title,
          subtitle: a.category,
          category: "Berita",
          icon: "news",
          href: `/berita/${a.slug}`,
          value: a.title,
        });
      }
    }

    if (scope === "site_global") {
      const [events, championships, staff, clubs] = await Promise.all([
        prisma.event.findMany({
          where: {
            published: true,
            OR: [{ title: { contains: q } }, { location: { contains: q } }, { category: { contains: q } }],
          },
          orderBy: { startAt: "desc" },
          take: 3,
          select: { id: true, title: true, slug: true, location: true, category: true },
        }),
        prisma.championship.findMany({
          where: {
            published: true,
            OR: [{ title: { contains: q } }, { location: { contains: q } }, { category: { contains: q } }],
          },
          orderBy: { date: "desc" },
          take: 2,
          select: { id: true, title: true, slug: true, category: true, location: true },
        }),
        prisma.staff.findMany({
          where: {
            published: true,
            OR: [{ name: { contains: q } }, { position: { contains: q } }, { bidang: { contains: q } }],
          },
          orderBy: { order: "asc" },
          take: 3,
          select: { id: true, name: true, slug: true, position: true, bidang: true },
        }),
        prisma.club.findMany({
          where: {
            published: true,
            OR: [{ name: { contains: q } }, { city: { contains: q } }, { chairman: { contains: q } }],
          },
          orderBy: { name: "asc" },
          take: 2,
          select: { id: true, name: true, city: true },
        }),
      ]);

      for (const e of events) {
        items.push({
          id: `evt-${e.id}`,
          title: e.title,
          subtitle: [e.category, e.location].filter(Boolean).join(" · "),
          category: "Agenda",
          icon: "event",
          href: `/agenda/${e.slug}`,
          value: e.title,
        });
      }
      for (const c of championships) {
        items.push({
          id: `cmp-${c.id}`,
          title: c.title,
          subtitle: [c.category, c.location].filter(Boolean).join(" · "),
          category: "Hasil Kejuaraan",
          icon: "trophy",
          href: `/hasil/${c.slug}`,
          value: c.title,
        });
      }
      for (const s of staff) {
        items.push({
          id: `stf-${s.id}`,
          title: s.name,
          subtitle: [s.position, s.bidang].filter(Boolean).join(" · "),
          category: "Pengurus",
          icon: "staff",
          href: `/profil/pengurus/${s.slug}`,
          value: s.name,
        });
      }
      for (const cl of clubs) {
        items.push({
          id: `clb-${cl.id}`,
          title: cl.name,
          subtitle: cl.city,
          category: "Klub",
          icon: "club",
          href: `/profil`,
          value: cl.name,
        });
      }

      return NextResponse.json({ items: items.slice(0, MAX_ITEMS) });
    }

    if (scope === "berita") {
      return NextResponse.json({ items: items.slice(0, MAX_ITEMS) });
    }

    /* -------------------------- ADMIN SCOPES --------------------------- */
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ items: [] }, { status: 401 });
    }

    const pushKis = async (limit: number) => {
      if (!canView(user.role, "kis") && !can(user.role, "registrations.write")) return;
      const rows = await prisma.registration.findMany({
        where: {
          AND: [
            { OR: [{ type: "kis" }, { code: { startsWith: "KIS-" } }] },
            {
              OR: [
                { code: { contains: q } },
                { kisNumber: { contains: q } },
                { name: { contains: q } },
                { nik: { contains: q } },
                { club: { contains: q } },
                { category: { contains: q } },
                { email: { contains: q } },
              ],
            },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        select: { id: true, code: true, kisNumber: true, name: true, category: true, club: true, paymentStatus: true },
      });
      for (const r of rows) {
        items.push({
          id: `kis-${r.id}`,
          title: r.kisNumber ? `${r.name} (${r.kisNumber})` : `${r.name} (${r.code})`,
          subtitle: [r.category, r.club, r.paymentStatus].filter(Boolean).join(" · "),
          category: "KIS Tahunan",
          icon: "kis",
          href: `/admin/kis/${r.id}`,
          value: r.kisNumber ?? r.code ?? r.name,
        });
      }
    };

    const pushKisOneDay = async (limit: number) => {
      if (!can(user.role, "kis_oneday.manage") && !can(user.role, "kis_oneday.serve")) return;
      const canManage = can(user.role, "kis_oneday.manage");
      const rows = await prisma.kisOneDay.findMany({
        where: {
          AND: [
            ...(canManage ? [] : [{ registeredById: user.id }]),
            {
              OR: [
                { registrationNumber: { contains: q } },
                { fullName: { contains: q } },
                { nik: { contains: q } },
                { eventName: { contains: q } },
                { institution: { contains: q } },
              ],
            },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        select: { id: true, registrationNumber: true, fullName: true, eventName: true, status: true },
      });
      for (const r of rows) {
        items.push({
          id: `od-${r.id}`,
          title: r.registrationNumber ? `${r.fullName} (${r.registrationNumber})` : r.fullName,
          subtitle: [r.eventName, r.status].filter(Boolean).join(" · "),
          category: "KIS One Day",
          icon: "oneday",
          href: `/admin/kis-oneday?tab=data`,
          value: r.registrationNumber ?? r.fullName,
        });
      }
    };

    const pushPetugas = async (limit: number) => {
      if (!can(user.role, "officers.manage")) return;
      const [officers, scans, oneDayScans] = await Promise.all([
        prisma.user.findMany({
          where: {
            role: "petugas_scan_kis",
            OR: [{ name: { contains: q } }, { username: { contains: q } }, { email: { contains: q } }],
          },
          take: 3,
          select: { id: true, name: true, username: true, active: true },
        }),
        prisma.kisScanLog.findMany({
          where: {
            OR: [
              { kisNumber: { contains: q } },
              { participantName: { contains: q } },
              { eventName: { contains: q } },
              { officerName: { contains: q } },
            ],
          },
          orderBy: { scannedAt: "desc" },
          take: limit,
          select: { id: true, kisNumber: true, participantName: true, eventName: true, result: true },
        }),
        prisma.kisCheckin.findMany({
          where: {
            OR: [
              { registrationNumber: { contains: q } },
              { participantName: { contains: q } },
              { eventName: { contains: q } },
              { scannerName: { contains: q } },
            ],
          },
          orderBy: { checkinTime: "desc" },
          take: limit,
          select: { id: true, registrationNumber: true, participantName: true, eventName: true, checkinStatus: true },
        }),
      ]);

      for (const o of officers) {
        items.push({
          id: `off-${o.id}`,
          title: o.name,
          subtitle: `@${o.username ?? "-"} · ${o.active ? "Aktif" : "Nonaktif"}`,
          category: "Petugas",
          icon: "officer",
          href: `/admin/petugas`,
          value: o.name,
        });
      }
      for (const s of scans) {
        items.push({
          id: `scn-${s.id}`,
          title: `${s.participantName} (${s.kisNumber})`,
          subtitle: `${s.eventName} · ${s.result.toUpperCase()}`,
          category: "Pemeriksaan Tahunan",
          icon: "scan",
          href: `/admin/petugas`,
          value: s.kisNumber,
        });
      }
      for (const c of oneDayScans) {
        items.push({
          id: `chk-${c.id}`,
          title: `${c.participantName} (${c.registrationNumber})`,
          subtitle: `${c.eventName} · ${c.checkinStatus.toUpperCase()}`,
          category: "Pemeriksaan One Day",
          icon: "scan",
          href: `/admin/petugas`,
          value: c.registrationNumber,
        });
      }
    };

    const pushResource = async (resKey: string, limit: number) => {
      if (resKey === "pengguna" && user.role !== "super_admin") return;
      if (resKey === "persuratan" && !can(user.role, "letters.write")) return;
      if (resKey !== "pengguna" && resKey !== "persuratan" && !canView(user.role, resKey)) return;

      if (resKey === "berita") {
        const rows = await prisma.article.findMany({
          where: { OR: [{ title: { contains: q } }, { category: { contains: q } }] },
          orderBy: { updatedAt: "desc" },
          take: limit,
          select: { id: true, title: true, category: true },
        });
        for (const r of rows) {
          items.push({ id: `adm-art-${r.id}`, title: r.title, subtitle: r.category, category: "Berita", icon: "news", href: `/admin/berita/${r.id}`, value: r.title });
        }
      } else if (resKey === "agenda") {
        const rows = await prisma.event.findMany({
          where: { OR: [{ title: { contains: q } }, { location: { contains: q } }, { category: { contains: q } }] },
          orderBy: { startAt: "desc" },
          take: limit,
          select: { id: true, title: true, location: true, category: true },
        });
        for (const r of rows) {
          items.push({ id: `adm-evt-${r.id}`, title: r.title, subtitle: [r.category, r.location].filter(Boolean).join(" · "), category: "Agenda", icon: "event", href: `/admin/agenda/${r.id}`, value: r.title });
        }
      } else if (resKey === "galeri") {
        const rows = await prisma.galleryItem.findMany({
          where: { OR: [{ title: { contains: q } }, { category: { contains: q } }] },
          orderBy: { createdAt: "desc" },
          take: limit,
          select: { id: true, title: true, category: true },
        });
        for (const r of rows) {
          items.push({ id: `adm-med-${r.id}`, title: r.title, subtitle: r.category, category: "Galeri", icon: "news", href: `/admin/galeri/${r.id}`, value: r.title });
        }
      } else if (resKey === "hasil") {
        const rows = await prisma.championship.findMany({
          where: { OR: [{ title: { contains: q } }, { location: { contains: q } }, { category: { contains: q } }] },
          orderBy: { date: "desc" },
          take: limit,
          select: { id: true, title: true, category: true, location: true },
        });
        for (const r of rows) {
          items.push({ id: `adm-cmp-${r.id}`, title: r.title, subtitle: [r.category, r.location].filter(Boolean).join(" · "), category: "Hasil Kejuaraan", icon: "trophy", href: `/admin/hasil/${r.id}`, value: r.title });
        }
      } else if (resKey === "pengurus") {
        const rows = await prisma.staff.findMany({
          where: { OR: [{ name: { contains: q } }, { position: { contains: q } }, { bidang: { contains: q } }] },
          orderBy: { order: "asc" },
          take: limit,
          select: { id: true, name: true, position: true, bidang: true },
        });
        for (const r of rows) {
          items.push({ id: `adm-stf-${r.id}`, title: r.name, subtitle: [r.position, r.bidang].filter(Boolean).join(" · "), category: "Pengurus", icon: "staff", href: `/admin/pengurus/${r.id}`, value: r.name });
        }
      } else if (resKey === "mitra") {
        const rows = await prisma.partnerApplication.findMany({
          where: { OR: [{ code: { contains: q } }, { businessName: { contains: q } }, { contactName: { contains: q } }, { city: { contains: q } }] },
          orderBy: { createdAt: "desc" },
          take: limit,
          select: { id: true, code: true, businessName: true, type: true, status: true },
        });
        for (const r of rows) {
          items.push({ id: `adm-mtr-${r.id}`, title: `${r.businessName} (${r.code})`, subtitle: `${r.type.toUpperCase()} · ${r.status}`, category: "Sponsor & UMKM", icon: "partner", href: `/admin/mitra/${r.id}`, value: r.businessName });
        }
      } else if (resKey === "pesan") {
        const rows = await prisma.message.findMany({
          where: { OR: [{ name: { contains: q } }, { subject: { contains: q } }, { email: { contains: q } }] },
          orderBy: { createdAt: "desc" },
          take: limit,
          select: { id: true, name: true, subject: true, status: true },
        });
        for (const r of rows) {
          items.push({ id: `adm-msg-${r.id}`, title: r.subject, subtitle: `${r.name} · ${r.status}`, category: "Pesan Masuk", icon: "message", href: `/admin/pesan/${r.id}`, value: r.subject });
        }
      } else if (resKey === "persuratan") {
        const rows = await prisma.letter.findMany({
          where: { OR: [{ letterNumber: { contains: q } }, { subject: { contains: q } }, { recipient: { contains: q } }, { sender: { contains: q } }] },
          orderBy: { letterDate: "desc" },
          take: limit,
          select: { id: true, letterNumber: true, subject: true, type: true },
        });
        for (const r of rows) {
          items.push({ id: `adm-ltr-${r.id}`, title: `${r.letterNumber} — ${r.subject}`, subtitle: r.type, category: "Persuratan", icon: "letter", href: `/admin/persuratan/${r.id}`, value: r.letterNumber });
        }
      } else if (resKey === "pengguna") {
        const rows = await prisma.user.findMany({
          where: { OR: [{ name: { contains: q } }, { email: { contains: q } }, { username: { contains: q } }, { role: { contains: q } }] },
          orderBy: { createdAt: "desc" },
          take: limit,
          select: { id: true, name: true, email: true, role: true },
        });
        for (const r of rows) {
          items.push({ id: `adm-usr-${r.id}`, title: r.name, subtitle: `${r.email} · ${r.role}`, category: "Pengguna", icon: "user", href: `/admin/pengguna/${r.id}`, value: r.name });
        }
      }
    };

    if (scope === "kis") {
      await pushKis(10);
    } else if (scope === "kis_oneday") {
      await pushKisOneDay(10);
    } else if (scope === "petugas") {
      await pushPetugas(5);
    } else if (scope.startsWith("resource:")) {
      await pushResource(scope.slice("resource:".length), 10);
    } else if (scope === "admin_global") {
      await Promise.all([
        pushKis(3),
        pushKisOneDay(3),
        pushPetugas(2),
        pushResource("agenda", 2),
        pushResource("berita", 2),
        pushResource("pengurus", 2),
        pushResource("mitra", 2),
        pushResource("persuratan", 2),
      ]);
    }

    return NextResponse.json({ items: items.slice(0, MAX_ITEMS) });
  } catch (err) {
    console.error("[autocomplete]", err);
    return NextResponse.json({ items: [] });
  }
}
