import { getAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { cleanText, fail, ok, readJson, toNumber } from "@/lib/http";
import { categorize, describeProduct, parseBrands } from "@/lib/catalog";
import { getAdminProduct, getProductRow, storedImagesFor, toAdminProduct } from "@/lib/products";
import { getFileBucket, imageKeyFromUrl, MAX_PRODUCT_IMAGES } from "@/lib/storage";
import { CATEGORY_MAP, type CategorySlug } from "@/lib/site";
import type { ProductRow } from "@/lib/products";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const { id } = await ctx.params;
  const product = await getAdminProduct(Number(id));
  if (!product) return fail("Product not found.", 404);
  return ok({ product });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const { id } = await ctx.params;
  const existing = await getProductRow(Number(id));
  if (!existing) return fail("Product not found.", 404);

  const body = (await readJson<Record<string, unknown>>(req)) ?? {};
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);

  const sku = has("sku") ? cleanText(body.sku, 60) : existing.sku;
  const name = has("name") ? cleanText(body.name, 200) : existing.name;
  if (!sku) return fail("Product ID / SKU is required.");
  if (!name) return fail("Product name is required.");

  let brands = existing.brands;
  if (has("brands") || has("brand")) {
    const list = parseBrands(cleanText(body.brands, 200) || cleanText(body.brand, 80));
    brands = list.length ? list.join(", ") : "Others";
  }
  const brand = brands.split(",")[0].trim() || "Others";

  let category = existing.category;
  if (has("category")) {
    const c = cleanText(body.category, 40);
    category = c && CATEGORY_MAP[c] ? c : categorize(name);
  } else if (has("name")) {
    // keep an explicitly chosen category, so only auto-categorise when the old one looks stale
    void name;
  }
  const unit = has("unit") ? (cleanText(body.unit, 12) || "PCS").toUpperCase() : existing.unit;
  const stock = has("stock") ? Math.trunc(toNumber(body.stock, existing.stock)) : Number(existing.stock);
  const cost = has("cost") ? Math.max(0, toNumber(body.cost, existing.cost)) : Number(existing.cost);
  const sellingPrice = has("sellingPrice")
    ? Math.max(0, toNumber(body.sellingPrice, existing.selling_price))
    : Number(existing.selling_price);
  const description = has("description")
    ? cleanText(body.description, 2000) || describeProduct(name, brand, category as CategorySlug)
    : existing.description;
  const existingImages = storedImagesFor(existing);
  let nextImages: string[];
  if (Array.isArray(body.imageUrls)) {
    if (body.imageUrls.length > MAX_PRODUCT_IMAGES) {
      return fail(`You can keep up to ${MAX_PRODUCT_IMAGES} photos for one product.`);
    }
    const cleaned: string[] = [];
    for (const raw of body.imageUrls) {
      if (typeof raw !== "string") continue;
      const url = cleanText(raw, 500);
      if (!url) continue;
      if (!/^(https?:\/\/|\/)/.test(url)) return fail("Image links must start with http(s):// or /.");
      if (!cleaned.includes(url)) cleaned.push(url);
    }
    nextImages = cleaned;
  } else if (has("imageUrl")) {
    const url = cleanText(body.imageUrl, 500);
    if (url && !/^(https?:\/\/|\/)/.test(url)) return fail("Image URL must start with http(s):// or /.");
    nextImages = url ? [url, ...existingImages.filter((u) => u !== url)] : [];
  } else {
    nextImages = existingImages;
  }
  const imageUrl = nextImages[0] || "";
  const imagesJson = JSON.stringify(nextImages.slice(1));
  const isActive = has("isActive") ? (body.isActive ? 1 : 0) : existing.is_active;

  const db = await getDb();
  try {
    if (sku.toLowerCase() !== existing.sku.toLowerCase()) {
      const dup = await db.get<{ id: number }>(
        "SELECT id FROM products WHERE sku = ? COLLATE NOCASE AND id != ?",
        sku,
        existing.id,
      );
      if (dup) return fail(`A product with ID ${sku} already exists.`, 409);
    }
    await db.run(
      `UPDATE products SET sku = ?, name = ?, description = ?, brand = ?, brands = ?, category = ?, unit = ?, stock = ?, cost = ?, selling_price = ?, image_url = ?, images = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`,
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
      existing.id,
    );
    const updated = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", existing.id);
    if (!updated) return fail("Product not found.", 404);
    // Remove uploaded photo files that were replaced or cleared.
    const bucket = getFileBucket();
    for (const oldUrl of existingImages) {
      if (nextImages.includes(oldUrl)) continue;
      const oldKey = imageKeyFromUrl(oldUrl);
      if (oldKey && bucket) {
        try {
          await bucket.delete(oldKey);
        } catch (err) {
          console.error("delete old product photo failed", err);
        }
      }
    }
    return ok({ product: toAdminProduct(updated) });
  } catch (err) {
    console.error("update product failed", err);
    return fail("Could not update the product.", 500);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const { id } = await ctx.params;
  const existing = await getProductRow(Number(id));
  if (!existing) return fail("Product not found.", 404);
  try {
    const db = await getDb();
    await db.run("DELETE FROM products WHERE id = ?", existing.id);
    return ok({ ok: true });
  } catch (err) {
    console.error("delete product failed", err);
    return fail("Could not delete the product. It may be used on an invoice.", 500);
  }
}
