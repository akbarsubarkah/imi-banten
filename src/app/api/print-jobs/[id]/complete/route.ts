import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { authenticatePrintDevice } from "@/lib/print-service";

const CompleteSchema = z.object({
  status: z.enum(["printed", "failed"]),
  printerName: z.string().optional(),
  errorMessage: z.string().optional(),
});

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const device = await authenticatePrintDevice(req);
  if (!device) {
    return NextResponse.json({ error: "Unauthorized device" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = CompleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const job = await prisma.kisPrintJob.update({
    where: { id },
    data: {
      status: parsed.data.status,
      printerName: parsed.data.printerName ?? null,
      errorMessage: parsed.data.errorMessage ?? null,
      printedAt: parsed.data.status === "printed" ? new Date() : null,
    },
    select: {
      id: true,
      status: true,
      kisNumber: true,
      printedAt: true,
      printerName: true,
    },
  });

  return NextResponse.json({ job });
}
