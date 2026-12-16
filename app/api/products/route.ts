import { ok } from "@/lib/http";
import {
  filterProducts,
  getBrandStats,
  getCategoryCounts,
  listPublicProducts,
  type ProductFilters,
} from "@/lib/products";
import { CATEGORIES } from "@/lib/site";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").slice(0, 100);
    const category = (searchParams.get("category") || "").slice(0, 40);
    const brand = (searchParams.get("brand") || "").slice(0, 60);
    const stock = (searchParams.get("stock") || "").slice(0, 10);
    const sort = (searchParams.get("sort") || "relevance").slice(0, 20);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(48, Math.max(1, parseInt(searchParams.get("limit") || "24", 10) || 24));

    const all = await listPublicProducts();
    const filters: ProductFilters = { q, category, brand, stock, sort };
    const matches = filterProducts(all, filters);
    const total = matches.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, pages);
    const items = matches.slice((safePage - 1) * limit, safePage * limit);

    const forBrands = filterProducts(all, { q, category, stock, sort: "relevance" });
    const forCategories = filterProducts(all, { q, brand, stock, sort: "relevance" });
    const forStatus = filterProducts(all, { q, category, brand, sort: "relevance" });

    return ok({
      items,
      total,
      page: safePage,
      pages,
      limit,
      totalAll: all.length,
      facets: {
        brands: getBrandStats(forBrands),
        categories: CATEGORIES.map((c) => ({
          slug: c.slug,
          name: c.name,
          count: getCategoryCounts(forCategories)[c.slug] || 0,
        })),
        status: {
          in: forStatus.filter((p) => p.status === "in").length,
          low: forStatus.filter((p) => p.status === "low").length,
          out: forStatus.filter((p) => p.status === "out").length,
        },
      },
    });
  } catch (err) {
    console.error("products list failed", err);
    return ok({ items: [], total: 0, page: 1, pages: 1, limit: 24, totalAll: 0, facets: { brands: [], categories: [], status: { in: 0, low: 0, out: 0 } } });
  }
}
