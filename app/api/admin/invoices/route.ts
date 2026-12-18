import { getAdminUser } from "@/lib/auth";
import { cleanText, fail, ok, readJson, toNumber } from "@/lib/http";
import { createInvoice, listInvoices } from "@/lib/invoices";

export async function GET(req: Request) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get("limit") || "200", 10) || 200));
    const items = await listInvoices(limit);
    const summary = {
      count: items.length,
      total: items.reduce((s, i) => s + Number(i.total), 0),
      returned: items.reduce((s, i) => s + Number(i.returned_count || 0), 0),
    };
    return ok({ items, summary });
  } catch (err) {
    console.error("invoices list failed", err);
    return fail("Could not load invoices.", 500);
  }
}

export async function POST(req: Request) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const body = await readJson<Record<string, unknown>>(req);
  if (!body || !Array.isArray(body.items)) return fail("Add at least one product to the invoice.");

  const items = (body.items as Record<string, unknown>[]).map((it) => ({
    productId: Number(it.productId),
    quantity: Math.trunc(toNumber(it.quantity, 0)),
    unitPrice: toNumber(it.unitPrice, NaN),
  }));

  try {
    const result = await createInvoice({
      customerName: cleanText(body.customerName, 100) || "Walk-in customer",
      customerPhone: cleanText(body.customerPhone, 30),
      customerEmail: cleanText(body.customerEmail, 120),
      discount: Math.max(0, toNumber(body.discount, 0)),
      notes: cleanText(body.notes, 1000),
      withVat: body.withVat === true || body.vatRate === 5,
      items,
      createdBy: user.id,
    });
    return ok(result, { status: 201 });
  } catch (err) {
    return fail((err as Error).message || "Could not create the invoice.", 400);
  }
}
