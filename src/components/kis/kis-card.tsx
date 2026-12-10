import { formatDate } from "@/lib/utils";
import { findKisCategory, formatNik, formatTtl } from "@/lib/kis";

export type KisCardData = {
  code: string;
  kisNumber?: string | null;
  name: string;
  nik?: string | null;
  birthPlace?: string | null;
  birthDate?: string | null;
  gender?: string | null;
  bloodType?: string | null;
  address?: string | null;
  city?: string | null;
  club?: string | null;
  category?: string | null;
  photo?: string | null;
  issuedAt?: Date | string | null;
  validUntil?: Date | string | null;
  signerName?: string;
  signerTitle?: string;
  siteHost?: string;
  officeContact?: string;
  qrSvg?: string;
  qrDataUrl?: string;
  preview?: boolean;
};

function toDate(v?: Date | string | null) {
  if (!v) return new Date();
  return v instanceof Date ? v : new Date(v);
}

export function KisCardFront({ data, cropMarks = false }: { data: KisCardData; cropMarks?: boolean }) {
  const cat = data.category ? findKisCategory(data.category) : undefined;
  const issuedAt = toDate(data.issuedAt);
  const validUntil = data.validUntil ? toDate(data.validUntil) : new Date(issuedAt.getFullYear(), 11, 31);
  const group = cat?.group ?? (data.category?.startsWith("C") ? "Motor" : "Mobil");
  const fullAddress = [data.address?.trim(), data.city?.trim()].filter(Boolean).join(", ") || "—";

  return (
    <div className={`kis-card-frame ${cropMarks ? "has-crop-marks" : ""}`}>
      {cropMarks && (
        <>
          <span className="crop-mark cm-tl" aria-hidden="true" />
          <span className="crop-mark cm-tr" aria-hidden="true" />
          <span className="crop-mark cm-bl" aria-hidden="true" />
          <span className="crop-mark cm-br" aria-hidden="true" />
        </>
      )}

      <div className="kis-ktp kis-ktp-front">
        {/* Watermark logo di tengah */}
        <img
          src="/brand/imi-banten.png"
          alt=""
          aria-hidden="true"
          className="kis-ktp-watermark"
        />

        {/* Strip warna racing vertikal tipis di kanan */}
        <div className="kis-ktp-stripe" aria-hidden="true" />

        {/* Header */}
        <header className="kis-ktp-header">
          <img src="/brand/imi-banten.png" alt="Logo IMI Banten" className="kis-ktp-logo" />
          <div className="kis-ktp-header-text">
            <p className="kis-ktp-org">IKATAN MOTOR INDONESIA · PROVINSI BANTEN</p>
            <p className="kis-ktp-doc">KARTU IJIN START (KIS)</p>
          </div>
          <div className="kis-ktp-badge-wrap">
            <span className={`kis-ktp-group ${group === "Motor" ? "is-motor" : "is-mobil"}`}>
              {group.toUpperCase()}
            </span>
            <span className="kis-ktp-year">{validUntil.getFullYear()}</span>
          </div>
        </header>

        {/* Bar Nomor KIS */}
        <div className="kis-ktp-nobar">
          <span className="kis-ktp-nolabel">NO. KIS</span>
          <span className="kis-ktp-noval">
            {data.kisNumber || (data.preview ? `KIS-BTN-${validUntil.getFullYear()}-XXXX` : "BELUM TERBIT")}
          </span>
          <span className="kis-ktp-catpill">{cat?.label ?? data.category ?? "KATEGORI KIS"}</span>
        </div>

        {/* Isi utama gaya KTP: data kiri + pas foto kanan */}
        <div className="kis-ktp-body">
          <div className="kis-ktp-data">
            <p className="kis-ktp-name">{data.name?.trim() || "NAMA PEMEGANG KIS"}</p>
            <dl className="kis-ktp-dl">
              <div>
                <dt>NIK</dt>
                <dd className="kis-ktp-mono">{formatNik(data.nik)}</dd>
              </div>
              <div>
                <dt>Tempat/Tgl Lahir</dt>
                <dd>{formatTtl(data.birthPlace, data.birthDate)}</dd>
              </div>
              <div>
                <dt>J. Kel / Gol. Darah</dt>
                <dd className="kis-ktp-inline">
                  <span>{data.gender || "—"}</span>
                  {data.bloodType && <span className="kis-ktp-blood">{data.bloodType}</span>}
                </dd>
              </div>
              <div>
                <dt>Alamat</dt>
                <dd className="kis-ktp-addr">{fullAddress}</dd>
              </div>
              <div>
                <dt>Klub / Tim</dt>
                <dd>{data.club?.trim() || "Independen / Umum"}</dd>
              </div>
            </dl>
          </div>

          <div className="kis-ktp-side">
            <div className="kis-ktp-photo">
              {data.photo ? (
                <img src={data.photo} alt={`Foto ${data.name}`} />
              ) : (
                <div className="kis-ktp-photo-empty">
                  <svg viewBox="0 0 48 60" aria-hidden="true">
                    <circle cx="24" cy="21" r="10" fill="currentColor" opacity="0.45" />
                    <path d="M8 54c1.5-11 8-17 16-17s14.5 6 16 17" fill="currentColor" opacity="0.45" />
                  </svg>
                  <span>FOTO 3×4</span>
                </div>
              )}
            </div>
            <div className="kis-ktp-valid">
              <span>BERLAKU S.D.</span>
              <strong>{formatDate(validUntil, { short: true }).toUpperCase()}</strong>
            </div>
          </div>
        </div>

        {/* Footer micro security */}
        <footer className="kis-ktp-footer">
          <span>PENGURUS PROVINSI IMI BANTEN</span>
          <span>KODE: {data.code || "KIS-PREVIEW"}</span>
          <span>STANDAR ID-1</span>
        </footer>
      </div>
    </div>
  );
}

export function KisCardBack({ data, cropMarks = false }: { data: KisCardData; cropMarks?: boolean }) {
  const issuedAt = toDate(data.issuedAt);
  const signerName = data.signerName || "Ketua Umum IMI Provinsi Banten";
  const signerTitle = data.signerTitle || "Pengurus Provinsi IMI Banten";
  const host = (data.siteHost || "imibanten.brfx.my.id").replace(/^https?:\/\//, "");

  return (
    <div className={`kis-card-frame ${cropMarks ? "has-crop-marks" : ""}`}>
      {cropMarks && (
        <>
          <span className="crop-mark cm-tl" aria-hidden="true" />
          <span className="crop-mark cm-tr" aria-hidden="true" />
          <span className="crop-mark cm-bl" aria-hidden="true" />
          <span className="crop-mark cm-br" aria-hidden="true" />
        </>
      )}

      <div className="kis-ktp kis-ktp-back">
        <img
          src="/brand/imi-banten.png"
          alt=""
          aria-hidden="true"
          className="kis-ktp-watermark"
        />

        {/* Magnetic-style top header */}
        <header className="kis-ktp-back-header">
          <span>KETENTUAN &amp; VERIFIKASI KARTU IJIN START</span>
          <span>IMI BANTEN</span>
        </header>

        <div className="kis-ktp-back-body">
          <div className="kis-ktp-back-left">
            <ol className="kis-ktp-rules">
              <li>Kartu Ijin Start (KIS) ini merupakan izin resmi mengikuti kejuaraan otomotif di bawah naungan IMI.</li>
              <li>Bersifat pribadi, tidak dapat dipindahtangankan, dan wajib ditunjukkan saat pendaftaran serta scrutineering.</li>
              <li>Pemegang kartu wajib mematuhi peraturan olahraga otomotif &amp; keselamatan lintasan yang berlaku.</li>
              <li>Bila menemukan kartu ini, mohon mengembalikan ke Sekretariat Pengprov IMI Banten.</li>
            </ol>

            <div className="kis-ktp-sign">
              <p className="kis-ktp-sign-date">Serang, {formatDate(issuedAt)}</p>
              <p className="kis-ktp-sign-role">{signerTitle}</p>
              <div className="kis-ktp-sign-mark">
                <svg viewBox="0 0 110 28" className="kis-ktp-sig-svg" aria-hidden="true">
                  <path
                    d="M6 22 C16 6, 26 5, 29 16 C31 23, 39 10, 48 12 C56 14, 52 22, 62 19 C72 16, 80 8, 92 14 C98 17, 102 15, 106 13"
                    fill="none"
                    stroke="#0c1747"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="kis-ktp-stamp">IMI BANTEN · SAH</span>
              </div>
              <p className="kis-ktp-sign-name">{signerName}</p>
            </div>
          </div>

          <div className="kis-ktp-back-right">
            <div className="kis-ktp-qrbox">
              {data.qrSvg ? (
                <div className="kis-ktp-qrsvg" dangerouslySetInnerHTML={{ __html: data.qrSvg }} />
              ) : data.qrDataUrl ? (
                <img src={data.qrDataUrl} alt="QR Verifikasi KIS" />
              ) : (
                <div className="kis-ktp-qr-placeholder">QR VERIFIKASI</div>
              )}
            </div>
            <p className="kis-ktp-qr-label">PINDAI VERIFIKASI</p>
            <p className="kis-ktp-qr-code">{data.code || "KIS-PREVIEW"}</p>
            {data.kisNumber && <p className="kis-ktp-qr-no">{data.kisNumber}</p>}
          </div>
        </div>

        <footer className="kis-ktp-back-footer">
          <span>Verifikasi online: {host}/lacak</span>
          <span>{data.officeContact || "Sekretariat IMI Provinsi Banten"}</span>
        </footer>
      </div>
    </div>
  );
}
