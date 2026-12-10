import { headers } from "next/headers";
import { prisma } from "./db";

export async function logAudit(input: {
  userId?: string | null;
  userName: string;
  action: string;
  entity: string;
  entityId?: string | null;
  detail?: string | null;
}) {
  let ip: string | null = null;
  try {
    const h = await headers();
    ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
  } catch {
    ip = null;
  }
  try {
    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        userName: input.userName,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        detail: input.detail ?? null,
        ip,
      },
    });
  } catch {
    // Audit log tidak boleh memblokir alur utama.
  }
}
