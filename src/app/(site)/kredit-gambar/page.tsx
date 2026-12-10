import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { IMAGE_CREDITS } from "@/lib/image-credits";
import { PageHero } from "@/components/ui/page-hero";

export const metadata = {
  title: "Kredit Gambar",
  description: "Sumber dan lisensi aset fotografi yang digunakan pada portal IMI Provinsi Banten.",
};

export default function CreditsPage() {
  return (
    <>
      <PageHero
        eyebrow="Kredit gambar"
        title={<>Sumber &amp;<br /><span className="outline-text">lisensi aset</span></>}
        description="Foto pada portal ini digunakan untuk keperluan demonstrasi dan berasal dari Wikimedia Commons dengan lisensi terbuka. Daftar berikut memuat sumber setiap berkas."
        crumbs={[{ label: "Kredit Gambar" }]}
        compact
      />
      <section className="bg-ink py-14">
        <div className="wrap">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {IMAGE_CREDITS.map((c) => (
              <div key={c.asset + c.title} className="flex gap-3 border border-white/10 bg-white/[0.02] p-3">
                <div className="relative h-16 w-20 shrink-0 overflow-hidden bg-ink-3">
                  <Image src={c.asset} alt="" fill sizes="80px" className="object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[11.5px] leading-snug text-white/70">{c.title.replace(/\.(jpg|jpeg|png)$/i, "")}</p>
                  <p className="mt-1 text-[10px] text-white/35">{c.author}</p>
                  <a href={c.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[10px] text-red/80 hover:text-red">
                    {c.license} <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-8 border-t border-white/10 pt-5 text-[11px] leading-relaxed text-white/30">
            Nama pengurus, klub, atlet, dan sebagian konten pada portal ini merupakan placeholder yang dapat diganti melalui dashboard. Logo IMI resmi belum disertakan; penanda saat ini adalah placeholder.
          </p>
        </div>
      </section>
    </>
  );
}
