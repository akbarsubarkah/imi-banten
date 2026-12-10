"use client";

import { Trash2 } from "lucide-react";
import { deleteKisApplication } from "@/app/admin/actions";

export function DeleteKisButton({ id, code }: { id: string; code: string }) {
  return (
    <form action={deleteKisApplication}>
      <input type="hidden" name="__id" value={id} />
      <button
        type="submit"
        onClick={(e) => {
          if (!window.confirm(`Hapus pengajuan KIS ${code} secara permanen?`)) {
            e.preventDefault();
          }
        }}
        className="grid h-7 w-7 place-items-center border border-red/25 text-red/75 transition hover:border-red hover:bg-red hover:text-white"
        aria-label={`Hapus pengajuan KIS ${code}`}
        title="Hapus pengajuan KIS"
      >
        <Trash2 className="h-3 w-3" />
      </button>
    </form>
  );
}
