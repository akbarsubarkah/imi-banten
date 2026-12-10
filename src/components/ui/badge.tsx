import { cn } from "@/lib/utils";
import { statusLabel } from "@/lib/utils";

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const styles: Record<string, string> = {
    dibuka: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
    "akan-datang": "border-sky-400/40 bg-sky-400/10 text-sky-300",
    ditutup: "border-amber-400/40 bg-amber-400/10 text-amber-300",
    selesai: "border-white/20 bg-white/5 text-white/60",
    baru: "border-sky-400/40 bg-sky-400/10 text-sky-300",
    diproses: "border-amber-400/40 bg-amber-400/10 text-amber-300",
    disetujui: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
    ditolak: "border-red/40 bg-red/10 text-red-2",
    dibaca: "border-white/20 bg-white/5 text-white/60",
    dibalas: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border px-2.5 py-1 font-[family-name:var(--font-cond)] text-[10px] font-600 uppercase tracking-[0.14em]",
        styles[status] ?? "border-white/20 bg-white/5 text-white/60",
        className
      )}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {statusLabel(status)}
    </span>
  );
}

export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center border border-white/15 px-2.5 py-1 font-[family-name:var(--font-cond)] text-[10px] font-600 uppercase tracking-[0.16em] text-white/60", className)}>
      {children}
    </span>
  );
}

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("font-[family-name:var(--font-cond)] text-[10.5px] font-600 uppercase tracking-[0.18em] text-red", className)}>
      {children}
    </span>
  );
}
