"use client";

import { useActionState, useEffect, useRef } from "react";
import { KeyRound } from "lucide-react";
import { changeOwnPassword, type ActionState } from "@/app/admin/actions";

const initial: ActionState = { ok: false, message: "" };

export function PasswordForm() {
  const [state, action, pending] = useActionState(changeOwnPassword, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
    }
  }, [state.ok]);

  return (
    <form ref={formRef} action={action} className="admin-card max-w-xl space-y-5 p-6">
      <div className="flex items-center gap-2 border-b border-white/8 pb-3">
        <KeyRound className="h-4 w-4 text-red" />
        <p className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/75">
          Perbarui Kata Sandi
        </p>
      </div>

      {state.message && (
        <div
          className={`border px-4 py-3 text-[12.5px] ${
            state.ok
              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
              : "border-red/30 bg-red/10 text-red-2"
          }`}
        >
          {state.message}
        </div>
      )}

      <div>
        <label htmlFor="currentPassword" className="admin-label">
          Kata Sandi Saat Ini
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          required
          autoComplete="current-password"
          className="admin-input mt-1"
          placeholder="Masukkan kata sandi saat ini"
        />
      </div>

      <div>
        <label htmlFor="password" className="admin-label">
          Kata Sandi Baru
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="admin-input mt-1"
          placeholder="Minimal 8 karakter"
        />
      </div>

      <div>
        <label htmlFor="confirmPassword" className="admin-label">
          Konfirmasi Kata Sandi Baru
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="admin-input mt-1"
          placeholder="Ulangi kata sandi baru"
        />
      </div>

      <div className="flex justify-end pt-1">
        <button type="submit" disabled={pending} className="btn !px-5 !py-2.5 text-[11px] disabled:opacity-50">
          {pending ? "Menyimpan…" : "Simpan Kata Sandi Baru"}
        </button>
      </div>
    </form>
  );
}
