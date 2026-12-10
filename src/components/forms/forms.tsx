"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Check, Copy, ArrowRight, ShieldCheck, Landmark, Upload, X } from "lucide-react";
import { submitRegistration, submitServiceRequest, submitMessage, type FormState } from "@/actions/public";
import { rupiah } from "@/lib/kis";
import { getClassGroupsForEvent } from "@/lib/event-classes";

const initial: FormState = { ok: false, message: "" };

function Field({
  label,
  name,
  error,
  children,
  required,
  className,
}: {
  label: string;
  name: string;
  error?: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={name} className="field-label">
        {label} {required && <span className="text-red">*</span>}
      </label>
      {children}
      {error && <p className="mt-1.5 text-[11px] text-red-2">{error}</p>}
    </div>
  );
}

function Consent({ error }: { error?: string }) {
  return (
    <div className="sm:col-span-2">
      <label className="flex cursor-pointer items-start gap-3 text-[12px] leading-relaxed text-white/55">
        <input type="checkbox" name="consent" value="1" className="mt-0.5 h-4 w-4 shrink-0 accent-[#e10600]" />
        <span>
          Saya menyetujui penggunaan data pribadi untuk keperluan verifikasi dan komunikasi resmi IMI Banten, sesuai{" "}
          <Link href="/kebijakan-privasi" className="text-white underline decoration-white/30 underline-offset-2 hover:text-red">kebijakan privasi</Link>.
        </span>
      </label>
      {error && <p className="mt-1.5 text-[11px] text-red-2">{error}</p>}
    </div>
  );
}

function SubmitButton({ pending, label }: { pending: boolean; label: string }) {
  return (
    <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-center gap-2 text-[11px] text-white/35">
        <ShieldCheck className="h-3.5 w-3.5" /> Data dikirim melalui koneksi aman dan tidak dipublikasikan.
      </p>
      <button type="submit" disabled={pending} className="btn disabled:opacity-60">
        {pending ? "Mengirim…" : label}
        {!pending && <ArrowRight className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

function SuccessCard({ state, title }: { state: FormState; title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="border border-emerald-400/25 bg-emerald-400/[0.06] p-6 sm:p-8">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
        <Check className="h-5 w-5" />
      </span>
      <h3 className="mt-5 font-[family-name:var(--font-display)] text-xl font-700 text-white">{title}</h3>
      <p className="mt-2 text-[13.5px] leading-relaxed text-steel">{state.message}</p>
      {state.code && (
        <>
          <div className="mt-5 flex items-center justify-between gap-3 border border-white/15 bg-black/30 px-4 py-3">
            <div>
              <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/40">Kode pengajuan</p>
              <p className="mt-0.5 font-[family-name:var(--font-display)] text-lg font-700 tracking-[0.06em] text-white">{state.code}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(state.code!);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 border border-white/15 px-3 py-2 text-[11px] text-white/70 transition hover:border-white/40 hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Tersalin" : "Salin"}
            </button>
          </div>
          <Link href={`/lacak?kode=${state.code}`} className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] text-white underline decoration-white/30 underline-offset-4 hover:text-red">
            Lacak status pengajuan <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </>
      )}
    </div>
  );
}

const inputCls = "field";

export type BankInfo = { name: string; account: string; holder: string; note?: string };

export type EventOption = {
  id: string;
  title: string;
  category: string;
  registrationFee?: number | null;
  classes?: string | null;
  paymentBank?: string | null;
  paymentAccount?: string | null;
  paymentHolder?: string | null;
};

export function RegistrationForm({
  events,
  defaultEventId,
  bank,
}: {
  events: EventOption[];
  defaultEventId?: string;
  bank?: BankInfo;
}) {
  const [state, action, pending] = useActionState(submitRegistration, initial);
  const [selectedEventId, setSelectedEventId] = useState(defaultEventId ?? events[0]?.id ?? "");
  const activeEvent = events.find((e) => e.id === selectedEventId);

  const configuredClasses = (activeEvent?.classes ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const allowedGroups =
    configuredClasses.length > 0
      ? [
          {
            id: "event-custom",
            label: activeEvent?.category || "Kelas Agenda",
            eventCategories: [],
            classes: configuredClasses,
          },
        ]
      : getClassGroupsForEvent(activeEvent?.category, activeEvent?.title);

  const [activeGroup, setActiveGroup] = useState(() => allowedGroups[0]?.id ?? "");
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [copiedRek, setCopiedRek] = useState(false);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [proofName, setProofName] = useState<string>("");

  const activeBank: BankInfo | undefined =
    activeEvent?.paymentAccount && activeEvent?.paymentBank
      ? {
          name: activeEvent.paymentBank,
          account: activeEvent.paymentAccount,
          holder: activeEvent.paymentHolder || bank?.holder || "IMI Provinsi Banten",
        }
      : bank;

  const toggleClass = (cls: string) => {
    setSelectedClasses((prev) => (prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]));
  };

  const categoryValue = selectedClasses.join(", ");
  const classCount = Math.max(1, selectedClasses.length);
  const currentGroup = allowedGroups.find((g) => g.id === activeGroup) ?? allowedGroups[0];

  useEffect(() => {
    return () => {
      if (proofPreview) URL.revokeObjectURL(proofPreview);
    };
  }, [proofPreview]);

  const onProofChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    if (file) {
      setProofName(file.name);
      if (file.type.startsWith("image/")) {
        setProofPreview(URL.createObjectURL(file));
      } else {
        setProofPreview(null);
      }
    } else {
      setProofName("");
      setProofPreview(null);
    }
  };

  if (state.ok) return <SuccessCard state={state} title="Pendaftaran terkirim" />;

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" />
      <Field label="Nama lengkap" name="name" required error={state.errors?.name} className="sm:col-span-2">
        <input id="name" name="name" required className={inputCls} placeholder="Nama sesuai identitas" />
      </Field>
      <Field label="Email" name="email" required error={state.errors?.email}>
        <input id="email" name="email" type="email" required className={inputCls} placeholder="nama@email.com" />
      </Field>
      <Field label="Nomor WhatsApp" name="phone" required error={state.errors?.phone}>
        <input id="phone" name="phone" required className={inputCls} placeholder="08xxxxxxxxxx" />
      </Field>
      <Field label="Klub / komunitas" name="club" error={state.errors?.club}>
        <input id="club" name="club" className={inputCls} placeholder="Nama klub (opsional)" />
      </Field>
      <Field label="Nomor KIS / lisensi" name="licenseNo" error={state.errors?.licenseNo}>
        <input id="licenseNo" name="licenseNo" className={inputCls} placeholder="KIS-BTN-2026-XXXX (opsional)" />
      </Field>
      <Field label="Agenda" name="eventId" error={state.errors?.eventId} className="sm:col-span-2">
        <select
          id="eventId"
          name="eventId"
          value={selectedEventId}
          onChange={(e) => {
            const id = e.target.value;
            setSelectedEventId(id);
            const ev = events.find((item) => item.id === id);
            const evClasses = (ev?.classes ?? "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            const nextGroups =
              evClasses.length > 0
                ? [{ id: "event-custom", label: ev?.category || "Kelas Agenda", eventCategories: [], classes: evClasses }]
                : getClassGroupsForEvent(ev?.category, ev?.title);
            const allowedSet = new Set(nextGroups.flatMap((g) => g.classes));
            setActiveGroup(nextGroups[0]?.id ?? "");
            setSelectedClasses((prev) => prev.filter((cls) => allowedSet.has(cls)));
          }}
          className={inputCls}
        >
          <option value="">Pilih agenda yang diikuti</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title} — {e.category}
              {e.registrationFee != null ? ` (${e.registrationFee === 0 ? "Gratis" : rupiah(e.registrationFee)})` : ""}
            </option>
          ))}
        </select>
      </Field>

      {/* Pilihan banyak kelas / kategori */}
      <div className="sm:col-span-2 space-y-3 border border-white/12 bg-black/20 p-4">
        <input type="hidden" name="category" value={categoryValue} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="field-label !mb-0">
            Kelas / kategori <span className="text-red">*</span>
          </label>
          <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/45">
            {selectedClasses.length > 0
              ? `${selectedClasses.length} kelas dipilih`
              : "Bisa pilih lebih dari satu kelas"}
          </span>
        </div>

        {/* Tab kelompok disiplin sesuai agenda */}
        {allowedGroups.length > 1 ? (
          <div className="flex flex-wrap gap-1.5">
            {allowedGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGroup(g.id)}
                className={`border px-2.5 py-1.5 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] transition ${
                  currentGroup.id === g.id
                    ? "border-red bg-red text-white"
                    : "border-white/12 bg-black/25 text-white/55 hover:border-white/30 hover:text-white"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.16em] text-red">
            Kategori: {currentGroup.label}
          </p>
        )}

        {/* Daftar pilihan kelas (multi-select) */}
        <div className="grid gap-1.5 sm:grid-cols-2">
          {currentGroup.classes.map((cls) => {
            const active = selectedClasses.includes(cls);
            return (
              <button
                key={cls}
                type="button"
                onClick={() => toggleClass(cls)}
                className={`flex items-center gap-2.5 border px-3 py-2 text-left text-[12px] transition ${
                  active
                    ? "border-red bg-red/15 text-white"
                    : "border-white/10 bg-white/[0.02] text-white/65 hover:border-white/25 hover:text-white"
                }`}
              >
                <span
                  className={`grid h-4 w-4 shrink-0 place-items-center border ${
                    active ? "border-red bg-red text-white" : "border-white/25 bg-black/30"
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                </span>
                <span className="leading-snug">{cls}</span>
              </button>
            );
          })}
        </div>

        {/* Ringkasan kelas terpilih */}
        {selectedClasses.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-white/8 pt-3">
            {selectedClasses.map((cls) => (
              <span
                key={cls}
                className="inline-flex items-center gap-1.5 border border-red/40 bg-red/10 px-2.5 py-1 text-[11px] text-white"
              >
                {cls}
                <button
                  type="button"
                  onClick={() => toggleClass(cls)}
                  aria-label={`Hapus ${cls}`}
                  className="text-white/60 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {state.errors?.category && <p className="text-[11px] text-red-2">{state.errors.category}</p>}
      </div>

      {/* Rekening & Unggah Bukti Transfer Wajib */}
      <div className="sm:col-span-2 space-y-3 border border-white/12 bg-black/25 p-4">
        {activeEvent && activeEvent.registrationFee != null && (
          <div className="flex flex-wrap items-center justify-between gap-2 border border-red/25 bg-red/[0.08] px-3.5 py-2.5">
            <div>
              <span className="block font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.16em] text-white/70">
                Biaya pendaftaran {selectedClasses.length > 1 ? `(${selectedClasses.length} kelas × ${rupiah(activeEvent.registrationFee)})` : "agenda dipilih"}
              </span>
            </div>
            <span className="font-[family-name:var(--font-display)] text-[17px] font-800 text-white">
              {activeEvent.registrationFee === 0 ? "GRATIS" : rupiah(activeEvent.registrationFee * classCount)}
            </span>
          </div>
        )}

        {activeBank && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex items-start gap-2.5">
              <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-red" />
              <div>
                <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-white/45">
                  Rekening Pembayaran Pendaftaran Event
                </p>
                <p className="mt-0.5 text-[12.5px] text-white/80">{activeBank.name}</p>
                <p className="mt-0.5 text-[11px] text-white/45">a.n. {activeBank.holder}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(activeBank.account);
                setCopiedRek(true);
                setTimeout(() => setCopiedRek(false), 1800);
              }}
              className="inline-flex items-center gap-2 border border-white/15 bg-white/[0.04] px-3 py-2 font-[family-name:var(--font-display)] text-[14px] font-700 tracking-[0.04em] text-white transition hover:border-red hover:text-red"
            >
              {activeBank.account}
              {copiedRek ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5 opacity-50" />}
            </button>
          </div>
        )}

        <div>
          <label htmlFor="proof" className="field-label flex items-center gap-2">
            <Upload className="h-3.5 w-3.5 text-red" />
            Bukti transfer pendaftaran <span className="text-red">*</span>
          </label>
          <input
            id="proof"
            name="proof"
            type="file"
            required
            accept="image/*,.pdf"
            onChange={onProofChange}
            className="w-full border border-dashed border-white/20 bg-black/30 px-3 py-3 text-[12px] text-white/65 file:mr-3 file:border-0 file:bg-red file:px-3 file:py-1.5 file:font-[family-name:var(--font-cond)] file:text-[10px] file:uppercase file:tracking-[0.14em] file:text-white"
          />
          <p className="mt-1.5 text-[11px] text-white/40">
            Wajib unggah foto struk ATM / screenshot m-banking / PDF bukti transfer (maks. 8 MB).
          </p>
          {proofPreview && (
            <div className="mt-3 flex items-center gap-3 border border-white/10 bg-black/30 p-2">
              <img src={proofPreview} alt="Pratinjau bukti transfer" className="h-16 w-16 object-cover" />
              <span className="truncate text-[11.5px] text-white/70">{proofName}</span>
            </div>
          )}
          {!proofPreview && proofName && (
            <p className="mt-2 text-[11.5px] text-emerald-300">Berkas terpilih: {proofName}</p>
          )}
          {state.errors?.proof && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.proof}</p>}
        </div>
      </div>

      <Field label="Catatan" name="notes" error={state.errors?.notes} className="sm:col-span-2">
        <textarea id="notes" name="notes" rows={3} className={inputCls} placeholder="Informasi tambahan (opsional)" />
      </Field>
      <Consent error={state.errors?.consent} />
      {state.message && !state.ok && (
        <p className="sm:col-span-2 border border-red/30 bg-red/5 px-4 py-3 text-[12.5px] text-red-2">{state.message}</p>
      )}
      <SubmitButton pending={pending} label="Kirim pendaftaran & bukti transfer" />
    </form>
  );
}

export function ServiceForm({ type, categories }: { type: "lisensi" | "klub"; categories: string[] }) {
  const [state, action, pending] = useActionState(submitServiceRequest, initial);
  if (state.ok) return <SuccessCard state={state} title={type === "lisensi" ? "Permohonan lisensi terkirim" : "Registrasi klub terkirim"} />;

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="type" value={type} />
      <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" />
      <Field label={type === "klub" ? "Nama perwakilan klub" : "Nama pemohon"} name="name" required error={state.errors?.name} className="sm:col-span-2">
        <input id="name" name="name" required className={inputCls} placeholder="Nama lengkap" />
      </Field>
      <Field label="Email" name="email" required error={state.errors?.email}>
        <input id="email" name="email" type="email" required className={inputCls} placeholder="nama@email.com" />
      </Field>
      <Field label="Nomor WhatsApp" name="phone" required error={state.errors?.phone}>
        <input id="phone" name="phone" required className={inputCls} placeholder="08xxxxxxxxxx" />
      </Field>
      <Field label={type === "klub" ? "Nama klub" : "Klub asal"} name="club" error={state.errors?.club}>
        <input id="club" name="club" className={inputCls} placeholder={type === "klub" ? "Nama klub yang didaftarkan" : "Nama klub (opsional)"} />
      </Field>
      <Field label="Jenis permohonan" name="category" error={state.errors?.category}>
        <select id="category" name="category" defaultValue={categories[0]} className={inputCls}>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </Field>
      {type === "lisensi" && (
        <Field label="Nomor lisensi lama" name="licenseNo" error={state.errors?.licenseNo} className="sm:col-span-2">
          <input id="licenseNo" name="licenseNo" className={inputCls} placeholder="Isi bila perpanjangan" />
        </Field>
      )}
      <Field label="Keterangan tambahan" name="notes" error={state.errors?.notes} className="sm:col-span-2">
        <textarea id="notes" name="notes" rows={3} className={inputCls} placeholder="Jelaskan kebutuhan Anda (opsional)" />
      </Field>
      <Consent error={state.errors?.consent} />
      {state.message && !state.ok && (
        <p className="sm:col-span-2 border border-red/30 bg-red/5 px-4 py-3 text-[12.5px] text-red-2">{state.message}</p>
      )}
      <SubmitButton pending={pending} label={type === "lisensi" ? "Ajukan permohonan" : "Kirim registrasi"} />
    </form>
  );
}

export function ContactForm({ subjects }: { subjects: string[] }) {
  const [state, action, pending] = useActionState(submitMessage, initial);
  if (state.ok) return <SuccessCard state={state} title="Pesan terkirim" />;

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" />
      <Field label="Nama" name="name" required error={state.errors?.name}>
        <input id="name" name="name" required className={inputCls} placeholder="Nama lengkap" />
      </Field>
      <Field label="Email" name="email" required error={state.errors?.email}>
        <input id="email" name="email" type="email" required className={inputCls} placeholder="nama@email.com" />
      </Field>
      <Field label="Nomor telepon" name="phone" required error={state.errors?.phone}>
        <input id="phone" name="phone" required className={inputCls} placeholder="08xxxxxxxxxx" />
      </Field>
      <Field label="Subjek" name="subject" required error={state.errors?.subject}>
        <select id="subject" name="subject" className={inputCls} defaultValue={subjects[0]}>
          {subjects.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field label="Pesan" name="body" required error={state.errors?.body} className="sm:col-span-2">
        <textarea id="body" name="body" rows={5} required className={inputCls} placeholder="Tuliskan pertanyaan atau kebutuhan Anda" />
      </Field>
      <Consent error={state.errors?.consent} />
      {state.message && !state.ok && (
        <p className="sm:col-span-2 border border-red/30 bg-red/5 px-4 py-3 text-[12.5px] text-red-2">{state.message}</p>
      )}
      <SubmitButton pending={pending} label="Kirim pesan" />
    </form>
  );
}
