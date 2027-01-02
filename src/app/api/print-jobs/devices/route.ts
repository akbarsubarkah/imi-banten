import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { generateDeviceToken, hashDeviceToken } from "@/lib/print-service";

const CreateDeviceSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "registrations.write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const devices = await prisma.printDevice.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      printerName: true,
      active: true,
      lastSeenAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ devices });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "registrations.write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateDeviceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Nama perangkat tidak valid" }, { status: 400 });
  }

  const plainToken = generateDeviceToken();
  const device = await prisma.printDevice.create({
    data: {
      name: parsed.data.name,
      tokenHash: hashDeviceToken(plainToken),
      active: true,
    },
    select: {
      id: true,
      name: true,
      active: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ device, plainToken }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "registrations.write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "ID perangkat wajib diisi" }, { status: 400 });
  }

  await prisma.printDevice.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
