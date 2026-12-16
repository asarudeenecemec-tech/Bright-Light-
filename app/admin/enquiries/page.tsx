import type { Metadata } from "next";
import AdminEnquiries from "@/components/admin/AdminEnquiries";

export const metadata: Metadata = { title: "Enquiries" };

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  return <AdminEnquiries initialStatus={raw || "all"} />;
}
