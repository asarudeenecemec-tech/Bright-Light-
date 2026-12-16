import type { Metadata } from "next";
import ExploreClient from "@/components/shop/ExploreClient";
import { listPublicProducts } from "@/lib/products";
import { CATEGORIES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Explore Stock",
  description: "Search all phones, accessories, tablets and electronics in stock at Bright Light Electronics, Ras Al Khaimah.",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] || "" : v || "");
  const categoryRaw = first(sp.category);
  const category = CATEGORIES.some((c) => c.slug === categoryRaw) ? categoryRaw : "";
  const initial = {
    q: first(sp.q).slice(0, 100),
    category,
    brand: first(sp.brand).slice(0, 60),
    stock: ["in", "low", "out"].includes(first(sp.stock)) ? first(sp.stock) : "",
    sort: ["relevance", "stock-desc", "name-asc", "name-desc", "brand", "newest"].includes(first(sp.sort))
      ? first(sp.sort)
      : "relevance",
  };
  const totalCount = (await listPublicProducts()).length;

  return <ExploreClient initial={initial} totalCount={totalCount} />;
}
