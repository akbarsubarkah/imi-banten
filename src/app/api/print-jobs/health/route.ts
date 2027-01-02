import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authenticatePrintDevice } from "@/lib/print-service";

export async function GET(req: Request) {
  const device = await authenticatePrintDevice(req);
  if (!device) {
    return NextResponse.json({ ok: false, error: "Unauthorized device" }, { status: 401 });
  }

  if (device.id !== "env-device") {
    await prisma.printDevice.update({
      where: { id: device.id },
      data: { lastSeenAt: new Date() },
    });
  }

  const queuedCount = await prisma.kisPrintJob.count({ where: { status: "queued" } });

  return NextResponse.json({
    ok: true,
    deviceName: device.name,
    queuedCount,
    serverTime: new Date().toISOString(),
  });
}
