import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { can, canView } from "@/lib/rbac";
import { getResource } from "@/lib/resources";
import { ResourceForm } from "@/components/admin/resource-form";
import { collectRelationOptions } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function NewResourcePage({ params }: { params: Promise<{ resource: string }> }) {
  const { resource: key } = await params;
  const resource = getResource(key);
  if (!resource) notFound();

  const user = await requireUser();
  if (!canView(user.role, resource.key) || !can(user.role, resource.permission)) redirect("/admin?denied=1");
  if (resource.superOnly && user.role !== "super_admin") redirect("/admin?denied=1");

  const relationOptions = await collectRelationOptions(resource);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.2em] text-red">Tambah data</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[26px] font-800 uppercase leading-none tracking-[-0.02em] text-white">{resource.singular} baru</h1>
        <p className="mt-2 text-[12px] text-white/40">{resource.description}</p>
      </div>
      <ResourceForm resource={resource} values={{}} relationOptions={relationOptions} canDelete={false} />
    </div>
  );
}
