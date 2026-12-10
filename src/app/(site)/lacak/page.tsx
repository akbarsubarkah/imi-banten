import Link from "next/link";
import { Search, Check, Clock, X, CircleDot, Printer } from "lucide-react";
import { prisma } from "@/lib/db";
import { PageHero } from "@/components/ui/page-hero";
import { formatDate } from "@/lib/utils";
import { StatusPill } from "@/components/ui/badge";
import { PAYMENT_STATUS_LABEL, formatNik, formatTtl, kisTotal, rupiah } from "@/lib/kis";
import { KisProofUploader } from "@/components/forms/kis-form";

export const metadata = {
  title: "Lacak Pengajuan",
  description: "Lacak status pengajuan lisensi, registrasi klub, atau pendaftaran event menggunakan kode unik.",
};

const STEPS = [
  { key: "baru", label: "Pengajuan diterima", desc: "Data telah masuk ke sistem dan menunggu pemeriksaan." },
  { key: "diproses", label: "Verifikasi dokumen", desc: "Operator sedang memeriksa kelengkapan persyaratan." },
  { key: "disetujui", label: "Disetujui / diterbitkan", desc: "Pengajuan disetujui dan dokumen dapat diproses lebih lanjut." },
];

export default async function LacakPage({ searchParams }: { searchParams: Promise<{ kode?: string }> }) {
  const sp = await searchParams;
  const code = sp.kode?.trim().toUpperCase() ?? "";

  const [record, partner] = code
    ? await Promise.all([
        prisma.registration.findUnique({ where: { code }, include: { event: true } }),
        prisma.partnerApplication.findUnique({ where: { code }, include: { event: true } }),
      ])
    : [null, null];

  const foundStatus = record?.status ?? partner?.status;
  const activeIndex = foundStatus ? STEPS.findIndex((s) => s.key === foundStatus) : -1;
  const rejected = foundStatus === "ditolak";

  return (
    <>
      <PageHero
        eyebrow="Pelacakan pengajuan"
        title={<>Cek status<br /><span className="outline-text">pengajuan Anda</span></>}
        description="Masukkan kode pengajuan yang Anda terima setelah mengirim formulir. Kode bersifat unik dan tidak dapat ditebak."
        crumbs={[{ label: "Lacak" }]}
      />

      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap max-w-3xl">
          <form action="/lacak" className="flex flex-col gap-3 border border-white/10 bg-white/[0.02] p-6 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="kode" className="field-label">Kode pengajuan</label>
              <div className="flex items-center gap-2 border border-white/15 bg-black/30 px-3">
                <Search className="h-4 w-4 text-white/30" />
                <input id="kode" name="kode" defaultValue={code} placeholder="KIS-2026-XXXXXX / SPN-2026-XXXXXX / UMK-2026-XXXXXX" className="w-full bg-transparent py-3 font-[family-name:var(--font-display)] text-[14px] tracking-[0.05em] text-white outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-white/25" />
              </div>
            </div>
            <button type="submit" className="btn shrink-0">Lacak pengajuan</button>
          </form>

          {code && !record && !partner && (
            <div className="mt-6 border border-red/30 bg-red/[0.06] p-6">
              <p className="flex items-center gap-2 text-[13.5px] text-red-2"><X className="h-4 w-4" /> Kode tidak ditemukan</p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-white/55">
                Pastikan kode diketik dengan benar. Jika masih bermasalah, hubungi sekretariat dengan menyertakan nama dan tanggal pengajuan.
              </p>
              <Link href="/kontak" className="mt-4 inline-flex text-[12px] text-white underline decoration-white/30 underline-offset-4 hover:text-red">Hubungi sekretariat</Link>
            </div>
          )}

          {partner && !record && (
            <div className="mt-6 border border-white/10 bg-white/[0.02]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-5">
                <div>
                  <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/35">
                    Kode pengajuan {partner.type === "sponsor" ? "Open Sponsor" : "Tenant UMKM"}
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-xl font-700 tracking-[0.06em] text-white">
                    {partner.code}
                  </p>
                </div>
                <StatusPill status={partner.status} />
              </div>

              <div className="grid gap-px bg-white/8 sm:grid-cols-2">
                {[
                  ["Program", partner.type === "sponsor" ? "Open Sponsor" : "Tenant & Bazar UMKM"],
                  ["Brand / Usaha", partner.businessName],
                  ["Nama PIC", partner.contactName],
                  ["Kategori", partner.category],
                  ["Paket / Booth", partner.packageTier ?? "—"],
                  ["Agenda target", partner.event?.title ?? "Seluruh musim 2026 (Umum)"],
                  ["Domisili", partner.city ?? "—"],
                  ["Tanggal pengajuan", formatDate(partner.createdAt, { withDay: true })],
                ].map(([label, value]) => (
                  <div key={label} className="bg-ink px-6 py-4">
                    <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/30">{label}</p>
                    <p className="mt-1 text-[13px] text-white/75">{value}</p>
                  </div>
                ))}
              </div>

              {(partner.logo || partner.proposalUrl) && (
                <div className="flex flex-wrap gap-4 border-t border-white/10 px-6 py-4 text-[12px]">
                  {partner.logo && (
                    <a href={partner.logo} target="_blank" rel="noreferrer" className="text-white underline decoration-white/30 underline-offset-4 hover:text-red">
                      Lihat logo / foto produk
                    </a>
                  )}
                  {partner.proposalUrl && (
                    <a href={partner.proposalUrl} target="_blank" rel="noreferrer" className="text-white underline decoration-white/30 underline-offset-4 hover:text-red">
                      Lihat proposal / katalog
                    </a>
                  )}
                </div>
              )}

              <div className="border-t border-white/10 px-6 py-6">
                <p className="eyebrow text-white/35">Riwayat status kurasi</p>
                {rejected ? (
                  <div className="mt-4 flex items-start gap-3 border border-red/30 bg-red/[0.06] p-4">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-red-2" />
                    <div>
                      <p className="text-[13px] text-white/80">Pengajuan belum disetujui</p>
                      <p className="mt-1 text-[12px] text-white/50">Hubungi sekretariat IMI Banten untuk informasi lebih lanjut.</p>
                    </div>
                  </div>
                ) : (
                  <ol className="mt-5 space-y-0">
                    {STEPS.map((s, i) => {
                      const done = i <= activeIndex;
                      const current = i === activeIndex;
                      return (
                        <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
                          {i < STEPS.length - 1 && <span className={`absolute left-[11px] top-6 h-full w-px ${done ? "bg-red/40" : "bg-white/10"}`} />}
                          <span className={`relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border ${done ? "border-red bg-red text-white" : "border-white/20 bg-ink text-white/30"}`}>
                            {done ? <Check className="h-3 w-3" /> : <CircleDot className="h-3 w-3" />}
                          </span>
                          <div className="pt-0.5">
                            <p className={`text-[13px] ${current ? "text-white" : done ? "text-white/70" : "text-white/35"}`}>{s.label}</p>
                            <p className="mt-0.5 text-[11.5px] leading-relaxed text-white/35">{s.desc}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>
          )}

          {record && (
            <div className="mt-6 border border-white/10 bg-white/[0.02]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-5">
                <div>
                  <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/35">Kode pengajuan</p>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-xl font-700 tracking-[0.06em] text-white">{record.code}</p>
                </div>
                <StatusPill status={record.status} />
              </div>

              <div className="grid gap-px bg-white/8 sm:grid-cols-2">
                {[
                  [
                    "Jenis layanan",
                    record.type === "kis"
                      ? "Kartu Izin Start (KIS)"
                      : record.type === "event"
                      ? "Pendaftaran event"
                      : record.type === "lisensi"
                      ? "Lisensi"
                      : "Registrasi klub",
                  ],
                  ["Nama pemohon", record.name],
                  ...(record.type === "kis"
                    ? [
                        ["NIK", formatNik(record.nik)],
                        ["Tempat / Tgl Lahir", formatTtl(record.birthPlace, record.birthDate)],
                        ["Gol. Darah / Jenis Kelamin", [record.bloodType, record.gender].filter(Boolean).join(" · ") || "—"],
                        ["Klub / Tim", record.club ?? "Independen / Umum"],
                      ]
                    : [["Agenda", record.event?.title ?? "—"]]),
                  ["Kategori", record.category ?? "—"],
                  ["Tanggal pengajuan", formatDate(record.createdAt, { withDay: true })],
                  ["Pembaruan terakhir", formatDate(record.updatedAt, { withDay: true })],
                ].map(([label, value]) => (
                  <div key={label} className="bg-ink px-6 py-4">
                    <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/30">{label}</p>
                    <p className="mt-1 text-[13px] text-white/75">{value}</p>
                  </div>
                ))}
              </div>

              {record.type === "event" && (
                <div className="border-t border-white/10 px-6 py-5">
                  <p className="eyebrow text-white/35">Bukti pembayaran event</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <StatusPill
                      status={
                        record.paymentStatus === "terverifikasi"
                          ? "disetujui"
                          : record.paymentStatus === "menunggu-verifikasi"
                          ? "diproses"
                          : record.paymentStatus === "ditolak"
                          ? "ditolak"
                          : "baru"
                      }
                    />
                    <span className="text-[11.5px] text-white/45">
                      {PAYMENT_STATUS_LABEL[record.paymentStatus] ?? record.paymentStatus}
                    </span>
                    {record.paymentProof ? (
                      <a
                        href={record.paymentProof}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11.5px] text-white underline decoration-white/30 underline-offset-4 hover:text-red"
                      >
                        Lihat bukti transfer yang diunggah
                      </a>
                    ) : (
                      <span className="text-[11.5px] text-white/35">Belum ada bukti transfer</span>
                    )}
                  </div>
                </div>
              )}

              {record.type === "kis" && (
                <div className="border-t border-white/10 px-6 py-6">
                  <p className="eyebrow text-white/35">Pembayaran &amp; Penerbitan KIS</p>
                  <div className="mt-4 grid gap-px border border-white/10 bg-white/8 sm:grid-cols-3">
                    <div className="bg-ink px-4 py-3">
                      <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/30">Biaya</p>
                      <p className="mt-1 text-[13px] text-white/80">{rupiah(record.amount ?? 0)}</p>
                    </div>
                    <div className="bg-ink px-4 py-3">
                      <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/30">Kode unik</p>
                      <p className="mt-1 text-[13px] text-white/80">{record.paymentCode ?? "—"}</p>
                    </div>
                    <div className="bg-ink px-4 py-3">
                      <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/30">Total transfer</p>
                      <p className="mt-1 font-[family-name:var(--font-display)] text-[15px] font-700 text-white">{rupiah(kisTotal(record.amount ?? 0, record.paymentCode))}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <StatusPill status={record.paymentStatus === "terverifikasi" ? "disetujui" : record.paymentStatus === "menunggu-verifikasi" ? "diproses" : record.paymentStatus === "ditolak" ? "ditolak" : "baru"} />
                    <span className="text-[11.5px] text-white/45">{PAYMENT_STATUS_LABEL[record.paymentStatus] ?? record.paymentStatus}</span>
                    {record.kisNumber && (
                      <span className="border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-emerald-300">
                        NO. KIS: {record.kisNumber}
                      </span>
                    )}
                  </div>

                  {record.kisNumber && (
                    <div className="mt-5 flex flex-wrap items-center gap-3 border border-emerald-400/25 bg-emerald-400/[0.06] p-4">
                      <div className="flex-1">
                        <p className="text-[13px] font-600 text-white">Kartu Izin Start Anda sudah aktif</p>
                        <p className="mt-0.5 text-[11.5px] text-white/55">
                          Cetak kartu ukuran standar KTP (85,6 × 54 mm depan &amp; belakang) melalui kertas A4, printer kartu PVC, atau unduh PNG 300 DPI.
                        </p>
                      </div>
                      <Link href={`/kis/cetak/${record.code}`} className="btn !px-5 !py-2.5 text-[11px]">
                        <Printer className="h-3.5 w-3.5" /> Cetak Kartu KIS
                      </Link>
                    </div>
                  )}

                  {record.paymentProof ? (
                    <a href={record.paymentProof} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-[11.5px] text-white underline decoration-white/30 underline-offset-4 hover:text-red">
                      Lihat bukti transfer yang diunggah
                    </a>
                  ) : null}

                  {(record.paymentStatus === "belum-bayar" || record.paymentStatus === "ditolak") && (
                    <div className="mt-4 border border-white/10 bg-black/25 p-4">
                      <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/60">
                        {record.paymentStatus === "ditolak" ? "Unggah ulang bukti transfer" : "Unggah bukti transfer"}
                      </p>
                      <KisProofUploader code={record.code} />
                    </div>
                  )}
                </div>
              )}

              <div className="px-6 py-6">
                <p className="eyebrow text-white/35">Riwayat status</p>
                {rejected ? (
                  <div className="mt-4 flex items-start gap-3 border border-red/30 bg-red/[0.06] p-4">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-red-2" />
                    <div>
                      <p className="text-[13px] text-white/80">Pengajuan ditolak</p>
                      <p className="mt-1 text-[12px] text-white/50">Silakan hubungi sekretariat untuk informasi alasan penolakan dan langkah perbaikan.</p>
                    </div>
                  </div>
                ) : (
                  <ol className="mt-5 space-y-0">
                    {STEPS.map((s, i) => {
                      const done = i <= activeIndex;
                      const current = i === activeIndex;
                      return (
                        <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
                          {i < STEPS.length - 1 && <span className={`absolute left-[11px] top-6 h-full w-px ${done ? "bg-red/40" : "bg-white/10"}`} />}
                          <span className={`relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border ${done ? "border-red bg-red text-white" : "border-white/20 bg-ink text-white/30"}`}>
                            {done ? <Check className="h-3 w-3" /> : <CircleDot className="h-3 w-3" />}
                          </span>
                          <div className="pt-0.5">
                            <p className={`text-[13px] ${current ? "text-white" : done ? "text-white/70" : "text-white/35"}`}>{s.label}</p>
                            <p className="mt-0.5 text-[11.5px] leading-relaxed text-white/35">{s.desc}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>
          )}

          <div className="mt-8 flex items-start gap-3 border border-white/10 p-5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-white/30" />
            <p className="text-[11.5px] leading-relaxed text-white/40">
              Verifikasi dilakukan pada hari kerja. Status diperbarui oleh operator melalui dashboard, sehingga halaman ini selalu menampilkan data terbaru.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
