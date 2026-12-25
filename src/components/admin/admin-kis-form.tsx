"use client";

import { useActionState, useEffect, useState } from "react";
import { AlertTriangle, Camera, CreditCard, Printer, RotateCw, Trash2 } from "lucide-react";
import { createKisByAdmin, deleteKisApplication, updateKisByAdmin, type ActionState } from "@/app/admin/actions";
import { BLOOD_TYPES, GENDERS, KIS_CATEGORIES, getKisActiveYear, kisTypeCode, rupiah } from "@/lib/kis";
import { CITIES } from "@/lib/site";
import { KisCardFront, KisCardBack } from "@/components/kis/kis-card";

const initial: ActionState = { ok: false, message: "" };

export type KisInitialValues = {
  id: string;
  code: string;
  kisNumber?: string | null;
  name: string;
  nik?: string | null;
  ktaNumber?: string | null;
  birthPlace?: string | null;
  birthDate?: string | null;
  gender?: string | null;
  bloodType?: string | null;
  address?: string | null;
  city?: string | null;
  club?: string | null;
  category?: string | null;
  email?: string | null;
  phone?: string | null;
  licenseNo?: string | null;
  notes?: string | null;
  photo?: string | null;
};

export function AdminKisForm({
  signerName,
  signerTitle,
  existing,
}: {
  signerName: string;
  signerTitle: string;
  existing?: KisInitialValues;
}) {
  const [state, action, pending] = useActionState(existing ? updateKisByAdmin : createKisByAdmin, initial);

  const [name, setName] = useState(existing?.name ?? "");
  const [nik, setNik] = useState(existing?.nik ?? "");
  const [ktaNumber, setKtaNumber] = useState(existing?.ktaNumber ?? "");
  const [birthPlace, setBirthPlace] = useState(existing?.birthPlace ?? "Serang");
  const [birthDate, setBirthDate] = useState(existing?.birthDate ?? "1998-05-14");
  const [gender, setGender] = useState<string>(existing?.gender ?? "Laki-laki");
  const [bloodType, setBloodType] = useState<string>(existing?.bloodType ?? "O");
  const [address, setAddress] = useState(existing?.address ?? "");
  const [city, setCity] = useState<string>(existing?.city ?? CITIES[0]);
  const [club, setClub] = useState(existing?.club ?? "");
  const [category, setCategory] = useState(existing?.category ?? KIS_CATEGORIES[0].code);
  const [photoPreview, setPhotoPreview] = useState<string | null>(existing?.photo ?? null);
  const [photoBlob, setPhotoBlob] = useState<string | null>(null);
  const [issueNow, setIssueNow] = useState(!existing || Boolean(existing.kisNumber));
  const [side, setSide] = useState<"front" | "back">("front");

  useEffect(() => {
    return () => {
      if (photoBlob) URL.revokeObjectURL(photoBlob);
    };
  }, [photoBlob]);

  const onPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (photoBlob) URL.revokeObjectURL(photoBlob);
    if (file) {
      const url = URL.createObjectURL(file);
      setPhotoBlob(url);
      setPhotoPreview(url);
    } else {
      setPhotoBlob(null);
      setPhotoPreview(existing?.photo ?? null);
    }
  };

  const fee = KIS_CATEGORIES.find((c) => c.code === category)?.price ?? 0;

  const previewData = {
    code: existing?.code ?? `KIS-${new Date().getFullYear()}-BARU`,
    kisNumber: existing?.kisNumber ?? (issueNow ? `KIS-BTN-${getKisActiveYear()}-${kisTypeCode(category)}-XXXX` : null),
    name: name || "NAMA PEMEGANG KIS",
    nik: nik || "3673010000000001",
    ktaNumber: ktaNumber || "",
    birthPlace: birthPlace || "Serang",
    birthDate: birthDate || "1998-05-14",
    gender,
    bloodType,
    address: address || "Alamat sesuai KTP",
    city,
    club: club || "Independen / Umum",
    category,
    photo: photoPreview,
    signerName,
    signerTitle,
    preview: !existing?.kisNumber,
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
      <form action={action} className="admin-card space-y-5 p-6">
        {existing && <input type="hidden" name="__id" value={existing.id} />}
        {state.message && !state.ok && (
          <div className="flex items-start gap-2 border border-red/30 bg-red/10 px-4 py-3 text-[12px] text-red-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {state.message}
          </div>
        )}

        {/* Pas Foto */}
        <div className="border border-white/10 bg-black/25 p-4">
          <p className="admin-label flex items-center gap-2 !mb-3">
            <Camera className="h-3.5 w-3.5 text-red" /> Pas Foto Pemohon (3×4) *
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="h-[88px] w-[68px] shrink-0 overflow-hidden border border-white/15 bg-white/5">
              {photoPreview ? (
                <img src={photoPreview} alt="Pratinjau foto" className="h-full w-full object-cover object-top" />
              ) : (
                <div className="grid h-full w-full place-items-center text-[10px] text-white/30">3×4</div>
              )}
            </div>
            <div className="flex-1 space-y-1.5">
              <input
                type="file"
                name="photo"
                required={!existing?.photo}
                accept="image/jpeg,image/png,image/webp"
                onChange={onPhotoChange}
                className="w-full border border-dashed border-white/15 bg-black/30 px-3 py-2 text-[12px] text-white/65 file:mr-3 file:border-0 file:bg-red file:px-3 file:py-1.5 file:font-[family-name:var(--font-cond)] file:text-[10px] file:uppercase file:tracking-[0.14em] file:text-ink"
              />
              {state.errors?.photo && <p className="text-[11px] text-red-2">{state.errors.photo}</p>}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="name" className="admin-label">Nama lengkap (sesuai KTP) *</label>
            <input id="name" name="name" required value={name} onChange={(e) => setName(e.target.value)} className="admin-input" placeholder="Nama lengkap pembalap" />
            {state.errors?.name && <p className="mt-1 text-[11px] text-red-2">{state.errors.name}</p>}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="nik" className="admin-label">NIK / Nomor KTP (16 digit)</label>
            <input
              id="nik"
              name="nik"
              inputMode="numeric"
              maxLength={16}
              value={nik}
              onChange={(e) => setNik(e.target.value.replace(/\D/g, "").slice(0, 16))}
              className="admin-input font-mono tracking-[0.06em]"
              placeholder="367301xxxxxxxxxx"
            />
            {state.errors?.nik && <p className="mt-1 text-[11px] text-red-2">{state.errors.nik}</p>}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="ktaNumber" className="admin-label">No. KTA IMI *</label>
            <input
              id="ktaNumber"
              name="ktaNumber"
              required
              value={ktaNumber}
              onChange={(e) => setKtaNumber(e.target.value)}
              className="admin-input font-mono tracking-[0.06em]"
              placeholder="Nomor Kartu Tanda Anggota IMI"
            />
            {state.errors?.ktaNumber && <p className="mt-1 text-[11px] text-red-2">{state.errors.ktaNumber}</p>}
          </div>

          <div>
            <label htmlFor="birthPlace" className="admin-label">Tempat lahir *</label>
            <input id="birthPlace" name="birthPlace" required value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} className="admin-input" />
            {state.errors?.birthPlace && <p className="mt-1 text-[11px] text-red-2">{state.errors.birthPlace}</p>}
          </div>

          <div>
            <label htmlFor="birthDate" className="admin-label">Tanggal lahir *</label>
            <input id="birthDate" name="birthDate" type="date" required value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="admin-input" />
            {state.errors?.birthDate && <p className="mt-1 text-[11px] text-red-2">{state.errors.birthDate}</p>}
          </div>

          <div>
            <label htmlFor="gender" className="admin-label">Jenis kelamin</label>
            <select id="gender" name="gender" value={gender} onChange={(e) => setGender(e.target.value)} className="admin-input">
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="bloodType" className="admin-label">Golongan darah</label>
            <select id="bloodType" name="bloodType" value={bloodType} onChange={(e) => setBloodType(e.target.value)} className="admin-input">
              {BLOOD_TYPES.map((b) => <option key={b} value={b}>{b === "-" ? "- (Tidak tahu)" : b}</option>)}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="address" className="admin-label">Alamat sesuai KTP *</label>
            <input id="address" name="address" required value={address} onChange={(e) => setAddress(e.target.value)} className="admin-input" placeholder="Jalan, RT/RW, Kelurahan, Kecamatan" />
            {state.errors?.address && <p className="mt-1 text-[11px] text-red-2">{state.errors.address}</p>}
          </div>

          <div>
            <label htmlFor="city" className="admin-label">Kabupaten / Kota</label>
            <select id="city" name="city" value={city} onChange={(e) => setCity(e.target.value)} className="admin-input">
              {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="club" className="admin-label">Klub / Tim</label>
            <input id="club" name="club" value={club} onChange={(e) => setClub(e.target.value)} className="admin-input" placeholder="Nama klub (opsional)" />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="category" className="admin-label">Jenis KIS *</label>
            <select id="category" name="category" value={category} onChange={(e) => setCategory(e.target.value)} className="admin-input">
              <optgroup label="Mobil — Rp275.000">
                {KIS_CATEGORIES.filter((c) => c.group === "Mobil").map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </optgroup>
              <optgroup label="Motor — Rp175.000">
                {KIS_CATEGORIES.filter((c) => c.group === "Motor").map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </optgroup>
            </select>
            <p className="mt-1 text-[11px] text-white/40">Biaya resmi: <strong className="text-white/75">{rupiah(fee)}</strong></p>
          </div>

          <div>
            <label htmlFor="email" className="admin-label">Email pemohon</label>
            <input id="email" name="email" type="email" defaultValue={existing?.email ?? ""} className="admin-input" placeholder="opsional (bila daftar langsung)" />
          </div>

          <div>
            <label htmlFor="phone" className="admin-label">Nomor WhatsApp</label>
            <input id="phone" name="phone" defaultValue={existing?.phone ?? ""} className="admin-input" placeholder="08xxxxxxxxxx" />
          </div>

          <div>
            <label htmlFor="licenseNo" className="admin-label">Nomor KIS lama</label>
            <input id="licenseNo" name="licenseNo" defaultValue={existing?.licenseNo ?? ""} className="admin-input" placeholder="Bila perpanjangan" />
          </div>

          <div>
            <label htmlFor="notes" className="admin-label">Catatan internal</label>
            <input id="notes" name="notes" defaultValue={existing?.notes ?? ""} className="admin-input" placeholder="Mis. pembayaran tunai sekretariat" />
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 border border-emerald-400/25 bg-emerald-400/[0.06] p-4 text-[12.5px] text-emerald-100">
          <input
            type="checkbox"
            name="issueNow"
            value="1"
            checked={issueNow}
            onChange={(e) => setIssueNow(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#f5e400]"
          />
          <span>
            <strong>
              {existing?.kisNumber
                ? "Simpan & langsung buka halaman cetak kartu KIS"
                : "Langsung verifikasi pembayaran & terbitkan nomor KIS"}
            </strong>
            <span className="mt-0.5 block text-[11px] text-emerald-200/70">
              Setelah disimpan, langsung diarahkan ke halaman cetak kartu KIS ukuran KTP (85,6 × 54 mm).
            </span>
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-2.5">
          {existing && (
            <button
              type="submit"
              formAction={deleteKisApplication}
              formNoValidate
              onClick={(e) => {
                if (!window.confirm(`Hapus pengajuan KIS ${existing.code} secara permanen?`)) {
                  e.preventDefault();
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 border border-red/35 px-4 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-red transition hover:bg-red hover:text-ink"
            >
              <Trash2 className="h-3.5 w-3.5" /> Hapus
            </button>
          )}
          <button type="submit" disabled={pending} className="btn flex-1 disabled:opacity-60">
            <Printer className="h-4 w-4" />
            {pending
              ? "Menyimpan data KIS…"
              : existing
              ? issueNow
                ? "Simpan & Buka Halaman Cetak KIS"
                : "Simpan Perubahan KIS"
              : issueNow
              ? "Terbitkan & Buka Halaman Cetak KIS"
              : "Simpan sebagai Pengajuan"}
          </button>
        </div>
      </form>

      {/* Panel Pratinjau Kartu KTP live */}
      <aside className="space-y-4">
        <div className="admin-card sticky top-20 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 font-[family-name:var(--font-cond)] text-[10px] font-700 uppercase tracking-[0.18em] text-white/70">
              <CreditCard className="h-3.5 w-3.5 text-red" /> Pratinjau Kartu KIS
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSide("front")}
                className={`border px-2 py-1 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.12em] ${
                  side === "front" ? "border-red bg-red text-ink" : "border-white/15 text-white/45"
                }`}
              >
                Depan
              </button>
              <button
                type="button"
                onClick={() => setSide("back")}
                className={`border px-2 py-1 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.12em] ${
                  side === "back" ? "border-red bg-red text-ink" : "border-white/15 text-white/45"
                }`}
              >
                Belakang
              </button>
              <button
                type="button"
                onClick={() => setSide((s) => (s === "front" ? "back" : "front"))}
                className="grid h-6 w-6 place-items-center border border-white/15 text-white/45 hover:text-white"
              >
                <RotateCw className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="mt-4 flex h-[180px] items-center justify-center overflow-hidden sm:h-auto sm:py-3">
            <div className="origin-center scale-[0.82] sm:scale-[0.95]">
              {side === "front" ? <KisCardFront data={previewData} /> : <KisCardBack data={previewData} />}
            </div>
          </div>

          <div className="mt-3 border-t border-white/8 pt-3 text-[11px] leading-relaxed text-white/45">
            Ukuran asli <strong className="text-white/75">85,6 × 54 mm (ISO ID-1 / CR80)</strong> — persis ukuran e-KTP. Mendukung cetak kertas A4 (dengan crop marks), mode lipat, printer kartu PVC, dan ekspor PNG 300 DPI.
          </div>
        </div>
      </aside>
    </div>
  );
}
