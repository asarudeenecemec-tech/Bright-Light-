import { SHOP } from "./site";

export type NotifyResult = { ok: boolean; skipped: boolean; detail: string };

type EnquiryLike = {
  id: number;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  message: string;
  product_name: string;
  status?: string;
};

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export function whatsappConfigured(): boolean {
  return Boolean(process.env.SENT_API_KEY && process.env.SENT_PROJECT_ID);
}

export async function sendEmail(to: string, subject: string, text: string): Promise<NotifyResult> {
  if (!process.env.RESEND_API_KEY) {
    return { ok: false, skipped: true, detail: "Email is not set up. Add RESEND_API_KEY to send email." };
  }
  if (!to) return { ok: false, skipped: true, detail: "No email address." };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || `${SHOP.name} <onboarding@resend.dev>`,
        to: [to],
        subject,
        text,
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, skipped: false, detail: `Email failed (${res.status}). ${body.slice(0, 160)}` };
    }
    return { ok: true, skipped: false, detail: "Email sent." };
  } catch (err) {
    return { ok: false, skipped: false, detail: `Email failed. ${(err as Error).message}` };
  }
}

export async function sendWhatsApp(to: string, message: string): Promise<NotifyResult> {
  if (!whatsappConfigured()) {
    return {
      ok: false,
      skipped: true,
      detail: "WhatsApp is not set up. Add SENT_API_KEY and SENT_PROJECT_ID to send WhatsApp.",
    };
  }
  const digits = to.replace(/[^\d]/g, "");
  if (digits.length < 8) return { ok: false, skipped: true, detail: "No valid WhatsApp number." };
  try {
    const res = await fetch("https://api.sent.dm/v1/messages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SENT_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        projectId: process.env.SENT_PROJECT_ID,
        to: digits,
        channel: "whatsapp",
        message,
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      return { ok: false, skipped: false, detail: `WhatsApp failed (${res.status}). ${body.slice(0, 160)}` };
    }
    return { ok: true, skipped: false, detail: "WhatsApp message sent." };
  } catch (err) {
    return { ok: false, skipped: false, detail: `WhatsApp failed. ${(err as Error).message}` };
  }
}

export function enquiryReceivedText(e: EnquiryLike): string {
  return [
    `Hello ${e.name},`,
    "",
    `Thank you for your enquiry at ${SHOP.name}. We received it and our team will reply soon.`,
    "",
    `Item: ${e.product_name || "General enquiry"}`,
    `Your message: ${e.message}`,
    e.id ? `Reference: ENQ-${String(e.id).padStart(4, "0")}` : "",
    "",
    `${SHOP.name}`,
    `${SHOP.address}`,
    `Phone: ${SHOP.phone}`,
  ]
    .filter(Boolean)
    .join("\n");
}

const STATUS_LINES: Record<string, string> = {
  new: "We received your enquiry and will get back to you shortly.",
  contacted: "Our team has reviewed your enquiry and will contact you soon.",
  available: "Good news — the item you asked about is available at the shop.",
  ready: "Good news — your item is ready. Please collect it from our store.",
  completed: "Your enquiry is complete. Thank you for shopping with us.",
  closed: "Your enquiry is now closed. Thank you for visiting us.",
};

export function enquiryUpdateText(e: EnquiryLike): string {
  const line = STATUS_LINES[e.status || "contacted"] || STATUS_LINES.contacted;
  return [
    `Hello ${e.name},`,
    "",
    `Update from ${SHOP.name}: ${line}`,
    "",
    `Item: ${e.product_name || "General enquiry"}`,
    e.id ? `Reference: ENQ-${String(e.id).padStart(4, "0")}` : "",
    "",
    `${SHOP.address}`,
    `Phone: ${SHOP.phone}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function sendEnquiryUpdate(e: EnquiryLike): Promise<{ email: NotifyResult; whatsapp: NotifyResult }> {
  const subject = `Update on your enquiry — ${SHOP.name}`;
  const body = enquiryUpdateText(e);
  const [email, whatsapp] = await Promise.all([
    sendEmail(e.email, subject, body),
    sendWhatsApp(e.whatsapp || e.phone, body),
  ]);
  return { email, whatsapp };
}

export async function sendEnquiryAcknowledgement(e: EnquiryLike): Promise<{ email: NotifyResult; whatsapp: NotifyResult }> {
  const subject = `We received your enquiry — ${SHOP.name}`;
  const body = enquiryReceivedText(e);
  const [email, whatsapp] = await Promise.all([
    sendEmail(e.email, subject, body),
    sendWhatsApp(e.whatsapp || e.phone, body),
  ]);
  return { email, whatsapp };
}
