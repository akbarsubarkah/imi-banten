import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (!can(user.role, "kis_oneday.serve") && !can(user.role, "kis_oneday.manage"))) {
    return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
  }

  const nik = (req.nextUrl.searchParams.get("nik") ?? "").replace(/\D/g, "");
  if (nik.length !== 16) {
    return NextResponse.json({ matches: [] });
  }

  const matches = await prisma.kisOneDay.findMany({
    where: { nik, status: { not: "dibatalkan" } },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      registrationNumber: true,
      fullName: true,
      eventName: true,
      status: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ matches });
}
