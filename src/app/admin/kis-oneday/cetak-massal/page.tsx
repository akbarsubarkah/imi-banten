import type { Metadata } from "next";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { KisOneDayA4Studio } from "@/components/admin/kis-oneday-a4-studio";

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
      },
    }),
  ]);

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://imibanten.brfx.my.id";
  const orgName = settings.kis_oneday_org_name || "IMI Provinsi Banten";

  const cards = await Promise.all(
    records.map(async (r) => {
      const verifyUrl = `${site}/verifikasi/oneday/${r.verifyToken}`;
      const qrSvg = await QRCode.toString(verifyUrl, {
        type: "svg",
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#0a1440", light: "#ffffff" },
      });
      return {
        id: r.id,
        registrationNumber: r.registrationNumber!,
        fullName: r.fullName,
        nik: r.nik,
        institution: r.institution,
        purpose: r.purpose,
        eventName: r.eventName,
        eventDate: r.eventDate.toISOString(),
        eventLocation: r.eventLocation,
        issuedAt: (r.issuedAt ?? r.createdAt).toISOString(),
        officerName: r.approvedBy?.name ?? r.registeredBy.name,
        orgName,
        photoUrl: r.photoUrl,
        qrSvg,
        status: r.status,
        printCount: r.printCount,
      };
    })
  );

  return (
    <KisOneDayA4Studio
      cards={cards}
      events={events}
      initialSelectedIds={initialSelectedIds}
    />
  );
}
