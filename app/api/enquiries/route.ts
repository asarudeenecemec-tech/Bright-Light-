import { getCurrentUser, isGuestUser } from "@/lib/auth";
import { createEnquiry } from "@/lib/enquiries";
import { cleanText, fail, ok, readJson } from "@/lib/http";
import { sendEnquiryAcknowledgement } from "@/lib/notify";
import { getProductRow } from "@/lib/products";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in to send an enquiry.", 401);
  if (isGuestUser(user)) return fail("The guest login is read-only. You cannot send new enquiries for now.", 403);

  const body = await readJson<Record<string, unknown>>(req);
  const name = cleanText(body?.name, 80) || user.name;
  const email = (cleanText(body?.email, 120) || user.email).toLowerCase();
  const whatsapp = cleanText(body?.whatsapp, 30) || user.phone;
  const message = cleanText(body?.message, 1500);
  const productIdRaw = Number(body?.productId);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address so we can update you.");
  if (whatsapp.replace(/\D/g, "").length < 8) return fail("Enter a valid WhatsApp number so we can update you.");
  if (message.length < 5) return fail("Tell us what you need. Add a short message.");

  let productId: number | null = null;
  let productName = cleanText(body?.productName, 200) || "General enquiry";
  if (Number.isFinite(productIdRaw) && productIdRaw > 0) {
    const product = await getProductRow(productIdRaw);
    if (!product) return fail("That product is not in the catalogue.", 404);
    productId = Number(product.id);
    productName = product.name;
  }

  try {
    const saved = await createEnquiry({
      userId: user.id,
      productId,
      productName,
      name,
      email,
      phone: whatsapp,
      whatsapp,
      message,
    });
    const id = saved.id;

    // Best-effort acknowledgement. The enquiry is saved even if email/WhatsApp is not configured.
    const notifications = await sendEnquiryAcknowledgement({
      id,
      name,
      email,
      phone: whatsapp,
      whatsapp,
      message,
      product_name: productName,
    });

    return ok(
      {
        id,
        reference: `ENQ-${String(id).padStart(4, "0")}`,
        message: "Your enquiry is saved. Our team will contact you soon.",
        notifications,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("enquiry failed", err);
    return fail("Could not save your enquiry. Please try again.", 500);
  }
}
