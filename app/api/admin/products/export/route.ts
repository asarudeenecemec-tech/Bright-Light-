import { getAdminUser } from "@/lib/auth";
import { exportStockWorkbook } from "@/lib/excel";
import { fail } from "@/lib/http";

export async function GET() {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  try {
    const bytes = await exportStockWorkbook();
    const date = new Date().toISOString().slice(0, 10);
    return new Response(bytes, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="bright-light-stock-${date}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("stock export failed", err);
    return fail("Could not export stock.", 500);
  }
}
