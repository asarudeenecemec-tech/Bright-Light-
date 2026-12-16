import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { getAdminUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Admin Panel", template: "%s · Bright Light Admin" },
  description: "Admin panel for Bright Light Electronics.",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser();
  if (!user) redirect("/login?next=/admin");
  return <AdminShell user={{ name: user.name, username: user.username }}>{children}</AdminShell>;
}
