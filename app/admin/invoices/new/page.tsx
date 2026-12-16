import type { Metadata } from "next";
import InvoiceCreator from "@/components/admin/InvoiceCreator";
import { getAdminUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create Invoice" };

export default async function NewInvoicePage() {
  const user = await getAdminUser();
  return <InvoiceCreator cashierName={user?.name || "Admin"} />;
}
