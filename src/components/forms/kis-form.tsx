"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Upload,
  ShieldCheck,
  AlertTriangle,
  Landmark,
  Camera,
  RotateCw,
  CreditCard,
} from "lucide-react";
import { submitKis, uploadPaymentProof, type FormState } from "@/actions/public";
import { BLOOD_TYPES, GENDERS, KIS_CATEGORIES, rupiah } from "@/lib/kis";
import { CITIES } from "@/lib/site";
import { KisCardFront, KisCardBack } from "@/components/kis/kis-card";

const initial: FormState = { ok: false, message: "" };

type Bank = { name: string; account: string; holder: string; note: string };

export function KisForm({ bank }: { bank: Bank }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(submitKis, initial);

  const [name, setName] = useState("");
  const [nik, setNik] = useState("");
  const [ktaNumber, setKtaNumber] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<string>("Laki-laki");
  const [bloodType, setBloodType] = useState<string>("O");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState<string>(CITIES[0]);
  const [club, setClub] = useState("");
  const [selected, setSelected] = useState(KIS_CATEGORIES[0].code);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [cardSide, setCardSide] = useState<"front" | "back">("front");

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const onPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    if (file) {
      setPhotoPreview(URL.createObjectURL(file));
    } else {
      setPhotoPreview(null);
    }
  };

  const fee = KIS_CATEGORIES.find((c) => c.code === selected)?.price ?? 0;

  useEffect(() => {
    if (state.ok && state.code) {
      router.replace(`/kis/pembayaran/${encodeURIComponent(state.code)}`);
    }
  }, [state.ok, state.code, router]);

  if (state.ok) {
    return (
      <div className="border border-emerald-400/25 bg-emerald-400/[0.06] p-6 text-center">
        <p className="font-[family-name:var(--font-display)] text-lg font-700 text-white">
          Pengajuan KIS berhasil dibuat
        </p>
        <p className="mt-2 text-sm text-white/65">
          Mengalihkan otomatis ke halaman pembayaran transfer (TF)…
        </p>
        {state.code && (
          <div className="mt-4">
            <KisPaymentPanel state={state} bank={bank} />
          </div>
        )}
      </div>
    );
  }

  const previewData = {
    code: `KIS-${new Date().getFullYear()}-XXXXXX`,
    kisNumber: null,
    name: name || "NAMA LENGKAP PEMBALAP",
    nik: nik || "3673010000000001",
    ktaNumber: ktaNumber || "",
    birthPlace: birthPlace || "Serang",
    birthDate: birthDate || "1998-05-14",
    gender,
    bloodType,
    address: address || "Jl. Raya Serang No. 10",
    city,
    club: club || "Klub Anggota IMI Banten",
    category: selected,
    photo: photoPreview,
    preview: true,
  };

  return (
    <div className="space-y-8">
      {/* Live Pratinjau Kartu KIS gaya KTP */}
      <div className="border border-white/10 bg-[#0d1016] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-red" />
            <p className="font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.18em] text-white/80">
              Pratinjau Kartu KIS (Ukuran KTP · 85,6 × 54 mm)
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCardSide("front")}
              className={`border px-2.5 py-1 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] transition ${
                cardSide === "front"
                  ? "border-red bg-red text-ink"
                  : "border-white/15 text-white/50 hover:border-white/35 hover:text-white"
              }`}
            >
              Sisi Depan
            </button>
            <button
              type="button"
              onClick={() => setCardSide("back")}
              className={`border px-2.5 py-1 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] transition ${
                cardSide === "back"
                  ? "border-red bg-red text-ink"
                  : "border-white/15 text-white/50 hover:border-white/35 hover:text-white"
              }`}
            >
              Sisi Belakang
            </button>
            <button
              type="button"
              onClick={() => setCardSide((s) => (s === "front" ? "back" : "front"))}
              className="grid h-7 w-7 place-items-center border border-white/15 text-white/50 transition hover:border-white/35 hover:text-white"
              title="Balik kartu"
            >
              <RotateCw className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="flex h-[180px] items-center justify-center overflow-hidden sm:h-auto sm:py-2">
          <div className="origin-center scale-[0.82] sm:scale-100">
            {cardSide === "front" ? <KisCardFront data={previewData} /> : <KisCardBack data={previewData} />}
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-white/35">
          Pratinjau diperbarui otomatis saat Anda mengisi formulir. Setelah terbit, kartu KIS dicetak oleh pengurus/admin Sekretariat IMI Banten.
        </p>
      </div>

      {/* Formulir identitas + pas foto */}
      <form action={action} className="grid gap-4 sm:grid-cols-2">
        <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" />

        {/* Pas Foto 3x4 */}
        <div className="sm:col-span-2 border border-white/10 bg-black/20 p-4">
          <p className="field-label flex items-center gap-2 !mb-3">
            <Camera className="h-3.5 w-3.5 text-red" /> Pas Foto Pemohon (3×4 seperti KTP) <span className="text-red">*</span>
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="h-[88px] w-[68px] shrink-0 overflow-hidden border border-white/20 bg-white/5">
              {photoPreview ? (
                <img src={photoPreview} alt="Pratinjau pas foto" className="h-full w-full object-cover object-top" />
              ) : (
                <div className="grid h-full w-full place-items-center text-center text-[9.5px] uppercase tracking-wider text-white/30">
                  3×4
                </div>
              )}
            </div>
            <div className="flex-1 space-y-1.5">
              <input
                id="photo"
                name="photo"
                type="file"
                required
                accept="image/jpeg,image/png,image/webp"
                onChange={onPhotoChange}
                className="w-full border border-dashed border-white/15 bg-black/25 px-3 py-2.5 text-[12px] text-white/65 file:mr-3 file:border-0 file:bg-red file:px-3 file:py-1.5 file:font-[family-name:var(--font-cond)] file:text-[10px] file:uppercase file:tracking-[0.14em] file:text-ink"
              />
              <p className="text-[11px] text-white/40">
                Foto formal/setengah badan berlatar polos (JPG/PNG, maks. 8 MB). Akan dicetak di sisi kanan kartu KIS.
              </p>
              {state.errors?.photo && <p className="text-[11px] text-red-2">{state.errors.photo}</p>}
            </div>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="name" className="field-label">Nama lengkap (sesuai KTP) <span className="text-red">*</span></label>
          <input
            id="name"
            name="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
            placeholder="Contoh: Ahmad Pratama"
          />
          {state.errors?.name && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.name}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="nik" className="field-label">NIK / Nomor KTP (16 digit) <span className="text-red">*</span></label>
          <input
            id="nik"
            name="nik"
            required
            inputMode="numeric"
            maxLength={16}
            value={nik}
            onChange={(e) => setNik(e.target.value.replace(/\D/g, "").slice(0, 16))}
            className="field font-mono tracking-[0.08em]"
            placeholder="367301xxxxxxxxxx"
          />
          {state.errors?.nik && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.nik}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="ktaNumber" className="field-label">No. KTA IMI <span className="text-red">*</span></label>
          <input
            id="ktaNumber"
            name="ktaNumber"
            required
            value={ktaNumber}
            onChange={(e) => setKtaNumber(e.target.value)}
            className="field font-mono tracking-[0.06em]"
            placeholder="Nomor Kartu Tanda Anggota IMI"
          />
          {state.errors?.ktaNumber && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.ktaNumber}</p>}
        </div>

        <div>
          <label htmlFor="birthPlace" className="field-label">Tempat lahir <span className="text-red">*</span></label>
          <input
            id="birthPlace"
            name="birthPlace"
            required
            value={birthPlace}
            onChange={(e) => setBirthPlace(e.target.value)}
            className="field"
            placeholder="Contoh: Serang"
          />
          {state.errors?.birthPlace && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.birthPlace}</p>}
        </div>

        <div>
          <label htmlFor="birthDate" className="field-label">Tanggal lahir <span className="text-red">*</span></label>
          <input
            id="birthDate"
            name="birthDate"
            type="date"
            required
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="field"
          />
          {state.errors?.birthDate && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.birthDate}</p>}
        </div>

        <div>
          <label htmlFor="gender" className="field-label">Jenis kelamin <span className="text-red">*</span></label>
          <select id="gender" name="gender" value={gender} onChange={(e) => setGender(e.target.value)} className="field">
            {GENDERS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="bloodType" className="field-label">Golongan darah <span className="text-red">*</span></label>
          <select id="bloodType" name="bloodType" value={bloodType} onChange={(e) => setBloodType(e.target.value)} className="field">
            {BLOOD_TYPES.map((b) => (
              <option key={b} value={b}>{b === "-" ? "- (Tidak tahu)" : b}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="address" className="field-label">Alamat sesuai KTP <span className="text-red">*</span></label>
          <input
            id="address"
            name="address"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="field"
            placeholder="Jalan, RT/RW, Kelurahan, Kecamatan"
          />
          {state.errors?.address && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.address}</p>}
        </div>

        <div>
          <label htmlFor="city" className="field-label">Kabupaten / Kota <span className="text-red">*</span></label>
          <select id="city" name="city" value={city} onChange={(e) => setCity(e.target.value)} className="field">
            {CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="club" className="field-label">Klub / komunitas</label>
          <input
            id="club"
            name="club"
            value={club}
            onChange={(e) => setClub(e.target.value)}
            className="field"
            placeholder="Nama klub (opsional)"
          />
        </div>

        <div>
          <label htmlFor="email" className="field-label">Email <span className="text-red">*</span></label>
          <input id="email" name="email" type="email" required className="field" placeholder="nama@email.com" />
          {state.errors?.email && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.email}</p>}
        </div>

        <div>
          <label htmlFor="phone" className="field-label">Nomor WhatsApp <span className="text-red">*</span></label>
          <input id="phone" name="phone" required className="field" placeholder="08xxxxxxxxxx" />
          {state.errors?.phone && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.phone}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="category" className="field-label">Jenis KIS <span className="text-red">*</span></label>
          <select id="category" name="category" value={selected} onChange={(e) => setSelected(e.target.value)} className="field">
            <optgroup label="Mobil — Rp350.000">
              {KIS_CATEGORIES.filter((c) => c.group === "Mobil").map((c) => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </optgroup>
            <optgroup label="Motor — Rp200.000">
              {KIS_CATEGORIES.filter((c) => c.group === "Motor").map((c) => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </optgroup>
          </select>
          {state.errors?.category && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.category}</p>}
          <div className="mt-2 flex items-center justify-between border border-white/10 bg-white/[0.03] px-3 py-2">
            <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/40">Biaya administrasi</span>
            <span className="font-[family-name:var(--font-display)] text-[15px] font-700 text-white">{rupiah(fee)}</span>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="licenseNo" className="field-label">Nomor KIS lama</label>
          <input
            id="licenseNo"
            name="licenseNo"
            className="field font-mono tracking-[0.04em]"
            placeholder="Isi bila perpanjangan (opsional)"
          />
          {state.errors?.licenseNo && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.licenseNo}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="notes" className="field-label">Keterangan</label>
          <textarea id="notes" name="notes" rows={2} className="field" placeholder="Informasi tambahan (opsional)" />
        </div>

        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-start gap-3 text-[12px] leading-relaxed text-white/55">
            <input type="checkbox" name="consent" value="1" className="mt-0.5 h-4 w-4 shrink-0 accent-[#f5e400]" />
            <span>
              Saya menyatakan data sesuai KTP adalah benar dan menyetujui penggunaannya untuk pembuatan Kartu Izin Start sesuai{" "}
              <Link href="/kebijakan-privasi" className="text-white underline decoration-white/30 underline-offset-2 hover:text-red">kebijakan privasi</Link>.
            </span>
          </label>
          {state.errors?.consent && <p className="mt-1.5 text-[11px] text-red-2">{state.errors.consent}</p>}
        </div>

        {state.message && !state.ok && (
          <p className="sm:col-span-2 flex items-start gap-2 border border-red/30 bg-red/5 px-4 py-3 text-[12.5px] text-red-2">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.message}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:col-span-2">
          <p className="flex items-center gap-2 text-[11px] text-white/35">
            <ShieldCheck className="h-3.5 w-3.5" /> Setelah pembayaran diverifikasi, kartu KIS siap dicetak dalam ukuran KTP (85,6 × 54 mm).
          </p>
          <button type="submit" disabled={pending} className="btn w-full disabled:opacity-60">
            {pending ? "Mengirim pengajuan…" : `Ajukan & Buat Kartu KIS — ${rupiah(fee)}`}
            {!pending && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </form>
    </div>
  );
}

export function KisProofUploader({ code }: { code: string }) {
  const router = useRouter();
  const [proof, proofAction, proofPending] = useActionState(uploadPaymentProof, initial);

  useEffect(() => {
    if (!proof.ok || !code) return;
    router.push(`/lacak?kode=${encodeURIComponent(code)}`);
    router.refresh();
  }, [proof.ok, code, router]);

  if (proof.ok) {
    return (
      <div className="mt-3 flex items-start gap-2 border border-emerald-400/25 bg-emerald-400/[0.07] px-4 py-3 text-[12.5px] text-emerald-200">
        <Check className="mt-0.5 h-4 w-4 shrink-0" /> {proof.message} Mengalihkan ke halaman lacak kode pengajuan…
      </div>
    );
  }

  return (
    <form action={proofAction} className="mt-3 space-y-3">
      <input type="hidden" name="code" value={code} />
      <input
        type="file"
        name="proof"
        required
        accept="image/*,.pdf"
        className="w-full border border-dashed border-white/15 bg-black/20 px-3 py-3 text-[12px] text-white/60 file:mr-3 file:border-0 file:bg-red file:px-3 file:py-1.5 file:font-[family-name:var(--font-cond)] file:text-[10px] file:uppercase file:tracking-[0.14em] file:text-ink"
      />
      {proof.message && !proof.ok && <p className="text-[11px] text-red-2">{proof.message}</p>}
      <button type="submit" disabled={proofPending} className="btn w-full !py-3 text-[11px] disabled:opacity-60">
        <Upload className="h-3.5 w-3.5" /> {proofPending ? "Mengunggah…" : "Kirim bukti transfer"}
      </button>
    </form>
  );
}

function KisPaymentPanel({ state, bank }: { state: FormState; bank: Bank }) {
  const [copied, setCopied] = useState<"total" | "rek" | "kode" | null>(null);

  const copy = (text: string, which: "total" | "rek" | "kode") => {
    navigator.clipboard?.writeText(text);
    setCopied(which);
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="border border-emerald-400/25 bg-emerald-400/[0.06] p-6">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
          <Check className="h-5 w-5" />
        </span>
        <h3 className="mt-4 font-[family-name:var(--font-display)] text-xl font-700 text-white">Pengajuan KIS dibuat</h3>
        <p className="mt-2 text-[13px] leading-relaxed text-steel">
          Simpan kode pengajuan dan lakukan transfer tepat sebesar total di bawah ini.
        </p>

        <div className="mt-5 grid gap-px border border-white/12 bg-white/10 sm:grid-cols-2">
          <div className="bg-ink px-4 py-3">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">Kode pengajuan</p>
            <button
              type="button"
              onClick={() => copy(state.code ?? "", "kode")}
              className="mt-0.5 flex items-center gap-2 font-[family-name:var(--font-display)] text-[15px] font-700 tracking-[0.06em] text-white hover:text-red"
            >
              {state.code}
              {copied === "kode" ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5 opacity-40" />}
            </button>
          </div>
          <div className="bg-ink px-4 py-3">
            <p className="font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/40">Jenis KIS</p>
            <p className="mt-0.5 text-[12.5px] text-white/80">{state.categoryLabel}</p>
          </div>
        </div>

        <div className="mt-4 border border-amber-400/35 bg-amber-400/[0.08] px-4 py-3 text-[12.5px] leading-relaxed text-amber-100">
          <p className="font-semibold text-amber-300">Pemberitahuan Penting</p>
          <p className="mt-1">
            Simpan dan <strong>tunjukkan kode pengajuan ({state.code})</strong> kepada pengurus/admin IMI Provinsi Banten saat pengambilan atau mencetak kartu KIS.
          </p>
        </div>
      </div>

      <div className="border border-white/12 bg-white/[0.03] p-6">
        <div className="flex items-center gap-2">
          <Landmark className="h-4 w-4 text-red" />
          <p className="eyebrow text-red">Instruksi pembayaran</p>
        </div>

        <div className="mt-4 space-y-2.5 text-[13px]">
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Bank</span>
            <span className="text-right text-white/85">{bank.name}</span>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Nomor rekening</span>
            <button type="button" onClick={() => copy(bank.account, "rek")} className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[15px] font-700 tracking-[0.04em] text-white hover:text-red">
              {bank.account}
              {copied === "rek" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5 opacity-40" />}
            </button>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Atas nama</span>
            <span className="max-w-[60%] text-right text-white/85">{bank.holder}</span>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Biaya KIS</span>
            <span className="text-white/70">{rupiah(state.fee ?? 0)}</span>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-2.5">
            <span className="text-white/40">Kode unik</span>
            <span className="text-white/70">+ {state.unique}</span>
          </div>
          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.16em] text-white/50">Total transfer</span>
            <button type="button" onClick={() => copy(String(state.total ?? 0), "total")} className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[22px] font-800 text-white hover:text-red">
              {rupiah(state.total ?? 0)}
              {copied === "total" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4 opacity-40" />}
            </button>
          </div>
        </div>
        <p className="mt-4 border-t border-white/8 pt-3 text-[11px] leading-relaxed text-white/40">{bank.note}</p>
      </div>

      <div className="border border-white/12 bg-white/[0.02] p-6">
        <p className="eyebrow text-white/40">Konfirmasi pembayaran</p>
        <p className="mt-2 text-[12.5px] leading-relaxed text-white/50">
          Unggah bukti transfer (foto struk atau PDF m-banking). Pengurus memverifikasi maksimal 1×24 jam kerja. Setelah terbit, tunjukkan kode pengajuan saat pengambilan atau mencetak kartu KIS di Sekretariat IMI Banten.
        </p>

        <KisProofUploader code={state.code ?? ""} />

        <Link href={`/lacak?kode=${state.code}`} className="mt-4 inline-flex items-center gap-1.5 text-[12px] text-white underline decoration-white/30 underline-offset-4 hover:text-red">
          Lacak status pengajuan <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
