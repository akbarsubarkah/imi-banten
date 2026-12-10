import { prisma } from "./db";
import type { Resource } from "./resources";

export async function collectRelationOptions(resource: Resource) {
  const map: Record<string, { value: string; label: string }[]> = {};
  for (const field of resource.fields) {
    if (field.type !== "relation" || !field.relation) continue;
    if (field.relation.table === "club") {
      const rows = await prisma.club.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
      map[field.name] = rows.map((r) => ({ value: r.id, label: r.name }));
    } else if (field.relation.table === "athlete") {
      const rows = await prisma.athlete.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
      map[field.name] = rows.map((r) => ({ value: r.id, label: r.name }));
    } else if (field.relation.table === "event") {
      const rows = await prisma.event.findMany({ orderBy: { startAt: "desc" }, select: { id: true, title: true } });
      map[field.name] = rows.map((r) => ({ value: r.id, label: r.title }));
    }
  }
  return map;
}
