import { getAdminUser } from "@/lib/auth";
import { fail } from "@/lib/http";
import {
  exportAllReportsWorkbook,
  exportCustomersWorkbook,
  exportEnquiriesWorkbook,
  exportInvoicesWorkbook,
  exportReturnsWorkbook,
} from "@/lib/reports";

type Ctx = { params: Promise<{ type: string }> };

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export async function GET(req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const { type } = await ctx.params;
  const date = new Date().toISOString().slice(0, 10);
  const { searchParams } = new URL(req.url);
  try {
    let bytes: Uint8Array<ArrayBuffer>;
    let filename: string;
    switch (type) {
      case "all":
        bytes = await exportAllReportsWorkbook();
        filename = `bright-light-all-reports-${date}.xlsx`;
        break;
      case "invoices":
        bytes = await exportInvoicesWorkbook();
        filename = `bright-light-invoices-${date}.xlsx`;
        break;
      case "returns":
        bytes = await exportReturnsWorkbook();
        filename = `bright-light-returns-${date}.xlsx`;
        break;
      case "enquiries":
        bytes = await exportEnquiriesWorkbook({
          status: searchParams.get("status") || "",
          q: searchParams.get("q") || "",
        });
        filename = `bright-light-enquiries-${date}.xlsx`;
        break;
      case "customers":
        bytes = await exportCustomersWorkbook();
        filename = `bright-light-customers-${date}.xlsx`;
        break;
      default:
        return fail("Unknown report type.", 404);
    }
    return new Response(bytes, {
      headers: {
        "Content-Type": XLSX_TYPE,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("report export failed", err);
    return fail("Could not create the report.", 500);
  }
}
