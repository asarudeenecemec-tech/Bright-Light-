import { getAdminUser, hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { countEnquiriesByUser } from "@/lib/enquiries";
import { cleanText, fail, ok, readJson } from "@/lib/http";

export async function GET() {
  const user = await getAdminUser();
  if (!user) return fail("Admin sign-in required.", 401);
  try {
    const db = await getDb();
    const rows = (await db.all(
      `SELECT u.id, u.username, u.name, u.email, u.phone, u.role, u.created_at
         FROM users u
         ORDER BY CASE WHEN u.role = 'admin' THEN 0 ELSE 1 END, u.created_at DESC`,
    )) as unknown as {
      id: number;
      username: string;
      name: string;
      email: string;
      phone: string;
      role: string;
      created_at: string;
    }[];
    const enquiryCounts = await countEnquiriesByUser();
    return ok({
      items: rows.map((r) => ({ ...r, id: Number(r.id), enquiry_count: enquiryCounts.get(Number(r.id)) ?? 0 })),
    });
  } catch (err) {
    console.error("users list failed", err);
    return fail("Could not load users.", 500);
  }
}

export async function POST(req: Request) {
  const admin = await getAdminUser();
  if (!admin) return fail("Admin sign-in required.", 401);
  const body = await readJson<Record<string, unknown>>(req);
  const name = cleanText(body?.name, 80);
  const username = cleanText(body?.username, 40).toLowerCase();
  const email = cleanText(body?.email, 120).toLowerCase();
  const phone = cleanText(body?.phone, 30);
  const password = String(body?.password ?? "");
  const role = body?.role === "admin" ? "admin" : "customer";

  if (name.length < 2) return fail("Enter the user's full name.");
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) return fail("Username must be 3 to 30 characters (letters, numbers, . _ -).");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");
  if (password.length < 6) return fail("Password must be at least 6 characters.");

  const db = await getDb();
  const dup = await db.get<{ id: number }>(
    "SELECT id FROM users WHERE username = ? COLLATE NOCASE OR (email != '' AND lower(email) = lower(?))",
    username,
    email,
  );
  if (dup) return fail("That username or email already exists.", 409);

  try {
    const res = await db.run(
      "INSERT INTO users (username, password_hash, name, email, phone, role) VALUES (?, ?, ?, ?, ?, ?)",
      username,
      hashPassword(password),
      name,
      email,
      phone,
      role,
    );
    return ok(
      {
        user: { id: Number(res.lastInsertRowid), username, name, email, phone, role, createdAt: new Date().toISOString() },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("create user failed", err);
    return fail("Could not add the user.", 500);
  }
}
