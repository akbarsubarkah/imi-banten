import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Download, FileText, Target, Flag, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/site";
import { PageHero } from "@/components/ui/page-hero";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";

export const metadata = {
  title: "Profil Organisasi",
  description: "Sejarah, visi, misi, struktur kepengurusan, dan program kerja IMI Provinsi Banten.",
};

export default async function ProfilPage() {
  const [s, staff, documents] = await Promise.all([
    getSettings(),
    prisma.staff.findMany({ where: { published: true }, orderBy: [{ order: "asc" }, { name: "asc" }] }),
    prisma.document.findMany({ where: { published: true }, take: 4, orderBy: { createdAt: "asc" } }),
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

          {(() => {
            const pembina = staff.filter((p) => p.bidang === "Badan Pembina");
            const penasehat = staff.filter((p) => p.bidang === "Badan Penasehat");
            const pengcab = staff.filter((p) => p.bidang === "Pengcab Kabupaten/Kota");

            const isCoreGroup = (b?: string | null) =>
              b === "Pimpinan" || b === "Sekretariat" || b === "Keuangan";
            const isBidangChair = (b?: string | null) =>
              (b ?? "").startsWith("Bidang ");
            const isKomisi = (b?: string | null) =>
              (b ?? "").startsWith("Komisi ");

            const pimpinan = staff.filter((p) => isCoreGroup(p.bidang));
            const ketuaBidang = staff.filter((p) => isBidangChair(p.bidang));
            const komisiItems = staff.filter((p) => isKomisi(p.bidang));
            const lainnya = staff.filter(
              (p) =>
                p.bidang !== "Badan Pembina" &&
                p.bidang !== "Badan Penasehat" &&
                p.bidang !== "Pengcab Kabupaten/Kota" &&
                !(p.bidang ?? "").toLowerCase().includes("badan") &&
                !isCoreGroup(p.bidang) &&
                !isBidangChair(p.bidang) &&
                !isKomisi(p.bidang)
            );
            const badanLainnya = staff.filter(
              (p) =>
                (p.bidang ?? "").toLowerCase().includes("badan") &&
                p.bidang !== "Badan Pembina" &&
                p.bidang !== "Badan Penasehat"
            );

            // Kelompokkan komisi berdasarkan bidang komisi sesuai urutan SK
            const komisiGroups: { title: string; items: typeof staff }[] = [];
            for (const item of komisiItems) {
              const groupTitle = item.bidang ?? "Komisi";
              let existing = komisiGroups.find((g) => g.title === groupTitle);
              if (!existing) {
                existing = { title: groupTitle, items: [] };
                komisiGroups.push(existing);
              }
              existing.items.push(item);
            }

            const renderGrid = (items: typeof staff, colsClass = "sm:grid-cols-2 lg:grid-cols-3") => (
              <div className={`mt-4 grid gap-3 ${colsClass}`}>
                {items.map((p) => (
                  <Link
                    key={p.id}
                    href={`/profil/pengurus/${p.slug}`}
                    className="group flex items-center gap-4 border border-white/10 bg-white/[0.02] p-4.5 transition hover:border-white/25"
                  >
                    <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden border border-white/12 bg-ink-3 font-[family-name:var(--font-display)] text-base font-800 text-white/40">
                      {p.photo ? (
                        <Image src={p.photo} alt={p.name} width={56} height={56} className="h-full w-full object-cover" />
                      ) : (
                        p.name
                          .split(" ")
                          .filter(Boolean)
                          .slice(-2)
                          .map((w) => w[0])
                          .join("")
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] text-red leading-snug">
                        {p.position}
                      </p>
                      <p className="mt-1 font-[family-name:var(--font-display)] text-[14.5px] font-700 leading-snug text-white">
                        {p.name}
                      </p>
                      {p.bidang && (
                        <p className="mt-0.5 truncate text-[11px] text-white/35">{p.bidang}</p>
                      )}
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-white/20 transition group-hover:text-red" />
                  </Link>
                ))}
              </div>
            );

            const renderSectionHeader = (title: string, badge: string) => (
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="font-[family-name:var(--font-display)] text-[20px] font-700 uppercase tracking-[0.02em] text-white">
                  {title}
                </h3>
                <span className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/40">
                  {badge}
                </span>
              </div>
            );

            if (staff.length === 0) {
              return <p className="mt-8 text-sm text-white/40">Data pengurus belum tersedia.</p>;
            }

            const totalProvinsi = pimpinan.length + ketuaBidang.length + komisiItems.length + lainnya.length;

            return (
              <div className="mt-12 space-y-14">
                {/* I. Badan Pembina */}
                {pembina.length > 0 && (
                  <div>
                    {renderSectionHeader("I. Badan Pembina", `${pembina.length} Unsur`)}
                    {renderGrid(pembina)}
                  </div>
                )}

                {/* II. Badan Penasehat */}
                {penasehat.length > 0 && (
                  <div>
                    {renderSectionHeader("II. Badan Penasehat", `${penasehat.length} Anggota`)}
                    {renderGrid(penasehat)}
                  </div>
                )}

                {/* III. Pengurus Provinsi */}
                <div>
                  {renderSectionHeader("III. Pengurus Provinsi", `${totalProvinsi} Posisi`)}

                  <div className="mt-6 space-y-10">
                    {pimpinan.length > 0 && (
                      <div>
                        <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-white/55">
                          Pimpinan, Sekretariat &amp; Keuangan
                        </p>
                        {renderGrid(pimpinan, "sm:grid-cols-2")}
                      </div>
                    )}

                    {ketuaBidang.length > 0 && (
                      <div>
                        <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-white/55">
                          Ketua Bidang
                        </p>
                        {renderGrid(ketuaBidang, "sm:grid-cols-2 lg:grid-cols-4")}
                      </div>
                    )}

                    {komisiGroups.map((group) => (
                      <div key={group.title}>
                        <div className="flex items-center justify-between">
                          <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-white/55">
                            {group.title}
                          </p>
                          <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/30">
                            {group.items.length} Posisi
                          </span>
                        </div>
                        {renderGrid(group.items)}
                      </div>
                    ))}

                    {lainnya.length > 0 && (
                      <div>
                        <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-white/55">
                          Pengurus Lainnya
                        </p>
                        {renderGrid(lainnya)}
                      </div>
                    )}
                  </div>
                </div>

                {badanLainnya.length > 0 && (
                  <div>
                    {renderSectionHeader("Badan Pengurus Lainnya", `${badanLainnya.length} Badan`)}
                    {renderGrid(badanLainnya)}
                  </div>
                )}

                {/* IV. Pengurus 8 Kota / Kabupaten */}
                <div>
                  {renderSectionHeader("IV. Pengurus 8 Kota / Kabupaten", `${pengcab.length} Pengcab`)}
                  {pengcab.length > 0 ? (
                    renderGrid(pengcab, "sm:grid-cols-2 lg:grid-cols-4")
                  ) : (
                    <p className="mt-4 text-sm text-white/40">Data pengurus 8 kota/kabupaten belum tersedia.</p>
                  )}
                </div>
              </div>
            );
          })()}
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
            <a href="#dokumen" className="btn btn-ghost-dark mt-8">Unduh dokumen <Download className="h-3.5 w-3.5" /></a>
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

      {/* Dokumen */}
      <section id="dokumen" className="bg-ink py-16 lg:py-20">
        <div className="wrap">
          <SectionHeading index="05" label="Dokumen organisasi" title="Unduhan resmi" />
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {documents.map((d) => (
              <a key={d.id} href={d.fileUrl} download className="group flex items-center gap-4 border border-white/10 bg-white/[0.02] p-5 transition hover:border-white/25">
                <span className="grid h-11 w-11 shrink-0 place-items-center border border-white/12 text-red"><FileText className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] text-white/85">{d.title}</p>
                  <p className="mt-0.5 text-[11px] text-white/35">{d.category} · {d.size}</p>
                </div>
                <Download className="h-4 w-4 shrink-0 text-white/25 transition group-hover:text-red" />
              </a>
            ))}
            {documents.length === 0 && <p className="text-sm text-white/40">Belum ada dokumen yang dipublikasikan.</p>}
          </div>
          <p className="mt-6 text-[11px] leading-relaxed text-white/30">
            Dokumen contoh — berkas resmi (AD/ART, SK kepengurusan, program kerja) diunggah pengurus melalui dashboard.
          </p>
        </div>
      </section>
    </>
  );
}
