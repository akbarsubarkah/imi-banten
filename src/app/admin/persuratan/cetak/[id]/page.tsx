import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getSettings } from "@/lib/site";
import { formatDate, statusLabel } from "@/lib/utils";
import { PrintToolbar } from "@/components/admin/print-toolbar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cetak Surat — Persuratan IMI Banten",
  robots: { index: false, follow: false },
};

export default async function PrintLetterPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!can(user.role, "letters.write")) redirect("/admin?denied=1");

  const { id } = await params;
  const [letter, settings] = await Promise.all([
    prisma.letter.findUnique({ where: { id } }),
    getSettings(),
  ]);
  if (!letter) notFound();

  const isMasuk = letter.type === "masuk";

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 print:bg-white">
      <PrintToolbar backHref="/admin/persuratan" title={`Cetak ${letter.letterNumber}`} />

      <div className="mx-auto my-8 max-w-[210mm] bg-white p-10 shadow-sm print:my-0 print:max-w-none print:p-8 print:shadow-none">
        {/* Kop Surat */}
        <header className="flex items-center gap-4 border-b-[3px] border-[#0c1747] pb-4">
          <img src="/brand/imi-banten.png" alt="Logo IMI Banten" className="h-16 w-16 shrink-0 object-contain" />
          <div className="flex-1 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b91c1c]">
              Ikatan Motor Indonesia
            </p>
            <h1 className="mt-0.5 text-xl font-extrabold uppercase tracking-wide text-[#0c1747]">
              {settings.site_name || "Pengurus Provinsi IMI Banten"}
            </h1>
            <p className="mt-1 text-[11px] text-slate-600">
              {settings.address} · {settings.city}
            </p>
            <p className="text-[11px] text-slate-600">
              Telp: {settings.phone} · Email: {settings.email}
            </p>
          </div>
          <div className="w-16 shrink-0" />
        </header>

        {/* Judul Lembar */}
        <div className="mt-6 text-center">
          <span className="inline-block border border-[#0c1747] px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#0c1747]">
            {isMasuk ? "Surat Masuk" : "Surat Keluar"} · {letter.category}
          </span>
          <h2 className="mt-2 text-lg font-bold uppercase tracking-wide text-slate-900">
            Lembar Agenda &amp; Disposisi Persuratan
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">Nomor Surat: {letter.letterNumber}</p>
        </div>

        {/* Metadata */}
        <table className="mt-6 w-full border-collapse text-sm">
          <tbody>
            {[
              ["Nomor Surat", letter.letterNumber],
              ["Jenis Surat", isMasuk ? "Surat Masuk" : "Surat Keluar"],
              ["Kategori", letter.category],
              ["Perihal", letter.subject],
              ["Pengirim", letter.sender],
              ["Penerima / Tujuan", letter.recipient],
              ["Tanggal Surat", formatDate(letter.letterDate, { withDay: true })],
              [
                isMasuk ? "Tanggal Diterima" : "Tanggal Dikirim",
                letter.receivedAt ? formatDate(letter.receivedAt, { withDay: true }) : "—",
              ],
              ["Status", statusLabel(letter.status).toUpperCase()],
            ].map(([label, value]) => (
              <tr key={label} className="border border-slate-300">
                <th className="w-48 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                  {label}
                </th>
                <td className="px-3.5 py-2.5 text-sm text-slate-900">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Ringkasan / Disposisi */}
        <section className="mt-6">
          <h3 className="border-b border-slate-300 pb-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
            Ringkasan / Catatan Disposisi
          </h3>
          <div className="mt-2 min-h-[120px] whitespace-pre-wrap border border-slate-300 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-800">
            {letter.summary?.trim() ? letter.summary : "Tidak ada catatan tambahan."}
          </div>
        </section>

        {letter.fileUrl && (
          <p className="mt-4 text-xs text-slate-500 print:hidden">
            Lampiran berkas:{" "}
            <a href={letter.fileUrl} target="_blank" rel="noreferrer" className="text-[#0c1747] underline">
              Buka lampiran surat
            </a>
          </p>
        )}

        {/* Tanda Tangan */}
        <footer className="mt-12 grid grid-cols-2 gap-8 text-center text-xs text-slate-700">
          <div>
            <p>Mengetahui,</p>
            <p className="font-semibold">Sekretariat {settings.site_short || "IMI Banten"}</p>
            <div className="h-20" />
            <p className="border-t border-slate-400 pt-1 inline-block min-w-[180px]">( ______________________ )</p>
          </div>
          <div>
            <p>{settings.city?.split(",")[0] || "Serang"}, {formatDate(new Date())}</p>
            <p className="font-semibold">Petugas Persuratan</p>
            <div className="h-20" />
            <p className="border-t border-slate-400 pt-1 inline-block min-w-[180px]">{user.name}</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
