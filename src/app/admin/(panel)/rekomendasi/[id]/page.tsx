import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can, canView } from "@/lib/rbac";
import {
  RecommendationAppDetail,
  type AdminRecAppDetailData,
} from "@/components/admin/recommendation-app-detail";

export const dynamic = "force-dynamic";

export default async function AdminRekomendasiDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  if (!canView(user.role, "rekomendasi")) {
    redirect("/admin?denied=1");
  }

  const { id } = await params;
  const app = await prisma.recommendationApplication.findUnique({
    where: { id },
    include: {
      documents: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          docType: true,
          fileName: true,
          mimeType: true,
          size: true,
          isRevision: true,
          uploadedBy: true,
          createdAt: true,
        },
      },
      history: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!app) notFound();

  const detail: AdminRecAppDetailData = {
    id: app.id,
    registrationNumber: app.registrationNumber,
    applicantName: app.applicantName,
    applicantWhatsapp: app.applicantWhatsapp,
    applicantEmail: app.applicantEmail,
    organizationName: app.organizationName,
    applicantPosition: app.applicantPosition,
    eventName: app.eventName,
    eventType: app.eventType,
    eventTheme: app.eventTheme,
    organizerName: app.organizerName,
    startDate: app.startDate.toISOString(),
    endDate: app.endDate.toISOString(),
    eventLocation: app.eventLocation,
    eventAddress: app.eventAddress,
    eventDescription: app.eventDescription,
    status: app.status,
    adminNote: app.adminNote,
    rejectionReason: app.rejectionReason,
    submittedAt: app.submittedAt?.toISOString() ?? null,
    createdAt: app.createdAt.toISOString(),
    letterNumber: app.letterNumber,
    letterDate: app.letterDate?.toISOString() ?? null,
    letterSubject: app.letterSubject,
    publishMethod: app.publishMethod,
    finalPdfFileId: app.finalPdfFileId,
    recommendationId: app.recommendationId,
    finalizedByName: app.finalizedByName,
    finalizedAt: app.finalizedAt?.toISOString() ?? null,
    documents: app.documents.map((d) => ({
      ...d,
      createdAt: d.createdAt.toISOString(),
    })),
    history: app.history.map((h) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      note: h.note,
      actorName: h.actorName,
      actorRole: h.actorRole,
      createdAt: h.createdAt.toISOString(),
    })),
  };

  return (
    <RecommendationAppDetail
      app={detail}
      canExamine={can(user.role, "recommendations.write")}
      canApprove={can(user.role, "recommendations.approve")}
      canFinalize={can(user.role, "recommendations.finalize")}
      canCorrectFinal={user.role === "super_admin" || user.role === "admin"}
    />
  );
}
