import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { MusicPlayer } from "@/components/site/music-player";
import { getSettings } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <MusicPlayer />
      <SiteHeader
        officeHours={s.office_hours}
        phone={s.phone}
        email={s.email}
        socials={{ instagram: s.instagram, facebook: s.facebook, youtube: s.youtube }}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={s} />
    </div>
  );
}
