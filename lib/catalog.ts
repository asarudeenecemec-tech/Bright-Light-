import type { CategorySlug } from "./site";

export type StockStatusKey = "in" | "low" | "out";

export function stockStatus(stock: number): { key: StockStatusKey; label: string } {
  if (stock <= 0) return { key: "out", label: "Out of stock" };
  if (stock <= 3) return { key: "low", label: "Low stock" };
  return { key: "in", label: "In stock" };
}

export function statusChipClass(key: StockStatusKey): string {
  if (key === "in") return "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200";
  if (key === "low") return "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200";
  return "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200";
}

export function statusDotClass(key: StockStatusKey): string {
  if (key === "in") return "bg-emerald-500";
  if (key === "low") return "bg-amber-500";
  return "bg-rose-500";
}

/** Categorise a stock line from its name. */
export function categorize(name: string): CategorySlug {
  const n = name.toUpperCase().replace(/\s+/g, " ").trim();

  if (n.startsWith("BC ") || n.startsWith("FLIP ") || n.includes("BACK COVER") || n.includes("AIRPOD COVER")) {
    return "cases-covers";
  }
  if (
    n.startsWith("GLASS") ||
    n.startsWith("SCREEN GURD") ||
    n.startsWith("SCREEN GUARD") ||
    n.startsWith("SCREEN PROTECTOR") ||
    n.startsWith("CAMERA PROT") ||
    n.startsWith("SPECK")
  ) {
    return "screen-protection";
  }
  if (n.startsWith("SIM ") || n.startsWith("ESIM") || n.includes("RECHARGE")) return "sim-cards";
  if (
    n === "SERVICE" ||
    n.startsWith("BATTERY") ||
    n.includes("DISPLAY") ||
    n.includes("LCD") ||
    n.includes("TOUCH") ||
    n.includes("FLEX") ||
    n.includes("CHARGING PORT")
  ) {
    return "repair-parts";
  }
  if (n.startsWith("P/B ") || n.startsWith("P/B") || n.includes("POWER BANK")) return "power-banks";
  if (
    n.startsWith("HS ") ||
    n.startsWith("HEADPHONE") ||
    n.includes("EARBUDS") ||
    n.includes("EAR CLIP") ||
    n.startsWith("BT SPEAKER") ||
    n.startsWith("AUDIO RECEVER")
  ) {
    return "headphones";
  }
  if (n.startsWith("SMART WATCH") || n.startsWith("WATCH ") || n.startsWith("STRAP") || n.includes("WATCH CHARGER")) {
    return "smart-watches";
  }
  if (n.startsWith("TAB STAND")) return "accessories";
  if (
    n.startsWith("TAB ") ||
    n.includes(" IPAD ") ||
    n.startsWith("IPAD ") ||
    n.includes("HONOR PAD") ||
    n.includes("HONOR CHOICE T10")
  ) {
    return "tablets";
  }

  // Phones: brand names plus model / storage patterns, excluding accessories already caught above.
  const phoneBrands = [
    "SAMSUNG ",
    "HONOR ",
    "OPPO ",
    "VIVO ",
    "MOTO ",
    "NOKIA ",
    "REDMI ",
    "POCO ",
    "REALME ",
    "HMD ",
    "INFINIX ",
    "TECNO ",
    "BENCO ",
    "I CONIC ",
    "WAVE 7C",
    "NOTHING ",
  ];
  if (phoneBrands.some((b) => n.startsWith(b))) {
    if (/\b(GB|5G|4G|LTE|LDU|N)\b/.test(n) || /\d+\/\d+/.test(n) || n.startsWith("NOKIA ")) {
      return "mobile-phones";
    }
  }

  if (n.startsWith("CAR CHARGER")) return "chargers-cables";
  if (n.startsWith("CAR ") || n.startsWith("BIKE HOLDER")) return "car-accessories";

  if (
    n.startsWith("ADAPTOR") ||
    n.startsWith("CABLE") ||
    n.includes("CHARGER") ||
    n.startsWith("OTG ") ||
    n.startsWith("USB-C HUB")
  ) {
    return "chargers-cables";
  }
  if (n.startsWith("USB ") || n.startsWith("MEMORY ") || n.startsWith("HDD ") || n.includes("SANDISK")) {
    return "storage";
  }
  if (n.includes("WIFI CAMERA")) return "electronics";
  if (n.includes("ROUTER") || n.includes("TPLINK") || n.includes("WIFI")) return "network";
  if (n.startsWith("PUBG") || n.includes("GAMER") || n.includes("GAMING")) return "gaming";
  if (
    n.includes("HDMI") ||
    n.startsWith("MOUSE") ||
    n.startsWith("KEY BORD") ||
    n.startsWith("SMART PEN") ||
    n.startsWith("USB HUB") ||
    n.startsWith("EXTRA") ||
    n.startsWith("REGISTRATION")
  ) {
    return "electronics";
  }
  return "accessories";
}

const DESCRIPTION_BY_CATEGORY: Record<string, (name: string, brand: string) => string> = {
  "mobile-phones": (name, brand) =>
    `${brand} smartphone — ${name}. Genuine stock at our Ras Al Khaimah store. Ask our team about colours, storage options and the best price for today.`,
  tablets: (name, brand) =>
    `${brand} tablet — ${name}. A great choice for study, work and entertainment. Visit the shop to see it in your hands.`,
  headphones: (name, brand) =>
    `${brand} audio — ${name}. Clear sound and comfortable listening for calls, music and travel.`,
  "chargers-cables": (name, brand) =>
    `${name} from ${brand}. A dependable charging or cable solution for your device. Ask us if it fits your phone.`,
  "power-banks": (name, brand) =>
    `${name} from ${brand}. Keep your phone charged on long days, road trips and power cuts.`,
  "cases-covers": (name) => `${name}. Stylish daily protection for your phone. Many colours and styles available.`,
  "screen-protection": (name) =>
    `${name}. Strong everyday protection for your screen or camera. We can help you pick the right fit for your model.`,
  "repair-parts": (name, brand) =>
    `${name}${brand && brand !== "Others" ? ` (${brand})` : ""}. A repair part for our workshop. Ask our technicians about fitting and repair service.`,
  "sim-cards": (name) =>
    `${name}. Local mobile line and recharge support. Bring your Emirates ID to the shop for activation.`,
  storage: (name, brand) => `${brand} storage — ${name}. Extra room for photos, videos, documents and apps.`,
  "car-accessories": (name) => `${name}. A useful upgrade for your car or bike and everyday drives.`,
  gaming: (name) => `${name}. Better control for mobile gaming sessions.`,
  network: (name, brand) => `${brand} networking — ${name}. Reliable Wi-Fi coverage for your home or small office.`,
  electronics: (name, brand) => `${brand} — ${name}. A practical gadget for your desk, home or travel bag.`,
  accessories: (name) => `${name}. A handy everyday extra for your phone or tablet.`,
};

export function describeProduct(name: string, brand: string, category: string): string {
  const fn = DESCRIPTION_BY_CATEGORY[category] ?? DESCRIPTION_BY_CATEGORY.accessories;
  return fn(name, brand);
}

export function parseBrands(brands: string): string[] {
  return brands
    .split(",")
    .map((b) => b.trim())
    .filter(Boolean);
}

export function brandSlug(brand: string): string {
  return brand
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const BRAND_THEMES: Record<string, { bg: string; fg: string; mark: string }> = {
  Samsung: { bg: "#1428a0", fg: "#ffffff", mark: "SAMSUNG" },
  Apple: { bg: "#111827", fg: "#ffffff", mark: "" },
  Honor: { bg: "#0ea5e9", fg: "#ffffff", mark: "HONOR" },
  Xiaomi: { bg: "#ff6900", fg: "#ffffff", mark: "xiaomi" },
  Oppo: { bg: "#046a38", fg: "#ffffff", mark: "oppo" },
  Vivo: { bg: "#415fff", fg: "#ffffff", mark: "vivo" },
  Nokia: { bg: "#124191", fg: "#ffffff", mark: "NOKIA" },
  Motorola: { bg: "#1c2b4a", fg: "#ffffff", mark: "motorola" },
  Realme: { bg: "#facc15", fg: "#111827", mark: "realme" },
  OnePlus: { bg: "#dc2626", fg: "#ffffff", mark: "OnePlus" },
  Anker: { bg: "#00a7e1", fg: "#ffffff", mark: "ANKER" },
  Oraimo: { bg: "#0f766e", fg: "#ffffff", mark: "oraimo" },
  JBL: { bg: "#f97316", fg: "#111827", mark: "JBL" },
  Soundcore: { bg: "#111827", fg: "#ffffff", mark: "soundcore" },
  SanDisk: { bg: "#e11d48", fg: "#ffffff", mark: "SanDisk" },
  "TP-Link": { bg: "#4acbd6", fg: "#083344", mark: "tp-link" },
  Poco: { bg: "#f59e0b", fg: "#111827", mark: "POCO" },
  Redmi: { bg: "#ff6900", fg: "#ffffff", mark: "REDMI" },
  Infinix: { bg: "#10b981", fg: "#ffffff", mark: "Infinix" },
  Tecno: { bg: "#2563eb", fg: "#ffffff", mark: "TECNO" },
  Huawei: { bg: "#ce0e2d", fg: "#ffffff", mark: "HUAWEI" },
  Xiaomi2: { bg: "#ff6900", fg: "#ffffff", mark: "xiaomi" },
  Earldom: { bg: "#334155", fg: "#ffffff", mark: "EARLDOM" },
  Starfire: { bg: "#b91c1c", fg: "#ffffff", mark: "STARFIRE" },
  Lycka: { bg: "#0f766e", fg: "#ffffff", mark: "LYCKA" },
  Inkax: { bg: "#1d4ed8", fg: "#ffffff", mark: "INKAX" },
  X: { bg: "#1f2937", fg: "#ffffff", mark: "X.CELL" },
};

const FALLBACK_THEMES = [
  { bg: "#14233b", fg: "#ffffff" },
  { bg: "#9a3412", fg: "#ffffff" },
  { bg: "#0f766e", fg: "#ffffff" },
  { bg: "#4338ca", fg: "#ffffff" },
  { bg: "#7e22ce", fg: "#ffffff" },
  { bg: "#be185d", fg: "#ffffff" },
  { bg: "#0369a1", fg: "#ffffff" },
  { bg: "#3f6212", fg: "#ffffff" },
];

export function brandTheme(brand: string): { bg: string; fg: string; mark: string } {
  if (BRAND_THEMES[brand]) return BRAND_THEMES[brand];
  const key = brand.split(" ")[0];
  const found = Object.entries(BRAND_THEMES).find(([k]) => k.toLowerCase() === key.toLowerCase());
  if (found) return found[1];
  let hash = 0;
  for (let i = 0; i < brand.length; i++) hash = (hash * 31 + brand.charCodeAt(i)) >>> 0;
  const theme = FALLBACK_THEMES[hash % FALLBACK_THEMES.length];
  return { ...theme, mark: brand.replace(/^Others.*/i, "OTHERS").slice(0, 12).toUpperCase() };
}

export function formatAED(value: number): string {
  return `AED ${Number(value || 0).toLocaleString("en-AE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(value: number): string {
  return Number(value || 0).toLocaleString("en-US");
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const iso = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-AE", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const iso = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-AE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(value: string | null | undefined): string {
  if (!value) return "";
  const iso = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Math.max(0, Date.now() - then);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(value);
}
