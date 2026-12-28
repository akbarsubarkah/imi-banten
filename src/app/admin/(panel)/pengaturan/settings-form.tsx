"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Save, Check, Upload, Film } from "lucide-react";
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
      { key: "history_text", label: "Narasi sejarah organisasi (halaman Profil)", type: "textarea" },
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
      { key: "kis_pic_name", label: "Nama / Jabatan Pengurus KIS" },
      { key: "kis_whatsapp", label: "Nomor WhatsApp Pengurus KIS (format 62…)" },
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
      { key: "tiktok", label: "TikTok URL" },
      { key: "placeholder_notice", label: "Catatan data contoh (footer)", type: "textarea" },
    ],
  },
];

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const [state, action, pending] = useActionState(saveSettings, initial);
  const [pwState, pwAction, pwPending] = useActionState(changeOwnPassword, initial);
  const [adVideoUrl, setAdVideoUrl] = useState(settings.intro_ad_video ?? "/video/imi-intro.mp4");
  const [adVideoPreview, setAdVideoPreview] = useState<string | null>(null);
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [stageText, setStageText] = useState<string>("");
  const [uploadError, setUploadError] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingAction, startSavingTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (adVideoPreview) URL.revokeObjectURL(adVideoPreview);
    };
  }, [adVideoPreview]);

  const uploadVideoChunked = async (file: File): Promise<{ url: string; uploadMs: number }> => {
    const CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB per chunk (aman di bawah batas 4,5 MB Vercel)
    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
    const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const t0 = performance.now();
    let finalUrl = "";

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const blob = file.slice(start, end);

      const fd = new FormData();
      fd.append("uploadId", uploadId);
      fd.append("chunkIndex", String(i));
      fd.append("totalChunks", String(totalChunks));
      fd.append("totalBytes", String(file.size));
      fd.append("fileName", file.name);
      fd.append("mimeType", file.type || "video/mp4");
      fd.append("chunk", blob, file.name);

      const result = await new Promise<{ ok?: boolean; url?: string; error?: string }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/admin/upload-video");
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            const uploadedBytes = start + ev.loaded;
            const pct = Math.min(99, Math.round((uploadedBytes / file.size) * 100));
            setUploadProgress(pct);
            const elapsed = ((performance.now() - t0) / 1000).toFixed(1);
            setStageText(`Mengunggah video (${pct}%) · Bagian ${i + 1}/${totalChunks} · ${elapsed} dtk`);
          }
        };
        xhr.onload = () => {
          try {
            const json = JSON.parse(xhr.responseText || "{}");
            if (xhr.status >= 200 && xhr.status < 300 && json.ok) {
              resolve(json);
            } else {
              reject(new Error(json.error || `Gagal mengunggah video (HTTP ${xhr.status}).`));
            }
          } catch {
            reject(new Error(`Respons server tidak valid (HTTP ${xhr.status}).`));
          }
        };
        xhr.onerror = () => reject(new Error("Koneksi terputus saat mengunggah video."));
        xhr.ontimeout = () => reject(new Error("Waktu unggah video habis."));
        xhr.timeout = 60000;
        xhr.send(fd);
      });

      if (result.url) {
        finalUrl = result.url;
      }
    }

    setUploadProgress(100);
    return { url: finalUrl, uploadMs: Math.round(performance.now() - t0) };
  };

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setUploadError("");
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);

    if (pendingVideoFile) {
      if (pendingVideoFile.size > 20 * 1024 * 1024) {
        setUploadError("Ukuran video iklan maksimal 20 MB.");
        return;
      }
      setIsUploading(true);
      setUploadProgress(0);
      setStageText("Memulai unggahan video iklan...");
      try {
        const { url, uploadMs } = await uploadVideoChunked(pendingVideoFile);
        if (!url) throw new Error("URL video hasil unggahan tidak ditemukan.");
        setAdVideoUrl(url);
        formData.set("intro_ad_video", url);
        formData.set("__uploadMs", String(uploadMs));
        setPendingVideoFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setStageText("Menyimpan pengaturan ke database...");
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "Gagal mengunggah video iklan.");
        setIsUploading(false);
        setUploadProgress(null);
        setStageText("");
        return;
      } finally {
        setIsUploading(false);
      }
    }

    startSavingTransition(() => {
      action(formData);
      setUploadProgress(null);
      setStageText("");
    });
  };

  const isBusy = pending || isUploading || isSavingAction;

  return (
    <div className="space-y-5">
      <form onSubmit={handleFormSubmit} className="space-y-5">
        {(uploadError || state.message) && (
          <div className={`border px-4 py-3 text-[12px] ${!uploadError && state.ok ? "border-emerald-400/25 bg-emerald-400/[0.07] text-emerald-200" : "border-red/30 bg-red/[0.07] text-red-2"}`}>
            {uploadError || state.message}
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

        {/* Video Iklan Pembuka */}
        <div className="admin-card p-5">
          <div className="flex items-center gap-2">
            <Film className="h-3.5 w-3.5 text-red" />
            <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.18em] text-white/40">
              Video Iklan Pembuka (Saat Masuk Portal)
            </p>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="intro_ad_enabled" className="admin-label">Status video iklan</label>
              <select
                id="intro_ad_enabled"
                name="intro_ad_enabled"
                defaultValue={settings.intro_ad_enabled ?? "1"}
                className="admin-input"
              >
                <option value="1">Aktif — tampilkan video iklan saat masuk</option>
                <option value="0">Nonaktif — langsung putar musik</option>
              </select>
            </div>
            <div>
              <label htmlFor="intro_ad_skip_seconds" className="admin-label">Waktu tunggu tombol lewati (detik)</label>
              <input
                id="intro_ad_skip_seconds"
                name="intro_ad_skip_seconds"
                type="number"
                min={0}
                max={120}
                defaultValue={settings.intro_ad_skip_seconds ?? "10"}
                className="admin-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="intro_ad_title" className="admin-label">Judul header iklan</label>
              <input
                id="intro_ad_title"
                name="intro_ad_title"
                defaultValue={settings.intro_ad_title ?? "IMI Provinsi Banten"}
                className="admin-input"
                placeholder="IMI Provinsi Banten"
              />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <label htmlFor="intro_ad_video" className="admin-label">URL atau path video iklan (.mp4 / .webm)</label>
              <input
                id="intro_ad_video"
                name="intro_ad_video"
                value={adVideoUrl}
                onChange={(e) => setAdVideoUrl(e.target.value)}
                className="admin-input"
                placeholder="/video/imi-intro.mp4"
              />
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 border border-dashed border-white/15 px-3 py-2 text-[10.5px] text-white/55 transition hover:border-white/35 hover:text-white">
                  <Upload className="h-3 w-3" /> Unggah video iklan baru
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      setUploadError("");
                      if (adVideoPreview) URL.revokeObjectURL(adVideoPreview);
                      if (f) {
                        if (f.size > 20 * 1024 * 1024) {
                          setUploadError("Ukuran video iklan maksimal 20 MB.");
                          setPendingVideoFile(null);
                          setAdVideoPreview(null);
                          return;
                        }
                        setPendingVideoFile(f);
                        setAdVideoPreview(URL.createObjectURL(f));
                      } else {
                        setPendingVideoFile(null);
                        setAdVideoPreview(null);
                      }
                    }}
                  />
                </label>
                <span className="text-[10.5px] text-white/30">
                  Format MP4/WebM · Maks. 20 MB{pendingVideoFile ? ` · Siap unggah (${(pendingVideoFile.size / (1024 * 1024)).toFixed(1)} MB)` : ""}
                </span>
              </div>
              {uploadProgress !== null && (
                <div className="mt-2 max-w-md space-y-1.5 border border-white/10 bg-black/40 p-3">
                  <div className="flex items-center justify-between text-[11px] text-white/80">
                    <span>{stageText}</span>
                    <span className="font-mono font-bold text-red">{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden bg-white/10">
                    <div
                      className="h-full bg-red transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
              {(adVideoPreview || adVideoUrl) && (
                <video
                  key={adVideoPreview ?? adVideoUrl}
                  src={adVideoPreview ?? adVideoUrl}
                  controls
                  muted
                  playsInline
                  className="mt-2 max-h-48 w-full max-w-md border border-white/10 bg-black object-contain"
                />
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={isBusy} className="btn !px-5 !py-2.5 text-[11px] disabled:opacity-60">
            <Save className="h-3.5 w-3.5" /> {isUploading ? `Mengunggah (${uploadProgress ?? 0}%)…` : isBusy ? "Menyimpan…" : "Simpan pengaturan"}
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
