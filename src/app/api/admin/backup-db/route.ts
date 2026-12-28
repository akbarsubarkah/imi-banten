import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function serializeRows(rows: Record<string, unknown>[]) {
  return rows.map((r) => {
    const out: Record<string, unknown> = { ...r };
    for (const [k, v] of Object.entries(out)) {
      if (v instanceof Uint8Array || Buffer.isBuffer(v)) {
        out[k] = { __base64__: Buffer.from(v).toString("base64"), bytes: v.byteLength };
      }
    }
    return out;
  });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !user.active) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (user.role !== "super_admin") {
    return NextResponse.json({ error: "Hanya Admin Utama yang dapat mengunduh backup database." }, { status: 403 });
  }

  const [
    setting,
    users,
    article,
    event,
    club,
    athlete,
    achievement,
    championship,
    galleryItem,
    staff,
    document,
    message,
    registration,
    partnerApplication,
    storedFile,
    letter,
    auditLog,
    kisScanLog,
    kisOneDay,
    kisStatusHistory,
    kisPrintHistory,
    kisOneDayPass,
    kisCheckin,
    license,
  ] = await Promise.all([
    prisma.setting.findMany(),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        active: true,
        createdAt: true,
      },
    }),
    prisma.article.findMany(),
    prisma.event.findMany(),
    prisma.club.findMany(),
    prisma.athlete.findMany(),
    prisma.achievement.findMany(),
    prisma.championship.findMany(),
    prisma.galleryItem.findMany(),
    prisma.staff.findMany(),
    prisma.document.findMany(),
    prisma.message.findMany(),
    prisma.registration.findMany(),
    prisma.partnerApplication.findMany(),
    prisma.storedFile.findMany({ where: { NOT: { name: { startsWith: "__chunk__:" } } } }),
    prisma.letter.findMany(),
    prisma.auditLog.findMany(),
    prisma.kisScanLog.findMany(),
    prisma.kisOneDay.findMany(),
    prisma.kisStatusHistory.findMany(),
    prisma.kisPrintHistory.findMany(),
    prisma.kisOneDayPass.findMany(),
    prisma.kisCheckin.findMany(),
    prisma.license.findMany(),
  ]);

  const now = new Date();
  const ymd = now.toISOString().slice(0, 10);
  const payload = {
    meta: {
      exportedAt: now.toISOString(),
      exportedBy: user.email,
      source: process.env.VERCEL === "1" ? "neon-postgresql-production" : "local-database",
    },
    tables: {
      setting,
      user: users,
      article,
      event,
      club,
      athlete,
      achievement,
      championship,
      galleryItem,
      staff,
      document,
      message,
      registration,
      partnerApplication,
      storedFile: serializeRows(storedFile as unknown as Record<string, unknown>[]),
      letter,
      auditLog,
      kisScanLog,
      kisOneDay,
      kisStatusHistory,
      kisPrintHistory,
      kisOneDayPass,
      kisCheckin,
      license,
    },
  };

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "export",
    entity: "database_backup",
    detail: `Mengunduh backup lengkap database (${ymd})`,
  });

  const json = JSON.stringify(payload, null, 2);
  return new NextResponse(json, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="backup-db-imi-banten-${ymd}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
