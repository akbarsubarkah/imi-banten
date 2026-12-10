import fs from "node:fs";
process.env.DATABASE_URL = "file:./prod.db";
const { PrismaClient } = await import("@prisma/client");
const p = new PrismaClient();
const made = await p.registration.create({
  data: { code: "TEST-TYPE-001", type: "kis", name: "Tes Type", email: "t@t.t", phone: "1", status: "baru" },
  select: { code: true, type: true },
});
console.log("dibuat:", made);
const back = await p.registration.findUnique({ where: { code: "TEST-TYPE-001" }, select: { type: true, paymentStatus: true } });
console.log("dibaca ulang:", back);
await p.registration.delete({ where: { code: "TEST-TYPE-001" } });
await p.$disconnect();

const schema = fs.readFileSync("prisma/schema.prisma", "utf8");
const m = schema.match(/model Registration[\s\S]*?\n}/);
const line = m ? m[0].split("\n").find((l) => l.trim().startsWith("type ")) : "tidak ketemu";
console.log("schema type:", line);
