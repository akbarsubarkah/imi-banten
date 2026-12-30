import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canView } from "@/lib/rbac";
import { normalizeWaDigits } from "@/lib/rekomendasi";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id) return new NextResponse("Not found", { status: 404 });

  const doc = await prisma.recommendationDocument.findUnique({
    where: { id },
    include: {
      application: {
        select: {
          status: true,
          registrationNumber: true,
          applicantWhatsapp: true,
        },
      },
    },
  });

  if (!doc) return new NextResponse("Not found", { status: 404 });

  const isPublicFinal =
    doc.docType === "surat_final" && doc.application.status === "final";

  if (!isPublicFinal) {
    const user = await getCurrentUser();
    const isAuthorizedAdmin = Boolean(user && canView(user.role, "rekomendasi"));

    if (!isAuthorizedAdmin) {
      const reg = (req.nextUrl.searchParams.get("reg") ?? "").trim().toUpperCase();
      const wa = normalizeWaDigits(req.nextUrl.searchParams.get("wa") ?? "");
      const matchesApplicant =
        Boolean(reg && wa) &&
        reg === doc.application.registrationNumber.toUpperCase() &&
        wa === normalizeWaDigits(doc.application.applicantWhatsapp);

      if (!matchesApplicant) {
        return new NextResponse("Forbidden", { status: 403 });
      }
    }
  }

  const download = req.nextUrl.searchParams.get("download") === "1";
  const safeName = doc.fileName.replace(/"/g, "");

  return new NextResponse(new Uint8Array(doc.data), {
    status: 200,
    headers: {
      "Content-Type": doc.mimeType || "application/octet-stream",
      "Content-Length": String(doc.size),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
      "Cache-Control": isPublicFinal ? "public, max-age=3600" : "private, no-store",
    },
  });
}
