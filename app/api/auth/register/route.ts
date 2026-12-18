import { fail } from "@/lib/http";

// Customer login is read-only for now. New customer registration is closed.
export async function POST() {
  return fail("New customer registration is closed for now. Please sign in with the guest account.", 403);
}
