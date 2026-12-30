import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can, canView } from "@/lib/rbac";
import {
  RecommendationAppList,
  type AdminRecAppRow,
  type AdminRecStats,
} from "@/components/admin/recommendation-app-list";

export const dynamic = "force-dynamic";

const ROMAN_MONTHS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export default async function RecommendationsPage() {
  const user = await requireUser();
  if (!canView(user.role, "rekomendasi")) {
    redirect("/admin?denied=1");
  }

  const [apps, rows] = await Promise.all([
    prisma.recommendationApplication.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { documents: true } },
      },
    }),
    prisma.recommendation.findMany({
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const stats: AdminRecStats = {
    total: apps.length,
    baru: apps.filter((a) => a.status === "menunggu_pemeriksaan").length,
    sedangDiperiksa: apps.filter((a) => a.status === "sedang_diperiksa").length,
    menungguPersetujuan: apps.filter((a) => a.status === "menunggu_persetujuan").length,
    perluRevisi: apps.filter((a) => a.status === "perlu_revisi").length,
    disetujui: apps.filter((a) => a.status === "disetujui").length,
    ditolak: apps.filter((a) => a.status === "ditolak").length,
    final: apps.filter((a) => a.status === "final").length,
  };

  const applications: AdminRecAppRow[] = apps.map((a) => ({
    id: a.id,
    registrationNumber: a.registrationNumber,
    applicantName: a.applicantName,
    applicantWhatsapp: a.applicantWhatsapp,
    organizationName: a.organizationName,
    eventName: a.eventName,
    eventType: a.eventType,
    organizerName: a.organizerName,
    startDate: a.startDate.toISOString(),
    endDate: a.endDate.toISOString(),
    eventLocation: a.eventLocation,
    status: a.status,
    letterNumber: a.letterNumber,
    finalPdfFileId: a.finalPdfFileId,
    recommendationId: a.recommendationId,
    submittedAt: a.submittedAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
    docCount: a._count.documents,
  }));

  const now = new Date();
  const year = now.getFullYear();
  const romanMonth = ROMAN_MONTHS[now.getMonth()] ?? "I";
  const seq = String(rows.length + 1).padStart(3, "0");
  const suggestedLetterNumber = `${seq}/IMI-BTN/REK/${romanMonth}/${year}`;

  const templateItems = rows.map((r) => ({
    id: r.id,
    letterNumber: r.letterNumber,
    issuedDate: r.issuedDate.toISOString().slice(0, 10),
    issuedPlace: r.issuedPlace,
    status: r.status,
    eventName: r.eventName,
    eventDaysDate: r.eventDaysDate,
    eventTime: r.eventTime,
    eventLocation: r.eventLocation,
    organizerName: r.organizerName,
    requestLetterNo: r.requestLetterNo,
    requestSubject: r.requestSubject,
    clubName: r.clubName,
    tktNumber: r.tktNumber,
    ioLicenseNumber: r.ioLicenseNumber,
    ocName: r.ocName,
    ocKta: r.ocKta,
    ocAddress: r.ocAddress,
    rcName: r.rcName,
    rcKta: r.rcKta,
    rcLicense: r.rcLicense,
    rcAddress: r.rcAddress,
    secName: r.secName,
    secKta: r.secKta,
    secLicense: r.secLicense,
    secAddress: r.secAddress,
    scrutName: r.scrutName,
    scrutKta: r.scrutKta,
    scrutLicense: r.scrutLicense,
    scrutAddress: r.scrutAddress,
    juryName: r.juryName,
    juryKta: r.juryKta,
    juryLicense: r.juryLicense,
    juryProvince: r.juryProvince,
    notes: r.notes,
    ccList: r.ccList,
  }));

  return (
    <RecommendationAppList
      applications={applications}
      stats={stats}
      templateItems={templateItems}
      suggestedLetterNumber={suggestedLetterNumber}
      canEditFinal={user.role === "super_admin"}
      canManageTemplates={can(user.role, "recommendations.write")}
    />
  );
}
