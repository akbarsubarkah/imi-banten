import { prisma } from "@/lib/db";
import { PageHero } from "@/components/ui/page-hero";
import { EmptyState } from "@/components/ui/empty-state";
import { PublicLicenseTable } from "@/components/site/public-license-table";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Lisensi",
  description: "Daftar lisensi resmi yang tercatat pada Ikatan Motor Indonesia Provinsi Banten.",
};

export default async function LisensiPage() {
  const rows = await prisma.license.findMany({
    orderBy: { validUntil: "asc" },
    select: {
      id: true,
      name: true,
      licenseNumber: true,
      validUntil: true,
    },
  });

  const items = rows.map((r) => ({
    id: r.id,
    name: r.name,
    licenseNumber: r.licenseNumber,
    validUntil: r.validUntil.toISOString().slice(0, 10),
  }));

  return (
    <>
      <PageHero
        eyebrow="Direktori Resmi · IMI Banten"
        title={<>Daftar<br /><span className="outline-text">Lisensi</span></>}
        description="Informasi daftar lisensi resmi yang aktif dan tercatat pada sistem administrasi IMI Provinsi Banten."
        crumbs={[{ label: "Lisensi" }]}
      />
      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap">
          {items.length > 0 ? (
            <PublicLicenseTable items={items} />
          ) : (
            <EmptyState
              title="Data lisensi belum tersedia"
              description="Daftar lisensi akan tampil secara otomatis setelah ditambahkan oleh pengurus melalui dashboard admin."
            />
          )}
        </div>
      </section>
    </>
  );
}
