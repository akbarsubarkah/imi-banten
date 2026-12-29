import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Clock, AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/site";
import { findKisCategory, KIS_BANK_DEFAULTS, kisTotal, rupiah } from "@/lib/kis";
import { PageHero } from "@/components/ui/page-hero";
import { KisPaymentCard } from "@/components/forms/kis-payment-card";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pembayaran Transfer KIS — IMI Banten",
  description: "Instruksi pembayaran transfer dan unggah bukti transfer pengajuan Kartu Izin Start (KIS) IMI Banten.",
};

const PAYMENT_BADGE: Record<string, { label: string; cls: string }> = {
  "belum-bayar": {
    label: "Menunggu Pembayaran",
    cls: "border-amber-400/40 bg-amber-400/15 text-amber-200",
  },
  "menunggu-verifikasi": {
    label: "Menunggu Verifikasi Admin",
    cls: "border-sky-400/40 bg-sky-400/15 text-sky-200",
  },
  terverifikasi: {
    label: "Lunas / Terverifikasi",
    cls: "border-emerald-400/40 bg-emerald-400/15 text-emerald-200",
  },
  ditolak: {
    label: "Bukti Ditolak — Unggah Ulang",
    cls: "border-red/40 bg-red/15 text-red-2",
  },
};

export default async function KisPaymentPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const normalizedCode = decodeURIComponent(kode).trim().toUpperCase();

  const [reg, s] = await Promise.all([
    prisma.registration.findUnique({ where: { code: normalizedCode } }),
    getSettings(),
  ]);

  if (!reg || (reg.type !== "kis" && !reg.code.startsWith("KIS-"))) {
    notFound();
  }

  const cat = reg.category ? findKisCategory(reg.category) : undefined;
  const fee = reg.amount ?? cat?.price ?? 0;
  const unique = reg.paymentCode ?? "000";
  const total = kisTotal(fee, unique);
  const categoryLabel = cat?.label ?? reg.category ?? "KIS";
  const badge = PAYMENT_BADGE[reg.paymentStatus] ?? PAYMENT_BADGE["belum-bayar"];

  const bank = {
    name: s.kis_bank_name ?? KIS_BANK_DEFAULTS.kis_bank_name,
    account: s.kis_bank_account ?? KIS_BANK_DEFAULTS.kis_bank_account,
    holder: s.kis_bank_holder ?? KIS_BANK_DEFAULTS.kis_bank_holder,
    note: s.kis_transfer_note ?? KIS_BANK_DEFAULTS.kis_transfer_note,
  };

  return (
    <>
      <PageHero
        eyebrow="Pembayaran Transfer KIS"
        title={
          <>
            Instruksi
            <br />
            <span className="outline-text">Transfer</span>
          </>
        }
        description="Selesaikan pembayaran sesuai nominal disiplin yang dipilih, lalu unggah bukti transfer agar pengajuan KIS segera diproses."
        crumbs={[{ label: "KIS", href: "/kis" }, { label: "Pembayaran TF" }]}
      >
        <Link href={`/lacak?kode=${encodeURIComponent(reg.code)}`} className="btn btn-outline">
          Lacak Status <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/kis" className="btn btn-outline">
          <ArrowLeft className="h-4 w-4" /> Kembali ke KIS
        </Link>
      </PageHero>

      <section className="bg-ink py-12 lg:py-16">
        <div className="wrap max-w-3xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-white/12 bg-white/[0.02] px-5 py-4">
            <div>
              <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/40">
                Status Pembayaran
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                {reg.name} · <span className="text-white/65">{categoryLabel}</span>
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 border px-3 py-1 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] ${badge.cls}`}
            >
              {reg.paymentStatus === "terverifikasi" ? (
                <Check className="h-3.5 w-3.5" />
              ) : reg.paymentStatus === "ditolak" ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
              {badge.label}
            </span>
          </div>

          <KisPaymentCard
            code={reg.code}
            kisNumber={reg.kisNumber}
            participantName={reg.name}
            categoryLabel={categoryLabel}
            fee={fee}
            unique={unique}
            total={total}
            paymentStatus={reg.paymentStatus}
            paymentProof={reg.paymentProof}
            bank={bank}
            totalFormatted={rupiah(total)}
          />
        </div>
      </section>
    </>
  );
}
