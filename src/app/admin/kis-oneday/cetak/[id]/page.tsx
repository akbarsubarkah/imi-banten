import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { KisOneDayPrintStudio } from "@/components/admin/kis-oneday-print";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cetak Kartu KIS One Day",
  robots: { index: false, follow: false },
};

export default async function PrintKisOneDayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ issued?: string }>;
}) {
  const user = await requireUser();
  const isManager = can(user.role, "kis_oneday.manage");
  if (!can(user.role, "kis_oneday.serve") && !isManager) {
    redirect("/admin?denied=1");
  }

  const { id } = await params;
  const sp = await searchParams;

  const [settings, record] = await Promise.all([
    getSettings(),
    prisma.kisOneDay.findUnique({
      where: { id },
      include: {
        registeredBy: { select: { name: true } },
        approvedBy: { select: { name: true } },
        event: { select: { startAt: true, endAt: true } },
      },
    }),
  ]);

  if (!record || !record.registrationNumber) notFound();
  if (!isManager && record.registeredById !== user.id) {
    redirect("/admin/kis-oneday?denied=1");
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://imibanten.brfx.my.id";
  const cardSize: "idcard" | "id1" = settings.kis_oneday_card_size === "idcard" ? "idcard" : "id1";
  const orgName = settings.kis_oneday_org_name || "IMI Provinsi Banten";

  const qrSvg = await QRCode.toString(`${site}/verifikasi/oneday/${record.verifyToken}`, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0a1440", light: "#ffffff" },
  });

  const cards = [
    {
      id: record.id,
      registrationNumber: record.registrationNumber!,
      fullName: record.fullName,
      nik: record.nik,
      birthPlace: record.birthPlace,
      birthDate: record.birthDate,
      gender: record.gender,
      bloodType: record.bloodType,
      address: record.address,
      city: record.city,
      institution: record.institution,
      purpose: record.purpose,
      eventName: record.eventName,
      eventDate: record.eventDate.toISOString(),
      eventEndDate: record.event?.endAt?.toISOString() ?? null,
      eventLocation: record.eventLocation,
      issuedAt: (record.issuedAt ?? record.createdAt).toISOString(),
      officerName: record.approvedBy?.name ?? record.registeredBy.name,
      orgName,
      photoUrl: record.photoUrl,
      qrSvg,
      status: record.status,
      printCount: record.printCount,
      cardSize,
      dayDate: (record.event?.startAt ?? record.eventDate).toISOString(),
    },
  ];

  return (
    <KisOneDayPrintStudio
      recordId={record.id}
      justIssued={sp.issued === "1"}
      cards={cards}
    />
  );
}
