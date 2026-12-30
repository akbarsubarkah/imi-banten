import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { can, type Permission } from "./rbac";

const COOKIE = "imi_session";
const SECRET = process.env.SESSION_SECRET ?? "imi-banten-dev-secret";
const MAX_AGE_SEC = 60 * 60 * 8;

function sign(payload: string) {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

function createToken(uid: string) {
  const payload = Buffer.from(JSON.stringify({ uid, exp: Date.now() + MAX_AGE_SEC * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token: string): string | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { uid: string; exp: number };
    if (!data.uid || typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return data.uid;
  } catch {
    return null;
  }
}

export async function createSession(userId: string) {
  const store = await cookies();
  store.set(COOKIE, createToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SEC,
    // Hanya Secure bila situs memang disajikan lewat HTTPS.
    secure: (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https"),
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export type SessionUser = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  role: string;
  active: boolean;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const uid = verifyToken(token);
  if (!uid) return null;
  const user = await prisma.user.findUnique({
    where: { id: uid },
    select: { id: true, name: true, username: true, email: true, role: true, active: true },
  });
  if (!user || !user.active) return null;
  return user;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

export async function verifyCredentials(username: string, password: string) {
  const key = username.toLowerCase().trim();
  if (!key || key.includes("@")) return null;
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { username: key },
        { AND: [{ username: null }, { email: { startsWith: `${key}@` } }] },
      ],
    },
  });
  if (!user || !user.active) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return null;
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return user;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}
