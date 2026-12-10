"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Cetak KIS" }: { label?: string }) {
  return (
    <button onClick={() => window.print()} className="btn">
      <Printer className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
