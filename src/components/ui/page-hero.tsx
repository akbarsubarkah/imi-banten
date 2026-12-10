import Link from "next/link";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHero({
  eyebrow,
  title,
  description,
  image,
  crumbs = [],
  children,
  align = "left",
  compact = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  image?: string;
  crumbs?: { label: string; href?: string }[];
  children?: React.ReactNode;
  align?: "left" | "center";
  compact?: boolean;
}) {
  return (
    <section className={cn("relative overflow-hidden border-b border-white/10 bg-ink", compact ? "pt-[112px]" : "pt-[132px]")}>
      {image && (
        <div className="absolute inset-0">
          <Image src={image} alt="" fill priority className="object-cover opacity-40" sizes="100vw" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#08090a_8%,rgba(8,9,10,0.82)_45%,rgba(8,9,10,0.55)_100%)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/40" />
        </div>
      )}
      {!image && <div className="grid-lines absolute inset-0 opacity-30" aria-hidden="true" />}
      <div className="speed-stripes absolute right-0 top-0 h-full w-[70px] opacity-[0.12]" aria-hidden="true" />

      <div className={cn("wrap relative", compact ? "pb-12 pt-6" : "pb-16 pt-8 md:pb-20")}>
        <nav className={cn("flex flex-wrap items-center gap-2 text-[11px] text-white/40", align === "center" && "justify-center")}>
          <Link href="/" className="transition hover:text-white">Beranda</Link>
          {crumbs.map((c) => (
            <span key={c.label} className="flex items-center gap-2">
              <ChevronRight className="h-3 w-3 opacity-40" />
              {c.href ? (
                <Link href={c.href} className="transition hover:text-white">{c.label}</Link>
              ) : (
                <span className="text-white/70">{c.label}</span>
              )}
            </span>
          ))}
        </nav>

        <div className={cn("mt-8 max-w-4xl", align === "center" && "mx-auto text-center")}>
          <div className={cn("flex items-center gap-3", align === "center" && "justify-center")}>
            <span className="h-1.5 w-1.5 bg-red" />
            <span className="eyebrow text-red">{eyebrow}</span>
          </div>
          <h1 className="display mt-5 text-[38px] leading-[0.92] text-white sm:text-[52px] lg:text-[66px]">{title}</h1>
          {description && (
            <p className={cn("mt-6 max-w-2xl text-[15px] leading-relaxed text-steel", align === "center" && "mx-auto")}>{description}</p>
          )}
          {children && <div className={cn("mt-8 flex flex-wrap items-center gap-3", align === "center" && "justify-center")}>{children}</div>}
        </div>
      </div>
    </section>
  );
}
