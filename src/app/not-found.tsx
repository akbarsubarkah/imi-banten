import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-ink px-6 text-center">
      <div className="grid-lines absolute inset-0 opacity-25" aria-hidden="true" />
      <div className="speed-stripes absolute right-0 top-0 h-full w-16 opacity-10" aria-hidden="true" />
      <div className="relative">
        <p className="font-[family-name:var(--font-cond)] text-[11px] uppercase tracking-[0.24em] text-red">Galat 404</p>
        <h1 className="display mt-4 text-[clamp(64px,16vw,160px)] leading-[0.8] text-white">
          Off<span className="outline-text">track</span>
        </h1>
        <p className="mx-auto mt-6 max-w-md text-[14px] leading-relaxed text-white/55">
          Halaman yang Anda cari tidak tersedia atau telah dipindahkan. Gunakan navigasi di bawah untuk kembali ke jalur.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn"><ArrowLeft className="h-4 w-4" /> Kembali ke beranda</Link>
          <Link href="/berita" className="btn btn-outline"><Search className="h-4 w-4" /> Cari berita</Link>
        </div>
      </div>
    </div>
  );
}
