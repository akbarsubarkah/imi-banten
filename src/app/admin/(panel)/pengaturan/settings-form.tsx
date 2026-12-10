"use client";

import { useActionState } from "react";
import { Save, Check } from "lucide-react";
import { saveSettings, changeOwnPassword, type ActionState } from "@/app/admin/actions";

const initial: ActionState = { ok: false, message: "" };

const GROUPS: { title: string; fields: { key: string; label: string; type?: "text" | "textarea"; help?: string }[] }[] = [
  {
    title: "Identitas organisasi",
    fields: [
      { key: "site_name", label: "Nama lengkap organisasi" },
      { key: "site_short", label: "Nama singkat" },
      { key: "tagline", label: "Tagline" },
      { key: "hero_eyebrow", label: "Label hero" },
      { key: "hero_desc", label: "Deskripsi hero", type: "textarea" },
      { key: "about_short", label: "Ringkasan profil", type: "textarea" },
      { key: "founded_note", label: "Catatan sejarah", type: "textarea" },
    ],
  },
  {
    title: "Kontak & lokasi",
    fields: [
      { key: "address", label: "Alamat sekretariat", type: "textarea" },
      { key: "city", label: "Kota" },
      { key: "phone", label: "Telepon" },
      { key: "whatsapp", label: "WhatsApp (format 62…)" },
      { key: "email", label: "Email" },
      { key: "office_hours", label: "Jam layanan" },
      { key: "maps_query", label: "Kueri Google Maps" },
    ],
  },
  {
    title: "Pembayaran & Kartu KIS",
    fields: [
      { key: "kis_bank_name", label: "Nama bank" },
      { key: "kis_bank_account", label: "Nomor rekening" },
      { key: "kis_bank_holder", label: "Atas nama" },
      { key: "kis_transfer_note", label: "Catatan transfer", type: "textarea" },
      { key: "kis_signer_name", label: "Nama pejabat penandatangan KIS" },
      { key: "kis_signer_title", label: "Jabatan penandatangan KIS" },
    ],
  },
  {
    title: "Kontak WhatsApp Open Sponsor & UMKM",
    fields: [
      { key: "sponsor_pic_name", label: "Nama / Jabatan PIC Open Sponsor" },
      { key: "sponsor_whatsapp", label: "Nomor WhatsApp Open Sponsor (format 62…)" },
      { key: "umkm_pic_name", label: "Nama / Jabatan PIC Tenant UMKM" },
      { key: "umkm_whatsapp", label: "Nomor WhatsApp Tenant UMKM (format 62…)" },
    ],
  },
  {
    title: "Media sosial & catatan",
    fields: [
      { key: "instagram", label: "Instagram URL" },
      { key: "facebook", label: "Facebook URL" },
      { key: "youtube", label: "YouTube URL" },
      { key: "placeholder_notice", label: "Catatan data contoh (footer)", type: "textarea" },
    ],
  },
];

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveSettings, initial);
  const [pwState, pwAction, pwPending] = useActionState(changeOwnPassword, initial);

  return (
    <div className="space-y-5">
      <form action={action} className="space-y-5">
        {state.message && (
          <div className={`border px-4 py-3 text-[12px] ${state.ok ? "border-emerald-400/25 bg-emerald-400/[0.07] text-emerald-200" : "border-red/30 bg-red/[0.07] text-red-2"}`}>
            {state.message}
          </div>
        )}
        {GROUPS.map((group) => (
          <div key={group.title} className="admin-card p-5">
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40">{group.title}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {group.fields.map((f) => (
                <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                  <label htmlFor={f.key} className="admin-label">{f.label}</label>
                  {f.type === "textarea" ? (
                    <textarea id={f.key} name={f.key} rows={3} defaultValue={settings[f.key] ?? ""} className="admin-input resize-y" />
                  ) : (
                    <input id={f.key} name={f.key} defaultValue={settings[f.key] ?? ""} className="admin-input" />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="flex justify-end">
          <button type="submit" disabled={pending} className="btn !px-5 !py-2.5 text-[11px] disabled:opacity-60">
            <Save className="h-3.5 w-3.5" /> {pending ? "Menyimpan…" : "Simpan pengaturan"}
          </button>
        </div>
      </form>

      <form action={pwAction} className="admin-card p-5">
        <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40">Kata sandi akun saya</p>
        {pwState.message && (
          <p className={`mt-3 flex items-center gap-2 text-[11.5px] ${pwState.ok ? "text-emerald-300" : "text-red-2"}`}>
            {pwState.ok && <Check className="h-3.5 w-3.5" />} {pwState.message}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label htmlFor="new-password" className="admin-label">Kata sandi baru</label>
            <input id="new-password" name="password" type="password" minLength={8} autoComplete="new-password" className="admin-input" placeholder="Minimal 8 karakter" />
          </div>
          <button type="submit" disabled={pwPending} className="btn !px-4 !py-2.5 text-[11px] disabled:opacity-60">
            {pwPending ? "Menyimpan…" : "Perbarui kata sandi"}
          </button>
        </div>
      </form>
    </div>
  );
}
