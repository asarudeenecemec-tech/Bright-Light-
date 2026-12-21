// Builds the self-contained storefront and GitHub Pages index with every stock item embedded.
// Usage: node scripts/build-standalone-html.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const cats = [
  { slug: "mobile-phones", name: "Mobile Phones", blurb: "Samsung, Apple, Honor, vivo, OPPO and more", grad: ["#14233b", "#233f66", "#4770a0"], icon: "Smartphone" },
  { slug: "headphones", name: "Audio & Headphones", blurb: "Earbuds, headsets and Bluetooth speakers", grad: ["#7c2d12", "#c2410c", "#fb923c"], icon: "Headphones" },
  { slug: "chargers-cables", name: "Chargers & Cables", blurb: "Fast adaptors and cables for every phone", grad: ["#134e4a", "#0f766e", "#2dd4bf"], icon: "PlugZap" },
  { slug: "power-banks", name: "Power Banks", blurb: "Portable power for work and travel", grad: ["#1e1b4b", "#4338ca", "#818cf8"], icon: "BatteryCharging" },
  { slug: "cases-covers", name: "Cases & Covers", blurb: "Silicone, clear, leather and ringing covers", grad: ["#3f1d38", "#7e22ce", "#c084fc"], icon: "Shield" },
  { slug: "screen-protection", name: "Screen Protection", blurb: "Tempered glass, privacy glass and camera guards", grad: ["#0c4a6e", "#0284c7", "#7dd3fc"], icon: "Layers" },
  { slug: "tablets", name: "Tablets & iPads", blurb: "Tablets for study, work and entertainment", grad: ["#1f2937", "#475569", "#94a3b8"], icon: "Tablet" },
  { slug: "smart-watches", name: "Smart Watches", blurb: "Smart watches, straps and watch chargers", grad: ["#3b0764", "#a21caf", "#f0abfc"], icon: "Watch" },
  { slug: "car-accessories", name: "Car Accessories", blurb: "Holders, magnets, FM transmitters and more", grad: ["#1c1917", "#44403c", "#a8a29e"], icon: "Car" },
  { slug: "gaming", name: "Gaming Accessories", blurb: "Triggers, fingers and gaming headsets", grad: ["#450a0a", "#b91c1c", "#f87171"], icon: "Gamepad2" },
  { slug: "storage", name: "Storage & USB", blurb: "Memory cards, USB drives and enclosures", grad: ["#052e16", "#15803d", "#86efac"], icon: "HardDrive" },
  { slug: "network", name: "Network & Wi-Fi", blurb: "Routers and home connectivity", grad: ["#083344", "#0e7490", "#67e8f9"], icon: "Wifi" },
  { slug: "repair-parts", name: "Repair Parts", blurb: "Batteries, displays and service items", grad: ["#422006", "#a16207", "#fde047"], icon: "Wrench" },
  { slug: "sim-cards", name: "SIM Cards", blurb: "du, Etisalat, Alo, Five and eSIM", grad: ["#500724", "#be185d", "#f9a8d4"], icon: "Signal" },
  { slug: "electronics", name: "Electronics & Gadgets", blurb: "Routers, hubs, mice, speakers and smart gadgets", grad: ["#164e63", "#0369a1", "#38bdf8"], icon: "Cpu" },
  { slug: "accessories", name: "Everyday Accessories", blurb: "Stands, ring holders, straps and useful extras", grad: ["#292524", "#57534e", "#d6d3d1"], icon: "ShoppingBag" },
];
const catIndex = Object.fromEntries(cats.map((c, i) => [c.slug, i]));

// Same categorisation rules as lib/catalog.ts.
function categorize(name) {
  const n = name.toUpperCase().replace(/\s+/g, " ").trim();
  if (n.startsWith("BC ") || n.startsWith("FLIP ") || n.includes("BACK COVER") || n.includes("AIRPOD COVER")) return "cases-covers";
  if (n.startsWith("GLASS") || n.startsWith("SCREEN GURD") || n.startsWith("SCREEN GUARD") || n.startsWith("SCREEN PROTECTOR") || n.startsWith("CAMERA PROT") || n.startsWith("SPECK")) return "screen-protection";
  if (n.startsWith("SIM ") || n.startsWith("ESIM") || n.includes("RECHARGE")) return "sim-cards";
  if (n === "SERVICE" || n.startsWith("BATTERY") || n.includes("DISPLAY") || n.includes("LCD") || n.includes("TOUCH") || n.includes("FLEX") || n.includes("CHARGING PORT")) return "repair-parts";
  if (n.startsWith("P/B ") || n.startsWith("P/B") || n.includes("POWER BANK")) return "power-banks";
  if (n.startsWith("HS ") || n.startsWith("HEADPHONE") || n.includes("EARBUDS") || n.includes("EAR CLIP") || n.startsWith("BT SPEAKER") || n.startsWith("AUDIO RECEVER")) return "headphones";
  if (n.startsWith("SMART WATCH") || n.startsWith("WATCH ") || n.startsWith("STRAP") || n.includes("WATCH CHARGER")) return "smart-watches";
  if (n.startsWith("TAB STAND")) return "accessories";
  if (n.startsWith("TAB ") || n.includes(" IPAD ") || n.startsWith("IPAD ") || n.includes("HONOR PAD") || n.includes("HONOR CHOICE T10")) return "tablets";
  const phoneBrands = ["SAMSUNG ", "HONOR ", "OPPO ", "VIVO ", "MOTO ", "NOKIA ", "REDMI ", "POCO ", "REALME ", "HMD ", "INFINIX ", "TECNO ", "BENCO ", "I CONIC ", "WAVE 7C", "NOTHING "];
  if (phoneBrands.some((b) => n.startsWith(b))) {
    if (/\b(GB|5G|4G|LTE|LDU|N)\b/.test(n) || /\d+\/\d+/.test(n) || n.startsWith("NOKIA ")) return "mobile-phones";
  }
  if (n.startsWith("CAR CHARGER")) return "chargers-cables";
  if (n.startsWith("CAR ") || n.startsWith("BIKE HOLDER")) return "car-accessories";
  if (n.startsWith("ADAPTOR") || n.startsWith("CABLE") || n.includes("CHARGER") || n.startsWith("OTG ") || n.startsWith("USB-C HUB")) return "chargers-cables";
  if (n.startsWith("USB ") || n.startsWith("MEMORY ") || n.startsWith("HDD ") || n.includes("SANDISK")) return "storage";
  if (n.includes("WIFI CAMERA")) return "electronics";
  if (n.includes("ROUTER") || n.includes("TPLINK") || n.includes("WIFI")) return "network";
  if (n.startsWith("PUBG") || n.includes("GAMER") || n.includes("GAMING")) return "gaming";
  if (n.includes("HDMI") || n.startsWith("MOUSE") || n.startsWith("KEY BORD") || n.startsWith("SMART PEN") || n.startsWith("USB HUB") || n.startsWith("EXTRA") || n.startsWith("REGISTRATION")) return "electronics";
  return "accessories";
}

// Product photos share the same rules as lib/phone-images.ts and lib/product-images.ts so the offline page matches the live site.
function readPhotoRules(filename) {
  return [...readFileSync(join(root, "lib", filename), "utf8").matchAll(/^\s*\[\/(.+)\/,\s*(\[[^\]]*\]|"[^"]+")\],?\s*$/gm)].map((m) => {
    const raw = m[2];
    const srcs = JSON.parse(raw.startsWith("[") ? raw : "[" + raw + "]");
    return [new RegExp(m[1]), srcs];
  });
}
const phoneRules = readPhotoRules("phone-images.ts");
const productRules = readPhotoRules("product-images.ts");
const photoRules = [...phoneRules, ...productRules];
function productPhotos(name) {
  const key = name.toUpperCase().replace(/\s+/g, " ").trim();
  for (const [pattern, srcs] of photoRules) {
    if (pattern.test(key)) return srcs;
  }
  return [];
}
function productPhoto(name) {
  return productPhotos(name)[0] || "";
}

const files = readdirSync(join(root, "data")).filter((f) => /^stock-\d+\.tsv$/.test(f)).sort();
const products = [];
for (const f of files) {
  const text = readFileSync(join(root, "data", f), "utf8");
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [sku, name, brands, stock, cost] = line.split("|");
    if (!sku || !name) continue;
    const b = (brands || "Others").trim() || "Others";
    products.push([sku.trim(), name.trim(), b, Number(stock) || 0, catIndex[categorize(name)], productPhoto(name)]);
  }
}
if (products.length !== 2028) console.warn("Warning: expected 2028 products, got " + products.length);

const hero = readFileSync(join(root, "public", "images", "hero-phones.webp")).toString("base64");
const phoneGroups = {};
const photoPaths = new Set();
for (const [, srcs] of photoRules) {
  if (srcs.length > 1) phoneGroups[srcs[0]] = srcs;
  for (const src of srcs) photoPaths.add(src);
}
for (const p of products) {
  if (p[5]) photoPaths.add(p[5]);
}
const phoneImgs = {};
for (const src of photoPaths) {
  const ext = src.split(".").pop().toLowerCase();
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  const bytes = readFileSync(join(root, "public", src.replace(/^\//, "")));
  phoneImgs[src] = "data:" + mime + ";base64," + bytes.toString("base64");
}
const data = JSON.stringify({ cats, products, heroImg: "data:image/webp;base64," + hero, phoneImgs, phoneGroups });
const xlsx = readFileSync(join(root, "node_modules", "xlsx", "dist", "xlsx.full.min.js"), "utf8");
const adminJs = readFileSync(join(root, "scripts", "standalone-admin.js"), "utf8");
const tpl = readFileSync(join(root, "scripts", "standalone-template.html"), "utf8");
const html = tpl
  .replace("__DATA__", () => data)
  .replace("/*__XLSX__*/", () => xlsx)
  .replace("/*__ADMIN_LOCAL__*/", () => adminJs);
for (const filename of ["bright-light-electronics.html", "index.html"]) {
  const out = join(root, filename);
  writeFileSync(out, html);
  console.log("Wrote " + out + " (" + products.length + " products, " + (html.length / 1024).toFixed(0) + " KB)");
}
