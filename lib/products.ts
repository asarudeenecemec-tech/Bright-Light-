import { getDb } from "./db";
import { countNewEnquiries, listEnquiries, type EnquiryRow } from "./enquiries";
import { brandSlug, parseBrands, stockStatus, type StockStatusKey } from "./catalog";
import { CATEGORY_MAP, type CategorySlug } from "./site";
import { phoneImagesFor } from "./phone-images";
import { productImagesFor } from "./product-images";

export type ProductRow = {
  id: number;
  sku: string;
  name: string;
  description: string;
  brand: string;
  brands: string;
  category: string;
  unit: string;
  stock: number;
  cost: number;
  selling_price: number;
  image_url: string;
  images: string;
  is_active: number;
  created_at: string;
  updated_at: string;
};

export type PublicProduct = {
  id: number;
  sku: string;
  name: string;
  brand: string;
  brands: string[];
  category: CategorySlug;
  categoryName: string;
  description: string;
  unit: string;
  stock: number;
  status: StockStatusKey;
  statusLabel: string;
  imageUrl: string;
  images: string[];
};

export type AdminProduct = PublicProduct & {
  storedImages: string[];
  cost: number;
  value: number;
  sellingPrice: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

function parseImageList(raw: string | null | undefined): string[] {
  try {
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list)
      ? list.filter((u): u is string => typeof u === "string" && /^(https?:\/\/|\/)/.test(u))
      : [];
  } catch {
    return [];
  }
}

/** Photos saved in the database for a product (primary first, without the automatic model photo). */
export function storedImagesFor(row: Pick<ProductRow, "image_url" | "images">): string[] {
  const out: string[] = [];
  if (row.image_url) out.push(row.image_url);
  for (const url of parseImageList(row.images)) {
    if (!out.includes(url)) out.push(url);
  }
  return out;
}

function productImages(row: ProductRow): string[] {
  const stored = storedImagesFor(row);
  if (stored.length) return stored;
  const phonePhotos = phoneImagesFor(row.name);
  if (phonePhotos.length) return phonePhotos;
  return productImagesFor(row.name);
}

export function toPublicProduct(row: ProductRow): PublicProduct {
  const stock = Number(row.stock) || 0;
  const st = stockStatus(stock);
  const category = (CATEGORY_MAP[row.category]?.slug ?? "accessories") as CategorySlug;
  const images = productImages(row);
  return {
    id: Number(row.id),
    sku: row.sku,
    name: row.name,
    brand: row.brand,
    brands: parseBrands(row.brands || row.brand),
    category,
    categoryName: CATEGORY_MAP[category]?.name ?? "Accessories",
    description: row.description || "",
    unit: row.unit || "PCS",
    stock,
    status: st.key,
    statusLabel: st.label,
    imageUrl: images[0] || "",
    images,
  };
}

export function toAdminProduct(row: ProductRow): AdminProduct {
  const stock = Number(row.stock) || 0;
  return {
    ...toPublicProduct(row),
    storedImages: storedImagesFor(row),
    cost: Number(row.cost) || 0,
    value: stock * (Number(row.cost) || 0),
    sellingPrice: Number(row.selling_price) || 0,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listAllProducts(activeOnly = true): Promise<ProductRow[]> {
  const db = await getDb();
  const sql = activeOnly
    ? "SELECT * FROM products WHERE is_active = 1 ORDER BY name COLLATE NOCASE ASC, sku ASC"
    : "SELECT * FROM products ORDER BY name COLLATE NOCASE ASC, sku ASC";
  return db.all<ProductRow>(sql);
}

export async function listPublicProducts(): Promise<PublicProduct[]> {
  return (await listAllProducts(true)).map(toPublicProduct);
}

export async function getProductRow(id: number): Promise<ProductRow | null> {
  const db = await getDb();
  const row = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", id);
  return row ?? null;
}

export async function getPublicProduct(id: number): Promise<PublicProduct | null> {
  const row = await getProductRow(id);
  if (!row || !row.is_active) return null;
  return toPublicProduct(row);
}

export async function getAdminProduct(id: number): Promise<AdminProduct | null> {
  const row = await getProductRow(id);
  return row ? toAdminProduct(row) : null;
}

export type ProductFilters = {
  q?: string;
  category?: string;
  brand?: string;
  stock?: string;
  sort?: string;
};

function haystack(p: PublicProduct): string {
  return `${p.name} ${p.sku} ${p.brands.join(" ")} ${p.categoryName} ${p.description}`.toLowerCase();
}

export function filterProducts(products: PublicProduct[], f: ProductFilters): PublicProduct[] {
  const q = (f.q || "").trim().toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const category = (f.category || "").trim();
  const brand = (f.brand || "").trim().toLowerCase();
  const stock = (f.stock || "").trim();

  let out = products.filter((p) => {
    if (category && p.category !== category) return false;
    if (brand && !p.brands.some((b) => b.toLowerCase() === brand)) return false;
    if (stock && p.status !== stock) return false;
    if (tokens.length) {
      const h = haystack(p);
      if (!tokens.every((t) => h.includes(t))) return false;
    }
    return true;
  });

  const sort = f.sort || "relevance";
  out = [...out];
  if (sort === "name-asc") out.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === "name-desc") out.sort((a, b) => b.name.localeCompare(a.name));
  else if (sort === "stock-desc") out.sort((a, b) => b.stock - a.stock || a.name.localeCompare(b.name));
  else if (sort === "newest") out.sort((a, b) => b.id - a.id);
  else if (sort === "brand") out.sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name));
  else if (q) {
    // Put exact name/prefix matches first.
    const score = (p: PublicProduct) => {
      const n = p.name.toLowerCase();
      if (n === q) return 0;
      if (n.startsWith(q)) return 1;
      if (p.sku.toLowerCase() === q) return 1;
      if (n.includes(q)) return 2;
      return 3;
    };
    out.sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
  } else {
    // Default: in-stock items with high stock first, then name.
    const rank = (p: PublicProduct) => (p.status === "in" ? 0 : p.status === "low" ? 1 : 2);
    out.sort((a, b) => rank(a) - rank(b) || b.stock - a.stock || a.name.localeCompare(b.name));
  }
  return out;
}

export type BrandStat = {
  name: string;
  slug: string;
  products: number;
  inStock: number;
  totalUnits: number;
};

export function getBrandStats(products: PublicProduct[]): BrandStat[] {
  const map = new Map<string, BrandStat>();
  for (const p of products) {
    for (const b of p.brands) {
      let stat = map.get(b);
      if (!stat) {
        stat = { name: b, slug: brandSlug(b), products: 0, inStock: 0, totalUnits: 0 };
        map.set(b, stat);
      }
      stat.products += 1;
      if (p.status !== "out") stat.inStock += 1;
      if (p.stock > 0) stat.totalUnits += p.stock;
    }
  }
  return [...map.values()].sort((a, b) => b.products - a.products || a.name.localeCompare(b.name));
}

export function getCategoryCounts(products: PublicProduct[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of products) counts[p.category] = (counts[p.category] || 0) + 1;
  return counts;
}

export type DashboardData = {
  stats: {
    skus: number;
    units: number;
    stockValue: number;
    retailValue: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
    brands: number;
    categories: number;
    customers: number;
    newEnquiries: number;
    invoices: number;
    salesTotal: number;
  };
  lowStock: AdminProduct[];
  recentEnquiries: EnquiryRow[];
  recentInvoices: InvoiceRow[];
  categoryBreakdown: { category: string; name: string; skus: number; units: number; value: number }[];
};

export type { EnquiryRow } from "./enquiries";

export type InvoiceRow = {
  id: number;
  invoice_no: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  customer_user_id: number | null;
  subtotal: number;
  discount: number;
  total: number;
  notes: string;
  created_by: number | null;
  created_at: string;
  item_count?: number;
  returned_count?: number;
};

export async function getDashboardData(): Promise<DashboardData> {
  const db = await getDb();
  const rows = await listAllProducts(false);
  const products = rows.map(toAdminProduct);
  const active = products.filter((p) => p.isActive);

  let units = 0;
  let stockValue = 0;
  let retailValue = 0;
  let inStock = 0;
  let lowStockCount = 0;
  let outCount = 0;
  const brands = new Set<string>();
  const categoryMap = new Map<string, { skus: number; units: number; value: number }>();

  for (const p of active) {
    const positive = Math.max(0, p.stock);
    units += positive;
    stockValue += positive * p.cost;
    retailValue += positive * (p.sellingPrice || 0);
    if (p.status === "in") inStock += 1;
    else if (p.status === "low") lowStockCount += 1;
    else outCount += 1;
    p.brands.forEach((b) => brands.add(b));
    const c = categoryMap.get(p.category) ?? { skus: 0, units: 0, value: 0 };
    c.skus += 1;
    c.units += positive;
    c.value += positive * p.cost;
    categoryMap.set(p.category, c);
  }

  const customersRow = await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'customer'");
  const customers = Number(customersRow?.c ?? 0);
  const newEnquiries = await countNewEnquiries();
  const invoiceAgg =
    (await db.get<{ c: number; total: number; refunded: number }>(
      "SELECT COUNT(*) AS c, COALESCE(SUM(total), 0) AS total, COALESCE(SUM((SELECT COALESCE(SUM(refund_total),0) FROM returns r WHERE r.invoice_id = invoices.id)), 0) AS refunded FROM invoices",
    )) ?? { c: 0, total: 0, refunded: 0 };

  const lowStock = active
    .filter((p) => p.stock <= 3)
    .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name))
    .slice(0, 10);

  const recentEnquiries = await listEnquiries(5);

  const recentInvoices = await db.all<InvoiceRow>(
    `SELECT i.*,
      (SELECT COUNT(*) FROM invoice_items ii WHERE ii.invoice_id = i.id) AS item_count,
      (SELECT COALESCE(SUM(r.quantity), 0) FROM returns r WHERE r.invoice_id = i.id) AS returned_count
     FROM invoices i ORDER BY i.created_at DESC, i.id DESC LIMIT 5`,
  );

  const categoryBreakdown = [...categoryMap.entries()]
    .map(([category, v]) => ({
      category,
      name: CATEGORY_MAP[category]?.name ?? category,
      skus: v.skus,
      units: v.units,
      value: v.value,
    }))
    .sort((a, b) => b.value - a.value);

  return {
    stats: {
      skus: active.length,
      units,
      stockValue,
      retailValue,
      inStock,
      lowStock: lowStockCount,
      outOfStock: outCount,
      brands: brands.size,
      categories: categoryMap.size,
      customers,
      newEnquiries,
      invoices: invoiceAgg.c,
      salesTotal: Math.max(0, Number(invoiceAgg.total) - Number(invoiceAgg.refunded)),
    },
    lowStock,
    recentEnquiries,
    recentInvoices,
    categoryBreakdown,
  };
}
