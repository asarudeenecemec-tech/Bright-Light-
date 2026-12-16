import { getAdminUser, hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { fail, ok, readJson } from "@/lib/http";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const admin = await getAdminUser();
  if (!admin) return fail("Admin sign-in required.", 401);
  const { id } = await ctx.params;
  const targetId = Number(id);
  const db = await getDb();
  const target = await db.get<{ id: number; role: string }>("SELECT id, role FROM users WHERE id = ?", targetId);
  if (!target) return fail("User not found.", 404);

  const body = (await readJson<Record<string, unknown>>(req)) ?? {};
  const password = body.password !== undefined ? String(body.password) : "";
  const role = body.role === "admin" ? "admin" : body.role === "customer" ? "customer" : null;

  if (role === "customer" && target.role === "admin") {
    if (targetId === admin.id) return fail("You cannot remove your own admin access.");
    const admins = await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'");
    if (Number(admins?.c ?? 0) <= 1) return fail("At least one admin account is required.");
  }

  if (password) {
    if (password.length < 6) return fail("Password must be at least 6 characters.");
    await db.run("UPDATE users SET password_hash = ? WHERE id = ?", hashPassword(password), targetId);
  }
  if (role) await db.run("UPDATE users SET role = ? WHERE id = ?", role, targetId);
  return ok({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const admin = await getAdminUser();
  if (!admin) return fail("Admin sign-in required.", 401);
  const { id } = await ctx.params;
  const targetId = Number(id);
  if (targetId === admin.id) return fail("You cannot delete your own account.");
  const db = await getDb();
  const target = await db.get<{ id: number; role: string }>("SELECT id, role FROM users WHERE id = ?", targetId);
  if (!target) return fail("User not found.", 404);
  if (target.role === "admin") {
    const admins = await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'admin'");
    if (Number(admins?.c ?? 0) <= 1) return fail("At least one admin account is required.");
  }
  await db.run("DELETE FROM users WHERE id = ?", targetId);
  return ok({ ok: true });
}
