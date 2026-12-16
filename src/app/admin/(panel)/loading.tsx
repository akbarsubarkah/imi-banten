export default function AdminLoading() {
  return (
    <div className="animate-pulse space-y-6 p-6">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded bg-white/10" />
        <div className="h-4 w-72 rounded bg-white/5" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded border border-white/10 bg-white/[0.03]" />
        ))}
      </div>
      <div className="h-64 rounded border border-white/10 bg-white/[0.02]" />
    </div>
  );
}
