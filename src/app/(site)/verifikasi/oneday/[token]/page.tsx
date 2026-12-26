import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, XCircle, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verifikasi Kartu KIS One Day",
  robots: { index: false, follow: false },
};

export default async function VerifyOneDayPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const pass = await prisma.kisOneDayPass.findUnique({
    where: { verifyToken: token },
    include: {
      kisOneDay: {
        select: {
          registrationNumber: true,
          fullName: true,
          institution: true,
          purpose: true,
          eventName: true,
          eventDate: true,
          eventLocation: true,
          status: true,
          active: true,
          issuedAt: true,
        },
      },
    },
  });

  const record =
    pass?.kisOneDay ??
    (await prisma.kisOneDay.findUnique({
      where: { verifyToken: token },
      select: {
        registrationNumber: true,
        fullName: true,
        institution: true,
        purpose: true,
        eventName: true,
        eventDate: true,
        eventLocation: true,
        status: true,
        active: true,
        issuedAt: true,
      },
    }));

  const valid = Boolean(
    record &&
      record.active &&
      (pass ? pass.active : true) &&
      record.registrationNumber &&
      (record.status === "disetujui" || record.status === "selesai")
  );
  const displayRegNo = pass?.passNumber ?? record?.registrationNumber;
  const displayDay = pass ? `Hari ke-${pass.dayNumber}` : null;

  return (
    <section className="min-h-[70vh] bg-ink py-16 text-white">
      <div className="wrap max-w-lg">
        <div className="border border-white/12 bg-white/[0.02] p-8">
          <div className="flex items-center gap-3">
            {valid ? (
              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
            ) : (
              <XCircle className="h-7 w-7 text-red" />
            )}
            <div>
              <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-white/45">
                Verifikasi KIS One Day · IMI Banten
              </p>
              <h1 className="mt-1 font-[family-name:var(--font-display)] text-[22px] font-800 uppercase text-white">
                {valid ? "Kartu Terverifikasi Resmi" : "Kartu Tidak Valid / Dibatalkan"}
              </h1>
            </div>
          </div>

          {record ? (
            <dl className="mt-6 space-y-3 border-t border-white/10 pt-5 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-white/45">No. Registrasi</dt>
                <dd className="font-mono font-700 text-sky-300">{displayRegNo ?? "—"}</dd>
              </div>
              {displayDay && (
                <div className="flex justify-between gap-4">
                  <dt className="text-white/45">Hari Pelaksanaan</dt>
                  <dd className="font-700 text-amber-300">{displayDay}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-white/45">Nama Pemegang</dt>
                <dd className="font-600 text-white">{record.fullName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-white/45">Instansi / Klub</dt>
                <dd className="text-white/80">{record.institution}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-white/45">Event</dt>
                <dd className="text-right text-white/80">{record.eventName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-white/45">Tanggal Event</dt>
                <dd className="text-white/80">{formatDate(record.eventDate)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-white/45">Lokasi</dt>
                <dd className="text-right text-white/80">{record.eventLocation}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-white/45">Status</dt>
                <dd className="uppercase font-700 text-emerald-300">{record.status}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-5 text-[13px] text-white/55">
              Token verifikasi tidak ditemukan dalam sistem KIS One Day IMI Banten.
            </p>
          )}

          <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-white/40">
            <ShieldCheck className="h-4 w-4 text-sky-400" />
            Data sensitif (NIK &amp; nomor telepon) dilindungi dan tidak ditampilkan secara publik.
          </div>

          <Link href="/" className="btn btn-outline mt-5 w-full">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </section>
  );
}
