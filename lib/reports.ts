import * as XLSX from "xlsx";
import { formatDateTime, parseBrands } from "./catalog";
import { getDb } from "./db";
import { listEnquiries, type EnquiryRow } from "./enquiries";
import { listInvoices, type InvoiceRow, type ReturnRow } from "./invoices";
import { listAllProducts, type ProductRow } from "./products";
import { CATEGORY_MAP, SHOP } from "./site";
import { roundMoney, VAT_RATE } from "./vat";
import { applyXlsxStyles, type XCellStyle } from "./xlsx-style";

export type ReportFilters = { status?: string; q?: string };

type ReportUser = {
  id: number;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  created_at: string;
  enquiry_count: number;
};

type ReportInvoiceItem = {
  id: number;
  invoice_id: number;
  invoice_no: string;
  invoice_date: string;
  sku: string;
  name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

type ReportData = {
  products: ProductRow[];
  invoices: InvoiceRow[];
  invoiceItems: ReportInvoiceItem[];
  returns: ReturnRow[];
  enquiries: EnquiryRow[];
  users: ReportUser[];
};

async function loadReportData(): Promise<ReportData> {
  const db = await getDb();
  const [products, invoices, invoiceItems, returns, enquiries, users] = await Promise.all([
    listAllProducts(false),
    listInvoices(),
    db.all<ReportInvoiceItem>(
      `SELECT ii.id, ii.invoice_id, i.invoice_no, i.created_at AS invoice_date, ii.sku, ii.name,
              ii.quantity, ii.unit_price, ii.line_total
         FROM invoice_items ii JOIN invoices i ON i.id = ii.invoice_id
         ORDER BY i.created_at DESC, i.id DESC, ii.id ASC`,
    ),
    db.all<ReturnRow>(
      `SELECT r.*, u.name AS created_by_name FROM returns r LEFT JOIN users u ON u.id = r.created_by
       ORDER BY r.created_at DESC, r.id DESC`,
    ),
    listEnquiries(100000),
    db.all<ReportUser>(
      `SELECT u.id, u.username, u.name, u.email, u.phone, u.role, u.created_at,
              (SELECT COUNT(*) FROM enquiries e WHERE e.user_id = u.id) AS enquiry_count
         FROM users u
        ORDER BY CASE WHEN u.role = 'admin' THEN 0 ELSE 1 END, u.created_at ASC, u.id ASC`,
    ),
  ]);
  return { products, invoices, invoiceItems, returns, enquiries, users };
}

/* ------------------------------------------------------------------ */
/* Summary numbers                                                     */
/* ------------------------------------------------------------------ */

type Bucket = { lines: number; units: number; cost: number; retail: number };

function emptyBucket(): Bucket {
  return { lines: 0, units: 0, cost: 0, retail: 0 };
}

function computeSummary(data: ReportData) {
  const inB = emptyBucket();
  const lowB = emptyBucket();
  const outB = emptyBucket();
  const hiddenB = emptyBucket();
  const catMap = new Map<string, Bucket>();
  const brandMap = new Map<string, Bucket>();
  const brandSet = new Set<string>();
  let totalUnits = 0;
  let totalCost = 0;
  let totalRetail = 0;

  for (const p of data.products) {
    const rawStock = Number(p.stock) || 0;
    const stock = Math.max(0, rawStock);
    const cost = roundMoney(stock * (Number(p.cost) || 0));
    const retail = roundMoney(stock * (Number(p.selling_price) || 0));
    const brands = parseBrands(p.brands || p.brand || "Others");
    brands.forEach((b) => brandSet.add(b));

    if (!p.is_active) {
      hiddenB.lines += 1;
      hiddenB.units += stock;
      hiddenB.cost = roundMoney(hiddenB.cost + cost);
      hiddenB.retail = roundMoney(hiddenB.retail + retail);
      continue;
    }

    totalUnits += stock;
    totalCost = roundMoney(totalCost + cost);
    totalRetail = roundMoney(totalRetail + retail);
    const bucket = rawStock <= 0 ? outB : rawStock <= 3 ? lowB : inB;
    bucket.lines += 1;
    bucket.units += stock;
    bucket.cost = roundMoney(bucket.cost + cost);
    bucket.retail = roundMoney(bucket.retail + retail);

    const cat = catMap.get(p.category) ?? emptyBucket();
    cat.lines += 1;
    cat.units += stock;
    cat.cost = roundMoney(cat.cost + cost);
    cat.retail = roundMoney(cat.retail + retail);
    catMap.set(p.category, cat);

    for (const brand of brands) {
      const br = brandMap.get(brand) ?? emptyBucket();
      br.lines += 1;
      br.units += stock;
      br.cost = roundMoney(br.cost + cost);
      br.retail = roundMoney(br.retail + retail);
      brandMap.set(brand, br);
    }
  }

  const refundByInvoice = new Map<number, number>();
  for (const r of data.returns) {
    const id = Number(r.invoice_id);
    refundByInvoice.set(id, roundMoney((refundByInvoice.get(id) || 0) + (Number(r.refund_total) || 0)));
  }
  const totalRefunds = roundMoney(data.returns.reduce((s, r) => s + (Number(r.refund_total) || 0), 0));

  let grossSales = 0;
  let totalDiscount = 0;
  let totalTaxable = 0;
  let totalVat = 0;
  let vatInvoices = 0;
  for (const inv of data.invoices) {
    grossSales += Number(inv.total) || 0;
    totalDiscount += Number(inv.discount) || 0;
    if (Number(inv.vat_rate || 0) > 0) {
      vatInvoices += 1;
      totalTaxable += Number(inv.taxable_amount) || 0;
      totalVat += Number(inv.vat_amount) || 0;
    }
  }
  grossSales = roundMoney(grossSales);
  totalDiscount = roundMoney(totalDiscount);
  totalTaxable = roundMoney(totalTaxable);
  totalVat = roundMoney(totalVat);
  const netSales = roundMoney(Math.max(0, grossSales - totalRefunds));

  const statusRows: { label: string; bucket: Bucket }[] = [
    { label: "In stock (more than 3 units)", bucket: inB },
    { label: "Low stock (1-3 units)", bucket: lowB },
    { label: "Out of stock", bucket: outB },
    { label: "Hidden from shop", bucket: hiddenB },
  ];

  const categoryRows = [...catMap.entries()]
    .map(([slug, v]) => ({ name: CATEGORY_MAP[slug]?.name ?? slug, ...v }))
    .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));

  const brandRows = [...brandMap.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name));

  const lowStock = data.products
    .filter((p) => Boolean(p.is_active) && Number(p.stock) <= 3)
    .sort((a, b) => Number(a.stock) - Number(b.stock) || a.name.localeCompare(b.name));

  const newEnquiries = data.enquiries.filter((e) => e.status === "new").length;
  const customers = data.users.filter((u) => u.role !== "admin").length;

  return {
    inB,
    lowB,
    outB,
    hiddenB,
    totalUnits,
    totalCost,
    totalRetail,
    potentialProfit: roundMoney(totalRetail - totalCost),
    activeLines: inB.lines + lowB.lines + outB.lines,
    hiddenLines: hiddenB.lines,
    brands: brandSet.size,
    categories: catMap.size,
    invoiceCount: data.invoices.length,
    vatInvoices,
    grossSales,
    totalDiscount,
    totalTaxable,
    totalVat,
    totalRefunds,
    netSales,
    refundByInvoice,
    enquiryCount: data.enquiries.length,
    newEnquiries,
    customers,
    statusRows,
    categoryRows,
    brandRows,
    lowStock,
  };
}

type Summary = ReturnType<typeof computeSummary>;

/* ------------------------------------------------------------------ */
/* Sheet builder with styles                                           */
/* ------------------------------------------------------------------ */

type ColFormat = "text" | "int" | "money" | "pct" | "center" | "boldText";
type CellInput = string | number | null | undefined | { v: string | number | null; s?: XCellStyle };
type TableRow = {
  cells: (string | number | null)[];
  formats?: (ColFormat | undefined)[];
  override?: (Partial<XCellStyle> | undefined)[];
};

function colName(c: number): string {
  let s = "";
  let n = c + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

const S: Record<string, XCellStyle> = {
  title: { bg: "0F172A", color: "FFFFFF", bold: true, size: 18 },
  subtitle: { bg: "0F172A", color: "CBD5E1", size: 10 },
  meta: { color: "64748B", italic: true, size: 9 },
  section: { bg: "FFEDD5", color: "9A3412", bold: true, size: 12 },
  header: { bg: "1E293B", color: "FFFFFF", bold: true, size: 10, border: true, wrap: true, align: "center" },
  note: { color: "64748B", italic: true, size: 9, wrap: true },
  accent: { bg: "F97316" },
};

function bodyStyle(format: ColFormat, zebra: boolean, extra?: Partial<XCellStyle>): XCellStyle {
  const base: XCellStyle = { color: "0F172A", border: true, ...(zebra ? { bg: "F8FAFC" } : {}) };
  if (format === "int") return { ...base, align: "right", numFmt: "#,##0", ...extra };
  if (format === "money") return { ...base, align: "right", numFmt: "#,##0.00", ...extra };
  if (format === "pct") return { ...base, align: "right", numFmt: "0.0%", ...extra };
  if (format === "center") return { ...base, align: "center", ...extra };
  if (format === "boldText") return { ...base, bold: true, ...extra };
  return { ...base, ...extra };
}

class SheetBuilder {
  rows: CellInput[][] = [];
  styles: Record<string, XCellStyle> = {};
  merges: XLSX.Range[] = [];
  cols: { wch: number }[];
  rowHeights = new Map<number, number>();
  autofilter?: string;

  constructor(
    public name: string,
    widths: number[],
  ) {
    this.cols = widths.map((wch) => ({ wch }));
  }

  add(cells: CellInput[]): number {
    const r = this.rows.length;
    cells.forEach((cell, c) => {
      if (cell && typeof cell === "object" && cell.s) this.styles[`${colName(c)}${r + 1}`] = cell.s;
    });
    this.rows.push(cells);
    return r;
  }

  merge(r: number, c1: number, c2: number): void {
    this.merges.push({ s: { r, c: c1 }, e: { r, c: c2 } });
  }

  height(r: number, hpt: number): void {
    this.rowHeights.set(r, hpt);
  }

  toSheet(): XLSX.WorkSheet {
    const aoa = this.rows.map((row) => row.map((cell) => (cell && typeof cell === "object" ? cell.v ?? "" : cell ?? "")));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = this.cols;
    if (this.merges.length) ws["!merges"] = this.merges;
    if (this.autofilter) ws["!autofilter"] = { ref: this.autofilter };
    if (this.rowHeights.size) {
      // SheetJS expects the rows array to be indexed by row number.
      const rowsArr: XLSX.RowInfo[] = [];
      for (const [r, hpt] of this.rowHeights) rowsArr[r] = { hpt };
      ws["!rows"] = rowsArr;
    }
    return ws;
  }
}

function addBanner(b: SheetBuilder, cols: number, title: string, subtitle: string, meta: string): void {
  const r1 = b.add(Array.from({ length: cols }, (_, i) => ({ v: i === 0 ? title : "", s: S.title })));
  b.merge(r1, 0, cols - 1);
  b.height(r1, 28);
  const r2 = b.add(Array.from({ length: cols }, (_, i) => ({ v: i === 0 ? subtitle : "", s: S.subtitle })));
  b.merge(r2, 0, cols - 1);
  b.height(r2, 17);
  const r3 = b.add(Array.from({ length: cols }, (_, i) => ({ v: i === 0 ? meta : "", s: S.meta })));
  b.merge(r3, 0, cols - 1);
  b.add([]);
}

function addSection(b: SheetBuilder, cols: number, title: string): void {
  const r = b.add(Array.from({ length: cols }, (_, i) => ({ v: i === 0 ? title : "", s: S.section })));
  b.merge(r, 0, cols - 1);
  b.height(r, 21);
}

function addNote(b: SheetBuilder, cols: number, text: string): void {
  const r = b.add(Array.from({ length: cols }, (_, i) => ({ v: i === 0 ? text : "", s: S.note })));
  b.merge(r, 0, cols - 1);
}

function addTable(
  b: SheetBuilder,
  headers: string[],
  rows: TableRow[],
  formats: ColFormat[],
  opts: { filter?: boolean; total?: TableRow } = {},
): void {
  const headerRow = b.add(headers.map((h) => ({ v: h, s: S.header })));
  b.height(headerRow, 24);
  const firstExcelRow = headerRow + 2;
  rows.forEach((row, ri) => {
    b.add(
      row.cells.map((v, ci) => {
        const fmt = row.formats?.[ci] ?? formats[ci] ?? "text";
        const extra = row.override?.[ci];
        return { v: v ?? "", s: bodyStyle(fmt, ri % 2 === 1, extra) };
      }),
    );
  });
  if (opts.filter && rows.length > 0) {
    b.autofilter = `A${firstExcelRow}:${colName(headers.length - 1)}${headerRow + rows.length + 1}`;
  }
  if (opts.total) {
    const tr = opts.total;
    b.add(
      tr.cells.map((v, ci) => {
        const fmt = tr.formats?.[ci] ?? formats[ci] ?? "text";
        return { v: v ?? "", s: { ...bodyStyle(fmt, false), bg: "E2E8F0", bold: true } };
      }),
    );
  }
}

/* ------------------------------------------------------------------ */
/* Sheet builders                                                      */
/* ------------------------------------------------------------------ */

function buildDashboardSheet(data: ReportData, s: Summary): SheetBuilder {
  const b = new SheetBuilder("Dashboard", [38, 20, 20, 18, 18, 18]);
  addBanner(
    b,
    6,
    `${SHOP.name.toUpperCase()} — DASHBOARD`,
    `${SHOP.slogan} · ${SHOP.address}`,
    `Generated: ${formatDateTime(new Date().toISOString())} · ${SHOP.name}`,
  );

  addSection(b, 6, "KEY NUMBERS");
  const keyRows: { label: string; value: number; type: ColFormat }[] = [
    { label: "Stock lines (shown in shop)", value: s.activeLines, type: "int" },
    { label: "Units in stock", value: s.totalUnits, type: "int" },
    { label: "Stock value at cost (AED)", value: s.totalCost, type: "money" },
    { label: "Retail value at selling price (AED)", value: s.totalRetail, type: "money" },
    { label: "Potential profit (AED)", value: s.potentialProfit, type: "money" },
    { label: "In stock lines", value: s.inB.lines, type: "int" },
    { label: "Low stock lines (1-3 units)", value: s.lowB.lines, type: "int" },
    { label: "Out of stock lines", value: s.outB.lines, type: "int" },
    { label: "Hidden from shop", value: s.hiddenLines, type: "int" },
    { label: "Brands", value: s.brands, type: "int" },
    { label: "Categories", value: s.categories, type: "int" },
    { label: "Invoices", value: s.invoiceCount, type: "int" },
    { label: `Invoices with VAT ${VAT_RATE}%`, value: s.vatInvoices, type: "int" },
    { label: "Gross sales (AED)", value: s.grossSales, type: "money" },
    { label: "Excl. price before VAT (AED)", value: s.totalTaxable, type: "money" },
    { label: `VAT ${VAT_RATE}% collected (AED)`, value: s.totalVat, type: "money" },
    { label: "Discounts (AED)", value: s.totalDiscount, type: "money" },
    { label: "Refunds (AED)", value: s.totalRefunds, type: "money" },
    { label: "Net sales after returns (AED)", value: s.netSales, type: "money" },
    { label: "Enquiries", value: s.enquiryCount, type: "int" },
    { label: "New enquiries", value: s.newEnquiries, type: "int" },
    { label: "Customers", value: s.customers, type: "int" },
  ];
  addTable(
    b,
    ["Metric", "Value"],
    keyRows.map((r) => ({ cells: [r.label, r.value], formats: ["text", r.type] })),
    ["text", "int"],
  );
  b.add([]);

  addSection(b, 6, "STOCK STATUS");
  const allStatusCost = s.statusRows.reduce((t, r) => t + r.bucket.cost, 0);
  addTable(
    b,
    ["Status", "Lines", "Units", "Cost Value (AED)", "Retail Value (AED)", "Share of Cost Value"],
    s.statusRows.map((r, i) => ({
      cells: [
        r.label,
        r.bucket.lines,
        r.bucket.units,
        r.bucket.cost,
        r.bucket.retail,
        allStatusCost > 0 ? r.bucket.cost / allStatusCost : 0,
      ],
      override: [
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
      ].map((_, ci) => (ci === 0 ? statusColor(r.label) : undefined)),
    })),
    ["text", "int", "int", "money", "money", "pct"],
  );
  b.add([]);

  addSection(b, 6, "STOCK BY CATEGORY");
  addTable(
    b,
    ["Category", "Lines", "Units", "Cost Value (AED)", "Retail Value (AED)", "Share of Cost Value"],
    s.categoryRows.map((r) => ({
      cells: [r.name, r.lines, r.units, r.cost, r.retail, s.totalCost > 0 ? r.cost / s.totalCost : 0],
    })),
    ["text", "int", "int", "money", "money", "pct"],
    {
      filter: true,
      total: {
        cells: ["TOTAL", s.activeLines, s.totalUnits, s.totalCost, s.totalRetail, s.totalCost > 0 ? 1 : 0],
      },
    },
  );
  addNote(b, 6, "Tip: use the filter arrows on the STOCK BY CATEGORY header, or open the Stock sheet and filter every stock line by ID, category, brand or status.");
  b.add([]);

  addSection(b, 6, "STOCK BY BRAND");
  addTable(
    b,
    ["Brand", "Lines", "Units", "Cost Value (AED)", "Retail Value (AED)", "Share of Cost Value"],
    s.brandRows.length
      ? s.brandRows.map((r) => ({
          cells: [r.name, r.lines, r.units, r.cost, r.retail, s.totalCost > 0 ? r.cost / s.totalCost : 0],
        }))
      : [{ cells: ["No stock yet.", "", "", "", "", ""] }],
    ["text", "int", "int", "money", "money", "pct"],
  );
  b.add([]);

  addSection(b, 6, "LOW STOCK & OUT OF STOCK (LOWEST 25 LINES)");
  const lowRows = s.lowStock.slice(0, 25);
  addTable(
    b,
    ["Product", "ID / SKU", "Brand", "Stock", "Cost (AED)", "Selling Price (AED)"],
    lowRows.length
      ? lowRows.map((p) => ({
          cells: [
            p.name,
            p.sku,
            p.brands || p.brand,
            Number(p.stock) || 0,
            roundMoney(Number(p.cost) || 0),
            roundMoney(Number(p.selling_price) || 0),
          ],
          override: [
            undefined,
            undefined,
            undefined,
            { color: Number(p.stock) <= 0 ? "BE123C" : "B45309", bold: true },
            undefined,
            undefined,
          ],
        }))
      : [{ cells: ["All stock lines are above 3 units.", "", "", "", "", ""] }],
    ["text", "text", "text", "int", "money", "money"],
  );
  if (s.lowStock.length > lowRows.length) {
    addNote(b, 6, `Showing the 25 lowest stock lines of ${s.lowStock.length} lines with 3 units or less. Open the Stock sheet and filter the Status column to see every line.`);
  }
  b.add([]);

  addSection(b, 6, "RECENT INVOICES (LATEST 10)");
  addTable(
    b,
    ["Invoice No", "Date", "Customer", "Total (AED)", `VAT ${VAT_RATE}% (AED)`, "Cashier"],
    data.invoices.length
      ? data.invoices.slice(0, 10).map((inv) => ({
          cells: [
            inv.invoice_no,
            formatDateTime(inv.created_at),
            inv.customer_name || "Walk-in customer",
            roundMoney(Number(inv.total) || 0),
            roundMoney(Number(inv.vat_amount) || 0),
            inv.created_by_name || "",
          ],
        }))
      : [{ cells: ["No invoices yet.", "", "", "", "", ""] }],
    ["text", "text", "text", "money", "money", "text"],
  );
  return b;
}

function statusColor(label: string): Partial<XCellStyle> {
  if (label.startsWith("In stock")) return { color: "047857", bold: true };
  if (label.startsWith("Low stock")) return { color: "B45309", bold: true };
  if (label.startsWith("Out of stock")) return { color: "BE123C", bold: true };
  return { color: "64748B", bold: true };
}

function buildStockSheet(products: ProductRow[]): SheetBuilder {
  const b = new SheetBuilder("Stock", [6, 15, 46, 20, 7, 8, 12, 10, 12, 20, 13, 14]);
  let totalStock = 0;
  let totalValue = 0;
  let totalRetail = 0;
  const rows: TableRow[] = products.map((p, i) => {
    const stock = Number(p.stock) || 0;
    const cost = roundMoney(Number(p.cost) || 0);
    const selling = roundMoney(Number(p.selling_price) || 0);
    const value = roundMoney(stock * cost);
    const retail = roundMoney(stock * selling);
    totalStock += stock;
    totalValue = roundMoney(totalValue + value);
    totalRetail = roundMoney(totalRetail + retail);
    const status = !p.is_active ? "Hidden" : stock <= 0 ? "Out of stock" : stock <= 3 ? "Low stock" : "In stock";
    const override = status === "Out of stock"
      ? { color: "BE123C", bold: true }
      : status === "Low stock"
        ? { color: "B45309", bold: true }
        : status === "In stock"
          ? { color: "047857", bold: true }
          : { color: "64748B" };
    return {
      cells: [i + 1, p.sku, p.name, p.brands, p.unit || "PCS", stock, status, cost, value, p.category, selling, retail],
      formats: ["int", "text", "text", "text", "center", "int", "center", "money", "money", "text", "money", "money"],
      override: [undefined, undefined, undefined, undefined, undefined, undefined, override],
    };
  });
  addTable(
    b,
    ["S.No", "ID", "Name", "Brands", "Unit", "Stock", "Status", "Cost", "Value", "Category", "Selling Price", "Retail Value"],
    rows,
    ["int", "text", "text", "text", "center", "int", "center", "money", "money", "text", "money", "money"],
    {
      filter: true,
      total: {
        cells: ["", "", "TOTAL", "", "", totalStock, "", "", totalValue, "", "", totalRetail],
        formats: ["text", "text", "text", "text", "text", "int", "text", "text", "money", "text", "text", "money"],
      },
    },
  );
  return b;
}

function buildInvoicesSheet(data: ReportData, s: Summary): SheetBuilder {
  const b = new SheetBuilder("Invoices", [6, 13, 20, 22, 16, 24, 12, 12, 11, 16, 12, 12, 12, 14, 7, 16, 34]);
  let sumSubtotal = 0;
  let sumDiscount = 0;
  let sumTaxable = 0;
  let sumVat = 0;
  let sumTotal = 0;
  let sumRefund = 0;
  let sumNet = 0;
  let sumItems = 0;
  const rows: TableRow[] = data.invoices.map((inv, i) => {
    const subtotal = roundMoney(Number(inv.subtotal) || 0);
    const discount = roundMoney(Number(inv.discount) || 0);
    const total = roundMoney(Number(inv.total) || 0);
    const vatRate = Number(inv.vat_rate || 0);
    const taxable = roundMoney(Number(inv.taxable_amount) || 0);
    const vat = roundMoney(Number(inv.vat_amount) || 0);
    const refund = roundMoney(s.refundByInvoice.get(Number(inv.id)) || 0);
    const net = roundMoney(Math.max(0, total - refund));
    const items = Number(inv.item_count) || 0;
    sumSubtotal = roundMoney(sumSubtotal + subtotal);
    sumDiscount = roundMoney(sumDiscount + discount);
    sumTaxable = roundMoney(sumTaxable + taxable);
    sumVat = roundMoney(sumVat + vat);
    sumTotal = roundMoney(sumTotal + total);
    sumRefund = roundMoney(sumRefund + refund);
    sumNet = roundMoney(sumNet + net);
    sumItems += items;
    return {
      cells: [
        i + 1,
        inv.invoice_no,
        formatDateTime(inv.created_at),
        inv.customer_name || "Walk-in customer",
        inv.customer_phone || "",
        inv.customer_email || "",
        vatRate > 0 ? `VAT ${vatRate}%` : "No VAT",
        subtotal,
        discount,
        taxable,
        vat,
        total,
        refund,
        net,
        items,
        inv.created_by_name || "",
        inv.notes || "",
      ],
      override: [undefined, undefined, undefined, undefined, undefined, undefined, vatRate > 0 ? { color: "047857", bold: true, align: "center" } : { color: "64748B", align: "center" }],
    };
  });
  addTable(
    b,
    [
      "S.No",
      "Invoice No",
      "Date",
      "Customer",
      "Phone",
      "Email",
      "VAT Mode",
      "Subtotal (AED)",
      "Discount (AED)",
      "Excl. Price before VAT (AED)",
      `VAT ${VAT_RATE}% (AED)`,
      "Total (AED)",
      "Refunded (AED)",
      "Net after Returns (AED)",
      "Items",
      "Cashier",
      "Notes",
    ],
    rows.length ? rows : [{ cells: ["No invoices yet.", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""] }],
    ["int", "text", "text", "text", "text", "text", "center", "money", "money", "money", "money", "money", "money", "money", "int", "text", "text"],
    {
      filter: rows.length > 0,
      ...(rows.length
        ? {
            total: {
              cells: ["", "TOTAL", "", "", "", "", "", sumSubtotal, sumDiscount, sumTaxable, sumVat, sumTotal, sumRefund, sumNet, sumItems, "", ""],
              formats: ["text", "text", "text", "text", "text", "text", "text", "money", "money", "money", "money", "money", "money", "money", "int", "text", "text"],
            },
          }
        : {}),
    },
  );
  return b;
}

function buildInvoiceItemsSheet(data: ReportData): SheetBuilder {
  const b = new SheetBuilder("Invoice Items", [6, 13, 20, 15, 46, 7, 14, 14]);
  let totalQty = 0;
  let totalAmount = 0;
  const rows: TableRow[] = data.invoiceItems.map((it, i) => {
    const qty = Number(it.quantity) || 0;
    const line = roundMoney(Number(it.line_total) || 0);
    totalQty += qty;
    totalAmount = roundMoney(totalAmount + line);
    return {
      cells: [i + 1, it.invoice_no, formatDateTime(it.invoice_date), it.sku, it.name, qty, roundMoney(Number(it.unit_price) || 0), line],
    };
  });
  addTable(
    b,
    ["S.No", "Invoice No", "Date", "SKU", "Product", "Qty", "Unit Price (AED)", "Line Total (AED)"],
    rows.length ? rows : [{ cells: ["No invoice items yet.", "", "", "", "", "", "", ""] }],
    ["int", "text", "text", "text", "text", "int", "money", "money"],
    rows.length
      ? {
          total: {
            cells: ["", "TOTAL", "", "", "", totalQty, "", totalAmount],
            formats: ["text", "text", "text", "text", "text", "int", "text", "money"],
          },
        }
      : {},
  );
  return b;
}

function buildReturnsSheet(data: ReportData): SheetBuilder {
  const b = new SheetBuilder("Returns", [6, 10, 20, 13, 15, 46, 7, 14, 14, 30, 16]);
  let totalQty = 0;
  let totalRefund = 0;
  const rows: TableRow[] = data.returns.map((r, i) => {
    const qty = Number(r.quantity) || 0;
    const refund = roundMoney(Number(r.refund_total) || 0);
    totalQty += qty;
    totalRefund = roundMoney(totalRefund + refund);
    return {
      cells: [
        i + 1,
        r.id,
        formatDateTime(r.created_at),
        r.invoice_no,
        r.sku,
        r.name,
        qty,
        roundMoney(Number(r.unit_price) || 0),
        refund,
        r.reason || "",
        r.created_by_name || "",
      ],
    };
  });
  addTable(
    b,
    ["S.No", "Return ID", "Date", "Invoice No", "SKU", "Product", "Qty", "Unit Price (AED)", "Refund (AED)", "Reason", "Processed By"],
    rows.length ? rows : [{ cells: ["No returns yet.", "", "", "", "", "", "", "", "", "", ""] }],
    ["int", "int", "text", "text", "text", "text", "int", "money", "money", "text", "text"],
    rows.length
      ? {
          filter: true,
          total: {
            cells: ["", "TOTAL", "", "", "", "", totalQty, "", totalRefund, "", ""],
            formats: ["text", "text", "text", "text", "text", "text", "int", "text", "money", "text", "text"],
          },
        }
      : {},
  );
  return b;
}

const ENQ_STATUS: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  available: "Available",
  ready: "Ready for pickup",
  completed: "Completed",
  closed: "Closed",
};

function buildEnquiriesSheet(enquiries: EnquiryRow[]): SheetBuilder {
  const b = new SheetBuilder("Enquiries", [6, 10, 20, 16, 20, 14, 26, 16, 16, 30, 50, 46, 20]);
  const rows: TableRow[] = enquiries.map((e, i) => ({
    cells: [
      i + 1,
      e.id,
      formatDateTime(e.created_at),
      ENQ_STATUS[e.status] || e.status,
      e.name || "",
      e.username ? `@${e.username}` : "",
      e.email || "",
      e.phone || "",
      e.whatsapp || "",
      e.product_name || "General enquiry",
      e.message || "",
      e.admin_note || "",
      formatDateTime(e.updated_at),
    ],
  }));
  addTable(
    b,
    ["S.No", "Enquiry ID", "Date", "Status", "Customer", "Username", "Email", "Phone", "WhatsApp", "Product", "Message", "Reply / Admin Note", "Last Updated"],
    rows.length ? rows : [{ cells: ["No enquiries yet.", "", "", "", "", "", "", "", "", "", "", "", ""] }],
    ["int", "int", "text", "text", "text", "text", "text", "text", "text", "text", "text", "text", "text"],
    { filter: rows.length > 0 },
  );
  return b;
}

function digits(value: string | null | undefined): string {
  return String(value || "").replace(/\D/g, "");
}

function buildCustomersSheet(data: ReportData, s: Summary): SheetBuilder {
  const b = new SheetBuilder("Customers", [6, 8, 24, 16, 28, 18, 10, 20, 10, 10, 16]);
  let totalEnquiries = 0;
  let totalInvoices = 0;
  let totalSales = 0;
  const rows: TableRow[] = data.users.map((u, i) => {
    const email = (u.email || "").trim().toLowerCase();
    const phone = digits(u.phone);
    const own = data.invoices.filter((inv) => {
      if (inv.customer_user_id && Number(inv.customer_user_id) === Number(u.id)) return true;
      if (email && (inv.customer_email || "").trim().toLowerCase() === email) return true;
      const iphone = digits(inv.customer_phone);
      return phone.length >= 7 && iphone.length >= 7 && (phone.endsWith(iphone) || iphone.endsWith(phone));
    });
    const sales = roundMoney(
      own.reduce((sum, inv) => sum + Math.max(0, (Number(inv.total) || 0) - (s.refundByInvoice.get(Number(inv.id)) || 0)), 0),
    );
    const enq = Number(u.enquiry_count) || 0;
    totalEnquiries += enq;
    totalInvoices += own.length;
    totalSales = roundMoney(totalSales + sales);
    return {
      cells: [
        i + 1,
        u.id,
        u.name || "",
        `@${u.username}`,
        u.email || "",
        u.phone || "",
        u.role === "admin" ? "Admin" : "Customer",
        formatDateTime(u.created_at),
        enq,
        own.length,
        sales,
      ],
      override: [undefined, undefined, undefined, undefined, undefined, undefined, u.role === "admin" ? { color: "9A3412", bold: true } : { color: "047857" }],
    };
  });
  addTable(
    b,
    ["S.No", "User ID", "Name", "Username", "Email", "Phone", "Role", "Joined", "Enquiries", "Invoices", "Total Sales (AED)"],
    rows.length ? rows : [{ cells: ["No users yet.", "", "", "", "", "", "", "", "", "", ""] }],
    ["int", "int", "text", "text", "text", "text", "center", "text", "int", "int", "money"],
    rows.length
      ? {
          filter: true,
          total: {
            cells: ["", "TOTAL", "", "", "", "", "", "", totalEnquiries, totalInvoices, totalSales],
            formats: ["text", "text", "text", "text", "text", "text", "text", "text", "int", "int", "money"],
          },
        }
      : {},
  );
  return b;
}

/* ------------------------------------------------------------------ */
/* Workbook writers                                                    */
/* ------------------------------------------------------------------ */

function writeStyledWorkbook(sheets: SheetBuilder[]): Uint8Array<ArrayBuffer> {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) XLSX.utils.book_append_sheet(wb, sheet.toSheet(), sheet.name);
  const raw = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return applyXlsxStyles(new Uint8Array(raw), sheets.map((sheet) => ({ styles: sheet.styles })));
}

export async function exportStockWorkbook(): Promise<Uint8Array<ArrayBuffer>> {
  const data = await loadReportData();
  const summary = computeSummary(data);
  return writeStyledWorkbook([buildDashboardSheet(data, summary), buildStockSheet(data.products)]);
}

export async function exportAllReportsWorkbook(): Promise<Uint8Array<ArrayBuffer>> {
  const data = await loadReportData();
  const summary = computeSummary(data);
  return writeStyledWorkbook([
    buildDashboardSheet(data, summary),
    buildStockSheet(data.products),
    buildInvoicesSheet(data, summary),
    buildInvoiceItemsSheet(data),
    buildReturnsSheet(data),
    buildEnquiriesSheet(data.enquiries),
    buildCustomersSheet(data, summary),
  ]);
}

export async function exportInvoicesWorkbook(): Promise<Uint8Array<ArrayBuffer>> {
  const data = await loadReportData();
  const summary = computeSummary(data);
  return writeStyledWorkbook([buildInvoicesSheet(data, summary), buildInvoiceItemsSheet(data)]);
}

export async function exportReturnsWorkbook(): Promise<Uint8Array<ArrayBuffer>> {
  const data = await loadReportData();
  return writeStyledWorkbook([buildReturnsSheet(data)]);
}

export async function exportEnquiriesWorkbook(filters: ReportFilters = {}): Promise<Uint8Array<ArrayBuffer>> {
  const data = await loadReportData();
  let items = data.enquiries;
  const status = (filters.status || "").trim();
  if (status && status !== "all") items = items.filter((e) => e.status === status);
  const q = (filters.q || "").trim().toLowerCase();
  if (q) {
    items = items.filter((e) =>
      `${e.name} ${e.email} ${e.phone} ${e.whatsapp} ${e.product_name} ${e.message} ${e.username || ""} ${e.admin_note}`
        .toLowerCase()
        .includes(q),
    );
  }
  return writeStyledWorkbook([buildEnquiriesSheet(items)]);
}

export async function exportCustomersWorkbook(): Promise<Uint8Array<ArrayBuffer>> {
  const data = await loadReportData();
  const summary = computeSummary(data);
  return writeStyledWorkbook([buildCustomersSheet(data, summary)]);
}
