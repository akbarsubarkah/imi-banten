import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id?.replace(/\.[a-z0-9]{1,8}$/i, "") ?? "";
  if (!cleanId || cleanId.length > 64) {
    return new NextResponse("Not found", { status: 404 });
  }

  const file = await prisma.storedFile.findUnique({ where: { id: cleanId } });
  if (!file) {
    return new NextResponse("Not found", { status: 404 });
  }

  const bytes = new Uint8Array(file.data);
  const total = bytes.byteLength;
  const safeName = file.name.replace(/"/g, "");
  const rangeHeader = req.headers.get("range");

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startRaw, endRaw] = rangeHeader.replace("bytes=", "").split("-");
    const start = Number.parseInt(startRaw, 10);
    const end = endRaw ? Math.min(Number.parseInt(endRaw, 10), total - 1) : total - 1;
    if (!Number.isNaN(start) && start >= 0 && start <= end && end < total) {
      const chunk = bytes.subarray(start, end + 1);
      return new NextResponse(chunk, {
        status: 206,
        headers: {
          "Content-Type": file.mimeType,
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunk.byteLength),
          "Content-Disposition": `inline; filename="${safeName}"`,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
  }

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(total),
      "Content-Disposition": `inline; filename="${safeName}"`,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
