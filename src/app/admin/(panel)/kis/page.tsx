import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, Ban, Ticket, ExternalLink, Pencil, Search, Plus, Printer, Download } from "lucide-react";
import { ciContains, prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { getKisActiveYear, kisGroupWhere, kisTotal, PAYMENT_STATUS_LABEL, rupiah } from "@/lib/kis";
import { issueKisNumber, rejectKisPayment, verifyKisPayment } from "@/app/admin/actions";
import { DeleteKisButton } from "@/components/admin/delete-kis-button";
import { DirectPrintButton } from "@/components/admin/direct-print-button";
import { SmartAutocomplete } from "@/components/ui/smart-autocomplete";

export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "", label: "Semua" },
  { key: "menunggu-verifikasi", label: "Menunggu verifikasi" },
  { key: "belum-bayar", label: "Belum bayar" },
  { key: "terverifikasi", label: "Terverifikasi" },
  { key: "ditolak", label: "Ditolak" },
];

const GROUP_FILTERS = [
  { key: "", label: "Semua Jenis" },
  { key: "Motor", label: "Motor" },
  { key: "Mobil", label: "Mobil" },
];

const pill: Record<string, string> = {
  "belum-bayar": "border-white/20 bg-white/5 text-white/55",
  "menunggu-verifikasi": "border-amber-400/40 bg-amber-400/10 text-amber-300",
  terverifikasi: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  ditolak: "border-red/40 bg-red/10 text-red-2",
};

export default async function AdminKisPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; group?: string; q?: string; verified?: string; rejected?: string; issued?: string; needpay?: string; created?: string; saved?: string; deleted?: string }>;
}) {
  const user = await requireUser();
  if (!can(user.role, "registrations.write")) redirect("/admin?denied=1");

  const sp = await searchParams;
  const status = sp.status ?? "";
  const group = sp.group === "Motor" || sp.group === "Mobil" ? sp.group : "";
  const q = sp.q?.trim() ?? "";

  const isKis = { OR: [{ type: "kis" }, { code: { startsWith: "KIS-" } }] };
  const groupFilter = kisGroupWhere(group);
  const where = {
    AND: [
      isKis,
      ...(status ? [{ paymentStatus: status }] : []),
      ...(groupFilter ? [groupFilter] : []),
      ...(q ? [{ OR: [{ code: ciContains(q) }, { name: ciContains(q) }, { email: ciContains(q) }, { nik: ciContains(q) }, { kisNumber: ciContains(q) }] }] : []),
    ],
  };

  const [rows, total, waiting, verified, issued] = await Promise.all([
    prisma.registration.findMany({ where, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.registration.count({ where: isKis }),
    prisma.registration.count({ where: { AND: [isKis, { paymentStatus: "menunggu-verifikasi" }] } }),
    prisma.registration.count({ where: { AND: [isKis, { paymentStatus: "terverifikasi" }] } }),
    prisma.registration.count({ where: { AND: [isKis, { NOT: { kisNumber: null } }] } }),
  ]);

  const notice = sp.created
    ? "Pengajuan KIS baru berhasil disimpan."
    : sp.saved
    ? "Data kartu KIS berhasil diperbarui."
    : sp.deleted
    ? "Pengajuan KIS berhasil dihapus."
    : sp.verified
    ? "Pembayaran ditandai terverifikasi. Nomor KIS dapat diterbitkan."
    : sp.rejected
    ? "Bukti pembayaran ditolak."
    : sp.issued
    ? "Nomor KIS berhasil diterbitkan. Kartu kini dapat dicetak seperti KTP."
    : sp.needpay
    ? "Verifikasi pembayaran terlebih dahulu sebelum menerbitkan KIS."
    : "";

  const exportParams = new URLSearchParams({
    ...(status ? { status } : {}),
    ...(group ? { group } : {}),
    ...(q ? { q } : {}),
  }).toString();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">Operasional</p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">
            Kartu Izin Start (KIS)
          </h1>
          <p className="mt-2 max-w-xl text-[12px] text-white/40">
            Buat kartu KIS langsung, verifikasi pembayaran transfer, terbitkan nomor KIS, dan cetak kartu ukuran KTP (85,6 × 54 mm).
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <DirectPrintButton label="Cetak" className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]" />
          <a
            href={`/admin/export/kis?format=pdf${exportParams ? `&${exportParams}` : ""}`}
            className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]"
          >
            <Download className="h-3.5 w-3.5" /> PDF
          </a>
          <a
            href={`/admin/export/kis?format=excel${exportParams ? `&${exportParams}` : ""}`}
            className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]"
          >
            <Download className="h-3.5 w-3.5" /> Excel
          </a>
          <a
            href={`/admin/export/kis?format=csv${exportParams ? `&${exportParams}` : ""}`}
            className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </a>
          <Link href="/kis" target="_blank" className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]">
            Formulir publik <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link href="/admin/kis/buat" className="btn !px-4 !py-2.5 text-[11px]">
            <Plus className="h-3.5 w-3.5" /> Buat Kartu KIS
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total pengajuan", value: total, icon: Ticket },
          { label: "Menunggu verifikasi", value: waiting, icon: Search },
          { label: "Pembayaran terverifikasi", value: verified, icon: BadgeCheck },
          { label: "KIS terbit", value: issued, icon: Ticket },
        ].map((s) => (
          <div key={s.label} className="admin-card p-5">
            <s.icon className="h-4 w-4 text-white/30" strokeWidth={1.5} />
            <p className="mt-4 font-[family-name:var(--font-display)] text-[30px] font-800 leading-none text-white">{s.value}</p>
            <p className="mt-1.5 text-[11.5px] text-white/45">{s.label}</p>
          </div>
        ))}
      </div>

      {notice && (
        <div className="border border-emerald-400/25 bg-emerald-400/[0.07] px-4 py-3 text-[12px] text-emerald-200">{notice}</div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const p = new URLSearchParams({
              ...(f.key ? { status: f.key } : {}),
              ...(group ? { group } : {}),
              ...(q ? { q } : {}),
            }).toString();
            return (
              <Link
                key={f.label}
                href={`/admin/kis${p ? `?${p}` : ""}`}
                className={`border px-2.5 py-1.5 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] transition ${
                  status === f.key ? "border-red bg-red text-ink" : "border-white/10 text-white/45 hover:border-white/30"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {GROUP_FILTERS.map((g) => {
            const p = new URLSearchParams({
              ...(status ? { status } : {}),
              ...(g.key ? { group: g.key } : {}),
              ...(q ? { q } : {}),
            }).toString();
            return (
              <Link
                key={g.label}
                href={`/admin/kis${p ? `?${p}` : ""}`}
                className={`border px-2.5 py-1.5 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] transition ${
                  group === g.key ? "border-red bg-red text-ink" : "border-white/10 text-white/45 hover:border-white/30"
                }`}
              >
                {g.label}
              </Link>
            );
          })}
        </div>
        <form action="/admin/kis" className="flex items-center gap-2 border border-white/10 bg-black/25 px-3 xl:ml-auto">
          <Search className="h-3.5 w-3.5 shrink-0 text-white/25" />
          <SmartAutocomplete
            scope="kis"
            name="q"
            defaultValue={q}
            submitOnSelect
            placeholder="Cari kode / nama / no. KIS…"
            className="w-[220px]"
            inputClassName="w-full bg-transparent py-2 text-[12px] text-white outline-none placeholder:text-white/25"
            dropdownClassName="min-w-[300px]"
          />
          {status && <input type="hidden" name="status" value={status} />}
          {group && <input type="hidden" name="group" value={group} />}
        </form>
      </div>

      <div className="print-only mb-4 border-b-2 border-slate-800 pb-3">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Ikatan Motor Indonesia — Provinsi Banten</p>
        <h1 className="mt-1 text-lg font-extrabold uppercase text-slate-900">Laporan Pengajuan Kartu Izin Start (KIS)</h1>
        <p className="mt-0.5 text-[11px] text-slate-600">Total data: {rows.length}</p>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-white/8 bg-white/[0.02]">
                {["Kode", "Pemohon", "Jenis KIS", "Total transfer", "Bukti", "Status bayar", "KIS terbit", "Aksi"].map((h) => (
                  <th
                    key={h}
                    className={`px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45${h === "Aksi" ? " print-hide-col" : ""}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-white/6 last:border-0 hover:bg-white/[0.015]">
                  <td className="whitespace-nowrap px-4 py-3 font-[family-name:var(--font-display)] text-[11.5px] tracking-[0.04em] text-white/75">{r.code}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-7 shrink-0 overflow-hidden border border-white/15 bg-white/5">
                        {r.photo ? (
                          <img src={r.photo} alt={r.name} className="h-full w-full object-cover object-top" />
                        ) : (
                          <span className="grid h-full w-full place-items-center text-[8px] text-white/25">—</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[12px] text-white/85">{r.name}</p>
                        <p className="truncate text-[10.5px] text-white/35">
                          {r.nik ? `NIK ${r.nik}` : r.club ?? r.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[11.5px] text-white/60">{r.category ?? "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-[family-name:var(--font-cond)] text-[12px] text-white/75">
                    {rupiah(kisTotal(r.amount ?? 0, r.paymentCode))}
                  </td>
                  <td className="px-4 py-3">
                    {r.paymentProof ? (
                      <a href={r.paymentProof} target="_blank" rel="noreferrer" className="text-[11px] text-red underline decoration-red/30 underline-offset-4">Lihat</a>
                    ) : (
                      <span className="text-[11px] text-white/25">belum</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex border px-2 py-1 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.12em] ${pill[r.paymentStatus] ?? ""}`}>
                      {PAYMENT_STATUS_LABEL[r.paymentStatus] ?? r.paymentStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[11px] text-white/60">{r.kisNumber ?? "—"}</td>
                  <td className="print-hide-col px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {r.paymentStatus !== "terverifikasi" && (
                        <form action={verifyKisPayment}>
                          <input type="hidden" name="__id" value={r.id} />
                          <button type="submit" className="border border-emerald-400/30 px-2 py-1.5 text-[9.5px] uppercase tracking-[0.1em] text-emerald-300 transition hover:bg-emerald-400/10">
                            {r.paymentProof ? "Verifikasi" : "Tandai Lunas"}
                          </button>
                        </form>
                      )}
                      {r.paymentStatus === "menunggu-verifikasi" && (
                        <form action={rejectKisPayment}>
                          <input type="hidden" name="__id" value={r.id} />
                          <button type="submit" className="border border-red/30 px-2 py-1.5 text-[9.5px] uppercase tracking-[0.1em] text-red transition hover:bg-red/10">
                            <Ban className="mr-1 inline h-3 w-3" />Tolak
                          </button>
                        </form>
                      )}
                      {r.paymentStatus === "terverifikasi" && !r.kisNumber && (
                        <form action={issueKisNumber}>
                          <input type="hidden" name="__id" value={r.id} />
                          <button type="submit" className="border border-sky-400/30 px-2 py-1.5 text-[9.5px] uppercase tracking-[0.1em] text-sky-300 transition hover:bg-sky-400/10">
                            Terbitkan KIS
                          </button>
                        </form>
                      )}
                      {r.kisNumber ? (
                        <Link href={`/kis/cetak/${r.code}`} target="_blank" className="inline-flex items-center gap-1 border border-red/40 bg-red/15 px-2.5 py-1.5 text-[9.5px] uppercase tracking-[0.1em] text-white transition hover:bg-red hover:text-ink">
                          <Printer className="h-3 w-3" /> Cetak KIS
                        </Link>
                      ) : (
                        <Link href={`/kis/cetak/${r.code}`} target="_blank" className="border border-white/15 px-2 py-1.5 text-[9.5px] uppercase tracking-[0.1em] text-white/45 transition hover:border-white/35 hover:text-white">
                          Pratinjau
                        </Link>
                      )}
                      <Link href={`/admin/kis/${r.id}`} className="grid h-7 w-7 place-items-center border border-white/10 text-white/40 transition hover:border-white/30 hover:text-white" aria-label="Ubah data KIS">
                        <Pencil className="h-3 w-3" />
                      </Link>
                      <DeleteKisButton id={r.id} code={r.code} />
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center">
                    <p className="text-[13px] text-white/45">Belum ada pengajuan KIS{status ? " pada filter ini" : ""}.</p>
                    <Link href="/kis" target="_blank" className="mt-3 inline-flex text-[11.5px] text-red">Buka formulir publik</Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] text-white/30">
        Terakhir dimuat: {formatDate(new Date())}. Nomor KIS menggunakan format KIS-BTN-{getKisActiveYear()}-JENIS-URUT.
      </p>
    </div>
  );
}
