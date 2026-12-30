import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Printer } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can, canView } from "@/lib/rbac";
import { getResource } from "@/lib/resources";
import { ResourceForm } from "@/components/admin/resource-form";
import { collectRelationOptions } from "@/lib/admin-data";
import { toDateInput, toDateTimeInput } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditResourcePage({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource: key, id } = await params;
  const resource = getResource(key);
  if (!resource) notFound();

  const user = await requireUser();
  if (!canView(user.role, resource.key) || !can(user.role, resource.permission)) redirect("/admin?denied=1");
  if (resource.superOnly && user.role !== "super_admin") redirect("/admin?denied=1");

  const delegate = (prisma as unknown as Record<string, any>)[resource.model];
  const row = await delegate.findUnique({ where: { id }, ...(key === "hasil" ? { include: { entries: { orderBy: { position: "asc" } } } } : {}) });
  if (!row) notFound();

  const values: Record<string, string | number | boolean | null> = {};
  for (const field of resource.fields) {
    const raw = row[field.name];
    if (field.type === "date") values[field.name] = toDateInput(raw);
    else if (field.type === "datetime") values[field.name] = toDateTimeInput(raw);
    else if (field.type === "switch") values[field.name] = Boolean(raw);
    else if (field.type === "relation") values[field.name] = raw ?? "";
    else values[field.name] = raw == null ? "" : (raw as string | number);
  }

  if (key === "pengguna" && !values.username && row.email) {
    values.username = String(row.email).split("@")[0];
  }

  if (key === "hasil" && Array.isArray(row.entries)) {
    values.entries = row.entries
      .map((e: any) => `${e.position}|${e.name}|${e.club ?? ""}|${e.points ?? ""}`)
      .join("\n");
  }

  const relationOptions = await collectRelationOptions(resource);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">Ubah data</p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">{resource.singular}</h1>
          <p className="mt-2 text-[12px] text-white/40">Perubahan langsung diterapkan setelah disimpan.</p>
        </div>
        {key === "persuratan" && (
          <Link href={`/admin/persuratan/cetak/${id}`} target="_blank" className="btn btn-outline !px-4 !py-2.5 text-[11px]">
            <Printer className="h-3.5 w-3.5" /> Cetak / PDF
          </Link>
        )}
      </div>
      <ResourceForm resource={resource} id={id} values={values} relationOptions={relationOptions} canDelete />
    </div>
  );
}
