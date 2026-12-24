"use client";

import { useActionState, useState } from "react";
import { loginAction, type ActionState } from "@/app/admin/actions";
import { Eye, EyeOff, AlertTriangle, ArrowRight } from "lucide-react";

const initial: ActionState = { ok: false, message: "" };

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initial);
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="mt-8 space-y-4">
      <div>
        <label htmlFor="email" className="field-label">Email atau Username</label>
        <input id="email" name="email" type="text" autoComplete="username" required className="field" placeholder="nama@imi-banten.example atau username" />
      </div>
      <div>
        <label htmlFor="password" className="field-label">Kata sandi</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className="field pr-11" placeholder="••••••••" />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {state.message && (
        <p className="flex items-start gap-2 border border-red/30 bg-red/[0.07] px-3.5 py-2.5 text-[12px] text-red-2">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.message}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn w-full disabled:opacity-60">
        {pending ? "Memeriksa…" : "Masuk"} {!pending && <ArrowRight className="h-3.5 w-3.5" />}
      </button>
    </form>
  );
}
