import type { Metadata } from "next";
import AdminUsers from "@/components/admin/AdminUsers";
import { getAdminUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage() {
  const admin = await getAdminUser();
  return <AdminUsers currentUserId={admin?.id || 0} />;
}
