"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export function PrintToolbar({ backHref, title }: { backHref: string; title: string }) {
  return (
    <div className="print:hidden sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-6 py-3 backdrop-blur">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali
        </Link>
        <span className="text-xs font-medium text-slate-500">{title}</span>
      </div>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 bg-[#0c1747] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#162566]"
      >
        <Printer className="h-3.5 w-3.5" /> Cetak / Simpan PDF
      </button>
    </div>
  );
}
