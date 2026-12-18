import { cookies } from "next/headers";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb } from "./db";

export const SESSION_COOKIE = "bl_session";
const SESSION_DAYS = 7;

export type SessionUser = {
  id: number;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: "admin" | "customer";
  createdAt: string;
};

type UserRow = {
  id: number;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  created_at: string;
};

function toUser(row: UserRow): SessionUser {
  return {
    id: Number(row.id),
    username: row.username,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role === "admin" ? "admin" : "customer",
    createdAt: row.created_at,
  };
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export async function createSession(userId: number): Promise<void> {
  const db = await getDb();
  const id = crypto.randomBytes(32).toString("hex");
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  await db.run("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)", id, userId, expires);
  const store = await cookies();
  store.set(SESSION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const id = store.get(SESSION_COOKIE)?.value;
  if (id) {
    const db = await getDb();
    await db.run("DELETE FROM sessions WHERE id = ?", id);
  }
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const store = await cookies();
    const id = store.get(SESSION_COOKIE)?.value;
    if (!id) return null;
    const db = await getDb();
    const row = await db.get<UserRow>(
      `SELECT u.id, u.username, u.name, u.email, u.phone, u.role, u.created_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ?`,
      id,
      Date.now(),
    );
    return row ? toUser(row) : null;
  } catch {
    return null;
  }
}

export async function getAdminUser(): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  return user && user.role === "admin" ? user : null;
}

export function isGuestUser(user: { username?: string; role?: string } | null | undefined): boolean {
  return !!user && user.role !== "admin" && String(user.username || "").toLowerCase() === "guest";
}

export function sanitizeUser(row: UserRow) {
  return toUser(row);
}
