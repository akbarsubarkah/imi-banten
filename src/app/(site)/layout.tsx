import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { MusicPlayer } from "@/components/site/music-player";
import { getSettings } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <MusicPlayer
        ad={{
          enabled: s.intro_ad_enabled !== "0",
          title: s.intro_ad_title || "IMI Provinsi Banten",
          videoUrl: s.intro_ad_video || "/video/imi-intro.mp4",
          skipSeconds: Math.max(0, Number.parseInt(s.intro_ad_skip_seconds ?? "10", 10) || 0),
        }}
      />
      <SiteHeader
        officeHours={s.office_hours}
        phone={s.phone}
        email={s.email}
        socials={{ instagram: s.instagram, facebook: s.facebook, youtube: s.youtube, tiktok: s.tiktok }}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={s} />
    </div>
  );
}
