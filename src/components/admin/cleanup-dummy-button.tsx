"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function CleanupDummyButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string>("");

  async function handleCleanup() {
    if (!window.confirm("Yakin ingin menghapus data dummy/contoh? Data resmi (Pengurus, Galeri asli, Akun, Pengaturan, Lisensi) TIDAK akan dihapus.")) {
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/cleanup-dummy", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMsg(data.error || "Gagal membersihkan data dummy.");
      } else {
        const total = Object.values(data.removed as Record<string, number>).reduce((a, b) => a + b, 0);
        setMsg(`Pembersihan selesai (${total} data dummy dihapus).`);
        router.refresh();
      }
    } catch {
      setMsg("Gagal terhubung ke server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={handleCleanup}
        className="btn btn-outline !border-red/35 !px-4 !py-2.5 text-[10.5px] !text-red-2 hover:!bg-red/15 disabled:opacity-60"
      >
        <Trash2 className="h-3.5 w-3.5" /> {busy ? "Membersihkan…" : "Bersihkan Data Dummy"}
      </button>
      {msg && <p className="text-[11px] text-emerald-300">{msg}</p>}
    </div>
  );
}
