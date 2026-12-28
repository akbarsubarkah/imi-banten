import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { RecommendationManager } from "@/components/admin/recommendation-manager";

export const dynamic = "force-dynamic";

const ROMAN_MONTHS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export default async function RecommendationsPage() {
  const user = await requireUser();
  if (!can(user.role, "recommendations.write")) {
    redirect("/admin?denied=1");
  }

  const rows = await prisma.recommendation.findMany({
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  const year = now.getFullYear();
  const romanMonth = ROMAN_MONTHS[now.getMonth()] ?? "I";
  const seq = String(rows.length + 1).padStart(3, "0");
  const suggestedLetterNumber = `${seq}/IMI-BTN/REK/${romanMonth}/${year}`;

  const initialItems = rows.map((r) => ({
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
    <RecommendationManager
      initialItems={initialItems}
      suggestedLetterNumber={suggestedLetterNumber}
      canEditFinal={user.role === "super_admin"}
    />
  );
}
