import zlib from "node:zlib";

// The community xlsx package writes values, number formats, merges, filters and
// column widths, but not cell colours or fonts. This small post-processor puts
// colours, fonts and borders into the generated .xlsx so reports look clean.

export type XCellStyle = {
  bold?: boolean;
  italic?: boolean;
  size?: number;
  color?: string; // RRGGBB
  bg?: string; // RRGGBB
  border?: boolean;
  align?: "left" | "center" | "right";
  wrap?: boolean;
  numFmt?: string;
};

type ZipEntry = { name: string; data: Buffer };

function findEocd(buf: Buffer): number {
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i;
  }
  throw new Error("Invalid xlsx file.");
}

function readZip(buf: Buffer): ZipEntry[] {
  const eocd = findEocd(buf);
  const total = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  const entries: ZipEntry[] = [];
  let p = cdOffset;
  for (let i = 0; i < total; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("Invalid xlsx directory.");
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;
    if (buf.readUInt32LE(localOffset) !== 0x04034b50) throw new Error("Invalid xlsx entry.");
    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(dataStart, dataStart + csize);
    const data = method === 8 ? zlib.inflateRawSync(raw) : Buffer.from(raw);
    entries.push({ name, data });
  }
  return entries;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function writeZip(entries: ZipEntry[]): Buffer {
  const chunks: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const comp = zlib.deflateRawSync(entry.data);
    const crc = crc32(entry.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x0021, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, nameBuf, comp);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0x0800, 8);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0x0021, 14);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(comp.length, 20);
    cd.writeUInt32LE(entry.data.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, nameBuf);
    offset += local.length + nameBuf.length + comp.length;
  }
  const cdBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...chunks, cdBuf, eocd]);
}

function xmlEsc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function rgb(hex: string | undefined): string {
  const clean = String(hex || "").replace(/[^0-9a-fA-F]/g, "").toUpperCase();
  return `FF${clean.padStart(6, "0").slice(-6)}`;
}

function buildStylesXml(styles: XCellStyle[]): { xml: string; ids: Map<string, number> } {
  const fonts: string[] = [
    '<font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>',
  ];
  const fills: string[] = [
    '<fill><patternFill patternType="none"/></fill>',
    '<fill><patternFill patternType="gray125"/></fill>',
  ];
  const borders: string[] = [
    "<border><left/><right/><top/><bottom/><diagonal/></border>",
    `<border><left style="thin"><color rgb="FF${"CBD5E1"}"/></left><right style="thin"><color rgb="FF${"CBD5E1"}"/></right><top style="thin"><color rgb="FF${"CBD5E1"}"/></top><bottom style="thin"><color rgb="FF${"CBD5E1"}"/></bottom><diagonal/></border>`,
  ];
  const numFmts: { id: number; code: string }[] = [];
  const fontIds = new Map<string, number>([["default", 0]]);
  const fillIds = new Map<string, number>();
  const borderIds = new Map<string, number>();
  const numFmtIds = new Map<string, number>();
  const xfs: string[] = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  const ids = new Map<string, number>();

  const keyOf = (s: XCellStyle) => JSON.stringify(s);

  const fontIdFor = (s: XCellStyle): number => {
    if (!s.bold && !s.italic && !s.size && !s.color) return 0;
    const key = JSON.stringify([!!s.bold, !!s.italic, s.size || 11, s.color || ""]);
    const found = fontIds.get(key);
    if (found !== undefined) return found;
    const color = s.color ? `<color rgb="${rgb(s.color)}"/>` : '<color theme="1"/>';
    const xml = `<font>${s.bold ? "<b/>" : ""}${s.italic ? "<i/>" : ""}<sz val="${s.size || 11}"/>${color}<name val="Calibri"/><family val="2"/></font>`;
    fonts.push(xml);
    const id = fonts.length - 1;
    fontIds.set(key, id);
    return id;
  };

  const fillIdFor = (s: XCellStyle): number => {
    if (!s.bg) return 0;
    const key = rgb(s.bg);
    const found = fillIds.get(key);
    if (found !== undefined) return found;
    fills.push(`<fill><patternFill patternType="solid"><fgColor rgb="${key}"/><bgColor indexed="64"/></patternFill></fill>`);
    const id = fills.length - 1;
    fillIds.set(key, id);
    return id;
  };

  const borderIdFor = (s: XCellStyle): number => (s.border ? 1 : 0);

  const numFmtIdFor = (s: XCellStyle): number => {
    if (!s.numFmt) return 0;
    const found = numFmtIds.get(s.numFmt);
    if (found !== undefined) return found;
    const id = 164 + numFmts.length;
    numFmts.push({ id, code: s.numFmt });
    numFmtIds.set(s.numFmt, id);
    return id;
  };

  for (const s of styles) {
    const key = keyOf(s);
    if (ids.has(key)) continue;
    const fontId = fontIdFor(s);
    const fillId = fillIdFor(s);
    const borderId = borderIdFor(s);
    const numFmtId = numFmtIdFor(s);
    const alignment =
      s.align || s.wrap
        ? `<alignment${s.align ? ` horizontal="${s.align}"` : ""} vertical="center"${s.wrap ? ' wrapText="1"' : ""}/>`
        : "";
    const xf = `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1" applyNumberFormat="${numFmtId ? 1 : 0}">${alignment}</xf>`;
    xfs.push(xf);
    ids.set(key, xfs.length - 1);
  }

  const numFmtsXml = numFmts.length
    ? `<numFmts count="${numFmts.length}">${numFmts.map((n) => `<numFmt numFmtId="${n.id}" formatCode="${xmlEsc(n.code)}"/>`).join("")}</numFmts>`
    : "";
  const xml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    numFmtsXml +
    `<fonts count="${fonts.length}">${fonts.join("")}</fonts>` +
    `<fills count="${fills.length}">${fills.join("")}</fills>` +
    `<borders count="${borders.length}">${borders.join("")}</borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="${xfs.length}">${xfs.join("")}</cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
    `<dxfs count="0"/>` +
    `<tableStyles count="0" defaultTableStyle="TableStyleMedium9" defaultPivotStyle="PivotStyleMedium4"/>` +
    `</styleSheet>`;
  return { xml, ids };
}

/**
 * Add cell styles to an xlsx file produced by SheetJS.
 * `sheets` must be in the same order as the workbook sheets.
 */
export function applyXlsxStyles(
  input: Uint8Array<ArrayBuffer>,
  sheets: { styles: Record<string, XCellStyle> }[],
): Uint8Array<ArrayBuffer> {
  const all: XCellStyle[] = [];
  for (const sheet of sheets) all.push(...Object.values(sheet.styles));
  const { xml, ids } = buildStylesXml(all);
  const entries = readZip(Buffer.from(input));
  const byName = new Map(entries.map((e) => [e.name, e]));

  const stylesEntry = byName.get("xl/styles.xml");
  if (stylesEntry) stylesEntry.data = Buffer.from(xml, "utf8");
  else entries.push({ name: "xl/styles.xml", data: Buffer.from(xml, "utf8") });

  sheets.forEach((sheet, index) => {
    const name = `xl/worksheets/sheet${index + 1}.xml`;
    const entry = byName.get(name);
    if (!entry) return;
    let sheetXml = entry.data.toString("utf8");
    sheetXml = sheetXml.replace(/<c r="([A-Z]+[0-9]+)"([^>]*?)(\/?)>/g, (match, ref: string, attrs: string, slash: string) => {
      const style = sheet.styles[ref];
      if (!style) return match;
      const id = ids.get(JSON.stringify(style));
      if (id === undefined) return match;
      const cleaned = attrs.replace(/\s+s="\d+"/g, "");
      return `<c r="${ref}"${cleaned} s="${id}"${slash}>`;
    });
    entry.data = Buffer.from(sheetXml, "utf8");
  });

  const out = writeZip(entries);
  const bytes = new Uint8Array(new ArrayBuffer(out.length));
  bytes.set(out);
  return bytes;
}
