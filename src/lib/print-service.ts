import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "./db";

export function hashDeviceToken(token: string) {
  return createHash("sha256").update(token.trim()).digest("hex");
}

export function generateDeviceToken() {
  return `imiprint_${randomBytes(24).toString("hex")}`;
}

export async function authenticatePrintDevice(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;

  const envToken = process.env.PRINT_SERVICE_TOKEN?.trim();
  if (envToken && token === envToken) {
    return { id: "env-device", name: "Default Print Service", active: true };
  }

  const tokenHash = hashDeviceToken(token);
  const device = await prisma.printDevice.findUnique({ where: { tokenHash } });
  if (!device || !device.active) return null;

  return device;
}
