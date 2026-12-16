import { getDb } from "./db";

export type EnquiryRow = {
  id: number;
  user_id: number | null;
  product_id: number | null;
  product_name: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  message: string;
  status: string;
  admin_note: string;
  created_at: string;
  updated_at: string;
  username?: string | null;
};

export type NewEnquiry = {
  userId: number | null;
  productId: number | null;
  productName: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  message: string;
};

export async function createEnquiry(input: NewEnquiry): Promise<EnquiryRow> {
  const db = await getDb();
  const res = await db.run(
    `INSERT INTO enquiries (user_id, product_id, product_name, name, email, phone, whatsapp, message)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    input.userId,
    input.productId,
    input.productName,
    input.name,
    input.email,
    input.phone,
    input.whatsapp,
    input.message,
  );
  const row = await db.get<EnquiryRow>("SELECT * FROM enquiries WHERE id = ?", res.lastInsertRowid);
  if (!row) throw new Error("Could not load the saved enquiry.");
  return row;
}

export async function getEnquiryById(id: number): Promise<EnquiryRow | null> {
  const db = await getDb();
  const row = await db.get<EnquiryRow>("SELECT * FROM enquiries WHERE id = ?", id);
  return row ?? null;
}

export async function listEnquiries(limit = 500): Promise<EnquiryRow[]> {
  const db = await getDb();
  return db.all<EnquiryRow>(
    `SELECT e.*, u.username FROM enquiries e LEFT JOIN users u ON u.id = e.user_id
     ORDER BY e.created_at DESC, e.id DESC LIMIT ?`,
    limit,
  );
}

export async function listEnquiriesForUser(userId: number): Promise<EnquiryRow[]> {
  const db = await getDb();
  return db.all<EnquiryRow>(
    "SELECT * FROM enquiries WHERE user_id = ? ORDER BY created_at DESC, id DESC",
    userId,
  );
}

export async function updateEnquiry(id: number, status: string, adminNote: string): Promise<EnquiryRow | null> {
  const db = await getDb();
  await db.run(
    "UPDATE enquiries SET status = ?, admin_note = ?, updated_at = datetime('now') WHERE id = ?",
    status,
    adminNote,
    id,
  );
  return getEnquiryById(id);
}

export async function updateEnquiryStatus(id: number, status: string): Promise<EnquiryRow | null> {
  const db = await getDb();
  await db.run(
    "UPDATE enquiries SET status = ?, updated_at = datetime('now') WHERE id = ?",
    status,
    id,
  );
  return getEnquiryById(id);
}

export async function countNewEnquiries(): Promise<number> {
  const db = await getDb();
  const row = await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM enquiries WHERE status = 'new'");
  return Number(row?.c ?? 0);
}

export async function countEnquiriesByUser(): Promise<Map<number, number>> {
  const db = await getDb();
  const rows = await db.all<{ user_id: number; c: number }>(
    "SELECT user_id, COUNT(*) AS c FROM enquiries WHERE user_id IS NOT NULL GROUP BY user_id",
  );
  const counts = new Map<number, number>();
  for (const row of rows) counts.set(Number(row.user_id), Number(row.c));
  return counts;
}
