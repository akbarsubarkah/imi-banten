import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "./db";

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  svg: "image/svg+xml",
  pdf: "application/pdf",
};

export async function saveUpload(file: File, prefix: string) {
  const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const safe = `${prefix}-${Date.now()}.${ext}`;
  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const mime = file.type || MIME_BY_EXT[ext] || "application/octet-stream";

  // Di Vercel (filesystem read-only/ephemeral), simpan berkas ke database PostgreSQL
  // (dikompresi otomatis untuk gambar agar ringan) dan sajikan melalui /api/uploads/[id].
  if (process.env.VERCEL === "1" || process.env.UPLOAD_STORAGE === "db") {
    let data: Buffer = rawBuffer;
    let finalMime = mime;
    let finalExt = ext || "bin";
    let finalName = safe;

    if (mime.startsWith("image/") && mime !== "image/svg+xml") {
      try {
        const sharp = (await import("sharp")).default;
        data = await sharp(rawBuffer)
          .rotate()
          .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
        finalMime = "image/webp";
        finalExt = "webp";
        finalName = `${prefix}-${Date.now()}.webp`;
      } catch {
        data = rawBuffer;
      }
    }

    const saved = await prisma.storedFile.create({
      data: {
        name: finalName,
        mimeType: finalMime,
        data: new Uint8Array(data),
      },
      select: { id: true },
    });

    return `/api/uploads/${saved.id}.${finalExt}`;
  }

  // Lokal / VPS persistent disk
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, safe), rawBuffer);
  return `/uploads/${safe}`;
}

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
