import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";

const CreateJobSchema = z.object({
  registrationCode: z.string().min(3),
  mode: z.enum(["a4", "fold", "pvc"]),
  cropMarks: z.boolean().default(true),
  frontPngBase64: z.string().startsWith("data:image/png;base64,"),
  backPngBase64: z.string().startsWith("data:image/png;base64,"),
  cardDataJson: z.string().min(2),
  confirmReprint: z.boolean().optional().default(false),
});

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "registrations.write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const registrationCode = searchParams.get("registrationCode")?.trim();

  const [jobs, devices] = await Promise.all([
    prisma.kisPrintJob.findMany({
      where: registrationCode ? { registrationCode } : undefined,
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        registrationCode: true,
        kisNumber: true,
        participantName: true,
        mode: true,
        status: true,
        isReprint: true,
        officerName: true,
        officerRole: true,
        printerName: true,
        errorMessage: true,
        createdAt: true,
        printedAt: true,
      },
    }),
    prisma.printDevice.findMany({
      where: { active: true },
      orderBy: { lastSeenAt: "desc" },
      select: { id: true, name: true, printerName: true, lastSeenAt: true },
    }),
  ]);

  return NextResponse.json({ jobs, devices });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !can(user.role, "registrations.write")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload cetak tidak valid" }, { status: 400 });
  }

  const { registrationCode, mode, cropMarks, frontPngBase64, backPngBase64, cardDataJson, confirmReprint } = parsed.data;

  const reg = await prisma.registration.findUnique({
    where: { code: registrationCode.toUpperCase() },
    select: { id: true, code: true, kisNumber: true, name: true },
  });
  if (!reg || !reg.kisNumber) {
    return NextResponse.json({ error: "Data KIS belum terbit atau tidak ditemukan." }, { status: 404 });
  }

  const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000);
  const activeJob = await prisma.kisPrintJob.findFirst({
    where: {
      registrationCode: reg.code,
      status: { in: ["queued", "processing"] },
      createdAt: { gte: tenMinAgo },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true, createdAt: true },
  });

  if (activeJob) {
    return NextResponse.json(
      {
        error: "Permintaan cetak untuk KIS ini sedang dalam antrean atau diproses.",
        existingJobId: activeJob.id,
      },
      { status: 409 }
    );
  }

  const printedHistory = await prisma.kisPrintJob.findMany({
    where: { registrationCode: reg.code, status: "printed" },
    orderBy: { printedAt: "desc" },
    select: { id: true, printedAt: true, officerName: true },
  });

  if (printedHistory.length > 0 && !confirmReprint) {
    return NextResponse.json(
      {
        requiresReprintConfirm: true,
        printCount: printedHistory.length,
        lastPrintedAt: printedHistory[0]?.printedAt ?? null,
        lastOfficer: printedHistory[0]?.officerName ?? null,
      },
      { status: 409 }
    );
  }

  const job = await prisma.kisPrintJob.create({
    data: {
      registrationId: reg.id,
      registrationCode: reg.code,
      kisNumber: reg.kisNumber,
      participantName: reg.name,
      mode,
      cropMarks,
      status: "queued",
      isReprint: printedHistory.length > 0,
      frontPngBase64,
      backPngBase64,
      cardDataJson,
      officerId: user.id,
      officerName: user.name,
      officerRole: user.role,
    },
    select: {
      id: true,
      registrationCode: true,
      kisNumber: true,
      participantName: true,
      mode: true,
      status: true,
      isReprint: true,
      officerName: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ job }, { status: 201 });
}
