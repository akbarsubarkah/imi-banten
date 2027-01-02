import { formatDate } from "@/lib/utils";
import { findKisCategory, formatNik, formatTtl, getKisActiveYear, getKisValidUntilYear, kisTypeCode } from "@/lib/kis";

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
  const cat = data.category ? findKisCategory(data.category) : undefined;
  const issuedAt = toDate(data.issuedAt);
  const activeYear = data.issuedAt ? getKisActiveYear(issuedAt) : getKisActiveYear();
  const validUntil = data.validUntil ? toDate(data.validUntil) : new Date(getKisValidUntilYear(issuedAt), 11, 31);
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

        {/* Header */}
        <header className="kis-ktp-header">
          <img src="/brand/imi-banten.png" alt="Logo IMI Banten" decoding="sync" className="kis-ktp-logo" />
          <div className="kis-ktp-header-text">
            <p className="kis-ktp-org">IKATAN MOTOR INDONESIA · PROVINSI BANTEN</p>
            <p className="kis-ktp-doc">KARTU IZIN START (KIS)</p>
          </div>
          <div className="kis-ktp-badge-wrap">
            <span className={`kis-ktp-group ${group === "Motor" ? "is-motor" : "is-mobil"}`}>
              {group.toUpperCase()}
            </span>
            <span className="kis-ktp-year">{activeYear}</span>
          </div>
        </header>

        {/* Bar Nomor KIS */}
        <div className="kis-ktp-nobar">
          <span className="kis-ktp-nolabel">NO. KIS</span>
          <span className="kis-ktp-noval">
            {data.kisNumber || (data.preview ? `KIS-BTN-${activeYear}-${kisTypeCode(data.category)}-XXXX` : "BELUM TERBIT")}
          </span>
          <span className="kis-ktp-catpill">{cat?.label ?? data.category ?? "KATEGORI KIS"}</span>
        </div>

        {/* Isi utama gaya KTP: QR kiri + data tengah + pas foto kanan */}
        <div className="kis-ktp-body">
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
            <p className="kis-ktp-name">{data.name?.trim() || "NAMA PEMEGANG KIS"}</p>
            <dl className="kis-ktp-dl">
              <div>
                <dt>NIK</dt>
                <dd className="kis-ktp-mono">{formatNik(data.nik)}</dd>
              </div>
              <div>
                <dt>No. KTA IMI</dt>
                <dd className="kis-ktp-mono">{data.ktaNumber?.trim() || "—"}</dd>
              </div>
              <div>
                <dt>Tempat/Tgl Lahir</dt>
                <dd>{formatTtl(data.birthPlace, data.birthDate)}</dd>
              </div>
              <div>
                <dt>Jenis Kelamin</dt>
                <dd>{data.gender || "—"}</dd>
              </div>
              <div>
                <dt>Alamat</dt>
                <dd className="kis-ktp-addr">{fullAddress}</dd>
              </div>
              <div>
                <dt>Klub</dt>
                <dd>{data.club?.trim() || "Independen / Umum"}</dd>
              </div>
              <div>
                <dt>Golongan Darah</dt>
                <dd>{data.bloodType || "—"}</dd>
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

        {/* Footer bar */}
        <footer className="kis-ktp-footer">
          <span>{data.officeContact || "imibanten.com"}</span>
        </footer>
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
          <div className="kis-ktp-back-left">
            <ol className="kis-ktp-rules">
              <li>Kartu Izin Start ini merupakan izin resmi dari Ikatan Motor Indonesia Banten (IMI Banten) untuk mengikuti Kejuaraan Olahraga Bermotor.</li>
              <li>Pemegang Kartu Izin Start wajib mengikuti Peraturan Nasional Olahraga Kendaraan Bermotor (PNOKB) dan Peraturan Pelengkap Perlombaan.</li>
              <li>Bersifat pribadi, tidak dapat dipindahtangankan, dan wajib ditunjukkan saat pendaftaran serta scrutineering.</li>
              <li>Bila menemukan kartu ini, mohon mengembalikan ke Sekretariat Pengprov IMI Banten yang beralamat di {data.officeAddress || "Jl. Saribanon Cluster De'Casa Blok A, Kota Serang, Banten"}.</li>
            </ol>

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
          </div>

          <div className="kis-ktp-back-right">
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
