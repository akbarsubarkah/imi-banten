"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, X, ArrowUpRight } from "lucide-react";
import { SmartAutocomplete } from "@/components/ui/smart-autocomplete";
import { Logo, SocialIcon } from "./logo";
import { NAV, buildWhatsappUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

type Props = {
  officeHours: string;
  phone: string;
  email: string;
  socials: { instagram: string; facebook: string; youtube: string; tiktok: string };
};

export function SiteHeader({ officeHours, phone, email, socials }: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open || searchOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, searchOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50">
        {/* utility bar */}
        <div
          className={cn(
            "hidden overflow-hidden border-b border-white/8 bg-[#050607] transition-all duration-300 lg:block",
            scrolled ? "max-h-0 opacity-0" : "max-h-10 opacity-100"
          )}
        >
          <div className="wrap flex h-9 items-center justify-between">
            <div className="flex items-center gap-2.5 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.2em] text-white/70">
              <span className="h-1.5 w-1.5 bg-red pulse-dot" />
              Ikatan Motor Indonesia · Provinsi Banten
            </div>
            <div className="flex items-center gap-5 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-white/60">
              <a href={`mailto:${email}`} className="transition hover:text-white">{email}</a>
              <span className="h-3 w-px bg-white/15" />
              <div className="flex items-center gap-2.5">
                <a href={socials.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="transition hover:text-white"><SocialIcon name="instagram" /></a>
                <a href={socials.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="transition hover:text-white"><SocialIcon name="facebook" /></a>
                <a href={socials.youtube} target="_blank" rel="noreferrer" aria-label="YouTube" className="transition hover:text-white"><SocialIcon name="youtube" /></a>
                <a href={socials.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok" className="transition hover:text-white"><SocialIcon name="tiktok" /></a>
              </div>
            </div>
          </div>
        </div>

        <header
          className={cn(
            "border-b transition-all duration-300",
            scrolled
              ? "border-white/10 bg-ink/92 backdrop-blur-xl"
              : "border-transparent bg-gradient-to-b from-black/65 via-black/25 to-transparent"
          )}
        >
          <div className={cn("wrap flex items-center justify-between transition-all duration-300", scrolled ? "h-[62px]" : "h-[76px]")}>
            <Logo />

            <nav className="hidden items-center gap-4 xl:flex">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative whitespace-nowrap py-2 font-[family-name:var(--font-cond)] text-[11px] font-600 uppercase tracking-[0.15em] transition-colors",
                    isActive(item.href) ? "text-white" : "text-white/62 hover:text-white"
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "absolute -bottom-0.5 left-0 h-[2px] bg-red transition-all duration-300",
                      isActive(item.href) ? "w-full" : "w-0 group-hover:w-full"
                    )}
                  />
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                onClick={() => setSearchOpen(true)}
                aria-label="Cari di situs"
                className="grid h-10 w-10 shrink-0 place-items-center border border-white/12 text-white/70 transition hover:border-white/35 hover:text-white"
              >
                <Search className="h-[17px] w-[17px]" strokeWidth={1.7} />
              </button>
              <Link
                href="/kis"
                className="btn shrink-0 whitespace-nowrap !px-3 !py-2.5 text-[10px] sm:!px-4 sm:text-[11px]"
              >
                Daftar KIS <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                onClick={() => setOpen(true)}
                aria-label="Buka menu"
                className="grid h-10 w-10 shrink-0 place-items-center border border-white/12 text-white xl:hidden"
              >
                <Menu className="h-[19px] w-[19px]" strokeWidth={1.7} />
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* mobile menu */}
      <div
        className={cn(
          "fixed inset-0 z-[60] bg-ink transition-all duration-500 xl:hidden",
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        <div className="grid-lines absolute inset-0 opacity-[0.35]" aria-hidden="true" />
        <div className="wrap relative flex h-[76px] items-center justify-between">
          <Logo />
          <button onClick={() => setOpen(false)} aria-label="Tutup menu" className="grid h-10 w-10 place-items-center border border-white/15 text-white">
            <X className="h-5 w-5" strokeWidth={1.7} />
          </button>
        </div>
        <div className="wrap relative mt-4 flex h-[calc(100%-120px)] flex-col justify-between overflow-y-auto pb-8">
          <nav className="flex flex-col">
            {NAV.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-baseline justify-between border-b border-white/8 py-4 transition-all duration-500",
                  open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                )}
                style={{ transitionDelay: `${80 + i * 35}ms` }}
              >
                <span className="flex items-baseline gap-3">
                  <span className="font-[family-name:var(--font-cond)] text-[10px] tracking-[0.2em] text-red">{String(i + 1).padStart(2, "0")}</span>
                  <span className="display-sm text-[26px] text-white">{item.label}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-white/35 transition group-hover:text-red" />
              </Link>
            ))}
          </nav>
          <div className="mt-8 space-y-2">
            <p className="eyebrow text-white/40">Sekretariat</p>
            <p className="text-sm text-white/70">{officeHours}</p>
            <a
              href={buildWhatsappUrl(phone, "Halo Sekretariat IMI Provinsi Banten, saya ingin bertanya.")}
              target="_blank"
              rel="noreferrer"
              className="block text-sm text-white/70 hover:text-white"
            >
              {phone}
            </a>
            <a href={`mailto:${email}`} className="block text-sm text-white/70">{email}</a>
            <Link href="/admin/login" className="mt-4 inline-flex items-center gap-2 font-[family-name:var(--font-cond)] text-[11px] uppercase tracking-[0.18em] text-white/40 hover:text-white">
              Dashboard pengurus <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* search overlay */}
      <div
        className={cn(
          "fixed inset-0 z-[70] flex items-start justify-center bg-black/80 backdrop-blur-md transition-opacity duration-300",
          searchOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setSearchOpen(false)}
      >
        <div className="wrap mt-[18vh] w-full" onClick={(e) => e.stopPropagation()}>
          <form action="/berita" className="border border-white/15 bg-ink-2 p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <p className="eyebrow text-white/45">Pencarian situs</p>
              <button type="button" onClick={() => setSearchOpen(false)} aria-label="Tutup pencarian" className="text-white/50 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 flex items-center gap-4 border-b border-white/20 pb-3">
              <Search className="h-5 w-5 shrink-0 text-white/40" />
              <SmartAutocomplete
                scope="site_global"
                name="q"
                autoFocus={searchOpen}
                navigateOnSelect
                onAfterNavigate={() => setSearchOpen(false)}
                placeholder="Cari berita, klub, pengurus, agenda…"
                className="flex-1"
                inputClassName="w-full bg-transparent text-lg text-white outline-none placeholder:text-white/30"
              />
              <button type="submit" className="btn shrink-0 !px-4 !py-2.5 text-[11px]">Cari</button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Kejuaraan daerah", "Lisensi", "Motocross", "Hasil"].map((s) => (
                <Link key={s} href={`/berita?q=${encodeURIComponent(s)}`} className="border border-white/12 px-3 py-1.5 text-[11px] text-white/55 transition hover:border-white/30 hover:text-white">
                  {s}
                </Link>
              ))}
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
