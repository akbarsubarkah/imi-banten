import { requireUser } from "@/lib/auth";
import { getOperationalNotifications } from "@/lib/admin-notifications";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard Pengurus",
  robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const notifications = await getOperationalNotifications(user.role);
  return (
    <AdminShell
      user={{ name: user.name, email: user.email, role: user.role }}
      initialNotifications={notifications}
    >
      {children}
    </AdminShell>
  );
}
