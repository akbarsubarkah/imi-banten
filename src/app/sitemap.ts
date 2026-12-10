import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, events, athletes, championships] = await Promise.all([
    prisma.article.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    prisma.event.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    prisma.athlete.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    prisma.championship.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
  ]);

  const staticRoutes = [
    "", "/profil", "/berita", "/agenda", "/atlet", "/hasil", "/kis", "/mitra", "/galeri",
    "/lacak", "/kontak", "/kebijakan-privasi", "/kredit-gambar",
  ].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  return [
    ...staticRoutes,
    ...articles.map((a) => ({ url: `${BASE}/berita/${a.slug}`, lastModified: a.updatedAt, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...events.map((e) => ({ url: `${BASE}/agenda/${e.slug}`, lastModified: e.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...athletes.map((a) => ({ url: `${BASE}/atlet/${a.slug}`, lastModified: a.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...championships.map((c) => ({ url: `${BASE}/hasil/${c.slug}`, lastModified: c.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
