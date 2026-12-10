import { cn } from "@/lib/utils";

export function SectionHeading({
  index,
  label,
  title,
  description,
  action,
  tone = "dark",
  className,
}: {
  index?: string;
  label: string;
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
  tone?: "dark" | "light";
  className?: string;
}) {
  const isDark = tone === "dark";
  return (
    <div className={cn("flex flex-col gap-8 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-3xl">
        <div className="flex items-center gap-3">
          {index && (
            <span className={cn("font-[family-name:var(--font-cond)] text-[11px] font-600 tracking-[0.2em]", isDark ? "text-red" : "text-red")}>
              {index}
            </span>
          )}
          <span className={cn("h-px w-8", isDark ? "bg-white/25" : "bg-ink/25")} />
          <span className={cn("eyebrow", isDark ? "text-white/60" : "text-ink/55")}>{label}</span>
        </div>
        <h2 className={cn("display mt-5 text-[34px] leading-[0.92] sm:text-[44px] lg:text-[56px]", isDark ? "text-white" : "text-ink")}>
          {title}
        </h2>
        {description && (
          <p className={cn("mt-5 max-w-2xl text-[15px] leading-relaxed", isDark ? "text-steel" : "text-ink/65")}>{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
