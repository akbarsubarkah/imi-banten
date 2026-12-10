import { PageHero } from "@/components/ui/page-hero";

export const metadata = {
  title: "Kebijakan Privasi",
  description: "Kebijakan penggunaan data pribadi pada portal IMI Provinsi Banten.",
};

const SECTIONS = [
  ["Data yang dikumpulkan", "Portal ini mengumpulkan data yang Anda kirimkan secara sadar melalui formulir: nama, email, nomor telepon, klub asal, nomor lisensi, dan keterangan tambahan yang Anda tulis. Data teknis terbatas (alamat IP) dicatat untuk keperluan keamanan dan pembatasan penyalahgunaan formulir."],
  ["Tujuan penggunaan", "Data digunakan untuk memverifikasi pengajuan lisensi, registrasi klub, pendaftaran event, dan menjawab pesan yang Anda kirim. Data tidak digunakan untuk iklan pihak ketiga."],
  ["Data yang dipublikasikan", "Direktori klub dan atlet hanya menampilkan informasi yang bersifat publik dan telah disetujui. Data pribadi sensitif seperti nomor identitas, alamat rumah, dan dokumen pendukung tidak dipublikasikan."],
  ["Penyimpanan dan keamanan", "Kata sandi pengguna dashboard disimpan dalam bentuk hash. Akses ke data pengajuan dibatasi berdasarkan peran pengguna dan setiap aktivitas penting dicatat pada audit log."],
  ["Retensi", "Data pengajuan disimpan selama diperlukan untuk keperluan administrasi dan pembinaan. Anda dapat meminta pembaruan atau penghapusan data melalui sekretariat."],
  ["Hak Anda", "Anda berhak mengetahui data yang tersimpan, meminta koreksi, dan meminta penghapusan data yang tidak lagi diperlukan, dengan menghubungi sekretariat melalui kanal resmi."],
  ["Perubahan kebijakan", "Kebijakan ini dapat diperbarui sewaktu-waktu. Perubahan akan dipublikasikan pada halaman ini beserta tanggal pembaruannya."],
];

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        eyebrow="Kebijakan privasi"
        title={<>Perlindungan<br /><span className="outline-text">data pribadi</span></>}
        description="Ringkasan bagaimana portal IMI Provinsi Banten mengumpulkan, menggunakan, dan melindungi data Anda."
        crumbs={[{ label: "Kebijakan Privasi" }]}
        compact
      />
      <section className="bg-ink py-14 lg:py-20">
        <div className="wrap max-w-3xl">
          <div className="space-y-8">
            {SECTIONS.map(([title, body], i) => (
              <div key={title} className="border-t border-white/10 pt-6">
                <div className="flex items-baseline gap-3">
                  <span className="font-[family-name:var(--font-cond)] text-[10.5px] tracking-[0.18em] text-red">0{i + 1}</span>
                  <h2 className="font-[family-name:var(--font-display)] text-[18px] font-700 text-white">{title}</h2>
                </div>
                <p className="mt-3 text-[13.5px] leading-relaxed text-white/55">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-10 border-t border-white/10 pt-5 text-[11.5px] text-white/30">
            Dokumen ini merupakan ringkasan kebijakan untuk keperluan tampilan portal dan dapat diperbarui oleh pengurus.
          </p>
        </div>
      </section>
    </>
  );
}
