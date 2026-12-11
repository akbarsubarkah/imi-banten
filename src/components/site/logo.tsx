import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Link href="/" aria-label="IMI Banten — beranda" className={cn("group flex items-center gap-3", className)}>
      <img
        src="/brand/imi-banten.png"
        alt="Logo IMI Banten"
        className="h-11 w-auto shrink-0 object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
      />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-[family-name:var(--font-cond)] text-[15px] font-700 uppercase tracking-[0.16em] text-white">
            IMI Banten
          </span>
          <span className="mt-1 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.24em] text-steel">
            Ikatan Motor Indonesia
          </span>
        </span>
      )}
    </Link>
  );
}

export function SocialIcon({ name, className }: { name: "instagram" | "facebook" | "youtube" | "x"; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    instagram: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" />
      </>
    ),
    facebook: (
      <path d="M14.5 8.5h2.2V5.4h-2.6c-2.4 0-3.9 1.6-3.9 4.1v2.1H8v3.1h2.2V21h3.3v-6.3h2.5l.4-3.1h-2.9V9.9c0-.9.4-1.4 1-1.4Z" fill="currentColor" />
    ),
    youtube: (
      <>
        <rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10.2 9.4 15 12l-4.8 2.6V9.4Z" fill="currentColor" />
      </>
    ),
    x: (
      <path d="M4 4h4.2l4 5.4L16.6 4H20l-6.1 7.4L20.4 20h-4.2l-4.3-5.8L7.2 20H4l6.4-7.8L4 4Z" fill="currentColor" />
    ),
  };
  return (
    <svg viewBox="0 0 24 24" className={cn("h-[17px] w-[17px]", className)} aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
