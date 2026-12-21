import { getAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { cleanText, fail, ok, readJson, toNumber } from "@/lib/http";
import { categorize, describeProduct, parseBrands } from "@/lib/catalog";
import { listAllProducts, toAdminProduct, type AdminProduct, type ProductRow } from "@/lib/products";
import { CATEGORY_MAP, type CategorySlug } from "@/lib/site";
import { MAX_PRODUCT_IMAGES } from "@/lib/storage";

export async function GET(req: Request) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);

  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const category = (searchParams.get("category") || "").trim();
    const brand = (searchParams.get("brand") || "").trim().toLowerCase();
    const status = (searchParams.get("status") || "").trim();
    const sort = (searchParams.get("sort") || "").trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limitRaw = parseInt(searchParams.get("limit") || "25", 10) || 25;
    const limit = Math.min(5000, Math.max(1, limitRaw));

    const all = (await listAllProducts(false)).map(toAdminProduct);
    const active = all.filter((p) => p.isActive);
    const summary = {
      skus: active.length,
      units: active.reduce((s, p) => s + Math.max(0, p.stock), 0),
      value: active.reduce((s, p) => s + Math.max(0, p.stock) * p.cost, 0),
      low: active.filter((p) => p.status === "low").length,
      out: active.filter((p) => p.status === "out").length,
      inactive: all.filter((p) => !p.isActive).length,
    };

    const tokens = q.split(/\s+/).filter(Boolean);
    let items: AdminProduct[] = all.filter((p) => {
      if (category && p.category !== category) return false;
      if (brand && !p.brands.some((b) => b.toLowerCase() === brand)) return false;
      if (status === "inactive") {
        if (p.isActive) return false;
      } else if (status === "active") {
        if (!p.isActive) return false;
      } else if (status && p.status !== status) {
        return false;
      }
      if (tokens.length) {
        const h = `${p.name} ${p.sku} ${p.brands.join(" ")} ${p.categoryName}`.toLowerCase();
        if (!tokens.every((t) => h.includes(t))) return false;
      }
      return true;
    });

    if (sort === "stock-asc") items.sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name));
    else if (sort === "stock-desc") items.sort((a, b) => b.stock - a.stock || a.name.localeCompare(b.name));
    else if (sort === "price-desc") items.sort((a, b) => b.cost - a.cost);
    else if (sort === "name-desc") items.sort((a, b) => b.name.localeCompare(a.name));
    else if (sort === "newest") items.sort((a, b) => b.id - a.id);
    else if (sort === "value-desc") items.sort((a, b) => b.value - a.value);
    else items.sort((a, b) => a.name.localeCompare(b.name));

    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, pages);
    const paged = items.slice((safePage - 1) * limit, safePage * limit);

    // Brand list from all products for the filter select.
    const brandSet = new Set<string>();
    all.forEach((p) => p.brands.forEach((b) => brandSet.add(b)));

    return ok({
      items: paged,
      total,
      page: safePage,
      pages,
      limit,
      summary,
      brands: [...brandSet].sort((a, b) => a.localeCompare(b)),
    });
  } catch (err) {
    console.error("admin products list failed", err);
    return fail("Could not load stock.", 500);
  }
}

export async function POST(req: Request) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);

  const body = await readJson<Record<string, unknown>>(req);
  const sku = cleanText(body?.sku, 60);
  const name = cleanText(body?.name, 200);
  if (!sku) return fail("Product ID / SKU is required.");
  if (!name) return fail("Product name is required.");

  const brandsRaw = parseBrands(cleanText(body?.brands, 200) || cleanText(body?.brand, 80) || "Others");
  const brands = brandsRaw.length ? brandsRaw.join(", ") : "Others";
  const brand = brandsRaw[0] || "Others";
  const categoryInput = cleanText(body?.category, 40);
  const category = (
    categoryInput && CATEGORY_MAP[categoryInput] ? categoryInput : categorize(name)
  ) as CategorySlug;
  const unit = (cleanText(body?.unit, 12) || "PCS").toUpperCase();
  const stock = toNumber(body?.stock, 0);
  if (!Number.isInteger(stock) || stock < 0) return fail("Stock quantity must be a whole number above or equal to zero.");
  const cost = Math.max(0, toNumber(body?.cost, 0));
  const sellingPrice = Math.max(0, toNumber(body?.sellingPrice, 0));
  const description = cleanText(body?.description, 2000) || describeProduct(name, brand, category);
  let imageList: string[] = [];
  if (Array.isArray(body?.imageUrls)) {
    if (body.imageUrls.length > MAX_PRODUCT_IMAGES) {
      return fail(`You can keep up to ${MAX_PRODUCT_IMAGES} photos for one product.`);
    }
    for (const raw of body.imageUrls) {
      if (typeof raw !== "string") continue;
      const url = cleanText(raw, 500);
      if (!url) continue;
      if (!/^(https?:\/\/|\/)/.test(url)) return fail("Image links must start with http(s):// or /.");
      if (!imageList.includes(url)) imageList.push(url);
    }
  } else {
    const single = cleanText(body?.imageUrl, 500);
    if (single && !/^(https?:\/\/|\/)/.test(single)) return fail("Image URL must start with http(s):// or /.");
    if (single) imageList = [single];
  }
  const imageUrl = imageList[0] || "";
  const imagesJson = JSON.stringify(imageList.slice(1));
  const isActive = body?.isActive === undefined ? 1 : body.isActive ? 1 : 0;

  const db = await getDb();
  try {
    const dup = await db.get<{ id: number }>("SELECT id FROM products WHERE sku = ? COLLATE NOCASE", sku);
    if (dup) {
      // Same ID / SKU: add the new quantity to the stock that is already in the app.
      await db.run(
        "UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?",
        stock,
        dup.id,
      );
      const updated = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", dup.id);
      if (!updated) return fail("Could not add stock to the existing product.", 500);
      return ok({
        product: toAdminProduct(updated),
        addedToExisting: true,
        message: `ID ${updated.sku} already exists. Added ${stock} to stock. New stock: ${Number(updated.stock) || 0}.`,
      });
    }
    const res = await db.run(
      `INSERT INTO products (sku, name, description, brand, brands, category, unit, stock, cost, selling_price, image_url, images, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      sku,
      name,
      description,
      brand,
      brands,
      category,
      unit,
      stock,
      cost,
      sellingPrice,
      imageUrl,
      imagesJson,
      isActive,
    );
    const created = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", Number(res.lastInsertRowid));
    if (!created) return fail("Could not add the product.", 500);
    return ok({ product: toAdminProduct(created), addedToExisting: false }, { status: 201 });
  } catch (err) {
    console.error("create product failed", err);
    return fail("Could not add the product.", 500);
  }
}
