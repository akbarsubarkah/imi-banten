import { prisma } from "@/lib/db";
import { PageHero } from "@/components/ui/page-hero";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = {
  title: "Galeri Multimedia",
  description: "Dokumentasi foto dan video kegiatan serta kejuaraan otomotif IMI Provinsi Banten.",
};

export default async function GaleriPage() {
  const items = await prisma.galleryItem.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <>
      <PageHero
        eyebrow="Galeri multimedia"
        title={<>Dokumentasi<br /><span className="outline-text">lintasan & kegiatan</span></>}
        description="Arsip foto dan video kegiatan organisasi, kejuaraan daerah, serta pembinaan atlet."
        image="/img/hero-gallery.jpg"
        crumbs={[{ label: "Galeri" }]}
      />
      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap">
          {items.length > 0 ? (
            <GalleryGrid items={items.map((i) => ({ id: i.id, title: i.title, type: i.type, url: i.url, thumbnail: i.thumbnail, category: i.category, eventName: i.eventName }))} />
          ) : (
            <EmptyState title="Galeri belum tersedia" description="Dokumentasi akan diunggah oleh pengurus melalui dashboard setelah kegiatan berlangsung." />
          )}
        </div>
      </section>
    </>
  );
}
