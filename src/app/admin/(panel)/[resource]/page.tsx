import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Plus, Search, Pencil, Trash2, ArrowLeft, ArrowRight, Download, Printer, RefreshCw } from "lucide-react";
import { ciContains, prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can, canView, isReadOnly } from "@/lib/rbac";
import { getResource } from "@/lib/resources";
import { deleteResource, quickStatusAction, syncOfficialStaffAction } from "@/app/admin/actions";
import { StatusPill } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { DirectPrintButton } from "@/components/admin/direct-print-button";
import { SmartAutocomplete } from "@/components/ui/smart-autocomplete";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

function valueAt(row: Record<string, any>, key: string) {
  return key.split(".").reduce((acc: any, part) => (acc == null ? null : acc[part]), row);
}

export default async function ResourceListPage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<{ q?: string; page?: string; saved?: string; deleted?: string; updated?: string; synced?: string; status?: string }>;
}) {
  const { resource: key } = await params;
  const sp = await searchParams;
  const resource = getResource(key);
  if (!resource) notFound();

  const user = await requireUser();
  if (resource.superOnly && user.role !== "super_admin") redirect("/admin?denied=1");
  if (resource.permissionOnly && !can(user.role, resource.permission)) redirect("/admin?denied=1");
  if (!canView(user.role, resource.key)) redirect("/admin?denied=1");
  const writable = can(user.role, resource.permission) && !isReadOnly(user.role);

  const q = sp.q?.trim() ?? "";
  const status = sp.status ?? "";
  const page = Math.max(1, Number(sp.page ?? 1) || 1);

  const where: Record<string, unknown> = { ...(resource.baseWhere ?? {}) };
  if (q) where.OR = resource.search.map((field) => ({ [field]: ciContains(q) }));
  if (status && resource.quickStatus?.includes(status)) where.status = status;

  const delegate = (prisma as unknown as Record<string, any>)[resource.model];
  const [total, rows] = await Promise.all([
    delegate.count({ where }),
    delegate.findMany({
      where,
      orderBy: resource.orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      ...(resource.include ? { include: resource.include } : {}),
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const exportable = ["mitra", "pesan", "persuratan"].includes(resource.key);
  const exportQuery = new URLSearchParams({
    ...(status ? { status } : {}),
    ...(q ? { q } : {}),
  }).toString();

  return (
    <div className="space-y-6">
      <div className="print-only mb-4 border-b-2 border-slate-800 pb-3">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Ikatan Motor Indonesia — Provinsi Banten</p>
        <h1 className="mt-1 text-lg font-extrabold uppercase text-slate-900">Daftar {resource.label}</h1>
        <p className="mt-0.5 text-[11px] text-slate-600">Total data: {total}</p>
      </div>

      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">Manajemen data</p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">{resource.label}</h1>
          <p className="mt-2 max-w-xl text-[12px] text-white/40">{resource.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="border border-white/10 px-3 py-2 font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/40">{total} data</span>
          <DirectPrintButton label="Cetak" className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]" />
          {exportable && (
            <>
              <a
                href={`/admin/export/${resource.key}?format=pdf${exportQuery ? `&${exportQuery}` : ""}`}
                className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]"
              >
                <Download className="h-3.5 w-3.5" /> PDF
              </a>
              <a
                href={`/admin/export/${resource.key}?format=excel${exportQuery ? `&${exportQuery}` : ""}`}
                className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]"
              >
                <Download className="h-3.5 w-3.5" /> Excel
              </a>
              <a
                href={`/admin/export/${resource.key}?format=csv${exportQuery ? `&${exportQuery}` : ""}`}
                className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </a>
            </>
          )}
          {writable && resource.key === "pengurus" && (
            <form action={syncOfficialStaffAction}>
              <button type="submit" className="btn btn-outline !px-3.5 !py-2.5 text-[10.5px]">
                <RefreshCw className="h-3.5 w-3.5" /> Sinkronkan Pengurus Provinsi
              </button>
            </form>
          )}
          {writable && (
            <Link href={`/admin/${resource.key}/new`} className="btn !px-4 !py-2.5 text-[11px]">
              <Plus className="h-3.5 w-3.5" /> Tambah
            </Link>
          )}
        </div>
      </div>

      {(sp.saved || sp.deleted || sp.updated || sp.synced) && (
        <div className="border border-emerald-400/25 bg-emerald-400/[0.07] px-4 py-3 text-[12px] text-emerald-200">
          {sp.synced
            ? "Seluruh Pengurus Provinsi (75 posisi SK 065/IMI/KEP/IV/2024) berhasil disinkronkan ke manajemen data pengurus."
            : sp.saved
              ? "Data berhasil disimpan."
              : sp.deleted
                ? "Data berhasil dihapus."
                : "Status berhasil diperbarui."}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <form action={`/admin/${resource.key}`} className="flex items-center gap-2 border border-white/10 bg-black/25 px-3">
          <Search className="h-3.5 w-3.5 shrink-0 text-white/25" />
          <SmartAutocomplete
            scope={`resource:${resource.key}`}
            name="q"
            defaultValue={q}
            submitOnSelect
            placeholder={`Cari ${resource.label.toLowerCase()}…`}
            className="w-[220px]"
            inputClassName="w-full bg-transparent py-2 text-[12px] text-white outline-none placeholder:text-white/25"
            dropdownClassName="min-w-[300px]"
          />
          {status && <input type="hidden" name="status" value={status} />}
        </form>
        {resource.quickStatus && (
          <div className="flex flex-wrap gap-1.5">
            {resource.quickStatus.map((s) => (
              <Link
                key={s}
                href={`/admin/${resource.key}?${new URLSearchParams({ ...(q ? { q } : {}), ...(status === s ? {} : { status: s }) }).toString()}`}
                className={`border px-2.5 py-1.5 font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] transition ${status === s ? "border-red bg-red text-ink" : "border-white/10 text-white/45 hover:border-white/30"}`}
              >
                {s}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-white/8 bg-white/[0.02]">
                {resource.columns.map((c) => (
                  <th key={c.key} className="px-4 py-3 font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/45">{c.label}</th>
                ))}
                <th className="print-hide-col px-4 py-3 text-right font-[family-name:var(--font-cond)] text-[9px] uppercase tracking-[0.16em] text-white/35">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row: Record<string, any>) => (
                <tr key={row.id} className="border-b border-white/6 last:border-0 hover:bg-white/[0.015]">
                  {resource.columns.map((c) => {
                    const value = valueAt(row, c.key);
                    return (
                      <td key={c.key} className="px-4 py-3 align-middle">
                        {c.type === "image" ? (
                          value ? (
                            <img src={String(value)} alt="" className="h-9 w-9 border border-white/10 object-cover" />
                          ) : (
                            <span className="grid h-9 w-9 place-items-center border border-white/8 text-[9px] text-white/20">—</span>
                          )
                        ) : c.type === "file" ? (
                          value ? (
                            <a href={String(value)} target="_blank" rel="noreferrer" className="text-[11px] text-red underline decoration-red/30 underline-offset-4 hover:text-red-2">
                              Lihat bukti
                            </a>
                          ) : (
                            <span className="text-[11px] text-white/25">belum</span>
                          )
                        ) : c.type === "date" ? (
                          <span className="text-[11.5px] text-white/45">{value ? formatDate(value) : "—"}</span>
                        ) : c.type === "bool" ? (
                          <span className={`inline-flex h-1.5 w-1.5 rounded-full ${value ? "bg-emerald-400" : "bg-white/20"}`} />
                        ) : c.type === "status" ? (
                          <StatusPill status={String(value ?? "")} />
                        ) : c.type === "number" ? (
                          <span className="font-[family-name:var(--font-cond)] text-[12px] text-white/55">{value ?? 0}</span>
                        ) : (
                          <span className="line-clamp-2 text-[12px] text-white/75">{value == null || value === "" ? "—" : String(value)}</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="print-hide-col px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {resource.key === "persuratan" && (
                        <Link
                          href={`/admin/persuratan/cetak/${row.id}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 border border-red/40 bg-red/15 px-2 py-1.5 text-[9.5px] uppercase tracking-[0.1em] text-white transition hover:bg-red hover:text-ink"
                          aria-label="Cetak"
                        >
                          <Printer className="h-3 w-3" /> Cetak
                        </Link>
                      )}
                      {resource.quickStatus && writable && row.status !== "disetujui" && row.status !== "dibalas" && (
                        <form action={quickStatusAction}>
                          <input type="hidden" name="__resource" value={resource.key} />
                          <input type="hidden" name="__id" value={row.id} />
                          <input type="hidden" name="__status" value={resource.quickStatus[resource.quickStatus.indexOf(row.status) + 1] ?? row.status} />
                          <button type="submit" className="border border-emerald-400/30 px-2 py-1.5 text-[9.5px] uppercase tracking-[0.1em] text-emerald-300 transition hover:bg-emerald-400/10">
                            Proses
                          </button>
                        </form>
                      )}
                      <Link href={`/admin/${resource.key}/${row.id}`} className="grid h-7 w-7 place-items-center border border-white/10 text-white/40 transition hover:border-white/30 hover:text-white" aria-label="Ubah">
                        <Pencil className="h-3 w-3" />
                      </Link>
                      {writable && (
                        <form action={deleteResource}>
                          <input type="hidden" name="__resource" value={resource.key} />
                          <input type="hidden" name="__id" value={row.id} />
                          <button type="submit" className="grid h-7 w-7 place-items-center border border-white/10 text-white/30 transition hover:border-red hover:text-red" aria-label="Hapus">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={resource.columns.length + 1} className="px-4 py-14 text-center">
                    <p className="text-[13px] text-white/45">Belum ada data{q ? ` untuk pencarian “${q}”` : ""}.</p>
                    {writable && (
                      <Link href={`/admin/${resource.key}/new`} className="mt-3 inline-flex text-[11.5px] text-red">Tambah data baru</Link>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-[11px] text-white/30">Halaman {page} dari {totalPages}</p>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Link href={`/admin/${resource.key}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) }).toString()}`} className="flex items-center gap-1.5 border border-white/10 px-3 py-2 text-[11px] text-white/50 hover:text-white">
                <ArrowLeft className="h-3 w-3" /> Sebelumnya
              </Link>
            )}
            {page < totalPages && (
              <Link href={`/admin/${resource.key}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) }).toString()}`} className="flex items-center gap-1.5 border border-white/10 px-3 py-2 text-[11px] text-white/50 hover:text-white">
                Berikutnya <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
