import { getAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { getProductRow, toAdminProduct, type ProductRow } from "@/lib/products";
import {
  detectImageType,
  getFileBucket,
  IMAGE_TYPES,
  imageKeyFromUrl,
  MAX_IMAGE_BYTES,
} from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

async function deleteStoredImage(bucket: ReturnType<typeof getFileBucket>, url: string) {
  const key = imageKeyFromUrl(url);
  if (!bucket || !key) return;
  try {
    await bucket.delete(key);
  } catch (err) {
    console.error("delete old product photo failed", err);
  }
}

export async function POST(req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);

  const { id } = await ctx.params;
  const existing = await getProductRow(Number(id));
  if (!existing) return fail("Product not found.", 404);

  const bucket = getFileBucket();
  if (!bucket) return fail("Photo storage is not ready. Please try again later.", 503);

  let file: FormDataEntryValue | null = null;
  try {
    const form = await req.formData();
    file = form.get("file");
  } catch {
    return fail("Choose a photo to upload.");
  }
  if (!(file instanceof File)) return fail("Choose a photo to upload.");
  if (file.size === 0) return fail("The photo file is empty.");
  if (file.size > MAX_IMAGE_BYTES) return fail("The photo is too large. Use a photo under 5 MB.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = detectImageType(bytes);
  if (!contentType || !IMAGE_TYPES[contentType]) {
    return fail("Only JPG, PNG, WEBP, GIF or AVIF photos are supported.");
  }
  const ext = IMAGE_TYPES[contentType];
  const key = `products/${existing.id}/${crypto.randomUUID()}.${ext}`;

  try {
    await bucket.put(key, bytes, { httpMetadata: { contentType } });
    const previous = existing.image_url;
    if (previous && previous !== `/api/images/${key}`) await deleteStoredImage(bucket, previous);

    const db = await getDb();
    await db.run(
      "UPDATE products SET image_url = ?, updated_at = datetime('now') WHERE id = ?",
      `/api/images/${key}`,
      existing.id,
    );
    const updated = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", existing.id);
    if (!updated) return fail("Product not found.", 404);
    return ok({ product: toAdminProduct(updated) });
  } catch (err) {
    console.error("upload product photo failed", err);
    try {
      await bucket.delete(key);
    } catch {
      // ignore cleanup errors
    }
    return fail("Could not save the photo. Please try again.", 500);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);

  const { id } = await ctx.params;
  const existing = await getProductRow(Number(id));
  if (!existing) return fail("Product not found.", 404);

  try {
    const bucket = getFileBucket();
    if (existing.image_url) await deleteStoredImage(bucket, existing.image_url);
    const db = await getDb();
    await db.run(
      "UPDATE products SET image_url = '', updated_at = datetime('now') WHERE id = ?",
      existing.id,
    );
    const updated = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", existing.id);
    if (!updated) return fail("Product not found.", 404);
    return ok({ product: toAdminProduct(updated) });
  } catch (err) {
    console.error("remove product photo failed", err);
    return fail("Could not remove the photo. Please try again.", 500);
  }
}
