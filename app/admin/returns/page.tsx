import type { Metadata } from "next";
import ReturnsManager from "@/components/admin/ReturnsManager";

export const metadata: Metadata = { title: "Returns" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] || "" : v || "");

export default async function AdminReturnsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const itemRaw = Number(first(sp.item));
  return <ReturnsManager initialInvoice={first(sp.invoice).slice(0, 40)} initialItem={Number.isFinite(itemRaw) && itemRaw > 0 ? itemRaw : null} />;
}
