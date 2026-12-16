import { getAdminUser } from "@/lib/auth";
import { stockTemplateWorkbook } from "@/lib/excel";
import { fail } from "@/lib/http";

export async function GET() {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  try {
    const bytes = stockTemplateWorkbook();
    return new Response(bytes, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="bright-light-stock-template.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("template failed", err);
    return fail("Could not create the template.", 500);
  }
}
