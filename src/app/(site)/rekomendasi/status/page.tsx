import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { normalizeWaDigits } from "@/lib/rekomendasi";
import { PageHero } from "@/components/ui/page-hero";
import {
  RecommendationStatusTracker,
  type TrackedApplication,
} from "@/components/site/recommendation-status-tracker";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cek Status Pengajuan Rekomendasi",
  description:
    "Pantau status pengajuan surat rekomendasi kegiatan IMI Provinsi Banten menggunakan nomor registrasi dan nomor WhatsApp.",
};

export default async function StatusRekomendasiPage({
  searchParams,
}: {
  searchParams: Promise<{ reg?: string; wa?: string }>;
}) {
  const sp = await searchParams;
  const reg = (sp.reg ?? "").trim().toUpperCase();
  const waRaw = (sp.wa ?? "").trim();
  const waDigits = normalizeWaDigits(waRaw);
  const searched = Boolean(reg && waDigits);

  let tracked: TrackedApplication | null = null;
  if (searched) {
    const app = await prisma.recommendationApplication.findUnique({
      where: { registrationNumber: reg },
      include: {
        documents: {
          where: { docType: { not: "surat_final" } },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            docType: true,
            fileName: true,
            size: true,
            isRevision: true,
            createdAt: true,
          },
        },
        history: { orderBy: { createdAt: "desc" } },
        notifications: { orderBy: { createdAt: "desc" } },
      },
    });

    if (app && normalizeWaDigits(app.applicantWhatsapp) === waDigits) {
      tracked = {
        id: app.id,
        registrationNumber: app.registrationNumber,
        applicantName: app.applicantName,
        applicantWhatsapp: app.applicantWhatsapp,
        organizationName: app.organizationName,
        eventName: app.eventName,
        eventType: app.eventType,
        organizerName: app.organizerName,
        startDate: app.startDate.toISOString(),
        endDate: app.endDate.toISOString(),
        eventLocation: app.eventLocation,
        status: app.status,
        adminNote: app.adminNote,
        rejectionReason: app.rejectionReason,
        submittedAt: app.submittedAt?.toISOString() ?? null,
        createdAt: app.createdAt.toISOString(),
        letterNumber: app.letterNumber,
        letterDate: app.letterDate?.toISOString() ?? null,
        publishMethod: app.publishMethod,
        finalPdfFileId: app.finalPdfFileId,
        recommendationId: app.recommendationId,
        documents: app.documents.map((d) => ({
          ...d,
          createdAt: d.createdAt.toISOString(),
        })),
        history: app.history.map((h) => ({
          id: h.id,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          note: h.note,
          actorName: h.actorName,
          createdAt: h.createdAt.toISOString(),
        })),
        notifications: app.notifications.map((n) => ({
          id: n.id,
          status: n.status,
          title: n.title,
          message: n.message,
          note: n.note,
          createdAt: n.createdAt.toISOString(),
        })),
      };
    }
  }

  return (
    <>
      <PageHero
        eyebrow="Persuratan & perizinan"
        title={
          <>
            Status
            <br />
            <span className="outline-text">pengajuan</span>
          </>
        }
        description="Pantau perkembangan pemeriksaan, catatan admin, unggah dokumen revisi, dan unduh surat rekomendasi resmi yang telah terbit."
        image="/img/hero-event.jpg"
        crumbs={[
          { label: "Rekomendasi", href: "/rekomendasi" },
          { label: "Cek Status" },
        ]}
      >
        <Link href="/rekomendasi/ajukan" className="btn">
          <Plus className="h-4 w-4" /> Ajukan Rekomendasi
        </Link>
      </PageHero>

      <section className="bg-ink py-12 lg:py-16">
        <div className="wrap max-w-5xl">
          <div className="mb-6">
            <Link
              href="/rekomendasi"
              className="inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/50 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar Rekomendasi
            </Link>
          </div>

          <RecommendationStatusTracker
            initialReg={reg}
            initialWa={waRaw}
            application={tracked}
            searched={searched}
          />
        </div>
      </section>
    </>
  );
}
