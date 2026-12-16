import { getAdminUser } from "@/lib/auth";
import { fail } from "@/lib/http";
import { getInvoiceDetailById } from "@/lib/invoices";
import { buildInvoicePdf } from "@/lib/invoice-pdf";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const { id } = await ctx.params;
  try {
    const detail = await getInvoiceDetailById(Number(id));
    if (!detail) return fail("Invoice not found.", 404);
    const pdf = buildInvoicePdf(detail);
    const safeNo = detail.invoice.invoice_no.replace(/[^A-Za-z0-9_-]/g, "");
    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeNo}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("invoice pdf failed", err);
    return fail("Could not create the invoice PDF.", 500);
  }
}
