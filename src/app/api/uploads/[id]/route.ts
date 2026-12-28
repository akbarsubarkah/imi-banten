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

  const safeName = file.name.replace(/"/g, "");
  const rangeHeader = req.headers.get("range");

  // Dukungan streaming untuk video bertahap (chunked-video manifest)
  if (file.mimeType === "application/vnd.imi.chunked-video") {
    let manifest: { mimeType: string; totalBytes: number; chunks: { id: string; size: number }[] };
    try {
      manifest = JSON.parse(Buffer.from(file.data).toString("utf8"));
    } catch {
      return new NextResponse("Corrupt video manifest", { status: 500 });
    }

    const total = manifest.totalBytes;
    const mime = manifest.mimeType || "video/mp4";

    if (rangeHeader && rangeHeader.startsWith("bytes=")) {
      const [startRaw, endRaw] = rangeHeader.replace("bytes=", "").split("-");
      const start = Number.parseInt(startRaw, 10);
      // Batasi panjang range per respons agar cepat & hemat memori (maks 2 MB per request)
      const requestedEnd = endRaw ? Math.min(Number.parseInt(endRaw, 10), total - 1) : Math.min(start + 2 * 1024 * 1024 - 1, total - 1);
      if (!Number.isNaN(start) && start >= 0 && start <= requestedEnd && requestedEnd < total) {
        const parts: Uint8Array[] = [];
        let offset = 0;
        for (const ch of manifest.chunks) {
          const chEnd = offset + ch.size - 1;
          if (chEnd >= start && offset <= requestedEnd) {
            const row = await prisma.storedFile.findUnique({ where: { id: ch.id }, select: { data: true } });
            if (row) {
              const sliceStart = Math.max(0, start - offset);
              const sliceEnd = Math.min(ch.size, requestedEnd - offset + 1);
              parts.push(new Uint8Array(row.data).subarray(sliceStart, sliceEnd));
            }
          }
          offset += ch.size;
          if (offset > requestedEnd) break;
        }
        const merged = Buffer.concat(parts.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength)));
        return new NextResponse(new Uint8Array(merged), {
          status: 206,
          headers: {
            "Content-Type": mime,
            "Content-Range": `bytes ${start}-${requestedEnd}/${total}`,
            "Accept-Ranges": "bytes",
            "Content-Length": String(merged.byteLength),
            "Content-Disposition": `inline; filename="${safeName}"`,
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      }
    }

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (const ch of manifest.chunks) {
            const row = await prisma.storedFile.findUnique({ where: { id: ch.id }, select: { data: true } });
            if (row) controller.enqueue(new Uint8Array(row.data));
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new NextResponse(stream, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Accept-Ranges": "bytes",
        "Content-Length": String(total),
        "Content-Disposition": `inline; filename="${safeName}"`,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  const bytes = new Uint8Array(file.data);
  const total = bytes.byteLength;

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
