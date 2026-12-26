import { randomBytes } from "node:crypto";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { getEventDays } from "@/lib/kis-oneday";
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

  const [settings, initialRecord] = await Promise.all([
    getSettings(),
    prisma.kisOneDay.findUnique({
      where: { id },
      include: {
        registeredBy: { select: { name: true } },
        approvedBy: { select: { name: true } },
        passes: { orderBy: { dayNumber: "asc" } },
        event: { select: { startAt: true, endAt: true } },
      },
    }),
  ]);

  let record = initialRecord;
  if (!record || !record.registrationNumber) notFound();
  if (!isManager && record.registeredById !== user.id) {
    redirect("/admin/kis-oneday?denied=1");
  }

  // Jika peserta lama belum punya pass per-hari padahal event multi-hari, buatkan otomatis
  if (record.passes.length === 0) {
    const startAt = record.event?.startAt ?? record.eventDate;
    const endAt = record.event?.endAt ?? null;
    const eventDays = getEventDays(startAt, endAt);
    if (eventDays.length > 0) {
      for (const d of eventDays) {
        const passNumber = eventDays.length > 1 ? `${record.registrationNumber}-H${d.dayNumber}` : record.registrationNumber;
        await prisma.kisOneDayPass.upsert({
          where: { kisOneDayId_dayNumber: { kisOneDayId: record.id, dayNumber: d.dayNumber } },
          update: {},
          create: {
            kisOneDayId: record.id,
            dayNumber: d.dayNumber,
            passDate: d.date,
            passNumber,
            verifyToken: randomBytes(18).toString("base64url"),
            active: record.active,
          },
        });
      }
      record = (await prisma.kisOneDay.findUnique({
        where: { id },
        include: {
          registeredBy: { select: { name: true } },
          approvedBy: { select: { name: true } },
          passes: { orderBy: { dayNumber: "asc" } },
          event: { select: { startAt: true, endAt: true } },
        },
      }))!;
    }
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://imibanten.brfx.my.id";
  const cardSize: "idcard" | "id1" = settings.kis_oneday_card_size === "idcard" ? "idcard" : "id1";
  const orgName = settings.kis_oneday_org_name || "IMI Provinsi Banten";

  const makeQr = (token: string, dayNumber: number) =>
    QRCode.toString(`${site}/verifikasi/oneday/${token}?day=${dayNumber}`, {
      type: "svg",
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0a1440", light: "#ffffff" },
    });

  const cards =
    record.passes.length > 0
      ? await Promise.all(
          record.passes.map(async (p) => ({
            id: `${record.id}-h${p.dayNumber}`,
            registrationNumber: p.passNumber,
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
            eventLocation: record.eventLocation,
            issuedAt: (record.issuedAt ?? record.createdAt).toISOString(),
            officerName: record.approvedBy?.name ?? record.registeredBy.name,
            orgName,
            photoUrl: record.photoUrl,
            qrSvg: await makeQr(p.verifyToken, p.dayNumber),
            status: record.status,
            printCount: record.printCount,
            cardSize,
            dayNumber: p.dayNumber,
            dayDate: p.passDate.toISOString(),
          }))
        )
      : [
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
            eventLocation: record.eventLocation,
            issuedAt: (record.issuedAt ?? record.createdAt).toISOString(),
            officerName: record.approvedBy?.name ?? record.registeredBy.name,
            orgName,
            photoUrl: record.photoUrl,
            qrSvg: await makeQr(record.verifyToken, 1),
            status: record.status,
            printCount: record.printCount,
            cardSize,
            dayNumber: 1,
            dayDate: record.eventDate.toISOString(),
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
