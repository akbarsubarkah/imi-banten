import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { KIS_SIGNER_DEFAULTS } from "@/lib/kis";
import { PrintToolbar } from "@/components/admin/print-toolbar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cetak Surat Rekomendasi — IMI Banten",
  robots: { index: false, follow: false },
};

function fmtLongDate(d: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

export default async function PrintRecommendationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  if (!can(user.role, "recommendations.write")) redirect("/admin?denied=1");

  const { id } = await params;
  const [rec, settings] = await Promise.all([
    prisma.recommendation.findUnique({ where: { id } }),
    getSettings(),
  ]);
  if (!rec) notFound();

  const signerName = settings.kis_signer_name || KIS_SIGNER_DEFAULTS.kis_signer_name;
  const ccLines = rec.ccList
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-200 text-black print:bg-white">
      <style>{`@media print { @page { size: A4 portrait; margin: 12mm 14mm; } }`}</style>

      <PrintToolbar backHref="/admin/rekomendasi" title={`Rekomendasi ${rec.letterNumber}`} />

      <div className="relative mx-auto my-6 flex min-h-[272mm] w-[210mm] flex-col justify-between bg-white px-[14mm] py-[10mm] text-[10.5pt] leading-[1.38] text-black shadow-md print:my-0 print:min-h-[270mm] print:w-full print:p-0 print:shadow-none">
        {/* Watermark logo IMI Banten */}
        <img
          src="/brand/imi-banten.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[52%] h-[115mm] w-auto -translate-x-1/2 -translate-y-1/2 opacity-[0.07]"
        />

        <div className="relative z-10">
          {/* Kop Surat Resmi */}
          <header className="flex items-center gap-4">
            <img src="/brand/imi-banten.png" alt="Logo IMI Banten" className="h-[20mm] w-[20mm] shrink-0 object-contain" />
            <div className="flex-1 text-center">
              <h1 className="border-b-[2px] border-black pb-1 font-sans text-[17pt] font-extrabold uppercase tracking-[0.03em] text-[#222]">
                IKATAN MOTOR INDONESIA
              </h1>
              <p className="mt-0.5 font-serif text-[14pt] font-semibold tracking-[0.45em] text-[#222]">
                BANTEN
              </p>
            </div>
          </header>

          {/* Judul & Nomor Surat */}
          <div className="mt-3 text-center">
            <h2 className="inline-block border-b-[1.5px] border-black px-1 text-[12pt] font-extrabold uppercase tracking-[0.22em]">
              REKOMENDASI
            </h2>
            <p className="mt-0.5 text-[10pt]">No. : {rec.letterNumber}</p>
          </div>

          {/* Paragraf Pembuka */}
          <p className="mt-3 text-justify text-[10pt]">
            Sehubungan dengan surat permohonan dari <strong>{rec.organizerName}</strong> selaku Penyelenggara kegiatan{" "}
            <strong>{rec.eventName}</strong>, No. {rec.requestLetterNo}, perihal {rec.requestSubject}. Maka Pengprov
            IMI Banten dengan ini memberikan Rekomendasi kepada Panitia Penyelenggara untuk mendapatkan ijin dalam
            rangka menyelenggarakan :
          </p>

          {/* Detail Kegiatan */}
          <table className="mt-2.5 w-full border-collapse text-[10pt]">
            <tbody>
              <tr>
                <td className="w-[34mm] align-top py-[1px]">Nama Kegiatan</td>
                <td className="w-[4mm] align-top py-[1px]">:</td>
                <td className="align-top py-[1px] font-bold uppercase">{rec.eventName}</td>
              </tr>
              <tr>
                <td className="align-top py-[1px]">Hari/Tanggal</td>
                <td className="align-top py-[1px]">:</td>
                <td className="align-top py-[1px]">{rec.eventDaysDate}</td>
              </tr>
              <tr>
                <td className="align-top py-[1px]">Waktu</td>
                <td className="align-top py-[1px]">:</td>
                <td className="align-top py-[1px]">{rec.eventTime}</td>
              </tr>
              <tr>
                <td className="align-top py-[1px]">Tempat</td>
                <td className="align-top py-[1px]">:</td>
                <td className="align-top py-[1px]">{rec.eventLocation}</td>
              </tr>
            </tbody>
          </table>

          {/* Penanggung Jawab Kegiatan */}
          <p className="mt-2.5 text-[10pt]">Dengan Penanggung Jawab Kegiatan :</p>

          <div className="mt-1 text-[9.8pt]">
            <div className="flex">
              <span className="w-[6mm] shrink-0 font-bold">1.</span>
              <div className="flex-1">
                <table className="w-full border-collapse">
                  <tbody>
                    <tr>
                      <td className="w-[48mm] py-[0.5px]">Klub</td>
                      <td className="w-[4mm] py-[0.5px]">:</td>
                      <td className="py-[0.5px] font-bold">{rec.clubName}</td>
                    </tr>
                    <tr>
                      <td colSpan={3} className="pt-0.5 font-normal">
                        Ketua Panitia Penyelenggara (OC)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-[0.5px]">Nama</td>
                      <td className="py-[0.5px]">:</td>
                      <td className="py-[0.5px] font-bold uppercase">{rec.ocName}</td>
                    </tr>
                    <tr>
                      <td className="py-[0.5px]">KTA IMI No.</td>
                      <td className="py-[0.5px]">:</td>
                      <td className="py-[0.5px]">{rec.ocKta}</td>
                    </tr>
                    <tr>
                      <td className="py-[0.5px]">Alamat</td>
                      <td className="py-[0.5px]">:</td>
                      <td className="py-[0.5px]">{rec.ocAddress}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-1.5 flex">
              <span className="w-[6mm] shrink-0 font-bold">2.</span>
              <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-2">
                {/* A. RC */}
                <div>
                  <p className="font-bold">A. Ketua Panitia Pelaksana (RC) :</p>
                  <table className="mt-0.5 w-full border-collapse">
                    <tbody>
                      <tr>
                        <td className="w-[24mm]">Nama</td>
                        <td className="w-[3mm]">:</td>
                        <td className="font-bold uppercase">{rec.rcName}</td>
                      </tr>
                      <tr>
                        <td>KTA IMI No.</td>
                        <td>:</td>
                        <td>{rec.rcKta}</td>
                      </tr>
                      <tr>
                        <td>No. Lisensi</td>
                        <td>:</td>
                        <td>{rec.rcLicense}</td>
                      </tr>
                      <tr>
                        <td>Alamat</td>
                        <td>:</td>
                        <td>{rec.rcAddress}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* B. Sekretaris Lomba */}
                <div>
                  <p className="font-bold">B. Sekretaris Lomba :</p>
                  <table className="mt-0.5 w-full border-collapse">
                    <tbody>
                      <tr>
                        <td className="w-[24mm]">Nama</td>
                        <td className="w-[3mm]">:</td>
                        <td className="font-bold uppercase">{rec.secName}</td>
                      </tr>
                      <tr>
                        <td>KTA IMI No.</td>
                        <td>:</td>
                        <td>{rec.secKta}</td>
                      </tr>
                      <tr>
                        <td>No. Lisensi</td>
                        <td>:</td>
                        <td>{rec.secLicense}</td>
                      </tr>
                      <tr>
                        <td>Alamat</td>
                        <td>:</td>
                        <td>{rec.secAddress}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* C. Chief of Scrutineering */}
                <div>
                  <p className="font-bold">C. Chief of Scrutineering :</p>
                  <table className="mt-0.5 w-full border-collapse">
                    <tbody>
                      <tr>
                        <td className="w-[24mm]">Nama</td>
                        <td className="w-[3mm]">:</td>
                        <td className="font-bold uppercase">{rec.scrutName}</td>
                      </tr>
                      <tr>
                        <td>KTA IMI No.</td>
                        <td>:</td>
                        <td>{rec.scrutKta}</td>
                      </tr>
                      <tr>
                        <td>No. Lisensi</td>
                        <td>:</td>
                        <td>{rec.scrutLicense}</td>
                      </tr>
                      <tr>
                        <td>Alamat</td>
                        <td>:</td>
                        <td>{rec.scrutAddress}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* D. Juri Pengprov */}
                <div>
                  <p className="font-bold">D. Juri Pengprov IMI Banten :</p>
                  <table className="mt-0.5 w-full border-collapse">
                    <tbody>
                      <tr>
                        <td className="w-[24mm]">Nama</td>
                        <td className="w-[3mm]">:</td>
                        <td className="font-bold uppercase">{rec.juryName}</td>
                      </tr>
                      <tr>
                        <td>KTA IMI No.</td>
                        <td>:</td>
                        <td>{rec.juryKta}</td>
                      </tr>
                      <tr>
                        <td>No. Lisensi</td>
                        <td>:</td>
                        <td>{rec.juryLicense}</td>
                      </tr>
                      <tr>
                        <td>Pengprov</td>
                        <td>:</td>
                        <td>{rec.juryProvince}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Paragraf Penutup & Catatan */}
          <p className="mt-3 text-justify text-[10pt]">
            Demikian Rekomendasi ini dibuat untuk dipergunakan dalam hal mendapatkan perijinan dari instansi terkait,
            dengan catatan : {rec.notes}
          </p>

          {/* Blok Penetapan & Tanda Tangan Tengah Bawah */}
          <div className="mt-4 flex flex-col items-center text-[10pt]">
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
            <div className="h-[18mm]" />
            <p className="border-b border-black px-2 font-bold">{signerName}</p>
            <p className="font-bold">Ketua</p>
          </div>

          {/* Tembusan Kiri Bawah */}
          {ccLines.length > 0 && (
            <div className="mt-3 text-[9pt] leading-[1.35]">
              <p className="font-semibold">Tembusan Yth;</p>
              <ol className="mt-0.5 list-decimal pl-5">
                {ccLines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Footer Sekretariat & Afiliasi */}
        <footer className="relative z-10 mt-4 flex items-end justify-between border-t border-slate-300 pt-2 text-[8.5pt] text-slate-600">
          <p className="max-w-[115mm] leading-snug">
            {settings.address || "Sekretariat IMI Provinsi Banten"}
          </p>
          <div className="flex items-center gap-3 font-sans text-[11pt] font-black tracking-wider text-[#1e3a8a]">
            <span>UIM</span>
            <span>FIM</span>
            <span className="border border-[#1e3a8a] px-1.5 py-0.5 text-[10pt]">FIA</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
