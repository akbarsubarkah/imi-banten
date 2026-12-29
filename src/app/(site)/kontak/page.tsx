import Link from "next/link";
import { MapPin, Phone, Mail, Clock, ArrowUpRight } from "lucide-react";
import { getSettings, buildOfficeMapsEmbedQuery, buildOfficeMapsUrl, buildWhatsappUrl } from "@/lib/site";
import { PageHero } from "@/components/ui/page-hero";
import { ContactForm } from "@/components/forms/forms";

export const metadata = {
  title: "Kontak & Lokasi",
  description: "Alamat sekretariat, kontak resmi, dan formulir pesan IMI Provinsi Banten.",
};

export default async function KontakPage() {
  const s = await getSettings();
  const mapsUrl = buildOfficeMapsUrl(s);
  const mapsEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(buildOfficeMapsEmbedQuery(s))}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  return (
    <>
      <PageHero
        eyebrow="Kontak"
        title={<>Hubungi<br /><span className="outline-text">sekretariat</span></>}
        description="Sampaikan pertanyaan, permohonan informasi, atau pengajuan kerja sama melalui kanal resmi berikut."
        crumbs={[{ label: "Kontak" }]}
      />

      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <div className="grid gap-px border border-white/10 bg-white/8 sm:grid-cols-2">
              {[
                { icon: MapPin, label: "Sekretariat", value: s.address, href: mapsUrl },
                { icon: Clock, label: "Jam layanan", value: s.office_hours },
                {
                  icon: Phone,
                  label: "WhatsApp Sekretariat",
                  value: s.phone,
                  href: buildWhatsappUrl(s.whatsapp || s.phone, "Halo Sekretariat IMI Provinsi Banten, saya ingin bertanya."),
                },
                { icon: Mail, label: "Email", value: s.email, href: `mailto:${s.email}` },
              ].map(({ icon: Icon, label, value, href }) => (
                <div key={label} className="bg-ink p-5">
                  <p className="flex items-center gap-2 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/35">
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </p>
                  {href ? (
                    <a
                      href={href}
                      target={href.startsWith("http") ? "_blank" : undefined}
                      rel={href.startsWith("http") ? "noreferrer" : undefined}
                      className="mt-2 block text-[13px] leading-relaxed text-white/75 underline decoration-white/25 underline-offset-4 transition hover:text-white"
                    >
                      {value}
                    </a>
                  ) : (
                    <p className="mt-2 text-[13px] leading-relaxed text-white/75">{value}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 overflow-hidden border border-white/10">
              <iframe
                title="Peta lokasi Banten"
                src={mapsEmbed}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-[300px] w-full grayscale-[0.4] contrast-[1.05]"
              />
            </div>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-white/45 transition hover:text-white"
            >
              Buka di Google Maps <ArrowUpRight className="h-3 w-3" />
            </a>

            <p className="mt-6 border-t border-white/8 pt-4 text-[11px] leading-relaxed text-white/30">
              {s.placeholder_notice} Informasi kontak resmi akan diperbarui melalui dashboard pengurus.
            </p>
          </div>

          <div className="border border-white/10 bg-white/[0.02] p-6 lg:p-8">
            <p className="eyebrow text-red">Formulir pesan</p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-[24px] font-700 text-white">Kirim pertanyaan</h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/45">
              Pesan masuk ke dashboard pengurus dan dijawab melalui email yang Anda cantumkan.
            </p>
            <div className="mt-6">
              <ContactForm
                subjects={[
                  "Informasi lisensi",
                  "Registrasi klub",
                  "Pendaftaran event",
                  "Kerja sama & sponsor",
                  "Media & publikasi",
                  "Lainnya",
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#050607] py-12">
        <div className="wrap flex flex-wrap items-center justify-between gap-4">
          <p className="text-[12.5px] text-white/45">Ingin mengikuti agenda terdekat?</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/agenda" className="btn btn-outline">Lihat agenda</Link>
            <Link href="/kis" className="btn">Buat Kartu KIS</Link>
          </div>
        </div>
      </section>
    </>
  );
}
