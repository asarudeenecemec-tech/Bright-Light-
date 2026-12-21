import { getCurrentUser, hashPassword, isGuestUser, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { cleanText, fail, ok, readJson } from "@/lib/http";

export async function GET() {
  const user = await getCurrentUser();
  return ok({ user });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in to change your profile.", 401);
  if (isGuestUser(user)) return fail("The Guest account is read-only.");

  const body = (await readJson<Record<string, unknown>>(req)) ?? {};
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);

  const name = has("name") ? cleanText(body.name, 80) : user.name;
  const username = has("username") ? cleanText(body.username, 40) : user.username;
  const email = has("email") ? cleanText(body.email, 120).toLowerCase() : user.email;
  const phone = has("phone") ? cleanText(body.phone, 30) : user.phone;
  const currentPassword = String(body.currentPassword ?? "");
  const newPassword = body.newPassword === undefined ? "" : String(body.newPassword ?? "");

  if (name.length < 2) return fail("Enter your full name.");
  if (!/^[a-zA-Z0-9._-]{3,30}$/.test(username)) {
    return fail("Username must be 3 to 30 characters (letters, numbers, . _ -).");
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");
  if (newPassword) {
    if (newPassword.length < 6) return fail("The new password must be at least 6 characters.");
    if (!currentPassword) return fail("Enter your current password to set a new one.");
  }

  const db = await getDb();
  try {
    const dup = await db.get<{ id: number }>(
      "SELECT id FROM users WHERE id != ? AND (username = ? COLLATE NOCASE OR (email != '' AND lower(email) = lower(?)))",
      user.id,
      username,
      email,
    );
    if (dup) return fail("That username or email is already used by another account.", 409);

    if (newPassword) {
      const row = await db.get<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", user.id);
      if (!row || !verifyPassword(currentPassword, row.password_hash)) {
        return fail("The current password is not correct.");
      }
      await db.run(
        "UPDATE users SET username = ?, name = ?, email = ?, phone = ?, password_hash = ? WHERE id = ?",
        username,
        name,
        email,
        phone,
        hashPassword(newPassword),
        user.id,
      );
    } else {
      await db.run(
        "UPDATE users SET username = ?, name = ?, email = ?, phone = ? WHERE id = ?",
        username,
        name,
        email,
        phone,
        user.id,
      );
    }
    const updated = await getCurrentUser();
    return ok({ user: updated });
  } catch (err) {
    console.error("update own profile failed", err);
    return fail("Could not save your profile. Please try again.", 500);
  }
}
