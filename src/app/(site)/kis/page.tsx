import Link from "next/link";
import { Landmark, ShieldCheck, Clock, FileCheck2, ArrowUpRight, MessageCircle } from "lucide-react";
import { getSettings } from "@/lib/site";
import { KIS_CATEGORIES, KIS_BANK_DEFAULTS, rupiah } from "@/lib/kis";
import { PageHero } from "@/components/ui/page-hero";
import { KisForm } from "@/components/forms/kis-form";
import { SectionHeading } from "@/components/ui/section-heading";

export const metadata = {
  title: "Pembuatan KIS — Kartu Izin Start",
  description:
    "Ajukan Kartu Izin Start (KIS) IMI Provinsi Banten 2026 secara daring. Biaya mobil Rp275.000, motor Rp175.000, siap cetak ukuran KTP (85,6 × 54 mm).",
};

export default async function KisPage() {
  const s = await getSettings();
  const bank = {
    name: s.kis_bank_name ?? KIS_BANK_DEFAULTS.kis_bank_name,
    account: s.kis_bank_account ?? KIS_BANK_DEFAULTS.kis_bank_account,
    holder: s.kis_bank_holder ?? KIS_BANK_DEFAULTS.kis_bank_holder,
    note: s.kis_transfer_note ?? KIS_BANK_DEFAULTS.kis_transfer_note,
  };
  const kisPicName = s.kis_pic_name || "Pengurus KIS IMI Banten";
  const rawWa = (s.kis_whatsapp || s.whatsapp || "").replace(/\D/g, "");
  const normalizedWa = rawWa.startsWith("0") ? `62${rawWa.slice(1)}` : rawWa;
  const kisWaDisplay = normalizedWa ? `+${normalizedWa}` : s.phone || "—";
  const kisWaUrl = normalizedWa
    ? `https://wa.me/${normalizedWa}?text=${encodeURIComponent("Halo Pengurus KIS IMI Banten, saya ingin menanyakan mengenai pengajuan KIS.")}`
    : "/kontak";

  const mobil = KIS_CATEGORIES.filter((c) => c.group === "Mobil");
  const motor = KIS_CATEGORIES.filter((c) => c.group === "Motor");

  return (
    <>
      <PageHero
        eyebrow="Kartu Izin Start · Standar KTP / ID-1"
        title={<>Kartu Izin Start<br /><span className="outline-text">Banten 2026</span></>}
        description="Buat Kartu Izin Start (KIS) secara daring lengkap dengan pas foto 3×4, data identitas, dan QR verifikasi. Setelah terbit, kartu dapat langsung dicetak seperti e-KTP (85,6 × 54 mm depan-belakang)."
        crumbs={[{ label: "KIS" }]}
      >
        <a href="#formulir" className="btn">Buat KIS Sekarang</a>
        <Link href="/lacak" className="btn btn-outline">Lacak Pengajuan KIS</Link>
      </PageHero>

      {/* Tabel biaya */}
      <section className="border-b border-white/10 bg-ink py-14 lg:py-16">
        <div className="wrap">
          <SectionHeading
            index="01"
            label="Tabel biaya administrasi"
            title="Biaya KIS sesuai disiplin"
            description="Biaya mengikuti tabel resmi KIS Banten 2026. Tidak ada biaya tambahan selain kode unik 3 digit untuk rekonsiliasi transfer."
          />

          <div className="mt-10 grid gap-px border border-white/10 bg-white/8 md:grid-cols-2">
            {[{ title: "Mobil", rows: mobil, price: 275000 }, { title: "Motor", rows: motor, price: 175000 }].map((group) => (
              <div key={group.title} className="bg-ink p-6 lg:p-8">
                <div className="flex items-end justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">{group.title}</p>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-[22px] font-800 uppercase text-white">{group.title === "Mobil" ? "Kategori mobil" : "Kategori motor"}</h3>
                  </div>
                  <p className="text-right font-[family-name:var(--font-display)] text-[22px] font-800 text-white">{rupiah(group.price)}</p>
                </div>
                <ul className="mt-4 divide-y divide-white/6">
                  {group.rows.map((c) => (
                    <li key={c.code} className="flex items-center justify-between gap-4 py-2.5">
                      <span className="text-[12.5px] text-white/70">{c.label}</span>
                      <span className="font-[family-name:var(--font-cond)] text-[11px] tracking-[0.06em] text-white/40">{c.code}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 border border-white/10 bg-white/[0.02] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-red" />
              <div>
                <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/40">Rekening resmi</p>
                <p className="mt-1 text-[13px] text-white/80">
                  <span className="font-[family-name:var(--font-display)] font-700 tracking-[0.04em] text-white">{bank.account}</span>
                  {" · "}{bank.name}
                </p>
                <p className="mt-0.5 text-[11.5px] text-white/45">a.n. {bank.holder}</p>
              </div>
            </div>
            <a href="#formulir" className="btn btn-outline shrink-0">Isi formulir</a>
          </div>
        </div>
      </section>

      {/* Formulir */}
      <section id="formulir" className="bg-ink py-14 lg:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-14">
          <div>
            <SectionHeading index="02" label="Formulir pengajuan" title="Buat KIS baru" description="Data yang Anda isi dipakai untuk penerbitan kartu dan pencatatan administrasi." />
            <div className="mt-8 border border-white/10 bg-white/[0.02] p-6 lg:p-8">
              <KisForm bank={bank} />
            </div>
          </div>

          <aside className="space-y-4">
            <div className="border border-white/10 bg-white/[0.02] p-6">
              <p className="eyebrow text-white/35">Alur pengajuan</p>
              <ol className="mt-4 space-y-4">
                {[
                  { icon: FileCheck2, title: "Isi data & pas foto", desc: "Lengkapi identitas KTP, unggah pas foto 3×4, dan pilih disiplin KIS." },
                  { icon: Landmark, title: "Transfer biaya KIS", desc: "Bayar sesuai tabel resmi ditambah 3 digit kode unik rekonsiliasi." },
                  { icon: Clock, title: "Verifikasi pengurus", desc: "Pengurus memeriksa bukti transfer maksimal 1×24 jam kerja." },
                  { icon: ShieldCheck, title: "Terbit & cetak seperti KTP", desc: "Kartu KIS ukuran ID-1 (85,6 × 54 mm depan-belakang) siap dicetak A4 atau PVC." },
                ].map((step) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center border border-white/12 text-red">
                      <step.icon className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-[12.5px] text-white/80">{step.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-white/40">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="border border-white/10 p-6">
              <p className="eyebrow text-white/35">Rekening pembayaran</p>
              <p className="mt-3 text-[13px] leading-relaxed text-white/70">
                {bank.name}
              </p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-700 tracking-[0.04em] text-white">{bank.account}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-white/45">a.n. {bank.holder}</p>
              <p className="mt-3 border-t border-white/8 pt-3 text-[11px] leading-relaxed text-white/35">{bank.note}</p>
            </div>

            <div className="border border-emerald-400/25 bg-emerald-400/[0.05] p-6">
              <p className="eyebrow text-emerald-300">WhatsApp Pengurus KIS</p>
              <p className="mt-2 text-[13px] font-600 text-white/85">{kisPicName}</p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-[17px] font-700 tracking-[0.03em] text-white">
                {kisWaDisplay}
              </p>
              <p className="mt-2 text-[12px] leading-relaxed text-white/55">
                Kendala pengajuan, verifikasi pembayaran, atau cetak kartu dapat menghubungi pengurus KIS dengan menyertakan kode pengajuan.
              </p>
              <a
                href={kisWaUrl}
                target={normalizedWa ? "_blank" : undefined}
                rel={normalizedWa ? "noreferrer" : undefined}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 border border-emerald-400/40 bg-emerald-500/15 px-3 py-2.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-emerald-200 transition hover:bg-emerald-500 hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Hubungi WA Pengurus KIS
              </a>
              <Link href="/kontak" className="btn btn-outline mt-2.5 w-full">Hubungi sekretariat <ArrowUpRight className="h-3 w-3" /></Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
