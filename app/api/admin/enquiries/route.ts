import { getAdminUser } from "@/lib/auth";
import { listEnquiries } from "@/lib/enquiries";
import { fail, ok } from "@/lib/http";

const STATUSES = ["new", "contacted", "available", "ready", "completed", "closed"];

export async function GET(req: Request) {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  try {
    const { searchParams } = new URL(req.url);
    const status = (searchParams.get("status") || "").trim();
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const all = await listEnquiries(500);
    const counts: Record<string, number> = { all: all.length };
    STATUSES.forEach((s) => (counts[s] = 0));
    all.forEach((e) => (counts[e.status] = (counts[e.status] || 0) + 1));
    let items = all;
    if (status && status !== "all") items = items.filter((e) => e.status === status);
    if (q) {
      items = items.filter((e) =>
        `${e.name} ${e.email} ${e.phone} ${e.whatsapp} ${e.product_name} ${e.message} ${e.username || ""}`
          .toLowerCase()
          .includes(q),
      );
    }
    return ok({ items, counts, statuses: STATUSES, serverTime: new Date().toISOString() });
  } catch (err) {
    console.error("enquiries list failed", err);
    return fail("Could not load enquiries.", 500);
  }
}
