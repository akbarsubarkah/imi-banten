import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

function sanitizeFilename(title: string, ext: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
  return `${slug || "foto-galeri-imi-banten"}${ext}`;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 64) {
    return new NextResponse("Not found", { status: 404 });
  }

  const item = await prisma.galleryItem.findUnique({
    where: { id },
    select: { id: true, title: true, type: true, url: true },
  });

  if (!item || item.type !== "photo") {
    return new NextResponse("Not found", { status: 404 });
  }

  const sourceUrl = item.url.trim();

  // 1. File tersimpan di database (StoredFile via /api/uploads/[id])
  if (sourceUrl.startsWith("/api/uploads/")) {
    const rawId = sourceUrl.slice("/api/uploads/".length).split("?")[0] ?? "";
    const cleanId = rawId.replace(/\.[a-z0-9]{1,8}$/i, "");
    const file = cleanId ? await prisma.storedFile.findUnique({ where: { id: cleanId } }) : null;
    if (!file) {
      return new NextResponse("File not found", { status: 404 });
    }
    const ext = path.extname(file.name).toLowerCase() || ".jpg";
    const downloadName = sanitizeFilename(item.title, ext);
    return new NextResponse(new Uint8Array(file.data), {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(file.data.byteLength),
        "Content-Disposition": `attachment; filename="${downloadName}"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  // 2. File statis lokal di folder public/ (/img/*, /uploads/*, dll.)
  if (sourceUrl.startsWith("/")) {
    const publicRoot = path.resolve(process.cwd(), "public");
    const relPath = sourceUrl.split("?")[0].replace(/^\/+/, "");
    const targetPath = path.resolve(publicRoot, relPath);

    if (!targetPath.startsWith(publicRoot + path.sep)) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    try {
      const data = await fs.readFile(targetPath);
      const ext = path.extname(targetPath).toLowerCase();
      const mime = MIME_BY_EXT[ext] ?? "application/octet-stream";
      const downloadName = sanitizeFilename(item.title, ext || ".jpg");

      return new NextResponse(new Uint8Array(data), {
        status: 200,
        headers: {
          "Content-Type": mime,
          "Content-Length": String(data.byteLength),
          "Content-Disposition": `attachment; filename="${downloadName}"`,
          "Cache-Control": "public, max-age=3600",
        },
      });
    } catch {
      return new NextResponse("File not found", { status: 404 });
    }
  }

  // 3. URL eksternal (fallback)
  if (/^https?:\/\//i.test(sourceUrl)) {
    try {
      const res = await fetch(sourceUrl);
      if (!res.ok) return new NextResponse("File not found", { status: 404 });
      const buf = new Uint8Array(await res.arrayBuffer());
      const contentType = res.headers.get("content-type") || "image/jpeg";
      const ext = contentType.includes("png")
        ? ".png"
        : contentType.includes("webp")
          ? ".webp"
          : ".jpg";
      const downloadName = sanitizeFilename(item.title, ext);
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(buf.byteLength),
          "Content-Disposition": `attachment; filename="${downloadName}"`,
        },
      });
    } catch {
      return new NextResponse("Failed to fetch image", { status: 502 });
    }
  }

  return new NextResponse("Not found", { status: 404 });
}
