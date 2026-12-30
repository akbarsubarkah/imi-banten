import type { Metadata, Viewport } from "next";
import { Archivo, Barlow_Condensed } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-archivo",
  display: "swap",
});

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-barlow",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "IMI Banten — Ikatan Motor Indonesia Provinsi Banten",
    template: "%s | IMI Banten",
  },
  description:
    "Portal digital resmi Ikatan Motor Indonesia (IMI) Provinsi Banten: informasi organisasi, berita, agenda kejuaraan, direktori klub, profil atlet, hasil kompetisi, dan layanan lisensi.",
  keywords: [
    "IMI Banten", "Ikatan Motor Indonesia Banten", "otomotif Banten",
    "event otomotif Banten", "kejuaraan balap Banten", "klub motor Banten",
    "motorsport Banten", "lisensi IMI",
  ],
  applicationName: "IMI Banten",
  authors: [{ name: "IMI Provinsi Banten" }],
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: "IMI Banten",
    title: "IMI Banten — Ikatan Motor Indonesia Provinsi Banten",
    description:
      "Membangun prestasi, mengembangkan otomotif, memajukan Banten. Portal digital resmi IMI Provinsi Banten.",
    images: [{ url: "/img/og-default.jpg?v=3", width: 1200, height: 630, alt: "IMI Banten" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "IMI Banten",
    description: "Portal digital resmi Ikatan Motor Indonesia Provinsi Banten.",
    images: ["/img/og-default.jpg?v=3"],
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/favicon-badak.png?v=4", type: "image/png" },
      { url: "/favicon.ico?v=4", type: "image/x-icon" },
    ],
    shortcut: "/favicon-badak.png?v=4",
    apple: "/favicon-badak.png?v=4",
  },
};

export const viewport: Viewport = {
  themeColor: "#08090a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${archivo.variable} ${barlow.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preload" href="/audio/imi-theme.mp3?v=2" as="audio" type="audio/mpeg" />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
