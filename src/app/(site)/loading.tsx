export default function SiteLoading() {
  return (
    <div className="min-h-[75vh] bg-ink pt-36 pb-20">
      <div className="wrap animate-pulse space-y-8">
        <div className="space-y-4">
          <div className="h-3 w-36 rounded bg-white/10" />
          <div className="h-10 w-2/3 max-w-xl rounded bg-white/10" />
          <div className="h-4 w-1/2 max-w-md rounded bg-white/5" />
        </div>
        <div className="grid gap-6 pt-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-3 border border-white/10 bg-white/[0.02] p-5">
              <div className="h-40 w-full rounded bg-white/5" />
              <div className="h-4 w-3/4 rounded bg-white/10" />
              <div className="h-3 w-1/2 rounded bg-white/5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
