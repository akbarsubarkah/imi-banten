/* eslint-disable @next/next/no-img-element */
export type RecommendationLetterData = {
  letterNumber: string;
  issuedDate: Date;
  issuedPlace: string;
  eventName: string;
  eventDaysDate: string;
  eventTime: string;
  eventLocation: string;
  organizerName: string;
  requestLetterNo: string;
  requestSubject: string;
  clubName: string;
  tktNumber?: string;
  ioLicenseNumber?: string;
  ocName: string;
  ocKta: string;
  ocAddress: string;
  rcName: string;
  rcKta: string;
  rcLicense: string;
  rcAddress: string;
  secName: string;
  secKta: string;
  secLicense: string;
  secAddress: string;
  scrutName: string;
  scrutKta: string;
  scrutLicense: string;
  scrutAddress: string;
  juryName: string;
  juryKta: string;
  juryLicense: string;
  juryProvince: string;
  notes: string;
  ccList: string;
};

function fmtLongDate(d: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export function RecommendationLetterTemplate({
  rec,
  signerName,
  secretariatAddress,
}: {
  rec: RecommendationLetterData;
  signerName: string;
  secretariatAddress: string;
}) {
  const ccLines = rec.ccList
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <>
      <style>{`
        @page {
          size: A4 portrait;
          margin: 0;
        }
        .rek-a4-sheet {
          width: 210mm;
          min-height: 297mm;
          padding: 11mm 17mm 10mm 17mm;
          box-sizing: border-box;
          font-family: Tahoma, Arial, Helvetica, sans-serif;
          font-size: 9.8pt;
          line-height: 1.34;
          color: #111111;
          background: #ffffff;
        }
        @media print {
          html, body {
            width: 210mm;
            background: #ffffff !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .rek-a4-sheet {
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 !important;
            padding: 11mm 17mm 10mm 17mm !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      <div className="mx-auto my-6 overflow-x-auto print:my-0 print:overflow-visible">
        <article className="rek-a4-sheet relative mx-auto flex flex-col justify-between shadow-lg">
          {/* Watermark logo IMI Banten */}
          <img
            src="/brand/imi-banten.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[51%] h-[112mm] w-auto -translate-x-1/2 -translate-y-1/2 opacity-[0.07]"
          />

          <div className="relative z-10">
            {/* Kop Surat Resmi */}
            <header className="flex items-center gap-4">
              <img
                src="/brand/imi-banten.png"
                alt="Logo IMI Banten"
                className="h-[22mm] w-[20mm] shrink-0 object-contain"
              />
              <div className="min-w-0 flex-1 text-center">
                <h1 className="border-b-[2px] border-[#222222] pb-0.5 text-[18.5pt] font-extrabold uppercase tracking-[0.02em] text-[#222222]">
                  IKATAN MOTOR INDONESIA
                </h1>
                <p
                  className="mt-0.5 text-[14.5pt] font-normal tracking-[0.45em] text-[#222222]"
                  style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
                >
                  BANTEN
                </p>
              </div>
            </header>

            {/* Judul & Nomor Surat */}
            <div className="mt-2.5 text-center">
              <h2
                className="inline-block border-b-[1.5px] border-black px-1 text-[12pt] font-bold uppercase tracking-[0.26em]"
                style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
              >
                REKOMENDASI
              </h2>
              <p className="mt-0.5 break-words text-[9.8pt]">No. : {rec.letterNumber}</p>
            </div>

            {/* Paragraf Pembuka */}
            <p className="mt-2.5 break-words text-justify text-[9.8pt]">
              Sehubungan dengan surat permohonan dari <strong>{rec.organizerName}</strong> selaku Penyelenggara
              kegiatan <strong>{rec.eventName}</strong>, No. {rec.requestLetterNo}, perihal {rec.requestSubject}. Maka
              Pengprov IMI Banten dengan ini memberikan Rekomendasi kepada Panitia Penyelenggara untuk mendapatkan ijin
              dalam rangka menyelenggarakan :
            </p>

            {/* Detail Kegiatan */}
            <table className="mt-2 w-full table-fixed border-collapse text-[9.8pt]">
              <tbody>
                <tr>
                  <td className="w-[33mm] py-[1px] align-top">Nama Kegiatan</td>
                  <td className="w-[4mm] py-[1px] align-top">:</td>
                  <td className="break-words py-[1px] align-top font-bold uppercase">{rec.eventName}</td>
                </tr>
                <tr>
                  <td className="py-[1px] align-top">Hari/Tanggal</td>
                  <td className="py-[1px] align-top">:</td>
                  <td className="break-words py-[1px] align-top">{rec.eventDaysDate}</td>
                </tr>
                <tr>
                  <td className="py-[1px] align-top">Waktu</td>
                  <td className="py-[1px] align-top">:</td>
                  <td className="break-words py-[1px] align-top">{rec.eventTime}</td>
                </tr>
                <tr>
                  <td className="py-[1px] align-top">Tempat</td>
                  <td className="py-[1px] align-top">:</td>
                  <td className="break-words py-[1px] align-top">{rec.eventLocation}</td>
                </tr>
              </tbody>
            </table>

            {/* Penanggung Jawab Kegiatan */}
            <p className="mt-2 text-[9.8pt]">Dengan Penanggung Jawab Kegiatan :</p>

            <div className="mt-1 text-[9.5pt] leading-[1.32]">
              <div className="flex">
                <span className="w-[6mm] shrink-0 font-bold">1.</span>
                <div className="min-w-0 flex-1">
                  <table className="w-full table-fixed border-collapse">
                    <tbody>
                      <tr>
                        <td className="w-[54mm] py-[0.5px] align-top font-bold">Klub</td>
                        <td className="w-[4mm] py-[0.5px] align-top">:</td>
                        <td className="break-words py-[0.5px] align-top font-bold">{rec.clubName}</td>
                      </tr>
                      {rec.tktNumber ? (
                        <tr>
                          <td className="py-[0.5px] align-top">No. TKT (Tanda Klub Terdaftar)</td>
                          <td className="py-[0.5px] align-top">:</td>
                          <td className="break-words py-[0.5px] align-top">{rec.tktNumber}</td>
                        </tr>
                      ) : null}
                      {rec.ioLicenseNumber ? (
                        <tr>
                          <td className="py-[0.5px] align-top">No. Lisensi EO / Penyelenggara</td>
                          <td className="py-[0.5px] align-top">:</td>
                          <td className="break-words py-[0.5px] align-top">{rec.ioLicenseNumber}</td>
                        </tr>
                      ) : null}
                      <tr>
                        <td colSpan={3} className="pt-0.5 font-normal">
                          Ketua Panitia Penyelenggara (OC)
                        </td>
                      </tr>
                      <tr>
                        <td className="py-[0.5px] align-top">Nama</td>
                        <td className="py-[0.5px] align-top">:</td>
                        <td className="break-words py-[0.5px] align-top font-bold uppercase">{rec.ocName}</td>
                      </tr>
                      <tr>
                        <td className="py-[0.5px] align-top">KTA IMI No.</td>
                        <td className="py-[0.5px] align-top">:</td>
                        <td className="break-words py-[0.5px] align-top">{rec.ocKta}</td>
                      </tr>
                      <tr>
                        <td className="py-[0.5px] align-top">Alamat</td>
                        <td className="py-[0.5px] align-top">:</td>
                        <td className="break-words py-[0.5px] align-top">{rec.ocAddress}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-1.5 flex">
                <span className="w-[6mm] shrink-0 font-bold">2.</span>
                <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-5 gap-y-1.5">
                  {/* A. RC */}
                  <div className="min-w-0">
                    <p className="font-bold">A. Ketua Panitia Pelaksana (RC) :</p>
                    <table className="mt-0.5 w-full table-fixed border-collapse">
                      <tbody>
                        <tr>
                          <td className="w-[22mm] align-top">Nama</td>
                          <td className="w-[3mm] align-top">:</td>
                          <td className="break-words align-top font-bold uppercase">{rec.rcName}</td>
                        </tr>
                        <tr>
                          <td className="align-top">KTA IMI No.</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.rcKta}</td>
                        </tr>
                        <tr>
                          <td className="align-top">No. Lisensi</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.rcLicense}</td>
                        </tr>
                        <tr>
                          <td className="align-top">Alamat</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.rcAddress}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* B. Sekretaris Lomba */}
                  <div className="min-w-0">
                    <p className="font-bold">B. Sekretaris Lomba :</p>
                    <table className="mt-0.5 w-full table-fixed border-collapse">
                      <tbody>
                        <tr>
                          <td className="w-[22mm] align-top">Nama</td>
                          <td className="w-[3mm] align-top">:</td>
                          <td className="break-words align-top font-bold uppercase">{rec.secName}</td>
                        </tr>
                        <tr>
                          <td className="align-top">KTA IMI No.</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.secKta}</td>
                        </tr>
                        <tr>
                          <td className="align-top">No. Lisensi</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.secLicense}</td>
                        </tr>
                        <tr>
                          <td className="align-top">Alamat</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.secAddress}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* C. Chief of Scrutineering */}
                  <div className="min-w-0">
                    <p className="font-bold">C. Chief of Scrutineering :</p>
                    <table className="mt-0.5 w-full table-fixed border-collapse">
                      <tbody>
                        <tr>
                          <td className="w-[22mm] align-top">Nama</td>
                          <td className="w-[3mm] align-top">:</td>
                          <td className="break-words align-top font-bold uppercase">{rec.scrutName}</td>
                        </tr>
                        <tr>
                          <td className="align-top">KTA IMI No.</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.scrutKta}</td>
                        </tr>
                        <tr>
                          <td className="align-top">No. Lisensi</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.scrutLicense}</td>
                        </tr>
                        <tr>
                          <td className="align-top">Alamat</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.scrutAddress}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* D. Juri Pengprov */}
                  <div className="min-w-0">
                    <p className="font-bold">D. Juri Pengprov IMI Banten :</p>
                    <table className="mt-0.5 w-full table-fixed border-collapse">
                      <tbody>
                        <tr>
                          <td className="w-[22mm] align-top">Nama</td>
                          <td className="w-[3mm] align-top">:</td>
                          <td className="break-words align-top font-bold uppercase">{rec.juryName}</td>
                        </tr>
                        <tr>
                          <td className="align-top">KTA IMI No.</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.juryKta}</td>
                        </tr>
                        <tr>
                          <td className="align-top">No. Lisensi</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.juryLicense}</td>
                        </tr>
                        <tr>
                          <td className="align-top">Pengprov</td>
                          <td className="align-top">:</td>
                          <td className="break-words align-top">{rec.juryProvince}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Paragraf Penutup & Catatan */}
            <p className="mt-2.5 break-words text-justify text-[9.8pt]">
              Demikian Rekomendasi ini dibuat untuk dipergunakan dalam hal mendapatkan perijinan dari instansi terkait,
              dengan catatan : {rec.notes}
            </p>

            {/* Blok Penetapan & Tanda Tangan Tengah Bawah */}
            <div className="mt-3 flex break-inside-avoid flex-col items-center text-[9.8pt]">
              <table className="border-collapse">
                <tbody>
                  <tr>
                    <td className="w-[26mm]">Ditetapkan di</td>
                    <td className="w-[3mm]">:</td>
                    <td>{rec.issuedPlace}</td>
                  </tr>
                  <tr>
                    <td className="border-b border-black pb-0.5">Pada Tanggal</td>
                    <td className="border-b border-black pb-0.5">:</td>
                    <td className="border-b border-black pb-0.5">{fmtLongDate(rec.issuedDate)}</td>
                  </tr>
                </tbody>
              </table>
              <p className="mt-1 font-bold">Ikatan Motor Indonesia</p>
              <p className="font-bold">Pengurus Provinsi Banten</p>
              <div className="h-[17mm]" />
              <p className="border-b border-black px-2 font-bold">{signerName}</p>
              <p className="font-bold">Ketua</p>
            </div>

            {/* Tembusan Kiri Bawah */}
            {ccLines.length > 0 && (
              <div className="mt-2.5 break-inside-avoid text-[8.8pt] leading-[1.32]">
                <p className="font-semibold">Tembusan Yth;</p>
                <ol className="mt-0.5 list-decimal pl-5">
                  {ccLines.map((line, i) => (
                    <li key={i} className="break-words">
                      {line}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          {/* Footer Sekretariat & Afiliasi */}
          <footer
            className="relative z-10 mt-3 flex break-inside-avoid items-end justify-between border-t border-slate-300 pt-2 text-[8.5pt] text-[#333333]"
            style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
          >
            <p className="max-w-[115mm] whitespace-pre-line leading-snug">
              {secretariatAddress || "Sekretariat IMI Provinsi Banten"}
            </p>
            <div className="flex items-center gap-3 font-sans text-[11pt] font-black tracking-wider text-[#1e3a8a]">
              <span>UIM</span>
              <span className="italic">FIM</span>
              <span className="rounded-full border border-[#1e3a8a] px-2 py-0.5 text-[9.5pt]">FIA</span>
            </div>
          </footer>
        </article>
      </div>
    </>
  );
}
