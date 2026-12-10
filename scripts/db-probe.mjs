import fs from "node:fs";
import path from "node:path";
process.env.DATABASE_URL = "file:./prod.db";
const { PrismaClient } = await import("@prisma/client");
const p = new PrismaClient();
const rows = await p.$queryRawUnsafe("select code, type, name from Registration order by code");
console.log("via prisma rows:", JSON.stringify(rows));
await p.$disconnect();

for (const f of ["prisma/prod.db", "prisma/prod.db-wal", "prisma/prod.db-shm"]) {
  console.log(f, fs.existsSync(f) ? fs.statSync(f).size : "tidak ada");
}
const gen = path.join("node_modules", ".prisma", "client");
console.log("generated client dir ada:", fs.existsSync(gen));
if (fs.existsSync(path.join(gen, "schema.prisma"))) {
  const s2 = fs.readFileSync(path.join(gen, "schema.prisma"), "utf8");
  console.log("url di schema klien:", (s2.match(/url\s*=\s*"[^"]+"/) || [])[0]);
}
