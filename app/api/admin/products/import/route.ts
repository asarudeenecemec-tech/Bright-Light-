import { getAdminUser } from "@/lib/auth";
import { importStockWorkbook } from "@/lib/excel";
import { fail, ok } from "@/lib/http";

export async function POST(req: Request) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail("Choose an Excel file (.xlsx, .xls) or a CSV file.");
    if (file.size === 0) return fail("The file is empty.");
    if (file.size > 12 * 1024 * 1024) return fail("The file is too large. Use a file under 12 MB.");
    const filename = file.name || "stock.xlsx";
    if (!/\.(xlsx|xls|csv)$/i.test(filename)) return fail("Only .xlsx, .xls and .csv files are supported.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await importStockWorkbook(bytes, filename);
    return ok({ result });
  } catch (err) {
    console.error("stock import failed", err);
    return fail((err as Error).message || "Could not read the Excel file.", 400);
  }
}
