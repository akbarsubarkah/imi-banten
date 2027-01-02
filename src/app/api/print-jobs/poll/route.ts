import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authenticatePrintDevice } from "@/lib/print-service";

export async function GET(req: Request) {
  const device = await authenticatePrintDevice(req);
  if (!device) {
    return NextResponse.json({ error: "Unauthorized device" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const printerName = searchParams.get("printer")?.trim() || null;

  if (device.id !== "env-device") {
    await prisma.printDevice.update({
      where: { id: device.id },
      data: {
        lastSeenAt: new Date(),
        ...(printerName ? { printerName } : {}),
      },
    });
  }

  const nextJob = await prisma.kisPrintJob.findFirst({
    where: { status: "queued" },
    orderBy: { createdAt: "asc" },
  });

  let claimedJob = null;
  if (nextJob) {
    const updated = await prisma.kisPrintJob.updateMany({
      where: { id: nextJob.id, status: "queued" },
      data: {
        status: "processing",
        claimedAt: new Date(),
        deviceId: device.id,
        attempts: { increment: 1 },
      },
    });
    if (updated.count === 1) {
      claimedJob = {
        id: nextJob.id,
        registrationCode: nextJob.registrationCode,
        kisNumber: nextJob.kisNumber,
        participantName: nextJob.participantName,
        mode: nextJob.mode,
        cropMarks: nextJob.cropMarks,
        isReprint: nextJob.isReprint,
        frontPngBase64: nextJob.frontPngBase64,
        backPngBase64: nextJob.backPngBase64,
        officerName: nextJob.officerName,
        officerRole: nextJob.officerRole,
        createdAt: nextJob.createdAt,
      };
    }
  }

  const [queuedCount, recentJobs] = await Promise.all([
    prisma.kisPrintJob.count({ where: { status: "queued" } }),
    prisma.kisPrintJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        registrationCode: true,
        kisNumber: true,
        participantName: true,
        mode: true,
        status: true,
        isReprint: true,
        officerName: true,
        printerName: true,
        errorMessage: true,
        createdAt: true,
        printedAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    device: { id: device.id, name: device.name },
    job: claimedJob,
    queuedCount,
    recentJobs,
  });
}
