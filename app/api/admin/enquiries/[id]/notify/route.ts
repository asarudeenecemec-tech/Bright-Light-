import { getAdminUser } from "@/lib/auth";
import { getEnquiryById, updateEnquiryStatus } from "@/lib/enquiries";
import { fail, ok, readJson } from "@/lib/http";
import { sendEnquiryUpdate } from "@/lib/notify";

const STATUSES = ["new", "contacted", "available", "ready", "completed", "closed"];
type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  const { id } = await ctx.params;
  const existing = await getEnquiryById(Number(id));
  if (!existing) return fail("Enquiry not found.", 404);

  const body = (await readJson<{ status?: string }>(req)) ?? {};
  const newStatus = body.status && STATUSES.includes(body.status) ? body.status : existing.status;
  if (newStatus !== existing.status) {
    await updateEnquiryStatus(existing.id, newStatus);
  }
  const notifications = await sendEnquiryUpdate({ ...existing, status: newStatus });
  const updated = await getEnquiryById(existing.id);
  const anySent = notifications.email.ok || notifications.whatsapp.ok;
  return ok({
    enquiry: updated,
    notifications,
    sent: anySent,
    message: anySent
      ? "Notification sent. Check the result for each channel."
      : "Nothing was sent. Email and WhatsApp need their keys in settings. Enquiry status was saved.",
  });
}
