import { getAdminUser } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { getInvoiceDetailById } from "@/lib/invoices";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const { id } = await ctx.params;
  const detail = await getInvoiceDetailById(Number(id));
  if (!detail) return fail("Invoice not found.", 404);
  return ok(detail);
}
