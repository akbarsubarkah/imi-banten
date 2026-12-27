import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  Handshake,
  MapPin,
  Megaphone,
  MessageCircle,
  Store,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings, buildWhatsappUrl } from "@/lib/site";
import { buildWaLink, formatWaDisplay, SPONSOR_TIERS, UMKM_BOOTHS, type PartnerType } from "@/lib/partners";
import { PageHero } from "@/components/ui/page-hero";
import { SectionHeading } from "@/components/ui/section-heading";
import { PartnerForm } from "@/components/forms/partner-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Open Sponsor & UMKM",
  description:
    "Peluang sponsorship kejuaraan otomotif dan pendaftaran tenant bazar UMKM lokal Provinsi Banten bersama IMI Banten.",
};

export default async function MitraPage({
  searchParams,
}: {
  searchParams: Promise<{ jenis?: string }>;
}) {
  const sp = await searchParams;
  const defaultType: PartnerType = sp.jenis === "umkm" ? "umkm" : "sponsor";

  const [settings, upcomingEvents, approvedPartners] = await Promise.all([
    getSettings(),
    prisma.event.findMany({
      where: { published: true, startAt: { gte: new Date() } },
      orderBy: { startAt: "asc" },
      select: { id: true, title: true, category: true },
      take: 15,
    }),
    prisma.partnerApplication.findMany({
      where: { published: true, status: "disetujui" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 24,
    }),
  ]);

  const sponsors = approvedPartners.filter((p) => p.type === "sponsor");
  const umkms = approvedPartners.filter((p) => p.type === "umkm");

  const contacts = {
    sponsor: {
      name: settings.sponsor_pic_name || "PIC Kemitraan & Open Sponsor IMI Banten",
      whatsapp: settings.sponsor_whatsapp || settings.whatsapp,
    },
    umkm: {
      name: settings.umkm_pic_name || "PIC Tenant & Bazar UMKM IMI Banten",
      whatsapp: settings.umkm_whatsapp || settings.whatsapp,
    },
  };

  const sponsorWaUrl = buildWaLink(
    contacts.sponsor.whatsapp,
    "Halo, saya ingin bertanya mengenai paket Open Sponsor IMI Provinsi Banten 2026."
  );
  const umkmWaUrl = buildWaLink(
    contacts.umkm.whatsapp,
    "Halo, saya ingin mendaftar Tenant / Bazar UMKM pada event IMI Provinsi Banten 2026."
  );

  return (
    <>
      <PageHero
        eyebrow="Kemitraan & Ekonomi Lokal"
        title={
          <>
            Open Sponsor
            <br />
            <span className="outline-text">&amp; Tenant UMKM</span>
          </>
        }
        description="Bergabung dalam ekosistem kejuaraan otomotif IMI Provinsi Banten 2026 — terbuka bagi brand nasional/daerah sebagai sponsor resmi serta pelaku UMKM Banten untuk membuka tenant bazar di area event."
        crumbs={[{ label: "Sponsor & UMKM" }]}
      >
        <a href="#formulir" className="btn">
          Daftar Sponsor / UMKM <ArrowRight className="h-4 w-4" />
        </a>
        <Link href="/lacak" className="btn btn-outline">
          Lacak Pengajuan
        </Link>
      </PageHero>

      {/* ============================== 01. OPEN SPONSOR ============================== */}
      <section className="border-b border-white/10 bg-ink py-16 lg:py-22">
        <div className="wrap">
          <SectionHeading
            index="01"
            label="Program Sponsorship"
            title="Paket Open Sponsor 2026"
            description="Jangkau ribuan penonton, pembalap, kru tim, dan komunitas otomotif di delapan kabupaten/kota Provinsi Banten."
            action={
              <div className="flex flex-wrap gap-2">
                <a href={sponsorWaUrl} target="_blank" rel="noreferrer" className="btn !bg-emerald-600 hover:!bg-emerald-500">
                  <MessageCircle className="h-3.5 w-3.5" /> WA PIC Sponsor
                </a>
                <Link href="/mitra?jenis=sponsor#formulir" className="btn btn-outline">
                  Ajukan Sponsor <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            }
          />

          <div className="mt-10 grid gap-px border border-white/10 bg-white/10 lg:grid-cols-3">
            {SPONSOR_TIERS.map((tier, idx) => (
              <div
                key={tier.name}
                className={`flex flex-col justify-between p-7 lg:p-8 ${
                  idx === 0 ? "bg-[#120b0c]" : "bg-ink"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-[family-name:var(--font-cond)] text-[10px] tracking-[0.2em] text-white/35">
                      TIER 0{idx + 1}
                    </span>
                    <span
                      className={`px-2.5 py-1 font-[family-name:var(--font-cond)] text-[9.5px] font-700 uppercase tracking-[0.16em] ${
                        idx === 0 ? "bg-red text-ink" : "border border-white/15 text-white/60"
                      }`}
                    >
                      {tier.badge}
                    </span>
                  </div>
                  <h3 className="mt-4 font-[family-name:var(--font-display)] text-[22px] font-800 uppercase leading-tight text-white">
                    {tier.name}
                  </h3>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-white/55">{tier.summary}</p>

                  <ul className="mt-6 space-y-3 border-t border-white/10 pt-5">
                    {tier.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-white/70">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/mitra?jenis=sponsor#formulir"
                  className={`mt-8 w-full ${idx === 0 ? "btn" : "btn btn-outline"}`}
                >
                  Pilih paket ini <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================== 02. TENANT UMKM ============================== */}
      <section className="border-b border-white/10 bg-paper py-16 text-ink lg:py-22">
        <div className="wrap">
          <SectionHeading
            tone="light"
            index="02"
            label="Pemberdayaan Ekonomi Daerah"
            title="Open Tenant & Bazar UMKM Banten"
            description="Setiap seri kejuaraan IMI Banten menghadirkan zona kuliner, apparel, aksesoris otomotif, dan produk lokal bagi pelaku UMKM kabupaten/kota."
            action={
              <div className="flex flex-wrap gap-2">
                <a href={umkmWaUrl} target="_blank" rel="noreferrer" className="btn !bg-emerald-600 hover:!bg-emerald-500">
                  <MessageCircle className="h-3.5 w-3.5" /> WA PIC UMKM
                </a>
                <Link href="/mitra?jenis=umkm#formulir" className="btn btn-ink">
                  Daftar Tenant UMKM <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            }
          />

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {UMKM_BOOTHS.map((booth, i) => (
              <div
                key={booth.name}
                className="flex flex-col justify-between border border-ink/12 bg-white p-6 transition hover:border-ink/35"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-red">
                      {booth.tag}
                    </span>
                    <span className="font-[family-name:var(--font-cond)] text-[10px] tracking-[0.18em] text-ink/30">
                      0{i + 1}
                    </span>
                  </div>
                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-[18px] font-800 uppercase text-ink">
                    {booth.name}
                  </h3>
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-ink/60">{booth.desc}</p>
                </div>
                <Link
                  href="/mitra?jenis=umkm#formulir"
                  className="mt-6 inline-flex items-center gap-1.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-ink/55 transition hover:text-red"
                >
                  Ajukan lapak <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-px border border-ink/12 bg-ink/10 sm:grid-cols-3">
            {[
              {
                icon: Users,
                title: "Arus Pengunjung Tinggi",
                desc: "Pembalap, mekanik, klub motor/mobil, dan penonton dari berbagai daerah di Banten.",
              },
              {
                icon: Megaphone,
                title: "Promosi Bersama Event",
                desc: "Tenant terpilih dipublikasikan pada direktori resmi situs dan materi publikasi kejuaraan.",
              },
              {
                icon: Handshake,
                title: "Kurasi & Penempatan Rapi",
                desc: "Pengaturan zona kuliner & non-kuliner oleh panitia agar setiap tenant tampil optimal.",
              },
            ].map((b) => (
              <div key={b.title} className="bg-paper p-6">
                <b.icon className="h-5 w-5 text-red" strokeWidth={1.6} />
                <p className="mt-3 font-[family-name:var(--font-display)] text-[15px] font-700 uppercase text-ink">
                  {b.title}
                </p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink/60">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================== 03. FORMULIR ============================== */}
      <section id="formulir" className="border-b border-white/10 bg-ink py-16 lg:py-22">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-14">
          <div>
            <SectionHeading
              index="03"
              label="Formulir Kemitraan"
              title="Daftar Open Sponsor atau UMKM"
              description="Pilih tab Open Sponsor atau Tenant UMKM, lengkapi data usaha, lalu pantau status kurasi dengan kode pengajuan."
            />
            <div className="mt-8 border border-white/10 bg-white/[0.02] p-6 lg:p-8">
              <PartnerForm events={upcomingEvents} defaultType={defaultType} contacts={contacts} />
            </div>
          </div>

          <aside className="space-y-4">
            <div className="border border-emerald-400/25 bg-emerald-400/[0.05] p-6">
              <p className="eyebrow text-emerald-300">WhatsApp PIC Resmi</p>
              <div className="mt-4 space-y-4">
                <div className="border-b border-white/10 pb-4">
                  <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/45">
                    Open Sponsor
                  </p>
                  <p className="mt-1 text-[13px] text-white/85">{contacts.sponsor.name}</p>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-[16px] font-700 tracking-[0.03em] text-white">
                    {formatWaDisplay(contacts.sponsor.whatsapp)}
                  </p>
                  <a
                    href={sponsorWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 border border-emerald-400/40 bg-emerald-500/15 px-3 py-2.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-emerald-200 transition hover:bg-emerald-500 hover:text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Hubungi WA Sponsor
                  </a>
                </div>

                <div>
                  <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/45">
                    Tenant &amp; Bazar UMKM
                  </p>
                  <p className="mt-1 text-[13px] text-white/85">{contacts.umkm.name}</p>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-[16px] font-700 tracking-[0.03em] text-white">
                    {formatWaDisplay(contacts.umkm.whatsapp)}
                  </p>
                  <a
                    href={umkmWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 border border-emerald-400/40 bg-emerald-500/15 px-3 py-2.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.16em] text-emerald-200 transition hover:bg-emerald-500 hover:text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Hubungi WA UMKM
                  </a>
                </div>
              </div>
            </div>
            <div className="border border-white/10 bg-white/[0.02] p-6">
              <p className="eyebrow text-white/35">Alur kemitraan</p>
              <ol className="mt-4 space-y-4">
                {[
                  { title: "Kirim pengajuan", desc: "Isi profil brand atau UMKM, pilih paket/booth, dan lampirkan logo/katalog." },
                  { title: "Kurasi & konfirmasi", desc: "Tim kemitraan IMI Banten menghubungi via WhatsApp dalam 1–3 hari kerja." },
                  { title: "Kesepakatan & penempatan", desc: "Finalisasi materi logo sponsor atau plot booth UMKM di lokasi kejuaraan." },
                  { title: "Publikasi resmi", desc: "Brand sponsor & UMKM terverifikasi tampil pada direktori resmi IMI Banten." },
                ].map((st, idx) => (
                  <li key={st.title} className="flex gap-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center border border-white/15 font-[family-name:var(--font-cond)] text-[10px] font-700 text-red">
                      0{idx + 1}
                    </span>
                    <div>
                      <p className="text-[12.5px] text-white/85">{st.title}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-white/40">{st.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="border border-white/10 p-6">
              <p className="eyebrow text-white/35">Tim Kemitraan &amp; Bazar</p>
              <p className="mt-3 text-[13px] text-white/75">{settings.address}</p>
              <p className="mt-1.5 text-[12px] text-white/45">{settings.office_hours}</p>
              <div className="mt-4 space-y-1.5 border-t border-white/8 pt-3 text-[12.5px] text-white/65">
                <a
                  href={buildWhatsappUrl(settings.whatsapp || settings.phone, "Halo Sekretariat IMI Provinsi Banten, saya ingin bertanya.")}
                  target="_blank"
                  rel="noreferrer"
                  className="block hover:text-white"
                >
                  {settings.phone}
                </a>
                <a href={`mailto:${settings.email}`} className="block hover:text-white">
                  {settings.email}
                </a>
              </div>
              <Link href="/kontak" className="btn btn-outline mt-5 w-full">
                Hubungi Sekretariat <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* ============================== 04. DIREKTORI ============================== */}
      <section className="bg-[#050607] py-16 lg:py-22">
        <div className="wrap">
          <SectionHeading
            index="04"
            label="Kolaborator Musim 2026"
            title="Sponsor & UMKM Terverifikasi"
            description="Brand mitra dan pelaku UMKM daerah yang telah diverifikasi serta dipublikasikan melalui dashboard pengurus."
          />

          {sponsors.length > 0 && (
            <div className="mt-10">
              <p className="mb-4 flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.18em] text-red">
                <Building2 className="h-3.5 w-3.5" /> Official Sponsor &amp; Mitra
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {sponsors.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-col justify-between border border-white/10 bg-ink p-6 transition hover:border-white/25"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-4">
                          {s.logo ? (
                            <div className="grid h-14 w-24 shrink-0 place-items-center border border-white/10 bg-white/[0.04] p-2">
                              <img src={s.logo} alt={s.businessName} className="max-h-10 w-auto object-contain" />
                            </div>
                          ) : (
                            <div className="grid h-14 w-14 shrink-0 place-items-center border border-white/10 bg-white/5 font-[family-name:var(--font-display)] text-sm font-800 text-white/60">
                              {s.businessName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <span className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-red">
                              {s.packageTier || s.category}
                            </span>
                            <h3 className="mt-0.5 font-[family-name:var(--font-display)] text-[18px] font-700 text-white">
                              {s.businessName}
                            </h3>
                          </div>
                        </div>
                      </div>
                      <p className="mt-4 text-[13px] leading-relaxed text-white/55">{s.description}</p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-3 text-[11px] text-white/40">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3 w-3" /> {s.city || "Banten"}
                      </span>
                      {s.instagram && (
                        <a
                          href={s.instagram}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-white/65 hover:text-red"
                        >
                          Profil brand <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {umkms.length > 0 && (
            <div className="mt-12">
              <p className="mb-4 flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.18em] text-red">
                <Store className="h-3.5 w-3.5" /> Tenant UMKM Banten
              </p>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {umkms.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-col justify-between border border-white/10 bg-ink p-5 transition hover:border-white/25"
                  >
                    <div>
                      <div className="flex items-center gap-3.5">
                        {u.logo ? (
                          <div className="h-14 w-14 shrink-0 overflow-hidden border border-white/10 bg-white/5">
                            <img src={u.logo} alt={u.businessName} className="h-full w-full object-cover" />
                          </div>
                        ) : (
                          <div className="grid h-14 w-14 shrink-0 place-items-center border border-white/10 bg-white/5 font-[family-name:var(--font-display)] text-sm font-800 text-white/60">
                            {u.businessName.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-red">
                            {u.category}
                          </span>
                          <h3 className="truncate font-[family-name:var(--font-display)] text-[16px] font-700 text-white">
                            {u.businessName}
                          </h3>
                          {u.packageTier && (
                            <p className="text-[10.5px] text-white/40">{u.packageTier}</p>
                          )}
                        </div>
                      </div>
                      <p className="mt-3.5 text-[12.5px] leading-relaxed text-white/55">{u.description}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3 text-[11px] text-white/40">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3 w-3" /> {u.city || "Banten"}
                      </span>
                      {u.instagram && (
                        <a
                          href={u.instagram}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-white/65 hover:text-red"
                        >
                          Lihat UMKM <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sponsors.length === 0 && umkms.length === 0 && (
            <div className="mt-8 border border-dashed border-white/15 p-10 text-center">
              <p className="text-[14px] text-white/60">Slot Sponsor &amp; UMKM musim 2026 masih terbuka.</p>
              <a href="#formulir" className="btn mt-4">Jadilah yang pertama mendaftar</a>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
