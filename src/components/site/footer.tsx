import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo, SocialIcon } from "./logo";
import { NAV, buildWhatsappUrl } from "@/lib/site";
import type { SiteSettings } from "@/lib/site";

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#050607]">
      <div className="speed-stripes absolute inset-x-0 top-0 h-[3px] opacity-70" aria-hidden="true" />
      <div className="wrap relative pb-8 pt-16">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1.1fr]">
          <div>
            <Logo />
            <p className="mt-6 max-w-xs text-[13.5px] leading-relaxed text-steel">{settings.tagline}.</p>
            <div className="mt-6 flex items-center gap-2.5">
              {[
                { name: "instagram" as const, href: settings.instagram },
                { name: "facebook" as const, href: settings.facebook },
                { name: "youtube" as const, href: settings.youtube },
                { name: "tiktok" as const, href: settings.tiktok },
              ].map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.name}
                  className="grid h-9 w-9 place-items-center border border-white/12 text-white/55 transition hover:border-red hover:bg-red hover:text-ink"
                >
                  <SocialIcon name={s.name} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <p className="eyebrow text-white/35">Navigasi</p>
            <ul className="mt-5 space-y-2.5">
              {NAV.slice(0, 6).map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="group inline-flex items-center gap-1 text-[13.5px] text-white/65 transition hover:text-white">
                    {n.label}
                    <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eyebrow text-white/35">Program &amp; Tautan</p>
            <ul className="mt-5 space-y-2.5">
              {[
                ["Kartu Izin Start (KIS)", "/kis"],
                ["Open Sponsor & UMKM", "/mitra"],
                ["Agenda kejuaraan", "/agenda"],
                ["Lacak pengajuan", "/lacak"],
                ["Galeri kegiatan", "/galeri"],
                ["Kebijakan privasi", "/kebijakan-privasi"],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-[13.5px] text-white/65 transition hover:text-white">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eyebrow text-white/35">Sekretariat</p>
            <div className="mt-5 space-y-3 text-[13.5px] leading-relaxed text-white/65">
              <p>{settings.address}</p>
              <p className="text-white/45">{settings.office_hours}</p>
              <a
                href={buildWhatsappUrl(settings.whatsapp || settings.phone, "Halo Sekretariat IMI Provinsi Banten, saya ingin bertanya.")}
                target="_blank"
                rel="noreferrer"
                className="block transition hover:text-white"
              >
                {settings.phone}
              </a>
              <a href={`mailto:${settings.email}`} className="block transition hover:text-white">{settings.email}</a>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.maps_query)}`}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 border border-white/15 px-4 py-2.5 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-white/70 transition hover:border-white/40 hover:text-white"
            >
              Lihat peta <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/8 pt-6 text-[11px] text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {settings.site_short}. Seluruh hak cipta dilindungi.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/kebijakan-privasi" className="hover:text-white/70">Kebijakan Privasi</Link>
            <Link href="/kredit-gambar" className="hover:text-white/70">Kredit Gambar</Link>
            <Link href="/admin/login" className="hover:text-white/70">Dashboard Pengurus</Link>
          </div>
        </div>
        <p className="mt-4 max-w-4xl text-[10.5px] leading-relaxed text-white/25">{settings.placeholder_notice}</p>
      </div>
    </footer>
  );
}
