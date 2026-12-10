import fs from "node:fs";
process.env.DATABASE_URL = "file:./prod.db";
const { PrismaClient } = await import("@prisma/client");
const p = new PrismaClient();

const logs = await p.auditLog.findMany({ where: { entity: { in: ["registration", "pendaftaran", "kis"] } }, orderBy: { createdAt: "desc" }, take: 12, select: { createdAt: true, userName: true, action: true, detail: true } });
console.log("audit:", JSON.stringify(logs, null, 1));

const fix = await p.$executeRawUnsafe("update Registration set type = 'kis' where code like 'KIS-%' and type <> 'kis'");
console.log("baris diperbaiki:", fix);
const rows = await p.registration.findMany({ where: { type: "kis" }, select: { code: true, type: true, kisNumber: true, paymentStatus: true } });
console.log("KIS sekarang:", JSON.stringify(rows));
await p.$disconnect();
