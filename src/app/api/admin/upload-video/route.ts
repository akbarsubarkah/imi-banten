import { appendFile, mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const MAX_VIDEO_BYTES = 20 * 1024 * 1024;
const MAX_CHUNK_BYTES = 3 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const tStart = performance.now();

  const user = await getCurrentUser();
  if (!user || !user.active) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (!can(user.role, "settings.write")) {
    return NextResponse.json({ error: "Anda tidak memiliki izin mengunggah video." }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Payload unggahan tidak valid." }, { status: 400 });
  }

  const uploadId = String(form.get("uploadId") ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "");
  const chunkIndex = Number.parseInt(String(form.get("chunkIndex") ?? ""), 10);
  const totalChunks = Number.parseInt(String(form.get("totalChunks") ?? ""), 10);
  const totalBytes = Number.parseInt(String(form.get("totalBytes") ?? "0"), 10);
  const fileName = String(form.get("fileName") ?? "iklan.mp4").trim();
  const mimeTypeRaw = String(form.get("mimeType") ?? "video/mp4").trim().toLowerCase();
  const chunk = form.get("chunk");

  if (!uploadId || uploadId.length < 8 || uploadId.length > 64) {
    return NextResponse.json({ error: "ID unggahan tidak valid." }, { status: 400 });
  }
  if (!Number.isInteger(chunkIndex) || !Number.isInteger(totalChunks) || chunkIndex < 0 || totalChunks < 1 || chunkIndex >= totalChunks || totalChunks > 20) {
    return NextResponse.json({ error: "Indeks potongan video tidak valid." }, { status: 400 });
  }
  if (totalBytes <= 0 || totalBytes > MAX_VIDEO_BYTES) {
    return NextResponse.json({ error: "Ukuran video iklan maksimal 20 MB." }, { status: 400 });
  }
  if (!(chunk instanceof Blob) || chunk.size <= 0 || chunk.size > MAX_CHUNK_BYTES) {
    return NextResponse.json({ error: "Ukuran potongan video tidak valid." }, { status: 400 });
  }

  const ext = (fileName.split(".").pop() ?? "mp4").toLowerCase().replace(/[^a-z0-9]/g, "");
  const finalExt = ext === "webm" ? "webm" : "mp4";
  const finalMime = mimeTypeRaw === "video/webm" || finalExt === "webm" ? "video/webm" : "video/mp4";

  const tReadStart = performance.now();
  const chunkBuf = Buffer.from(await chunk.arrayBuffer());
  const readMs = Math.round(performance.now() - tReadStart);

  // Mode database (Vercel serverless)
  if (process.env.VERCEL === "1" || process.env.UPLOAD_STORAGE === "db") {
    const tDbStart = performance.now();
    const chunkName = `__chunk__:${uploadId}:${String(chunkIndex).padStart(4, "0")}`;

    await prisma.storedFile.create({
      data: {
        name: chunkName,
        mimeType: "application/octet-stream",
        data: new Uint8Array(chunkBuf),
      },
      select: { id: true },
    });

    if (chunkIndex < totalChunks - 1) {
      return NextResponse.json({
        ok: true,
        done: false,
        chunkIndex,
        timing: { readMs, writeMs: Math.round(performance.now() - tDbStart), totalMs: Math.round(performance.now() - tStart) },
      });
    }

    // Potongan terakhir: susun manifest ringan tanpa menggabungkan binary raksasa di RAM/DB
    const chunkRows = await prisma.storedFile.findMany({
      where: { name: { startsWith: `__chunk__:${uploadId}:` } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, data: true },
    });

    if (chunkRows.length !== totalChunks) {
      return NextResponse.json({ error: "Sebagian potongan video hilang. Silakan unggah ulang." }, { status: 400 });
    }

    const manifest = {
      v: 1,
      mimeType: finalMime,
      totalBytes: chunkRows.reduce((sum, r) => sum + r.data.byteLength, 0),
      chunks: chunkRows.map((r) => ({ id: r.id, size: r.data.byteLength })),
    };

    const manifestFile = await prisma.storedFile.create({
      data: {
        name: `iklan-intro-${Date.now()}.${finalExt}`,
        mimeType: "application/vnd.imi.chunked-video",
        data: new Uint8Array(Buffer.from(JSON.stringify(manifest), "utf8")),
      },
      select: { id: true },
    });

    return NextResponse.json({
      ok: true,
      done: true,
      url: `/api/uploads/${manifestFile.id}.${finalExt}`,
      timing: { readMs, writeMs: Math.round(performance.now() - tDbStart), totalMs: Math.round(performance.now() - tStart) },
    });
  }

  // Mode disk lokal / VPS
  const tDiskStart = performance.now();
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const tmpPath = path.join(dir, `.tmp-${uploadId}.${finalExt}`);

  if (chunkIndex === 0) {
    await rm(tmpPath, { force: true });
  }
  await appendFile(tmpPath, chunkBuf);

  if (chunkIndex < totalChunks - 1) {
    return NextResponse.json({
      ok: true,
      done: false,
      chunkIndex,
      timing: { readMs, writeMs: Math.round(performance.now() - tDiskStart), totalMs: Math.round(performance.now() - tStart) },
    });
  }

  const finalName = `iklan-intro-${Date.now()}.${finalExt}`;
  await rename(tmpPath, path.join(dir, finalName));

  return NextResponse.json({
    ok: true,
    done: true,
    url: `/uploads/${finalName}`,
    timing: { readMs, writeMs: Math.round(performance.now() - tDiskStart), totalMs: Math.round(performance.now() - tStart) },
  });
}
