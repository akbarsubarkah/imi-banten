export function EmptyState({
  title,
  description,
  action,
  className = "",
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative flex flex-col items-center justify-center border border-dashed border-white/12 px-6 py-16 text-center ${className}`}>
      <div className="dot-grid absolute inset-0 opacity-[0.14]" aria-hidden="true" />
      <div className="relative">
        <span className="mx-auto mb-5 grid h-12 w-12 place-items-center border border-white/15 text-white/40">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M4 7h16M4 12h10M4 17h6" strokeLinecap="round" />
          </svg>
        </span>
        <h3 className="display-sm text-lg text-white">{title}</h3>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-steel">{description}</p>
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  );
}
