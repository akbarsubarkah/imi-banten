import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getOperationalNotifications } from "@/lib/admin-notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getOperationalNotifications(user.role);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}
