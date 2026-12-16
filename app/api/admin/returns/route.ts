import { getAdminUser } from "@/lib/auth";
import { cleanText, fail, ok, readJson, toNumber } from "@/lib/http";
import { createReturn, listReturns } from "@/lib/invoices";

export async function GET() {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  try {
    return ok({ items: await listReturns(100) });
  } catch (err) {
    console.error("returns list failed", err);
    return fail("Could not load returns.", 500);
  }
}

export async function POST(req: Request) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return fail("Invalid request.");
  try {
    const result = await createReturn({
      invoiceNo: cleanText(body.invoiceNo, 40),
      invoiceItemId: Number(body.invoiceItemId),
      quantity: Math.trunc(toNumber(body.quantity, 0)),
      unitPrice: toNumber(body.unitPrice, NaN),
      reason: cleanText(body.reason, 300),
      createdBy: user.id,
    });
    return ok({ ...result, message: `Returned ${result.refund.toFixed(2)} AED. Stock is back in for ${result.productName}.` }, { status: 201 });
  } catch (err) {
    return fail((err as Error).message || "Could not process the return.", 400);
  }
}
