"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Copy, Landmark } from "lucide-react";
import { rupiah } from "@/lib/kis";
import { KisProofUploader } from "@/components/forms/kis-form";

type Bank = { name: string; account: string; holder: string; note: string };

export function KisPaymentCard({
  code,
  kisNumber,
  participantName,
  categoryLabel,
  fee,
  unique,
  total,
  paymentStatus,
  paymentProof,
  bank,
}: {
  code: string;
  kisNumber: string | null;
  participantName: string;
  categoryLabel: string;
  fee: number;
  unique: string;
  total: number;
  paymentStatus: string;
  paymentProof: string | null;
  bank: Bank;
  totalFormatted: string;
}) {
  const [copied, setCopied] = useState<"total" | "rek" | "kode" | null>(null);

  const copy = (text: string, which: "total" | "rek" | "kode") => {
    navigator.clipboard?.writeText(text);
    setCopied(which);
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="border border-emerald-400/25 bg-emerald-400/[0.06] p-6">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
          <Check className="h-5 w-5" />
        </span>
        <h3 className="mt-4 font-[family-name:var(--font-display)] text-xl font-700 text-white">
          Pengajuan KIS berhasil dibuat
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-steel">
          Simpan kode pengajuan dan lakukan transfer tepat sebesar total di bawah ini sesuai disiplin yang dipilih.
        </p>

        <div className="mt-5 grid gap-px border border-white/12 bg-white/10 sm:grid-cols-2">
          <div className="bg-ink px-4 py-3">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">
              Kode pengajuan
            </p>
            <button
              type="button"
              onClick={() => copy(code, "kode")}
              className="mt-0.5 flex items-center gap-2 font-[family-name:var(--font-display)] text-[15px] font-700 tracking-[0.06em] text-white hover:text-red"
            >
              {code}
              {copied === "kode" ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5 opacity-40" />
              )}
            </button>
          </div>
          <div className="bg-ink px-4 py-3">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">
              Disiplin / Jenis KIS
            </p>
            <p className="mt-0.5 text-[12.5px] font-semibold text-white/85">{categoryLabel}</p>
          </div>
          <div className="bg-ink px-4 py-3">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">
              Nama peserta
            </p>
            <p className="mt-0.5 text-[12.5px] text-white/85">{participantName}</p>
          </div>
          <div className="bg-ink px-4 py-3">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">
              Nomor KIS
            </p>
            <p className="mt-0.5 font-mono text-[12.5px] text-white/80">
              {kisNumber || "Terbit setelah verifikasi"}
            </p>
          </div>
        </div>

        <div className="mt-4 border border-amber-400/35 bg-amber-400/[0.08] px-4 py-3 text-[12.5px] leading-relaxed text-amber-100">
          <p className="font-semibold text-amber-300">Pemberitahuan Penting</p>
          <p className="mt-1">
            Simpan dan <strong>tunjukkan kode pengajuan ({code})</strong> kepada pengurus/admin IMI Provinsi Banten saat pengambilan atau mencetak kartu KIS.
          </p>
        </div>
      </div>

      <div className="border border-white/12 bg-white/[0.03] p-6">
        <div className="flex items-center gap-2">
          <Landmark className="h-4 w-4 text-red" />
          <p className="eyebrow text-red">Instruksi pembayaran</p>
        </div>

        <div className="mt-4 space-y-2.5 text-[13px]">
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Bank</span>
            <span className="text-right text-white/85">{bank.name}</span>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Nomor rekening</span>
            <button
              type="button"
              onClick={() => copy(bank.account, "rek")}
              className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[15px] font-700 tracking-[0.04em] text-white hover:text-red"
            >
              {bank.account}
              {copied === "rek" ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5 opacity-40" />
              )}
            </button>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Atas nama</span>
            <span className="max-w-[60%] text-right text-white/85">{bank.holder}</span>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Biaya KIS ({categoryLabel})</span>
            <span className="text-white/75">{rupiah(fee)}</span>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Kode unik</span>
            <span className="text-white/75">+ {unique}</span>
          </div>
          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-white/50">
              Total transfer
            </span>
            <button
              type="button"
              onClick={() => copy(String(total), "total")}
              className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[22px] font-800 text-white hover:text-red"
            >
              {rupiah(total)}
              {copied === "total" ? (
                <Check className="h-4 w-4 text-emerald-300" />
              ) : (
                <Copy className="h-4 w-4 opacity-40" />
              )}
            </button>
          </div>
        </div>
        <p className="mt-4 border-t border-white/8 pt-3 text-[11px] leading-relaxed text-white/40">{bank.note}</p>
      </div>

      <div className="border border-white/12 bg-white/[0.02] p-6">
        <p className="eyebrow text-white/40">Konfirmasi pembayaran</p>
        {paymentStatus === "terverifikasi" ? (
          <div className="mt-3 border border-emerald-400/25 bg-emerald-400/[0.07] px-4 py-3 text-[12.5px] text-emerald-200">
            Pembayaran telah diverifikasi. Anda dapat memantau status penerbitan kartu melalui halaman lacak.
          </div>
        ) : (
          <>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/50">
              {paymentStatus === "menunggu-verifikasi"
                ? "Bukti transfer sudah diunggah dan sedang menunggu verifikasi admin (maksimal 1×24 jam kerja). Anda dapat mengunggah ulang jika diperlukan."
                : "Unggah bukti transfer (foto struk atau PDF m-banking). Pengurus memverifikasi maksimal 1×24 jam kerja."}
            </p>
            {paymentProof && (
              <p className="mt-2 text-[11.5px] text-white/60">
                Bukti tersimpan:{" "}
                <a
                  href={paymentProof}
                  target="_blank"
                  rel="noreferrer"
                  className="text-white underline decoration-white/30 underline-offset-2 hover:text-red"
                >
                  Lihat berkas bukti transfer
                </a>
              </p>
            )}
            <KisProofUploader code={code} />
          </>
        )}

        <Link
          href={`/lacak?kode=${encodeURIComponent(code)}`}
          className="mt-4 inline-flex items-center gap-1.5 text-[12px] text-white underline decoration-white/30 underline-offset-4 hover:text-red"
        >
          Lacak status pengajuan <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
