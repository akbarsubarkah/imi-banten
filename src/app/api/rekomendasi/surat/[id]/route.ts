import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canView } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const app = await prisma.recommendationApplication.findUnique({
    where: { id },
    select: { id: true, status: true, finalPdfFileId: true, letterNumber: true },
  });

  if (!app || !app.finalPdfFileId) {
    return new NextResponse("Not found", { status: 404 });
  }

  if (app.status !== "final") {
    const user = await getCurrentUser();
    if (!user || !canView(user.role, "rekomendasi")) {
      return new NextResponse("Forbidden", { status: 403 });
    }
  }

  const doc = await prisma.recommendationDocument.findUnique({
    where: { id: app.finalPdfFileId },
  });
  if (!doc) return new NextResponse("Not found", { status: 404 });

  const download = req.nextUrl.searchParams.get("download") === "1";
  const safeName = doc.fileName.replace(/"/g, "");

  return new NextResponse(new Uint8Array(doc.data), {
    status: 200,
    headers: {
      "Content-Type": doc.mimeType || "application/pdf",
      "Content-Length": String(doc.size),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
      "Cache-Control": app.status === "final" ? "public, max-age=3600" : "private, no-store",
    },
  });
}
