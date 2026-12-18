import { createSession, verifyPassword } from "@/lib/auth";
import { ensureGuestAccount, getDb } from "@/lib/db";
import { cleanText, fail, ok, readJson } from "@/lib/http";

export async function POST(req: Request) {
  const body = await readJson<{ username?: string; password?: string }>(req);
  const username = cleanText(body?.username, 60);
  const password = String(body?.password ?? "");
  if (!username || !password) return fail("Enter your username and password.");
  try {
    const db = await getDb();
    if (username.toLowerCase() === "guest") await ensureGuestAccount(db);
    const row = await db.get<{
      id: number;
      username: string;
      name: string;
      email: string;
      phone: string;
      role: string;
      password_hash: string;
    }>(
      "SELECT id, username, name, email, phone, role, password_hash FROM users WHERE username = ? COLLATE NOCASE",
      username,
    );
    if (!row || !verifyPassword(password, row.password_hash)) {
      return fail("The username or password is not correct.", 401);
    }
    await createSession(Number(row.id));
    return ok({
      user: {
        id: Number(row.id),
        username: row.username,
        name: row.name,
        email: row.email,
        phone: row.phone,
        role: row.role,
      },
    });
  } catch (err) {
    console.error("login failed", err);
    return fail("Could not sign in now. Please try again.", 500);
  }
}
