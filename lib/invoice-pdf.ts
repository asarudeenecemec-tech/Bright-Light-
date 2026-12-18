import { SHOP } from "./site";
import type { InvoiceDetail } from "./invoices";
import { formatDate } from "./catalog";

// A small dependency-free PDF writer (A4, Helvetica) so the invoice works on any host.

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const LEFT = 44;
const RIGHT = PAGE_W - 44;
const CONTENT_W = RIGHT - LEFT;

function money(n: number): string {
  return `AED ${Number(n || 0).toLocaleString("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const CHAR_MAP: Record<string, string> = {
  "\u2014": "-",
  "\u2013": "-",
  "\u2018": "'",
  "\u2019": "'",
  "\u201c": '"',
  "\u201d": '"',
  "\u2026": "...",
  "\u00d7": "x",
  "\u2022": "-",
  "\u00a0": " ",
};

function clean(value: unknown): string {
  let s = String(value ?? "");
  for (const [k, v] of Object.entries(CHAR_MAP)) s = s.split(k).join(v);
  return s.replace(/[^\x20-\x7e]/g, "?");
}

function esc(s: string): string {
  return clean(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function textWidth(s: string, size: number, bold: boolean): number {
  return clean(s).length * size * (bold ? 0.56 : 0.5);
}

type RGB = [number, number, number];

const NAVY: RGB = [0.078, 0.137, 0.231];
const SLATE: RGB = [0.392, 0.455, 0.545];
const MUTED: RGB = [0.58, 0.639, 0.722];
const EMBER: RGB = [0.976, 0.451, 0.086];
const WHITE: RGB = [1, 1, 1];
const LINE: RGB = [0.886, 0.91, 0.941];
const LIGHT: RGB = [0.973, 0.98, 0.988];
const TEAL: RGB = [0.059, 0.463, 0.431];

class Pdf {
  private pages: string[][] = [[]];

  page(): string[] {
    return this.pages[this.pages.length - 1];
  }

  addPage(): void {
    this.pages.push([]);
  }

  add(op: string): void {
    this.page().push(op);
  }

  rect(x: number, yTop: number, w: number, h: number, color: RGB): void {
    this.add(`${color.map((c) => c.toFixed(3)).join(" ")} rg ${x.toFixed(2)} ${(PAGE_H - yTop - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  }

  line(x1: number, yTop1: number, x2: number, yTop2: number, color: RGB = LINE): void {
    this.add(
      `${color.map((c) => c.toFixed(3)).join(" ")} RG 0.7 w ${x1.toFixed(2)} ${(PAGE_H - yTop1).toFixed(2)} m ${x2.toFixed(2)} ${(PAGE_H - yTop2).toFixed(2)} l S`,
    );
  }

  text(
    str: string,
    x: number,
    yTop: number,
    opts: { size?: number; bold?: boolean; color?: RGB; width?: number; align?: "left" | "right" | "center" } = {},
  ): void {
    const size = opts.size ?? 9;
    const bold = opts.bold ?? false;
    const color = opts.color ?? NAVY;
    let tx = x;
    if (opts.width !== undefined && opts.align === "right") tx = x + opts.width - textWidth(str, size, bold);
    else if (opts.width !== undefined && opts.align === "center") tx = x + (opts.width - textWidth(str, size, bold)) / 2;
    this.add(
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${color.map((c) => c.toFixed(3)).join(" ")} rg 1 0 0 1 ${tx.toFixed(2)} ${(PAGE_H - yTop).toFixed(2)} Tm (${esc(str)}) Tj ET`,
    );
  }

  wrap(str: string, width: number, size: number, bold: boolean): string[] {
    const words = clean(str).split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (textWidth(next, size, bold) > width && current) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [""];
  }

  build(): Uint8Array<ArrayBuffer> {
    const objects: string[] = [];
    const addObj = (body: string) => {
      objects.push(body);
      return objects.length;
    };

    // 1 catalog, 2 pages, 3 font regular, 4 font bold
    addObj("<< /Type /Catalog /Pages 2 0 R >>");
    addObj("PAGES_PLACEHOLDER");
    addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");

    const pageIds: number[] = [];
    for (const ops of this.pages) {
      const content = ops.join("\n");
      const contentId = addObj(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`,
      );
      pageIds.push(pageId);
    }
    objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

    let out = "%PDF-1.4\n";
    const offsets: number[] = [];
    objects.forEach((body, i) => {
      offsets.push(out.length);
      out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    });
    const xrefPos = out.length;
    out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) out += `${String(off).padStart(10, "0")} 00000 n \n`;
    out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

    const bytes = new Uint8Array(new ArrayBuffer(out.length));
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
    return bytes;
  }
}

export function buildInvoicePdf(detail: InvoiceDetail): Uint8Array<ArrayBuffer> {
  const { invoice, items, returns } = detail;
  const vatRate = Number(invoice.vat_rate || 0);
  const taxableAmount = Number(invoice.taxable_amount || 0);
  const vatAmount = Number(invoice.vat_amount || 0);
  const doc = new Pdf();

  // Header band
  doc.rect(0, 0, PAGE_W, 10, EMBER);
  doc.rect(0, 10, PAGE_W, 4, NAVY);

  // Logo mark (bulb)
  const cx = LEFT + 22;
  const cy = 66;
  const circle = (x: number, yTop: number, r: number, color: RGB) =>
    doc.add(`${color.map((c) => c.toFixed(3)).join(" ")} rg ${(x - r).toFixed(2)} ${(PAGE_H - yTop - r).toFixed(2)} ${(2 * r).toFixed(2)} ${(2 * r).toFixed(2)} re f`);
  circle(cx, cy - 4, 17, EMBER);
  doc.rect(cx - 8, cy + 6, 16, 11, NAVY);
  circle(cx, cy - 4, 8, [1, 0.969, 0.937]);
  circle(cx, cy - 4, 3.5, EMBER);

  doc.text(SHOP.name, LEFT + 50, 54, { size: 19, bold: true, color: NAVY });
  doc.text(SHOP.slogan, LEFT + 50, 70, { size: 8.5, color: SLATE, width: 320 });
  doc.text(SHOP.address, LEFT + 50, 83, { size: 8.5, color: SLATE, width: 320 });
  doc.text(`Phone: ${SHOP.phone}`, LEFT + 50, 96, { size: 8.5, color: SLATE, width: 320 });

  doc.text(vatRate > 0 ? "TAX INVOICE" : "INVOICE", LEFT, 150, { size: 26, bold: true, color: NAVY, width: CONTENT_W, align: "right" });
  doc.text(invoice.invoice_no, LEFT, 174, { size: 11, bold: true, color: EMBER, width: CONTENT_W, align: "right" });
  doc.text(`Date: ${formatDate(invoice.created_at)}`, LEFT, 190, { size: 9, color: SLATE, width: CONTENT_W, align: "right" });

  doc.line(LEFT, 210, RIGHT, 210);

  // Bill to
  doc.text("BILL TO", LEFT, 228, { size: 8, bold: true, color: MUTED });
  doc.text(invoice.customer_name || "Walk-in customer", LEFT, 244, { size: 11, bold: true, color: NAVY });
  let by = 259;
  if (invoice.customer_phone) {
    doc.text(invoice.customer_phone, LEFT, by, { size: 9, color: SLATE });
    by += 13;
  }
  if (invoice.customer_email) {
    doc.text(invoice.customer_email, LEFT, by, { size: 9, color: SLATE });
    by += 13;
  }

  // Payment box
  const boxX = RIGHT - 190;
  doc.rect(boxX, 222, 190, 50, LIGHT);
  doc.text("AMOUNT DUE", boxX + 12, 238, { size: 8, color: SLATE });
  doc.text(money(invoice.total), boxX + 12, 258, { size: 17, bold: true, color: NAVY });
  doc.text("PAID", boxX + 142, 240, { size: 8, bold: true, color: TEAL, width: 40, align: "right" });

  // Table
  let y = 298;
  doc.rect(LEFT, y, CONTENT_W, 24, NAVY);
  doc.text("#", LEFT + 8, y + 16, { size: 8.5, bold: true, color: WHITE });
  doc.text("DESCRIPTION", LEFT + 32, y + 16, { size: 8.5, bold: true, color: WHITE });
  doc.text("SKU", LEFT + 278, y + 16, { size: 8.5, bold: true, color: WHITE });
  doc.text("QTY", LEFT + 362, y + 16, { size: 8.5, bold: true, color: WHITE, width: 28, align: "right" });
  doc.text("PRICE", LEFT + 396, y + 16, { size: 8.5, bold: true, color: WHITE, width: 56, align: "right" });
  doc.text("TOTAL", LEFT + 458, y + 16, { size: 8.5, bold: true, color: WHITE, width: 48, align: "right" });
  y += 24;

  items.forEach((it, idx) => {
    const lines = doc.wrap(it.name, 238, 9, true);
    const rowH = Math.max(24, lines.length * 12 + 12);
    if (y + rowH > 720) {
      doc.addPage();
      y = 52;
    }
    if (idx % 2 === 0) doc.rect(LEFT, y, CONTENT_W, rowH, LIGHT);
    doc.text(String(idx + 1), LEFT + 8, y + 15, { size: 8.5, color: SLATE });
    lines.forEach((ln, li) => {
      doc.text(ln, LEFT + 32, y + 14 + li * 12, { size: 9, bold: true, color: NAVY });
    });
    doc.text(it.sku, LEFT + 278, y + 15, { size: 8, color: SLATE });
    doc.text(String(it.quantity), LEFT + 362, y + 15, { size: 9, color: NAVY, width: 28, align: "right" });
    doc.text(money(it.unit_price), LEFT + 396, y + 15, { size: 9, color: NAVY, width: 56, align: "right" });
    doc.text(money(it.line_total), LEFT + 458, y + 15, { size: 9, bold: true, color: NAVY, width: 48, align: "right" });
    y += rowH;
  });

  y += 10;
  if (y > 700) {
    doc.addPage();
    y = 52;
  }

  // Totals
  const tx = RIGHT - 220;
  doc.line(tx, y, RIGHT, y);
  y += 12;
  const totalLine = (label: string, value: string, bold = false) => {
    doc.text(label, tx, y, { size: bold ? 12 : 9.5, bold, color: bold ? NAVY : SLATE, width: 100 });
    doc.text(value, tx + 100, y, { size: bold ? 12 : 9.5, bold, color: bold ? NAVY : SLATE, width: 120, align: "right" });
    y += bold ? 22 : 17;
  };
  if (vatRate > 0) {
    if (Number(invoice.discount) > 0) {
      totalLine("Subtotal", money(invoice.subtotal));
      totalLine("Discount", `- ${money(invoice.discount)}`);
    }
    totalLine("Excl. price (before VAT)", money(taxableAmount));
    totalLine(`VAT ${vatRate}%`, money(vatAmount));
  } else {
    totalLine("Subtotal", money(invoice.subtotal));
    if (Number(invoice.discount) > 0) totalLine("Discount", `- ${money(invoice.discount)}`);
  }
  doc.line(tx, y - 6, RIGHT, y - 6);
  y += 4;
  totalLine("TOTAL", money(invoice.total), true);

  if (returns.length > 0) {
    y += 10;
    doc.text("RETURNS / RESTOCKED", LEFT, y, { size: 8, bold: true, color: SLATE });
    y += 13;
    returns.forEach((r) => {
      const lines = doc.wrap(
        `${r.name} x ${r.quantity} @ ${money(r.unit_price)} - refund ${money(r.refund_total)} (${formatDate(r.created_at)})`,
        CONTENT_W - 230,
        8.5,
        false,
      );
      lines.forEach((ln) => {
        doc.text(ln, LEFT, y, { size: 8.5, color: SLATE });
        y += 12;
      });
    });
  }

  if (invoice.notes) {
    const ny = y + 18;
    if (ny < 740) {
      doc.text("NOTES", LEFT, ny, { size: 8, bold: true, color: SLATE });
      doc.wrap(invoice.notes, 280, 9, false).forEach((ln, i) => {
        doc.text(ln, LEFT, ny + 13 + i * 12, { size: 9, color: SLATE });
      });
    }
  }

  // Footer
  const bottom = PAGE_H - 62;
  doc.line(LEFT, bottom - 12, RIGHT, bottom - 12);
  doc.text("Thank you for shopping with Bright Light Electronics.", LEFT, bottom, {
    size: 8.5,
    color: SLATE,
    width: CONTENT_W,
    align: "center",
  });
  doc.text(`Business Partner: ${SHOP.partner}  •  ${SHOP.address}`, LEFT, bottom + 13, {
    size: 8,
    color: MUTED,
    width: CONTENT_W,
    align: "center",
  });

  return doc.build();
}
