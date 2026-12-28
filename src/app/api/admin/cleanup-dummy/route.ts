import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const DUMMY_EVENT_SLUGS = [
  "kejuaraan-daerah-banten-putaran-4",
  "banten-drag-race-desember-session",
  "motocross-cup-banten-seri-2",
  "karting-sprint-kartu-cup-banten",
  "rally-off-road-banten-terbuka",
  "anniversary-race-family-gathering",
  "banten-mobility-touring-safety-2027",
];

export async function POST() {
  const user = await getCurrentUser();
  if (!user || !user.active) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (user.role !== "super_admin") {
    return NextResponse.json({ error: "Hanya Admin Utama yang dapat menjalankan pembersihan data dummy." }, { status: 403 });
  }

  const [galleryContoh, partnerDemo, messageDemo, documentDemo, registrationDemo, eventDemo] = await Promise.all([
    prisma.galleryItem.deleteMany({ where: { eventName: "Dokumentasi contoh" } }),
    prisma.partnerApplication.deleteMany({
      where: { OR: [{ code: { contains: "DEMO" } }, { email: { endsWith: "@example.org" } }] },
    }),
    prisma.message.deleteMany({ where: { email: { endsWith: "@example.org" } } }),
    prisma.document.deleteMany({ where: { description: { contains: "Dokumen contoh" } } }),
    prisma.registration.deleteMany({ where: { email: { endsWith: "@example.org" } } }),
    prisma.event.deleteMany({ where: { slug: { in: DUMMY_EVENT_SLUGS } } }),
  ]);

  const removed = {
    galleryContoh: galleryContoh.count,
    partnerDemo: partnerDemo.count,
    messageDemo: messageDemo.count,
    documentDemo: documentDemo.count,
    registrationDemo: registrationDemo.count,
    eventDemo: eventDemo.count,
  };

  await logAudit({
    userId: user.id,
    userName: user.name,
    action: "delete",
    entity: "dummy_cleanup",
    detail: `Pembersihan data dummy: ${JSON.stringify(removed)}`,
  });

  revalidatePath("/", "layout");
  revalidatePath("/galeri");
  revalidatePath("/agenda");
  revalidatePath("/mitra");

  return NextResponse.json({ ok: true, removed });
}
