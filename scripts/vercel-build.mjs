import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const schemaPath = path.join(root, "prisma", "schema.prisma");

// Dukung nama variabel otomatis dari Vercel Marketplace (Neon / Supabase / Prisma Postgres)
const dbUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  "";

const env = { ...process.env };
if (dbUrl && !env.DATABASE_URL) {
  env.DATABASE_URL = dbUrl;
}

const isPostgres = /^postgres(ql)?:\/\//i.test(dbUrl);

if (isPostgres) {
  console.log("[vercel-build] Mendeteksi PostgreSQL — mengubah provider Prisma ke postgresql...");
  const schema = fs.readFileSync(schemaPath, "utf8");
  const updated = schema.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"');
  fs.writeFileSync(schemaPath, updated, "utf8");
} else if (process.env.VERCEL === "1") {
  console.warn(
    "[vercel-build] PERINGATAN: DATABASE_URL PostgreSQL belum diatur di Environment Variables Vercel! Tambahkan integrasi Neon/Supabase PostgreSQL agar data tersimpan permanen."
  );
}

const run = (cmd) => {
  console.log(`[vercel-build] $ ${cmd}`);
  execSync(cmd, { stdio: "inherit", env });
};

run("npx prisma generate");

if (isPostgres) {
  run("npx prisma db push --accept-data-loss");
  run("npx tsx scripts/seed-if-empty.ts");
}

run("npx next build");
