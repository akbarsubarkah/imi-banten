"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  Copy,
  FileUp,
  ImagePlus,
  MessageCircle,
  ShieldCheck,
  Store,
  AlertTriangle,
} from "lucide-react";
import { submitPartnerApplication, type FormState } from "@/actions/public";
import {
  buildWaLink,
  formatWaDisplay,
  SPONSOR_CATEGORIES,
  SPONSOR_PACKAGES,
  UMKM_CATEGORIES,
  UMKM_PACKAGES,
  type PartnerType,
} from "@/lib/partners";
import { CITIES } from "@/lib/site";

const initial: FormState = { ok: false, message: "" };

type PartnerContacts = {
  sponsor: { name: string; whatsapp: string };
  umkm: { name: string; whatsapp: string };
};

export function PartnerForm({
  events,
  defaultType = "sponsor",
  contacts,
}: {
  events: { id: string; title: string; category: string }[];
  defaultType?: PartnerType;
  contacts: PartnerContacts;
}) {
  const [state, action, pending] = useActionState(submitPartnerApplication, initial);
  const [type, setType] = useState<PartnerType>(defaultType);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeContact = type === "sponsor" ? contacts.sponsor : contacts.umkm;

  useEffect(() => {
    setType(defaultType);
  }, [defaultType]);

  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  const onLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(file ? URL.createObjectURL(file) : null);
  };

  if (state.ok) {
    return (
      <div className="border border-emerald-400/25 bg-emerald-400/[0.06] p-6 sm:p-8">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
          <Check className="h-5 w-5" />
        </span>
        <h3 className="mt-5 font-[family-name:var(--font-display)] text-xl font-700 text-white">
          {type === "sponsor" ? "Pengajuan Open Sponsor Diterima" : "Pendaftaran Tenant UMKM Diterima"}
        </h3>
        <p className="mt-2 text-[13.5px] leading-relaxed text-steel">{state.message}</p>
        {state.code && (
          <>
            <div className="mt-5 flex items-center justify-between gap-3 border border-white/15 bg-black/30 px-4 py-3">
              <div>
                <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.18em] text-white/40">
                  Kode pengajuan
                </p>
                <p className="mt-0.5 font-[family-name:var(--font-display)] text-lg font-700 tracking-[0.06em] text-white">
                  {state.code}
                </p>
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
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={buildWaLink(
                  activeContact.whatsapp,
                  `Halo ${activeContact.name}, saya baru saja mengirim pengajuan ${
                    type === "sponsor" ? "Open Sponsor" : "Tenant UMKM"
                  } IMI Banten dengan kode ${state.code}. Mohon informasi tindak lanjutnya.`
                )}
                target="_blank"
                rel="noreferrer"
                className="btn !bg-emerald-600 hover:!bg-emerald-500 !px-4 !py-2.5 text-[11px]"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Konfirmasi via WhatsApp PIC
              </a>
              <Link
                href={`/lacak?kode=${state.code}`}
                className="inline-flex items-center gap-1.5 text-[12.5px] text-white underline decoration-white/30 underline-offset-4 hover:text-red"
              >
                Lacak status pengajuan <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </>
        )}
      </div>
    );
  }

  const categories = type === "sponsor" ? SPONSOR_CATEGORIES : UMKM_CATEGORIES;
  const packages = type === "sponsor" ? SPONSOR_PACKAGES : UMKM_PACKAGES;

  return (
    <div className="space-y-6">
      {/* Tab pemilih Open Sponsor vs Tenant UMKM */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setType("sponsor")}
          className={`flex items-center justify-center gap-2.5 border px-4 py-3.5 font-[family-name:var(--font-cond)] text-[11.5px] font-700 uppercase tracking-[0.16em] transition ${
            type === "sponsor"
              ? "border-red bg-red text-white"
              : "border-white/15 bg-black/25 text-white/55 hover:border-white/35 hover:text-white"
          }`}
        >
          <Building2 className="h-4 w-4" /> Open Sponsor
        </button>
        <button
          type="button"
          onClick={() => setType("umkm")}
          className={`flex items-center justify-center gap-2.5 border px-4 py-3.5 font-[family-name:var(--font-cond)] text-[11.5px] font-700 uppercase tracking-[0.16em] transition ${
            type === "umkm"
              ? "border-red bg-red text-white"
              : "border-white/15 bg-black/25 text-white/55 hover:border-white/35 hover:text-white"
          }`}
        >
          <Store className="h-4 w-4" /> Tenant UMKM
        </button>
      </div>

      {/* Info WhatsApp PIC sesuai tab aktif */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-emerald-400/25 bg-emerald-400/[0.06] px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center bg-emerald-500/15 text-emerald-300">
            <MessageCircle className="h-4 w-4" />
          </span>
          <div>
            <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.16em] text-emerald-300">
              {activeContact.name}
            </p>
            <p className="mt-0.5 font-[family-name:var(--font-display)] text-[14px] font-700 tracking-[0.03em] text-white">
              {formatWaDisplay(activeContact.whatsapp)}
            </p>
          </div>
        </div>
        <a
          href={buildWaLink(
            activeContact.whatsapp,
            type === "sponsor"
              ? "Halo, saya tertarik mengajukan Open Sponsor IMI Provinsi Banten 2026."
              : "Halo, saya tertarik mendaftar Tenant / Bazar UMKM IMI Provinsi Banten 2026."
          )}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.14em] text-emerald-200 transition hover:bg-emerald-500 hover:text-white"
        >
          <MessageCircle className="h-3.5 w-3.5" /> Chat WhatsApp
        </a>
      </div>

      <form action={action} className="grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="type" value={type} />
        <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" />

        <div className="sm:col-span-2">
          <label htmlFor="businessName" className="field-label">
            {type === "sponsor" ? "Nama perusahaan / brand" : "Nama usaha / brand UMKM"}{" "}
            <span className="text-red">*</span>
          </label>
          <input
            id="businessName"
            name="businessName"
            required
            className="field"
            placeholder={type === "sponsor" ? "Contoh: PT Banten Motor Oil" : "Contoh: Kopi Paddock Serang"}
          />
          {state.errors?.businessName && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.businessName}</p>}
        </div>

        <div>
          <label htmlFor="contactName" className="field-label">
            {type === "sponsor" ? "Nama PIC / perwakilan" : "Nama pemilik / penanggung jawab"}{" "}
            <span className="text-red">*</span>
          </label>
          <input id="contactName" name="contactName" required className="field" placeholder="Nama lengkap" />
          {state.errors?.contactName && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.contactName}</p>}
        </div>

        <div>
          <label htmlFor="phone" className="field-label">
            Nomor WhatsApp aktif <span className="text-red">*</span>
          </label>
          <input id="phone" name="phone" required className="field" placeholder="08xxxxxxxxxx" />
          {state.errors?.phone && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.phone}</p>}
        </div>

        <div>
          <label htmlFor="email" className="field-label">
            Email <span className="text-red">*</span>
          </label>
          <input id="email" name="email" type="email" required className="field" placeholder="nama@usaha.com" />
          {state.errors?.email && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.email}</p>}
        </div>

        <div>
          <label htmlFor="city" className="field-label">Domisili / Kota</label>
          <select id="city" name="city" defaultValue={CITIES[0]} className="field">
            {CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
            <option value="Luar Provinsi Banten">Luar Provinsi Banten</option>
          </select>
        </div>

        <div>
          <label htmlFor="category" className="field-label">
            {type === "sponsor" ? "Jenis kemitraan" : "Bidang usaha UMKM"} <span className="text-red">*</span>
          </label>
          <select key={`cat-${type}`} id="category" name="category" defaultValue={categories[0]} className="field">
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {state.errors?.category && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.category}</p>}
        </div>

        <div>
          <label htmlFor="packageTier" className="field-label">
            {type === "sponsor" ? "Paket sponsor diminati" : "Pilihan booth / lapak"}
          </label>
          <select key={`pkg-${type}`} id="packageTier" name="packageTier" defaultValue={packages[0]} className="field">
            {packages.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="eventId" className="field-label">Target agenda / musim</label>
          <select id="eventId" name="eventId" defaultValue="" className="field">
            <option value="">Seluruh rangkaian musim 2026 (Umum)</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title} ({e.category})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="instagram" className="field-label">Instagram / Website</label>
          <input id="instagram" name="instagram" className="field" placeholder="https://instagram.com/namabrand" />
        </div>

        {/* Upload Logo / Foto Produk */}
        <div className="sm:col-span-2 border border-white/10 bg-black/20 p-4">
          <p className="field-label flex items-center gap-2 !mb-3">
            <ImagePlus className="h-3.5 w-3.5 text-red" />
            {type === "sponsor" ? "Logo Brand / Perusahaan (opsional)" : "Logo Usaha / Foto Produk UMKM (opsional)"}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {logoPreview && (
              <div className="h-16 w-24 shrink-0 overflow-hidden border border-white/15 bg-white/5 p-1">
                <img src={logoPreview} alt="Pratinjau logo" className="h-full w-full object-contain" />
              </div>
            )}
            <div className="flex-1 space-y-1">
              <input
                type="file"
                name="logo"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                onChange={onLogoChange}
                className="w-full border border-dashed border-white/15 bg-black/25 px-3 py-2.5 text-[12px] text-white/65 file:mr-3 file:border-0 file:bg-red file:px-3 file:py-1.5 file:font-[family-name:var(--font-cond)] file:text-[10px] file:uppercase file:tracking-[0.14em] file:text-white"
              />
              <p className="text-[11px] text-white/35">Format JPG/PNG/WebP/SVG, maks. 8 MB.</p>
              {state.errors?.logo && <p className="text-[11px] text-red-2">{state.errors.logo}</p>}
            </div>
          </div>
        </div>

        {/* Upload Proposal / Katalog */}
        <div className="sm:col-span-2">
          <label htmlFor="proposal" className="field-label flex items-center gap-2">
            <FileUp className="h-3.5 w-3.5 text-red" />
            {type === "sponsor" ? "Profil Perusahaan / Deck Kemitraan (PDF/Gambar, opsional)" : "Daftar Menu / Katalog Produk UMKM (PDF/Gambar, opsional)"}
          </label>
          <input
            id="proposal"
            type="file"
            name="proposal"
            accept=".pdf,image/*"
            className="w-full border border-dashed border-white/15 bg-black/20 px-3 py-2.5 text-[12px] text-white/65 file:mr-3 file:border-0 file:bg-white/15 file:px-3 file:py-1.5 file:font-[family-name:var(--font-cond)] file:text-[10px] file:uppercase file:tracking-[0.14em] file:text-white"
          />
          {state.errors?.proposal && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.proposal}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="field-label">
            {type === "sponsor" ? "Bentuk dukungan & rencana kolaborasi" : "Deskripsi produk & kebutuhan booth"}{" "}
            <span className="text-red">*</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            required
            className="field"
            placeholder={
              type === "sponsor"
                ? "Ceritakan produk/layanan brand Anda, bentuk dukungan yang direncanakan, atau permintaan khusus."
                : "Sebutkan produk yang dijual, kisaran harga, kebutuhan daya listrik, dan pengalaman bazar (bila ada)."
            }
          />
          {state.errors?.description && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.description}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-start gap-3 text-[12px] leading-relaxed text-white/55">
            <input type="checkbox" name="consent" value="1" className="mt-0.5 h-4 w-4 shrink-0 accent-[#e10600]" />
            <span>
              Saya menyetujui data usaha digunakan untuk proses kurasi kemitraan &amp; komunikasi resmi IMI Banten sesuai{" "}
              <Link href="/kebijakan-privasi" className="text-white underline decoration-white/30 underline-offset-2 hover:text-red">
                kebijakan privasi
              </Link>
              .
            </span>
          </label>
          {state.errors?.consent && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.consent}</p>}
        </div>

        {state.message && !state.ok && (
          <p className="sm:col-span-2 flex items-start gap-2 border border-red/30 bg-red/5 px-4 py-3 text-[12.5px] text-red-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.message}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-[11px] text-white/35">
            <ShieldCheck className="h-3.5 w-3.5" /> Status pengajuan dapat dilacak melalui halaman Lacak.
          </p>
          <button type="submit" disabled={pending} className="btn disabled:opacity-60">
            {pending
              ? "Mengirim…"
              : type === "sponsor"
              ? "Ajukan Open Sponsor"
              : "Daftar Tenant UMKM"}
            {!pending && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </form>
    </div>
  );
}
