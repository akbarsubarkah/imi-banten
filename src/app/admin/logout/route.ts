import { NextResponse, type NextRequest } from "next/server";
import { destroySession, getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function resolveLoginUrl(req: NextRequest): URL {
  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) {
    return new URL("/admin/login", `${proto}://${host}`);
  }
  const fallback = process.env.NEXT_PUBLIC_SITE_URL || req.url;
  return new URL("/admin/login", fallback);
}

async function handleLogout(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (user) {
      await logAudit({
        userId: user.id,
        userName: user.name,
        action: "logout",
        entity: "auth",
        detail: "Keluar dari dashboard",
      });
    }
  } catch {
    // Jangan gagalkan logout bila pencatatan audit terkendala
  }

  try {
    await destroySession();
  } catch {
    // Fallback penghapusan cookie langsung pada response di bawah
  }

  const res = NextResponse.redirect(resolveLoginUrl(req), 303);
  res.cookies.set("imi_session", "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function POST(req: NextRequest) {
  return handleLogout(req);
}

export async function GET(req: NextRequest) {
  return handleLogout(req);
}
