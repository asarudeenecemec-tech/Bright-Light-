import { getAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { fail, ok, readJson } from "@/lib/http";
import { toAdminProduct, type ProductRow } from "@/lib/products";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) return fail("Product not found.", 404);

  const body = await readJson<Record<string, unknown>>(req);
  const delta = body?.delta;
  if (delta !== 1 && delta !== -1) return fail("Stock adjustment must add or remove one unit.");

  try {
    const db = await getDb();
    const result = await db.run(
      `UPDATE products
       SET stock = stock + ?, updated_at = datetime('now')
       WHERE id = ? AND (? = 1 OR stock + ? >= 0)`,
      delta,
      id,
      delta,
      delta,
    );
    if (!result.changes) {
      const current = await db.get<{ id: number; stock: number }>("SELECT id, stock FROM products WHERE id = ?", id);
      if (!current) return fail("Product not found.", 404);
      return fail("Stock cannot go below zero.", 409);
    }

    const updated = await db.get<ProductRow>("SELECT * FROM products WHERE id = ?", id);
    if (!updated) return fail("Product not found.", 404);
    return ok({ product: toAdminProduct(updated) });
  } catch (error) {
    console.error("adjust product stock failed", error);
    return fail("Could not adjust stock.", 500);
  }
}
