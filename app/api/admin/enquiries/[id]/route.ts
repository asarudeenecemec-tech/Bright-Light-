import { getAdminUser } from "@/lib/auth";
import { getEnquiryById, updateEnquiry } from "@/lib/enquiries";
import { cleanText, fail, ok, readJson } from "@/lib/http";

const STATUSES = ["new", "contacted", "available", "ready", "completed", "closed"];
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const { id } = await ctx.params;
  const existing = await getEnquiryById(Number(id));
  if (!existing) return fail("Enquiry not found.", 404);

  const body = (await readJson<Record<string, unknown>>(req)) ?? {};
  const status = body.status !== undefined ? cleanText(body.status, 20) : existing.status;
  if (!STATUSES.includes(status)) return fail("Choose a valid enquiry status.");
  const adminNote = body.adminNote !== undefined ? cleanText(body.adminNote, 1500) : existing.admin_note;

  const updated = await updateEnquiry(existing.id, status, adminNote);
  return ok({ enquiry: updated });
}
