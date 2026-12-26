import Link from "next/link";
import Image from "next/image";
import { FileText, Target, Flag, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/site";
import { PageHero } from "@/components/ui/page-hero";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";
import { StaffStructure } from "@/components/site/staff-structure";

export const metadata = {
  title: "Profil Organisasi",
  description: "Sejarah, visi, misi, struktur kepengurusan, dan program kerja IMI Provinsi Banten.",
};

export default async function ProfilPage() {
  const [s, staff] = await Promise.all([
    getSettings(),
    prisma.staff.findMany({ where: { published: true }, orderBy: [{ order: "asc" }, { name: "asc" }] }),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Profil organisasi"
        title={<>Ikatan Motor Indonesia<br /><span className="outline-text">Provinsi Banten</span></>}
        description={s.about_short}
        image="/img/profile-sejarah.jpg"
        crumbs={[{ label: "Profil" }]}
      >
        <Link href="#struktur" className="btn">Struktur kepengurusan</Link>
        <Link href="/kontak" className="btn btn-outline">Hubungi sekretariat</Link>
      </PageHero>

      {/* Sejarah & visi */}
      <section className="bg-ink py-16 lg:py-24">
        <div className="wrap grid gap-14 lg:grid-cols-[1fr_1fr] lg:gap-20">
          <div>
            <SectionHeading index="01" label="Sejarah" title={<>Tumbuh bersama<br />otomotif Banten</>} />
            <div className="mt-8 space-y-4 text-[14.5px] leading-relaxed text-white/65">
              {(s.history_text || "")
                .split(/\n\s*\n/)
                .map((p) => p.trim())
                .filter(Boolean)
                .map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              <div className="border-l-2 border-red pl-5 text-[13px] leading-relaxed text-white/45">
                {s.founded_note}
              </div>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { year: "1906", title: "Lahirnya IMI Pusat", desc: "Cikal bakal IMI berdiri di Semarang (JMC) dan menjadi anggota FIA & FIM." },
                { year: "2000", title: "IMI Provinsi Banten", desc: "Hadirnya pengprov seiring berdirinya Provinsi Banten untuk 8 kabupaten/kota." },
                { year: "2022–2027", title: "Era Digital & Prestasi", desc: "Penguatan pembinaan atlet, kejurda, dan layanan KIS digital." },
              ].map((m) => (
                <div key={m.year} className="border border-white/10 bg-white/[0.02] p-4">
                  <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-red">
                    {m.year}
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-[14px] font-700 text-white">
                    {m.title}
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-white/45">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <Reveal className="relative aspect-[4/5] overflow-hidden border border-white/10">
            <Image src="/img/profile-visi.jpg" alt="Sirkuit balap" fill sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6">
              <p className="eyebrow text-red">Visi</p>
              <p className="mt-3 font-[family-name:var(--font-display)] text-[22px] font-700 leading-tight text-white">
                Menjadi organisasi otomotif daerah yang profesional, inklusif, dan berprestasi di tingkat nasional.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Misi */}
      <section className="border-y border-white/10 bg-[#050607] py-16 lg:py-20">
        <div className="wrap">
          <SectionHeading index="02" label="Visi & misi" title="Arah kerja organisasi" />
          <div className="mt-10 grid gap-px bg-white/8 md:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Target, title: "Pembinaan berjenjang", desc: "Membangun jalur pembinaan dari usia dini hingga level nasional melalui klub anggota." },
              { icon: ShieldCheck, title: "Keselamatan utama", desc: "Menegakkan standar keselamatan lintasan, kendaraan, dan perlengkapan peserta." },
              { icon: Flag, title: "Kompetisi berkualitas", desc: "Menyusun kalender kejuaraan yang teratur, transparan, dan mudah diakses." },
              { icon: FileText, title: "Layanan digital", desc: "Menghadirkan layanan lisensi dan registrasi yang cepat, tercatat, dan dapat dilacak." },
            ].map((m) => (
              <div key={m.title} className="group bg-[#050607] p-6 transition hover:bg-white/[0.03]">
                <m.icon className="h-6 w-6 text-red" strokeWidth={1.5} />
                <h3 className="mt-5 font-[family-name:var(--font-display)] text-[16px] font-700 uppercase tracking-[0.01em] text-white">{m.title}</h3>
                <p className="mt-2 text-[12.5px] leading-relaxed text-white/45">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Struktur */}
      <section id="struktur" className="bg-ink py-16 lg:py-24">
        <div className="wrap">
          <SectionHeading
            index="03"
            label="Struktur kepengurusan"
            title="Pengurus provinsi"
            description="Susunan personalia pengurus IMI Banten Masa Bakti 2022 – 2027 sesuai Surat Keputusan IMI Pusat Nomor 065/IMI/KEP/IV/2024."
          />

          <StaffStructure
            staff={staff.map((p) => ({
              id: p.id,
              slug: p.slug,
              name: p.name,
              position: p.position,
              bidang: p.bidang,
              photo: p.photo,
            }))}
          />
        </div>
      </section>

      {/* Program kerja */}
      <section className="border-t border-white/10 bg-paper py-16 text-ink lg:py-24">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div>
            <SectionHeading tone="light" index="04" label="Program kerja" title={<>Rencana kerja<br />tahunan</>} />
            <p className="mt-6 max-w-md text-[14px] leading-relaxed text-ink/60">
              Program kerja disusun sebagai dasar pelaksanaan kegiatan dan pelaporan kepada pengurus pusat.
              Ringkasan berikut dapat diperbarui pengurus melalui dashboard.
            </p>
          </div>
          <ol className="divide-y divide-ink/10 border-y border-ink/10">
            {[
              ["Penyusunan Kalender Klub Event dan Kejuaraan Daerah", "Sinkronisasi jadwal dengan klub dan penyelenggara agar tidak bertabrakan."],
              ["Sertifikasi dan Pembinaan Juri", "Pelatihan dan penyegaran materi bagi juri serta petugas keselamatan."],
              ["Pembinaan usia dini", "Program karting dan motocross pemula bersama klub anggota."],
              ["Digitalisasi layanan", "Pendaftaran, lisensi, dan pelaporan kegiatan melalui portal resmi."],
              ["Penguatan data klub dan atlet", "Pemutakhiran direktori serta verifikasi berkala."],
            ].map(([title, desc], i) => (
              <li key={title} className="flex gap-5 py-5">
                <span className="font-[family-name:var(--font-cond)] text-[11px] tracking-[0.16em] text-red">0{i + 1}</span>
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-[15px] font-700 text-ink">{title}</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-ink/55">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
