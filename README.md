# IMI Banten — Platform Digital Organisasi

Portal resmi **Ikatan Motor Indonesia (IMI) Provinsi Banten**: situs publik + dashboard pengurus dalam satu aplikasi Next.js.

Bukan landing page statis — seluruh konten (berita, agenda, klub, atlet, prestasi, hasil, galeri, pengurus, dokumen) dikelola dari dashboard dengan kontrol akses berbasis peran dan audit log.

---

## Menjalankan

```bash
pnpm install
pnpm db:push      # buat skema SQLite
pnpm db:seed      # isi data contoh
pnpm dev          # http://localhost:3000
```

Produksi lokal:

```bash
pnpm build && pnpm start
```

Reset data: `pnpm db:reset` (hapus + seed ulang).

## Akun dashboard

| Peran         | Email                           | Kata sandi        | Cakupan                                   |
| ------------- | ------------------------------- | ----------------- | ----------------------------------------- |
| Super Admin   | `superadmin@imi-banten.example` | `SuperAdmin2026!` | semua modul + pengguna, pengaturan, audit |
| Administrator | `admin@imi-banten.example`      | `Admin2026!`      | seluruh konten & operasional              |
| Editor        | `editor@imi-banten.example`     | `Editor2026!`     | berita & galeri                           |
| Pengurus      | `pengurus@imi-banten.example`   | `Pengurus2026!`   | baca data organisasi                      |
| Operator      | `operator@imi-banten.example`   | `Operator2026!`   | agenda, pendaftaran, pesan                |

> Ganti seluruh akun sebelum publikasi. Kata sandi di-hash dengan bcrypt (10 rounds).

## Peta rute

**Publik** — `/`, `/profil`, `/profil/pengurus/[slug]`, `/berita` (+`[slug]`), `/agenda` (+`[slug]`), `/klub` (+`[slug]`), `/atlet` (+`[slug]`), `/hasil` (+`[slug]`), `/galeri`, `/layanan` (+`lisensi`, `registrasi-klub`, `pendaftaran-event`, `unduhan`), `/lacak`, `/kontak`, `/kebijakan-privasi`, `/kredit-gambar`.

**Dashboard** — `/admin` (ringkasan), `/admin/[resource]` (list/create/edit/delete untuk 11 resource), `/admin/pengaturan`, `/admin/audit`, `/admin/login`.

## Arsitektur

- **Next.js 15 App Router**, React 19, TypeScript, Tailwind CSS v4
- **Prisma + SQLite** (`prisma/dev.db`) — skema siap dipindah ke PostgreSQL
- **Auth**: cookie sesi HttpOnly bertanda tangan HMAC-SHA256 + bcrypt
- **RBAC**: 5 peran, matriks izin di `src/lib/rbac.ts` (`can` untuk tulis, `canView` untuk akses modul)
- **CRUD generik**: registry field di `src/lib/resources.ts` → satu set halaman admin untuk semua entitas
- **Audit log** untuk create/update/delete/login/logout
- **Rate limit** in-memory untuk login & formulir publik
- **Validasi** server-side dengan Zod + honeypot pada formulir publik
- **SEO**: metadata dinamis, Open Graph, JSON-LD NewsArticle, `sitemap.xml`, `robots.txt`

### Struktur penting

```
prisma/schema.prisma        15 model
prisma/seed.ts              data contoh
src/lib/{auth,rbac,resources}.ts
src/app/(site)/             halaman publik
src/app/admin/              dashboard + server actions
src/components/site|ui|admin|forms
src/actions/public.ts       aksi formulir publik
public/img                  aset foto terkurasi
public/uploads              hasil unggahan dashboard
scripts/build-assets.js     regenerasi aset gambar (dev)
```

## Menuju produksi

1. Ubah `provider` di `prisma/schema.prisma` ke `postgresql` dan set `DATABASE_URL`.
2. Set `SESSION_SECRET` acak (min. 32 karakter) dan `NEXT_PUBLIC_SITE_URL` ke domain resmi.
3. `pnpm db:push && pnpm db:seed` lalu hapus akun contoh.
4. Ganti semua data placeholder (alamat, telepon, email `.example`, nama pengurus, klub, atlet).
5. Unggah logo IMI resmi — penanda saat ini adalah placeholder, bukan logo federasi.
6. Pindahkan `public/uploads` ke object storage bila deploy serverless.

## Catatan konten

Data pada seed adalah **contoh** dan ditandai pada antarmuka (footer, direktori, halaman hasil). Foto berasal dari Wikimedia Commons dengan lisensi terbuka; daftar lengkap ada di `/kredit-gambar`. Nomor pengurus, klub, dan atlet sengaja dibuat generik agar tidak disalahartikan sebagai data resmi.

## Deploy produksi (server ini)

Aplikasi berjalan di **https://imibanten.brfx.my.id** pada aaPanel (Ubuntu 22.04):

| Item     | Nilai                                                                                        |
| -------- | -------------------------------------------------------------------------------------------- |
| Folder   | `/www/wwwroot/imibanten.brfx.my.id`                                                          |
| Proses   | PM2 `imi-banten`, port `127.0.0.1:8200`                                                      |
| Node     | `/www/server/nodejs/v24.18.0/bin` (wajib di `PATH` saat build)                               |
| Nginx    | `/www/server/panel/vhost/nginx/imibanten.brfx.my.id.conf` (reverse proxy, `proxy_cache off`) |
| Database | SQLite `prisma/prod.db`                                                                      |
| Backup   | `scripts/backup-db.sh`, cron 02:15, retensi 14 hari di `backups/`                            |
| Log      | `/www/wwwlogs/imibanten.next.*.log`, `imibanten.brfx.my.id*.log`                             |

Perintah operasional:

```bash
export PATH=/www/server/nodejs/v24.18.0/bin:$PATH
cd /www/wwwroot/imibanten.brfx.my.id
pnpm build && pm2 restart imi-banten   # setelah mengubah kode
pm2 logs imi-banten --lines 50
./scripts/backup-db.sh
```

Catatan: jika vhost diedit ulang dari panel aaPanel, blok `location /` (proxy ke port 8200) bisa tertimpa — pasang kembali dari `imi-nginx.conf`.

## KIS — Kartu Izin Start

Alur pengajuan KIS mengikuti tabel biaya resmi 2026 (Mobil Rp275.000 · Motor Rp175.000) dan pembayaran transfer ke rekening IMI Banten.

| Bagian          | Lokasi                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| Formulir publik | `/layanan/kis`                                                                                              |
| Tabel biaya     | `src/lib/kis.ts` (16 kategori)                                                                              |
| Rekening        | Pengaturan → _Pembayaran KIS_ (`kis_bank_name`, `kis_bank_account`, `kis_bank_holder`, `kis_transfer_note`) |
| Dashboard       | `/admin/kis` — verifikasi bukti, tolak, terbitkan nomor KIS                                                 |
| Pelacakan       | `/lacak?kode=KIS-...`                                                                                       |

Cara kerja:

1. Pemohon memilih kategori; biaya dihitung server-side dari `KIS_CATEGORIES`.
2. Sistem membuat kode pengajuan `KIS-TAHUN-XXXXXX` dan **kode unik 3 digit**, sehingga total transfer = biaya + kode unik (memudahkan rekonsiliasi).
3. Pemohon mengunggah bukti transfer (gambar/PDF, maks. 8 MB) → status `menunggu-verifikasi`.
4. Operator/admin menekan **Verifikasi** → `terverifikasi`, lalu **Terbitkan KIS** → nomor `KIS-BTN-TAHUN-URUT`, status `disetujui`.
5. Nomor KIS dan status pembayaran tampil di halaman lacak.

Field terkait pada `Registration`: `amount`, `paymentCode`, `paymentProof`, `paymentStatus`, `paidAt`, `kisNumber`.

### Cetak kartu KIS

- URL: `/kis/cetak/<kode-pengajuan>` (hanya aktif bila `kisNumber` sudah terbit)
- Ukuran kartu **85,6 × 54 mm (ID-1)**, dua salinan per lembar A4, ada garis potong
- QR di kartu mengarah ke `NEXT_PUBLIC_SITE_URL/lacak?kode=...` untuk verifikasi
- Tombol **Cetak** memanggil `window.print()`; CSS `@media print` menyembunyikan toolbar dan memaksa latar putih
- Instruksi cetak: kertas 230–260 gsm, skala **100%** (bukan fit-to-page)

Penting: nilai `NEXT_PUBLIC_SITE_URL` ikut tercetak pada kartu dan QR. Set ke domain produksi sebelum merilis kartu.
