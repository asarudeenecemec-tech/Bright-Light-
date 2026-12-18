import { getDb, nextInvoiceNo, type SqlStatement } from "./db";
import { VAT_RATE, vatFromInclusive } from "./vat";

export type InvoiceItemRow = {
  id: number;
  invoice_id: number;
  product_id: number | null;
  sku: string;
  name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  returned_qty?: number;
  remaining_qty?: number;
};

export type ReturnRow = {
  id: number;
  invoice_id: number;
  invoice_no: string;
  invoice_item_id: number | null;
  product_id: number | null;
  sku: string;
  name: string;
  quantity: number;
  unit_price: number;
  refund_total: number;
  reason: string;
  created_at: string;
  created_by_name?: string | null;
};

export type InvoiceRow = {
  id: number;
  invoice_no: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  customer_user_id: number | null;
  subtotal: number;
  discount: number;
  total: number;
  vat_rate: number;
  vat_amount: number;
  taxable_amount: number;
  notes: string;
  created_by: number | null;
  created_at: string;
  item_count?: number;
  returned_count?: number;
  created_by_name?: string | null;
};

export type InvoiceDetail = {
  invoice: InvoiceRow;
  items: InvoiceItemRow[];
  returns: ReturnRow[];
};

export async function listInvoices(limit?: number): Promise<InvoiceRow[]> {
  const db = await getDb();
  const sql = `SELECT i.*, u.name AS created_by_name,
      (SELECT COUNT(*) FROM invoice_items ii WHERE ii.invoice_id = i.id) AS item_count,
      (SELECT COALESCE(SUM(r.quantity), 0) FROM returns r WHERE r.invoice_id = i.id) AS returned_count
    FROM invoices i LEFT JOIN users u ON u.id = i.created_by
    ORDER BY i.created_at DESC, i.id DESC ${limit ? "LIMIT ?" : ""}`;
  return limit ? db.all<InvoiceRow>(sql, limit) : db.all<InvoiceRow>(sql);
}

export async function listReturns(limit = 50): Promise<ReturnRow[]> {
  const db = await getDb();
  return db.all<ReturnRow>(
    `SELECT r.*, u.name AS created_by_name FROM returns r LEFT JOIN users u ON u.id = r.created_by ORDER BY r.created_at DESC, r.id DESC LIMIT ?`,
    limit,
  );
}

export async function getInvoiceDetailById(id: number): Promise<InvoiceDetail | null> {
  const db = await getDb();
  const invoice = await db.get<InvoiceRow>(
    `SELECT i.*, u.name AS created_by_name,
      (SELECT COUNT(*) FROM invoice_items ii WHERE ii.invoice_id = i.id) AS item_count,
      (SELECT COALESCE(SUM(r.quantity), 0) FROM returns r WHERE r.invoice_id = i.id) AS returned_count
     FROM invoices i LEFT JOIN users u ON u.id = i.created_by WHERE i.id = ?`,
    id,
  );
  if (!invoice) return null;
  const items = await db.all<InvoiceItemRow>(
    `SELECT ii.*,
      COALESCE((SELECT SUM(r.quantity) FROM returns r WHERE r.invoice_item_id = ii.id), 0) AS returned_qty
     FROM invoice_items ii WHERE ii.invoice_id = ? ORDER BY ii.id ASC`,
    id,
  );
  items.forEach((it) => {
    it.returned_qty = Number(it.returned_qty) || 0;
    it.remaining_qty = Math.max(0, Number(it.quantity) - it.returned_qty);
  });
  const returns = await db.all<ReturnRow>(
    `SELECT r.*, u.name AS created_by_name FROM returns r LEFT JOIN users u ON u.id = r.created_by WHERE r.invoice_id = ? ORDER BY r.id DESC`,
    id,
  );
  return { invoice, items, returns };
}

export async function findInvoiceDetailByNo(invoiceNo: string): Promise<InvoiceDetail | null> {
  const db = await getDb();
  const row = await db.get<{ id: number }>(
    "SELECT id FROM invoices WHERE UPPER(invoice_no) = UPPER(?)",
    invoiceNo.trim(),
  );
  return row ? getInvoiceDetailById(Number(row.id)) : null;
}

export type CartInput = { productId: number; quantity: number; unitPrice: number };

export type CreateInvoiceInput = {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  discount: number;
  notes: string;
  withVat?: boolean;
  items: CartInput[];
  createdBy: number;
};

export async function createInvoice(
  input: CreateInvoiceInput,
): Promise<{ id: number; invoiceNo: string }> {
  const db = await getDb();
  if (!input.items.length) throw new Error("Add at least one product to the invoice.");

  const resolved: {
    id: number;
    sku: string;
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[] = [];
  const merged = new Map<number, { quantity: number; unitPrice: number }>();

  for (const item of input.items) {
    const qty = Math.trunc(Number(item.quantity));
    const price = Number(item.unitPrice);
    if (!Number.isFinite(qty) || qty <= 0) throw new Error("Each item quantity must be a whole number above zero.");
    if (!Number.isFinite(price) || price < 0) throw new Error("Each item price must be zero or more.");
    const prev = merged.get(item.productId);
    if (prev) {
      if (prev.unitPrice !== price) {
        throw new Error("The same product is listed twice with different prices. Combine it into one line.");
      }
      prev.quantity += qty;
    } else {
      merged.set(item.productId, { quantity: qty, unitPrice: price });
    }
  }

  for (const [productId, v] of merged) {
    const p = await db.get<{
      id: number;
      sku: string;
      name: string;
      stock: number;
      selling_price: number;
      cost: number;
    }>("SELECT id, sku, name, stock, selling_price, cost FROM products WHERE id = ?", productId);
    if (!p) throw new Error("One of the selected products no longer exists.");
    if (Number(p.stock) < v.quantity) {
      throw new Error(`Not enough stock for ${p.name}. Available: ${Math.max(0, Number(p.stock))}.`);
    }
    resolved.push({
      id: Number(p.id),
      sku: p.sku,
      name: p.name,
      quantity: v.quantity,
      unitPrice: v.unitPrice,
      lineTotal: Number((v.quantity * v.unitPrice).toFixed(2)),
    });
  }

  const subtotal = Number(resolved.reduce((sum, r) => sum + r.lineTotal, 0).toFixed(2));
  const discount = Math.min(Math.max(0, Number(input.discount) || 0), subtotal);
  const total = Number((subtotal - discount).toFixed(2));
  const withVat = Boolean(input.withVat);
  const split = withVat ? vatFromInclusive(total) : { excl: 0, vat: 0, total };
  const vatRate = withVat ? VAT_RATE : 0;
  const invoiceNo = await nextInvoiceNo(db);

  const statements: SqlStatement[] = [
    {
      sql: `INSERT INTO invoices (invoice_no, customer_name, customer_phone, customer_email, subtotal, discount, total, vat_rate, vat_amount, taxable_amount, notes, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [
        invoiceNo,
        input.customerName || "Walk-in customer",
        input.customerPhone || "",
        input.customerEmail || "",
        subtotal,
        discount,
        total,
        vatRate,
        split.vat,
        split.excl,
        input.notes || "",
        input.createdBy,
      ],
    },
    ...resolved.map((r) => ({
      sql: `INSERT INTO invoice_items (invoice_id, product_id, sku, name, quantity, unit_price, line_total)
            VALUES ((SELECT id FROM invoices WHERE invoice_no = ?), ?, ?, ?, ?, ?, ?)`,
      params: [invoiceNo, r.id, r.sku, r.name, r.quantity, r.unitPrice, r.lineTotal] as unknown[],
    })),
    ...resolved.map((r) => ({
      sql: "UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?",
      params: [r.quantity, r.id] as unknown[],
    })),
  ];

  await db.batch(statements);
  const created = await db.get<{ id: number }>("SELECT id FROM invoices WHERE invoice_no = ?", invoiceNo);
  return { id: Number(created?.id ?? 0), invoiceNo };
}

export type CreateReturnInput = {
  invoiceNo: string;
  invoiceItemId: number;
  quantity: number;
  unitPrice: number;
  reason: string;
  createdBy: number;
};

export async function createReturn(
  input: CreateReturnInput,
): Promise<{ id: number; invoiceNo: string; refund: number; productName: string }> {
  const db = await getDb();
  const invoice = await db.get<{ id: number; invoice_no: string }>(
    "SELECT id, invoice_no FROM invoices WHERE UPPER(invoice_no) = UPPER(?)",
    input.invoiceNo.trim(),
  );
  if (!invoice) throw new Error("Invoice number not found. Check the number and try again.");

  const qty = Math.trunc(Number(input.quantity));
  const price = Number(input.unitPrice);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error("Return quantity must be a whole number above zero.");
  if (!Number.isFinite(price) || price < 0) throw new Error("Return price must be zero or more.");

  const item = await db.get<InvoiceItemRow>(
    "SELECT * FROM invoice_items WHERE id = ? AND invoice_id = ?",
    input.invoiceItemId,
    invoice.id,
  );
  if (!item) throw new Error("Select a product from this invoice.");

  const already = await db.get<{ q: number }>(
    "SELECT COALESCE(SUM(quantity), 0) AS q FROM returns WHERE invoice_item_id = ?",
    item.id,
  );
  const remaining = Number(item.quantity) - Number(already?.q ?? 0);
  if (qty > remaining) {
    throw new Error(`Only ${Math.max(0, remaining)} of ${item.name} can still be returned on this invoice.`);
  }

  const refund = Number((qty * price).toFixed(2));
  const statements: SqlStatement[] = [
    {
      sql: `INSERT INTO returns (invoice_id, invoice_no, invoice_item_id, product_id, sku, name, quantity, unit_price, refund_total, reason, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [
        invoice.id,
        invoice.invoice_no,
        item.id,
        item.product_id,
        item.sku,
        item.name,
        qty,
        price,
        refund,
        input.reason || "",
        input.createdBy,
      ],
    },
  ];
  if (item.product_id) {
    statements.push({
      sql: "UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?",
      params: [qty, item.product_id],
    });
  }
  const results = await db.batch(statements);
  return {
    id: Number(results[0]?.lastInsertRowid ?? 0),
    invoiceNo: invoice.invoice_no,
    refund,
    productName: item.name,
  };
}
