import { getCloudflareContext } from "@opennextjs/cloudflare";
import { categorize, describeProduct } from "./catalog";
import { STOCK_SEED } from "./stock-seed";

type D1Result<T> = {
  results?: T[];
  success: boolean;
  meta?: { last_row_id?: number; changes?: number };
};

export type D1Stmt = {
  bind(...values: unknown[]): D1Stmt;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<unknown>>;
};

export type D1Database = {
  prepare(sql: string): D1Stmt;
  batch(stmts: D1Stmt[]): Promise<D1Result<unknown>[]>;
};

export type SqlStatement = { sql: string; params?: unknown[] };

export class Db {
  constructor(private readonly d1: D1Database) {}

  async get<T>(sql: string, ...params: unknown[]): Promise<T | undefined> {
    const row = await this.d1
      .prepare(sql)
      .bind(...params)
      .first<T>();
    return row ?? undefined;
  }

  async all<T>(sql: string, ...params: unknown[]): Promise<T[]> {
    const res = await this.d1
      .prepare(sql)
      .bind(...params)
      .all<T>();
    return (res.results ?? []) as T[];
  }

  async run(sql: string, ...params: unknown[]): Promise<{ lastInsertRowid: number; changes: number }> {
    const res = await this.d1
      .prepare(sql)
      .bind(...params)
      .run();
    return {
      lastInsertRowid: Number(res.meta?.last_row_id ?? 0),
      changes: Number(res.meta?.changes ?? 0),
    };
  }

  async batch(statements: SqlStatement[]): Promise<{ lastInsertRowid: number; changes: number }[]> {
    if (!statements.length) return [];
    const stmts = statements.map((s) => this.d1.prepare(s.sql).bind(...(s.params ?? [])));
    const results = await this.d1.batch(stmts);
    return results.map((res) => ({
      lastInsertRowid: Number(res.meta?.last_row_id ?? 0),
      changes: Number(res.meta?.changes ?? 0),
    }));
  }
}

const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'customer',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    brand TEXT NOT NULL DEFAULT 'Others',
    brands TEXT NOT NULL DEFAULT 'Others',
    category TEXT NOT NULL DEFAULT 'accessories',
    unit TEXT NOT NULL DEFAULT 'PCS',
    stock INTEGER NOT NULL DEFAULT 0,
    cost REAL NOT NULL DEFAULT 0,
    selling_price REAL NOT NULL DEFAULT 0,
    image_url TEXT NOT NULL DEFAULT '',
    images TEXT NOT NULL DEFAULT '[]',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  "CREATE INDEX IF NOT EXISTS idx_products_category ON products(category)",
  "CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand)",
  "CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku)",
  `CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    whatsapp TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    admin_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_no TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL DEFAULT 'Walk-in customer',
    customer_phone TEXT NOT NULL DEFAULT '',
    customer_email TEXT NOT NULL DEFAULT '',
    customer_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    subtotal REAL NOT NULL DEFAULT 0,
    discount REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL DEFAULT 0,
    vat_rate REAL NOT NULL DEFAULT 0,
    vat_amount REAL NOT NULL DEFAULT 0,
    taxable_amount REAL NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS invoice_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    sku TEXT NOT NULL,
    name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    line_total REAL NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS returns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    invoice_no TEXT NOT NULL,
    invoice_item_id INTEGER REFERENCES invoice_items(id) ON DELETE SET NULL,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    sku TEXT NOT NULL,
    name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    refund_total REAL NOT NULL,
    reason TEXT NOT NULL DEFAULT '',
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  "CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status)",
  "CREATE INDEX IF NOT EXISTS idx_invoices_created ON invoices(created_at)",
];

// Pre-computed bcrypt hashes for the two starting accounts (shop admin and the read-only Guest customer).
const ADMIN_HASH = "$2b$10$6PMMiDURyc4hkDfy7pWDyOTyqif5hAo/jdrjALRDpuIN0UOUGQnO6";
const GUEST_HASH = "$2b$10$OMSaEZT5hZPOrluTW/cAue9Awn2QjuZlt.vSeNvWG7.IngTwj7N4C";

async function seedStock(db: Db): Promise<void> {
  const rows = STOCK_SEED.map(([sku, name, brands, stock, cost]) => {
    const brandList = (brands || "Others").trim();
    const brand = brandList.split(",")[0].trim() || "Others";
    return [sku, name, brand, brandList, categorize(name), "PCS", stock, cost] as unknown[];
  });
  // 12 rows per INSERT stays below the D1 limit of 100 bound values per statement.
  const perStmt = 12;
  const stmts: SqlStatement[] = [];
  for (let i = 0; i < rows.length; i += perStmt) {
    const chunk = rows.slice(i, i + perStmt);
    const placeholders = chunk.map(() => "(?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
    stmts.push({
      sql: `INSERT OR IGNORE INTO products (sku, name, brand, brands, category, unit, stock, cost) VALUES ${placeholders}`,
      params: chunk.flat(),
    });
  }
  for (let i = 0; i < stmts.length; i += 20) {
    await db.batch(stmts.slice(i, i + 20));
  }
}

async function seedDemo(db: Db): Promise<void> {
  const existing = await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM users");
  if (Number(existing?.c ?? 0) > 0) return;

  await db.batch([
    {
      sql: "INSERT INTO users (username, password_hash, name, email, phone, role) VALUES (?, ?, ?, ?, ?, ?)",
      params: ["Admin", ADMIN_HASH, "Store Admin", "admin@brightlight.local", "+971 xxxxxxx", "admin"],
    },
    {
      sql: "INSERT INTO users (username, password_hash, name, email, phone, role) VALUES (?, ?, ?, ?, ?, ?)",
      params: ["Guest", GUEST_HASH, "Guest", "guest@brightlight.local", "+971 xxxxxxx", "customer"],
    },
  ]);

  const demoUser = await db.get<{ id: number }>("SELECT id FROM users WHERE username = ?", "Guest");
  const adminUser = await db.get<{ id: number }>("SELECT id FROM users WHERE username = ?", "Admin");
  const phone = await db.get<{ id: number; sku: string; name: string }>(
    "SELECT id, sku, name FROM products WHERE sku = ?",
    "0550-005679",
  );
  const headphones = await db.get<{ id: number; name: string }>(
    "SELECT id, name FROM products WHERE sku = ?",
    "0550-003539",
  );
  if (!demoUser || !adminUser) return;

  await db.batch([
    {
      sql: `INSERT INTO enquiries (user_id, product_id, product_name, name, email, phone, whatsapp, message, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`,
      params: [
        demoUser.id,
        phone?.id ?? null,
        phone ? phone.name : "Samsung A07 4/128 GB",
        "Guest",
        "guest@brightlight.local",
        "+971 xxxxxxx",
        "+971 xxxxxxx",
        "Is the Samsung A07 available today? Can you hold one for me until the evening?",
        "new",
        "-1 day",
      ],
    },
    {
      sql: `INSERT INTO enquiries (user_id, product_id, product_name, name, email, phone, whatsapp, message, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`,
      params: [
        demoUser.id,
        headphones?.id ?? null,
        headphones ? headphones.name : "Soundcore R50i earbuds",
        "Guest",
        "guest@brightlight.local",
        "+971 xxxxxxx",
        "+971 xxxxxxx",
        "Do you also buy used laptops? I have a Dell laptop in good condition.",
        "contacted",
        "-3 days",
      ],
    },
  ]);

  // A completed demo sale so the invoice, PDF and return screens can be tried immediately.
  if (phone) {
    const price = 575;
    await db.batch([
      {
        sql: `INSERT INTO invoices (invoice_no, customer_name, customer_phone, customer_email, subtotal, discount, total, notes, created_by, created_at)
              VALUES ('INV-1001', 'Guest', '+971 xxxxxxx', 'guest@brightlight.local', ?, 0, ?, 'Walk-in sale — delivered in store.', ?, datetime('now', '-2 days'))`,
        params: [price, price, adminUser.id],
      },
      {
        sql: `INSERT INTO invoice_items (invoice_id, product_id, sku, name, quantity, unit_price, line_total)
              VALUES ((SELECT id FROM invoices WHERE invoice_no = 'INV-1001'), ?, ?, ?, ?, ?, ?)`,
        params: [phone.id, phone.sku, phone.name, 1, price, price],
      },
      {
        sql: "UPDATE products SET stock = stock - 1 WHERE id = ?",
        params: [phone.id],
      },
    ]);
  }
}

export async function ensureGuestAccount(db: Db): Promise<void> {
  const existing = await db.get<{ id: number }>("SELECT id FROM users WHERE username = ? COLLATE NOCASE", "Guest");
  if (existing) return;
  await db.run(
    "INSERT OR IGNORE INTO users (username, password_hash, name, email, phone, role) VALUES (?, ?, ?, ?, ?, 'customer')",
    "Guest",
    GUEST_HASH,
    "Guest",
    "guest@brightlight.local",
    "+971 xxxxxxx",
  );
}

async function migrateSchema(db: Db): Promise<void> {
  // Older databases were created before the VAT columns existed. Add them in place.
  const cols = await db.all<{ name: string }>("SELECT name FROM pragma_table_info('invoices')");
  const have = new Set(cols.map((c) => c.name));
  const additions: [string, string][] = [
    ["vat_rate", "REAL NOT NULL DEFAULT 0"],
    ["vat_amount", "REAL NOT NULL DEFAULT 0"],
    ["taxable_amount", "REAL NOT NULL DEFAULT 0"],
  ];
  for (const [name, decl] of additions) {
    if (!have.has(name)) await db.run(`ALTER TABLE invoices ADD COLUMN ${name} ${decl}`);
  }
  // Extra product photos (JSON array). Older databases had one photo column only.
  const productCols = await db.all<{ name: string }>("SELECT name FROM pragma_table_info('products')");
  if (!productCols.some((c) => c.name === "images")) {
    await db.run("ALTER TABLE products ADD COLUMN images TEXT NOT NULL DEFAULT '[]'");
  }
}

async function initDb(d1: D1Database): Promise<Db> {
  const db = new Db(d1);
  await db.batch(SCHEMA.map((sql) => ({ sql })));
  await migrateSchema(db);

  const productsCount = await db.get<{ c: number }>("SELECT COUNT(*) AS c FROM products");
  if (Number(productsCount?.c ?? 0) === 0) {
    await seedStock(db);
    await seedDemo(db);
  }
  await ensureGuestAccount(db);
  return db;
}

declare global {
  // eslint-disable-next-line no-var
  var __brightlightDbReady: Promise<Db> | undefined;
}

export async function getDb(): Promise<Db> {
  if (globalThis.__brightlightDbReady) {
    try {
      return await globalThis.__brightlightDbReady;
    } catch {
      globalThis.__brightlightDbReady = undefined;
    }
  }
  const { env } = getCloudflareContext();
  const d1 = (env as unknown as { DB?: D1Database }).DB;
  if (!d1) throw new Error("The database binding DB is not available.");
  const ready = initDb(d1);
  globalThis.__brightlightDbReady = ready;
  try {
    return await ready;
  } catch (err) {
    globalThis.__brightlightDbReady = undefined;
    throw err;
  }
}

export async function nextInvoiceNo(db: Db): Promise<string> {
  const max = await db.get<{ m: number }>("SELECT COALESCE(MAX(id), 0) AS m FROM invoices");
  return `INV-${1001 + Number(max?.m ?? 0)}`;
}

export { describeProduct };
