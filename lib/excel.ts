import * as XLSX from "xlsx";
import { getDb, type SqlStatement } from "./db";
import { categorize, describeProduct } from "./catalog";
import { CATEGORIES } from "./site";

const HEADER_ALIASES: Record<string, string[]> = {
  sku: ["id", "sku", "code", "itemcode", "itemid", "barcode", "productid"],
  name: ["name", "product", "productname", "item", "itemname", "description"],
  brands: ["brands", "brand"],
  unit: ["unit", "uom", "units"],
  stock: ["stock", "qty", "quantity", "stockqty", "closingstock", "instock", "balance"],
  cost: ["cost", "costprice", "unitcost", "purchaseprice", "price"],
  selling: ["sellingprice", "saleprice", "sellprice", "retailprice", "mrp"],
  category: ["category", "type", "group"],
  details: ["details", "longdescription", "notes"],
};

function normHeader(v: unknown): string {
  return String(v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseNumber(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const s = String(v ?? "").replace(/[^0-9.\-]/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export type ImportResult = {
  inserted: number;
  updated: number;
  skipped: number;
  total: number;
  errors: string[];
  sheet: string;
};

export async function importStockWorkbook(input: Uint8Array, filename = ""): Promise<ImportResult> {
  const wb = XLSX.read(input, { type: "array", cellDates: false });
  if (!wb.SheetNames.length) throw new Error("The file has no sheets.");

  // Workbooks can have a Dashboard sheet before the Stock sheet. Pick the sheet
  // that has a stock table (Name + ID / Stock / Cost) so exported files can be re-uploaded.
  let sheetName = "";
  let rows: unknown[][] = [];
  let headerIndex = -1;
  let colMap: Record<string, number> = {};
  for (const candidate of wb.SheetNames) {
    const ws = wb.Sheets[candidate];
    if (!ws) continue;
    const candidateRows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: false, defval: "", blankrows: false });
    if (!candidateRows.length) continue;
    let foundHeader = -1;
    let foundMap: Record<string, number> = {};
    // Find the header row (some exports have a title row above the table).
    for (let r = 0; r < Math.min(candidateRows.length, 15); r++) {
      const rawHeader = (candidateRows[r] || []).map(normHeader);
      const map: Record<string, number> = {};
      rawHeader.forEach((h, idx) => {
        for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
          if (aliases.includes(h) && map[key] === undefined) map[key] = idx;
        }
      });
      if (map.name !== undefined && (map.sku !== undefined || map.stock !== undefined || map.cost !== undefined)) {
        foundHeader = r;
        foundMap = map;
        break;
      }
    }
    if (foundHeader >= 0) {
      sheetName = candidate;
      rows = candidateRows;
      headerIndex = foundHeader;
      colMap = foundMap;
      break;
    }
  }
  if (headerIndex < 0) {
    throw new Error("Could not find the stock sheet. The file needs a sheet with a header row that has Name and ID (or Stock and Cost) columns.");
  }
  if (colMap.name === undefined) throw new Error('Missing "Name" column.');

  const db = await getDb();
  const existingRows = await db.all<{
    id: number;
    sku: string;
    description: string;
    brand: string;
    brands: string;
    unit: string;
    cost: number;
    selling_price: number;
    category: string;
  }>(
    "SELECT id, sku, description, brand, brands, unit, cost, selling_price, category FROM products",
  );
  // Match SKUs without caring about upper/lower case.
  const existingBySku = new Map(existingRows.map((r) => [String(r.sku).toLowerCase(), r]));

  const result: ImportResult = {
    inserted: 0,
    updated: 0,
    skipped: 0,
    total: 0,
    errors: [],
    sheet: sheetName,
  };

  const statements: SqlStatement[] = [];

  const cell = (row: unknown[], key: string): string => {
    const idx = colMap[key];
    if (idx === undefined) return "";
    return String(row[idx] ?? "").trim();
  };

  for (let r = headerIndex + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const name = cell(row, "name");
    let sku = cell(row, "sku");
    const stockRaw = cell(row, "stock");
    const costRaw = cell(row, "cost");
    const sellingRaw = cell(row, "selling");

    // Skip fully blank rows and total rows.
    if (!name && !sku && !stockRaw && !costRaw) continue;
    if (!name || /^grand total$/i.test(name) || /^total$/i.test(name)) {
      result.skipped++;
      continue;
    }
    const stock = Math.trunc(parseNumber(stockRaw));
    const cost = costRaw === "" ? undefined : parseNumber(costRaw);
    if (!sku) {
      result.skipped++;
      if (result.errors.length < 6) result.errors.push(`Row ${r + 1}: missing ID.`);
      continue;
    }
    if (colMap.stock !== undefined && stockRaw !== "" && Number.isNaN(Number(String(stockRaw).replace(/,/g, "")))) {
      result.skipped++;
      if (result.errors.length < 6) result.errors.push(`Row ${r + 1}: stock is not a number.`);
      continue;
    }
    sku = sku.replace(/\.0$/, "");
    result.total++;

    const existing = existingBySku.get(sku.toLowerCase());
    const brandsRaw = cell(row, "brands") || existing?.brands || "Others";
    const brands =
      brandsRaw
        .split(",")
        .map((b) => b.trim())
        .filter(Boolean)
        .join(", ") || existing?.brands || "Others";
    const brand = brands.split(",")[0].trim() || existing?.brand || "Others";
    const unit = (cell(row, "unit") || existing?.unit || "PCS").toUpperCase();
    const categoryRaw = cell(row, "category").toLowerCase().replace(/[^a-z-]/g, "");
    const category = CATEGORIES.some((c) => c.slug === categoryRaw)
      ? categoryRaw
      : existing?.category || categorize(name);
    const details = cell(row, "details");
    if (stock < 0) {
      result.skipped++;
      if (result.errors.length < 6) result.errors.push(`Row ${r + 1}: stock cannot be negative when adding stock.`);
      continue;
    }

    if (existing) {
      // Same ID / SKU: add the quantity in the sheet to the stock already in the app.
      const description = details || existing.description || describeProduct(name, brand, category);
      const selling = sellingRaw !== "" ? parseNumber(sellingRaw) : Number(existing.selling_price) || 0;
      const updatedCost = cost === undefined ? Number(existing.cost) || 0 : cost;
      statements.push({
        sql: `UPDATE products SET name = ?, description = ?, brand = ?, brands = ?, category = ?, unit = ?, stock = stock + ?, cost = ?, selling_price = ?, updated_at = datetime('now')
              WHERE sku = ? COLLATE NOCASE`,
        params: [name, description, brand, brands, category, unit, stock, updatedCost, selling, existing.sku],
      });
      result.updated++;
    } else {
      const description = details || describeProduct(name, brand, category);
      const selling = sellingRaw !== "" ? parseNumber(sellingRaw) : 0;
      statements.push({
        sql: `INSERT INTO products (sku, name, description, brand, brands, category, unit, stock, cost, selling_price)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [sku, name, description, brand, brands, category, unit, stock, cost ?? 0, selling],
      });
      existingBySku.set(sku.toLowerCase(), {
        id: 0,
        sku,
        description,
        brand,
        brands,
        unit,
        cost: cost ?? 0,
        selling_price: selling,
        category,
      });

      result.inserted++;
    }
  }

  for (let i = 0; i < statements.length; i += 100) {
    await db.batch(statements.slice(i, i + 100));
  }

  if (result.inserted === 0 && result.updated === 0) {
    result.errors.unshift("No product rows were imported. Check that the sheet has data below the header.");
  }
  void filename;
  return result;
}

const EXPORT_HEADERS = [
  "S.No",
  "ID",
  "Name",
  "Brands",
  "Unit",
  "Stock",
  "Cost",
  "Value",
  "Category",
  "Selling Price",
];

function toBytes(wb: XLSX.WorkBook): Uint8Array<ArrayBuffer> {
  const out = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return new Uint8Array(out);
}

export { exportStockWorkbook } from "./reports";

export function stockTemplateWorkbook(): Uint8Array<ArrayBuffer> {
  const headers = [...EXPORT_HEADERS, "Description"];
  const aoa: (string | number)[][] = [
    headers,
    [
      1,
      "0550-000001",
      "SAMPLE PRODUCT NAME",
      "Samsung",
      "PCS",
      10,
      25.5,
      255,
      "accessories",
      39,
      "Optional description. Leave blank to auto-generate.",
    ],
    [
      2,
      "0550-000002",
      "SAMPLE PHONE 8/128 GB",
      "Honor",
      "PCS",
      2,
      540,
      1080,
      "mobile-phones",
      649,
      "",
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = [
    { wch: 6 },
    { wch: 15 },
    { wch: 38 },
    { wch: 18 },
    { wch: 7 },
    { wch: 8 },
    { wch: 10 },
    { wch: 12 },
    { wch: 20 },
    { wch: 13 },
    { wch: 50 },
  ];
  const notes = XLSX.utils.aoa_to_sheet([
    ["How to use this template"],
    ["1. Keep the header row. Add one product per row below it."],
    ["2. ID is the product code. If the ID already exists, its stock quantity is added to the current stock. New IDs are added as new products."],
    ["3. Stock can be zero or negative. Value is calculated as Stock x Cost."],
    ["4. Category is optional. Leave blank to let the app choose from the product name."],
    ["5. Selling Price is for invoices. It is never shown to customers."],
    ["", ""],
    ["Allowed category values", ""],
    ...CATEGORIES.map((c) => [c.slug, c.name]),
  ]);
  notes["!cols"] = [{ wch: 26 }, { wch: 34 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Stock Template");
  XLSX.utils.book_append_sheet(wb, notes, "Read Me");
  return toBytes(wb);
}
