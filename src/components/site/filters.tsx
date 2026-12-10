import Link from "next/link";
import { cn } from "@/lib/utils";

export function FilterChips({
  options,
  current,
  basePath,
  param = "kategori",
  extra = {},
}: {
  options: string[];
  current?: string;
  basePath: string;
  param?: string;
  extra?: Record<string, string | undefined>;
}) {
  const build = (value?: string) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(extra)) if (v) params.set(k, v);
    if (value) params.set(param, value);
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={build(undefined)}
        className={cn(
          "border px-4 py-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] transition",
          !current ? "border-red bg-red text-white" : "border-white/12 text-white/55 hover:border-white/35 hover:text-white"
        )}
      >
        Semua
      </Link>
      {options.map((o) => (
        <Link
          key={o}
          href={build(o)}
          className={cn(
            "border px-4 py-2 font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] transition",
            current === o ? "border-red bg-red text-white" : "border-white/12 text-white/55 hover:border-white/35 hover:text-white"
          )}
        >
          {o}
        </Link>
      ))}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  basePath,
  params = {},
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  );

  return (
    <nav className="mt-12 flex items-center justify-center gap-1.5">
      {page > 1 && (
        <Link href={href(page - 1)} className="border border-white/12 px-3.5 py-2 text-[12px] text-white/60 transition hover:border-white/35 hover:text-white">
          Sebelumnya
        </Link>
      )}
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - pages[i - 1] > 1 && <span className="px-1 text-white/25">…</span>}
          <Link
            href={href(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              "grid h-9 w-9 place-items-center border text-[12px] transition",
              p === page ? "border-red bg-red text-white" : "border-white/12 text-white/55 hover:border-white/35 hover:text-white"
            )}
          >
            {p}
          </Link>
        </span>
      ))}
      {page < totalPages && (
        <Link href={href(page + 1)} className="border border-white/12 px-3.5 py-2 text-[12px] text-white/60 transition hover:border-white/35 hover:text-white">
          Berikutnya
        </Link>
      )}
    </nav>
  );
}
