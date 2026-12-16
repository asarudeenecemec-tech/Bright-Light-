import { createSession, hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { cleanText, fail, ok, readJson } from "@/lib/http";

export async function POST(req: Request) {
  const body = await readJson<Record<string, unknown>>(req);
  const name = cleanText(body?.name, 80);
  const username = cleanText(body?.username, 40).toLowerCase();
  const email = cleanText(body?.email, 120).toLowerCase();
  const phone = cleanText(body?.phone, 30);
  const password = String(body?.password ?? "");

  if (name.length < 2) return fail("Enter your full name.");
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) {
    return fail("Username must be 3 to 30 characters. Use letters, numbers, dots, dashes or underscores.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");
  if (phone.replace(/\D/g, "").length < 8) return fail("Enter a valid WhatsApp number.");
  if (password.length < 6) return fail("Password must be at least 6 characters.");

  const db = await getDb();
  const exists = await db.get<{ id: number }>(
    "SELECT id FROM users WHERE username = ? COLLATE NOCASE OR lower(email) = lower(?)",
    username,
    email,
  );
  if (exists) return fail("That username or email is already registered. Please sign in.", 409);

  try {
    const res = await db.run(
      "INSERT INTO users (username, password_hash, name, email, phone, role) VALUES (?, ?, ?, ?, ?, 'customer')",
      username,
      hashPassword(password),
      name,
      email,
      phone,
    );
    const id = Number(res.lastInsertRowid);
    await createSession(id);
    return ok(
      { user: { id, username, name, email, phone, role: "customer" } },
      { status: 201 },
    );
  } catch (err) {
    console.error("register failed", err);
    return fail("Could not create your account now. Please try again.", 500);
  }
}
