import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can, canView } from "@/lib/rbac";
import { LicenseManager } from "@/components/admin/license-manager";

export const dynamic = "force-dynamic";

export default async function LicensesPage() {
  const user = await requireUser();
  if (!canView(user.role, "lisensi")) {
    redirect("/admin?denied=1");
  }

  const rows = await prisma.license.findMany({
    orderBy: { validUntil: "asc" },
  });

  const initialItems = rows.map((r) => ({
    id: r.id,
    name: r.name,
    licenseNumber: r.licenseNumber,
    validUntil: r.validUntil.toISOString().slice(0, 10),
  }));

  return <LicenseManager initialItems={initialItems} canWrite={can(user.role, "licenses.write")} />;
}
