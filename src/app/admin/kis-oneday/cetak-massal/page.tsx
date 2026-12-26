import type { Metadata } from "next";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { KisOneDayA4Studio } from "@/components/admin/kis-oneday-a4-studio";
import type { OneDayCardProps } from "@/components/admin/kis-oneday-card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cetak Format A4 KIS One Day",
  robots: { index: false, follow: false },
};

export default async function PrintMassalKisOneDayPage({
  searchParams,
}: {
  searchParams: Promise<{ selected?: string }>;
}) {
  const user = await requireUser();
  const isManager = can(user.role, "kis_oneday.manage");
  if (!can(user.role, "kis_oneday.serve") && !isManager) {
    redirect("/admin?denied=1");
  }

  const sp = await searchParams;
  const initialSelectedIds = (sp.selected ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const [settings, events, records] = await Promise.all([
    getSettings(),
    prisma.event.findMany({
      where: { published: true },
      orderBy: { startAt: "desc" },
      select: { id: true, title: true },
      take: 40,
    }),
    prisma.kisOneDay.findMany({
      where: {
        ...(isManager ? {} : { registeredById: user.id }),
        registrationNumber: { not: null },
        status: { in: ["disetujui", "selesai"] },
      },
      orderBy: { createdAt: "desc" },
      take: 150,
      include: {
        registeredBy: { select: { name: true } },
        approvedBy: { select: { name: true } },
        passes: { orderBy: { dayNumber: "asc" } },
      },
    }),
  ]);

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://imibanten.brfx.my.id";
  const orgName = settings.kis_oneday_org_name || "IMI Provinsi Banten";

  const makeQr = (token: string, dayNumber: number) =>
    QRCode.toString(`${site}/verifikasi/oneday/${token}?day=${dayNumber}`, {
      type: "svg",
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0a1440", light: "#ffffff" },
    });

  const cards: OneDayCardProps[] = [];
  for (const r of records) {
    if (r.passes.length > 0) {
      for (const p of r.passes) {
        cards.push({
          id: `${r.id}-h${p.dayNumber}`,
          registrationNumber: p.passNumber,
          fullName: r.fullName,
          nik: r.nik,
          birthPlace: r.birthPlace,
          birthDate: r.birthDate,
          gender: r.gender,
          bloodType: r.bloodType,
          address: r.address,
          city: r.city,
          institution: r.institution,
          purpose: r.purpose,
          eventName: r.eventName,
          eventDate: r.eventDate.toISOString(),
          eventLocation: r.eventLocation,
          issuedAt: (r.issuedAt ?? r.createdAt).toISOString(),
          officerName: r.approvedBy?.name ?? r.registeredBy.name,
          orgName,
          photoUrl: r.photoUrl,
          qrSvg: await makeQr(p.verifyToken, p.dayNumber),
          status: r.status,
          printCount: r.printCount,
          dayNumber: p.dayNumber,
          dayDate: p.passDate.toISOString(),
        });
      }
    } else {
      cards.push({
        id: r.id,
        registrationNumber: r.registrationNumber!,
        fullName: r.fullName,
        nik: r.nik,
        birthPlace: r.birthPlace,
        birthDate: r.birthDate,
        gender: r.gender,
        bloodType: r.bloodType,
        address: r.address,
        city: r.city,
        institution: r.institution,
        purpose: r.purpose,
        eventName: r.eventName,
        eventDate: r.eventDate.toISOString(),
        eventLocation: r.eventLocation,
        issuedAt: (r.issuedAt ?? r.createdAt).toISOString(),
        officerName: r.approvedBy?.name ?? r.registeredBy.name,
        orgName,
        photoUrl: r.photoUrl,
        qrSvg: await makeQr(r.verifyToken, 1),
        status: r.status,
        printCount: r.printCount,
        dayNumber: 1,
        dayDate: r.eventDate.toISOString(),
      });
    }
  }

  // Cocokkan initialSelectedIds jika berasal dari id record utama
  const expandedSelectedIds = initialSelectedIds.flatMap((rawId) => {
    const matches = cards.filter((c) => c.id === rawId || c.id.startsWith(`${rawId}-h`)).map((c) => c.id);
    return matches;
  });

  return (
    <KisOneDayA4Studio
      cards={cards}
      events={events}
      initialSelectedIds={expandedSelectedIds}
    />
  );
}
