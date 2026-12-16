import { getAdminUser } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { findInvoiceDetailByNo } from "@/lib/invoices";

export async function GET(req: Request) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const { searchParams } = new URL(req.url);
  const no = (searchParams.get("no") || "").trim();
  if (!no) return fail("Enter an invoice number.");
  const detail = await findInvoiceDetailByNo(no);
  if (!detail) return fail(`No invoice found with number ${no}.`, 404);
  return ok(detail);
}
