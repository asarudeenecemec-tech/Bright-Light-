import type { Metadata } from "next";
import AdminProducts from "@/components/admin/AdminProducts";
import { CATEGORIES } from "@/lib/site";

export const metadata: Metadata = { title: "Stock" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] || "" : v || "");

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const categoryRaw = first(sp.category);
  const category = CATEGORIES.some((c) => c.slug === categoryRaw) ? categoryRaw : "";
  const statusRaw = first(sp.status);
  const status = ["in", "low", "out", "inactive", "active"].includes(statusRaw) ? statusRaw : "";
  const sortRaw = first(sp.sort);
  const sort = ["name-asc", "name-desc", "stock-asc", "stock-desc", "price-desc", "newest", "value-desc"].includes(sortRaw)
    ? sortRaw
    : "name-asc";
  const page = Math.max(1, parseInt(first(sp.page), 10) || 1);
  const limitRaw = parseInt(first(sp.limit), 10) || 25;
  const limit = [25, 50, 100, 250].includes(limitRaw) ? limitRaw : 25;

  return (
    <AdminProducts
      initial={{
        q: first(sp.q).slice(0, 100),
        category,
        brand: first(sp.brand).slice(0, 60),
        status,
        sort,
        page,
        limit,
        add: first(sp.add) === "1",
      }}
    />
  );
}
