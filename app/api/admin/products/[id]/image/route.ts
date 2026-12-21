import { getAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { fail, ok } from "@/lib/http";
import { getProductRow, storedImagesFor, toAdminProduct, type ProductRow } from "@/lib/products";
import {
  detectImageType,
  getFileBucket,
  IMAGE_TYPES,
  imageKeyFromUrl,
  MAX_IMAGE_BYTES,
  MAX_PRODUCT_IMAGES,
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

  let rawFiles: FormDataEntryValue[] = [];
  try {
    const form = await req.formData();
    rawFiles = [...form.getAll("files"), ...form.getAll("file")];
  } catch {
    return fail("Choose photos to upload.");
  }
  const files = rawFiles.filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return fail("Choose at least one photo to upload.");

  const existingImages = storedImagesFor(existing);
  if (existingImages.length + files.length > MAX_PRODUCT_IMAGES) {
    return fail(`You can keep up to ${MAX_PRODUCT_IMAGES} photos for one product.`);
  }

  const prepared: { bytes: Uint8Array; contentType: string; ext: string }[] = [];
  for (const file of files) {
    if (file.size > MAX_IMAGE_BYTES) {
      return fail(`"${file.name}" is too large. Use photos under 5 MB each.`);
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = detectImageType(bytes);
    if (!contentType || !IMAGE_TYPES[contentType]) {
      return fail(`"${file.name}" is not a supported photo. Use JPG, PNG, WEBP, GIF or AVIF.`);
    }
    prepared.push({ bytes, contentType, ext: IMAGE_TYPES[contentType] });
  }

  const uploadedKeys: string[] = [];
  const uploadedUrls: string[] = [];
  try {
    for (const item of prepared) {
      const key = `products/${existing.id}/${crypto.randomUUID()}.${item.ext}`;
      await bucket.put(key, item.bytes, { httpMetadata: { contentType: item.contentType } });
      uploadedKeys.push(key);
      uploadedUrls.push(`/api/images/${key}`);
    }

    const next = [...existingImages, ...uploadedUrls];
    const db = await getDb();
    await db.run(
      "UPDATE products SET image_url = ?, images = ?, updated_at = datetime('now') WHERE id = ?",
      next[0] || "",
      JSON.stringify(next.slice(1)),
      existing.id,
    );
    const updated = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", existing.id);
    if (!updated) return fail("Product not found.", 404);
    return ok({ product: toAdminProduct(updated), uploaded: uploadedUrls.length });
  } catch (err) {
    console.error("upload product photo failed", err);
    for (const key of uploadedKeys) {
      try {
        await bucket.delete(key);
      } catch {
        // ignore cleanup errors
      }
    }
    return fail("Could not save the photos. Please try again.", 500);
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);

  const { id } = await ctx.params;
  const existing = await getProductRow(Number(id));
  if (!existing) return fail("Product not found.", 404);

  const target = new URL(req.url).searchParams.get("url");
  const existingImages = storedImagesFor(existing);
  const removed = target ? existingImages.filter((u) => u === target) : existingImages;
  if (target && !removed.length) {
    return ok({ product: toAdminProduct(existing) });
  }
  const next = target ? existingImages.filter((u) => u !== target) : [];

  try {
    const bucket = getFileBucket();
    for (const url of removed) await deleteStoredImage(bucket, url);
    const db = await getDb();
    await db.run(
      "UPDATE products SET image_url = ?, images = ?, updated_at = datetime('now') WHERE id = ?",
      next[0] || "",
      JSON.stringify(next.slice(1)),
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
