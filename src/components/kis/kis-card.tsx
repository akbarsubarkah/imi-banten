import { formatDate } from "@/lib/utils";
import { findKisCategory, formatNik, formatTtl, getKisActiveYear, getKisValidUntilYear, kisTypeCode, splitKisCategory } from "@/lib/kis";

export type KisCardData = {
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
  photo?: string | null;
  issuedAt?: Date | string | null;
  validUntil?: Date | string | null;
  signerName?: string;
  signerTitle?: string;
  siteHost?: string;
  officeAddress?: string;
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
  const { code: catCode, name: catName } = splitKisCategory(data.category);
  const issuedAt = toDate(data.issuedAt);
  const activeYear = data.issuedAt ? getKisActiveYear(issuedAt) : getKisActiveYear();
  const validUntil = data.validUntil ? toDate(data.validUntil) : new Date(getKisValidUntilYear(issuedAt), 11, 31);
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

        {/* Header */}
        <header className="kis-ktp-header">
          <img src="/brand/imi-banten.png" alt="Logo IMI Banten" decoding="sync" className="kis-ktp-logo" />
          <div className="kis-ktp-header-text">
            <p className="kis-ktp-org">IKATAN MOTOR INDONESIA · PROVINSI BANTEN</p>
            <p className="kis-ktp-doc">KARTU IZIN START (KIS)</p>
          </div>
          <div className="kis-ktp-catstack">
            <span className="kis-ktp-catcode">{catCode}</span>
            <span className="kis-ktp-catname">{catName}</span>
          </div>
        </header>

        {/* Bar Nomor KIS */}
        <div className="kis-ktp-nobar">
          <span className="kis-ktp-nolabel">NO. KIS</span>
          <span className="kis-ktp-noval">
            {data.kisNumber || (data.preview ? `KIS-BTN-${activeYear}-${kisTypeCode(data.category)}-XXXX` : "BELUM TERBIT")}
          </span>
        </div>

        {/* Isi utama gaya KTP: Nama + NIK + KTA di kiri atas QR, QR + detail tengah, pas foto kanan */}
        <div className="kis-ktp-body">
          <div className="kis-ktp-main">
            <div className="kis-ktp-topinfo">
              <p className="kis-ktp-name">{data.name?.trim().replace(/\s+/g, " ") || "NAMA PEMEGANG KIS"}</p>
              <div className="kis-ktp-idnums">
                <p className="kis-ktp-mono">{formatNik(data.nik)}</p>
                <p className="kis-ktp-mono">{data.ktaNumber?.trim() || "—"}</p>
              </div>
            </div>

            <div className="kis-ktp-lower">
              <div className="kis-ktp-qrside">
                <div className="kis-ktp-qrbox">
                  {data.qrSvg ? (
                    <div className="kis-ktp-qrsvg" dangerouslySetInnerHTML={{ __html: data.qrSvg }} />
                  ) : data.qrDataUrl ? (
                    <img src={data.qrDataUrl} alt="QR Verifikasi KIS" />
                  ) : (
                    <div className="kis-ktp-qr-placeholder">QR</div>
                  )}
                </div>
              </div>

              <div className="kis-ktp-data">
                <div className="kis-ktp-values">
                  <p>{formatTtl(data.birthPlace, data.birthDate)}</p>
                  <p>{data.gender || "—"}</p>
                  <p className="kis-ktp-addr">{fullAddress}</p>
                  <p>{data.club?.trim() || "Independen / Umum"}</p>
                  <p>{data.bloodType || "—"}</p>
                </div>
              </div>
            </div>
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
      </div>
    </div>
  );
}

export function KisCardBack({ data, cropMarks = false }: { data: KisCardData; cropMarks?: boolean }) {
  const issuedAt = toDate(data.issuedAt);
  const signerName = data.signerName || "TB. Roy Fachroji Basuni";
  const signerTitle = data.signerTitle || "Ketua IMI Banten";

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
          <span>KETENTUAN &amp; VERIFIKASI KARTU IZIN START</span>
          <span>IMI BANTEN</span>
        </header>

        <div className="kis-ktp-back-body">
          <ol className="kis-ktp-rules">
            <li>
              <span className="kis-ktp-rule-no">1.</span>
              <span className="kis-ktp-rule-text">
                Kartu Izin Start ini merupakan izin resmi dari Ikatan Motor Indonesia Banten (IMI Banten) untuk mengikuti Kejuaraan Olahraga Bermotor.
              </span>
            </li>
            <li>
              <span className="kis-ktp-rule-no">2.</span>
              <span className="kis-ktp-rule-text">
                Pemegang Kartu Izin Start wajib mengikuti Peraturan Nasional Olahraga Kendaraan Bermotor (PNOKB) dan Peraturan Pelengkap Perlombaan.
              </span>
            </li>
            <li>
              <span className="kis-ktp-rule-no">3.</span>
              <span className="kis-ktp-rule-text">
                Bersifat pribadi, tidak dapat dipindahtangankan, dan wajib ditunjukkan saat pendaftaran serta scrutineering.
              </span>
            </li>
            <li>
              <span className="kis-ktp-rule-no">4.</span>
              <span className="kis-ktp-rule-text">
                Bila menemukan kartu ini, mohon mengembalikan ke Sekretariat Pengprov IMI Banten yang beralamat di {data.officeAddress || "Jl. Saribanon Cluster De'Casa Blok A, Kota Serang, Banten"}.
              </span>
            </li>
          </ol>

          <div className="kis-ktp-back-bottom">
            <div className="kis-ktp-sign">
              <p className="kis-ktp-sign-date">Serang, {formatDate(issuedAt)}</p>
              <p className="kis-ktp-sign-role">{signerTitle}</p>
              <div className="kis-ktp-sign-mark">
                <img
                  src="/brand/kis-signature.png?v=2"
                  alt="Tanda tangan pengesahan"
                  decoding="sync"
                  className="kis-ktp-sig-img"
                />
              </div>
              <p className="kis-ktp-sign-name">{signerName}</p>
            </div>

            <div className="kis-ktp-back-logos">
              <img src="/brand/uim.png" alt="UIM" decoding="sync" className="kis-ktp-back-uim" />
              <img src="/brand/fim.png" alt="FIM" decoding="sync" className="kis-ktp-back-fim" />
              <img src="/brand/fia.png" alt="FIA" decoding="sync" className="kis-ktp-back-fia" />
            </div>
          </div>
        </div>

        <footer className="kis-ktp-back-footer">
          <span>{data.officeContact || "imibanten.com"}</span>
        </footer>
      </div>
    </div>
  );
}
