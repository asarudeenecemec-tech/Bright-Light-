export const SHOP = {
  name: "Bright Light Electronics",
  shortName: "Bright Light",
  arabic: "برايت لايت للإلكترونيات",
  slogan: "Premium brands – accessories, laptops, mobile phones and electronics",
  address: "Behind Gulf Cinema, Near Ajman Building, Ras Al Khaimah",
  addressShort: "Behind Gulf Cinema, Ras Al Khaimah",
  phone: "+971 xxxxxxx",
  partner: "Naser Ali .D",
  mapUrl:
    "https://www.google.com/maps?mstk=AUtExfD-jl4G3oaiZJAmHjqwhmmA4gmWq-twXQ2gYgu3fJ4VYRqYuBgsSrKyTCrnK4yHSc10l36AiAHBL9-5TFGxE_I45lPRSLbqLosiNLlWSlams0G9CBUf9DPxqgDl0X1o55KZfjv9FwGrPQx1L-LVI-Zl3bsCdTRK0Ib770dbN4LrCB0&hl=en&pvq=Cg0vZy8xMWJid3hrX3B6ShhicmlnaHQgbGlnaHQgZWxlY3Ryb25pY3OAAQGQAQE&fvr=1&vet=10CAAQoqAOahcKEwjIzIy0qNeYAxUAAAAAHQAAAAAQCA..i&cs=0&um=1&ie=UTF-8&fb=1&gl=ae&sa=X&ftid=0x3ef676d314bc55a9:0x8619a9a5f17eca93",
} as const;

export type CategorySlug =
  | "mobile-phones"
  | "tablets"
  | "smart-watches"
  | "headphones"
  | "chargers-cables"
  | "power-banks"
  | "cases-covers"
  | "screen-protection"
  | "repair-parts"
  | "sim-cards"
  | "storage"
  | "car-accessories"
  | "gaming"
  | "network"
  | "electronics"
  | "accessories";

export type CategoryDef = {
  slug: CategorySlug;
  name: string;
  blurb: string;
  gradient: string;
  soft: string;
  icon: string;
};

export const CATEGORIES: CategoryDef[] = [
  {
    slug: "mobile-phones",
    name: "Mobile Phones",
    blurb: "Samsung, Apple, Honor, vivo, OPPO and more",
    gradient: "from-[#14233b] via-[#233f66] to-[#4770a0]",
    soft: "bg-blue-50 text-blue-700",
    icon: "Smartphone",
  },
  {
    slug: "headphones",
    name: "Audio & Headphones",
    blurb: "Earbuds, headsets and Bluetooth speakers",
    gradient: "from-[#7c2d12] via-[#c2410c] to-[#fb923c]",
    soft: "bg-orange-50 text-orange-700",
    icon: "Headphones",
  },
  {
    slug: "chargers-cables",
    name: "Chargers & Cables",
    blurb: "Fast adaptors and cables for every phone",
    gradient: "from-[#134e4a] via-[#0f766e] to-[#2dd4bf]",
    soft: "bg-teal-50 text-teal-700",
    icon: "PlugZap",
  },
  {
    slug: "power-banks",
    name: "Power Banks",
    blurb: "Portable power for work and travel",
    gradient: "from-[#1e1b4b] via-[#4338ca] to-[#818cf8]",
    soft: "bg-indigo-50 text-indigo-700",
    icon: "BatteryCharging",
  },
  {
    slug: "cases-covers",
    name: "Cases & Covers",
    blurb: "Silicone, clear, leather and ringing covers",
    gradient: "from-[#3f1d38] via-[#7e22ce] to-[#c084fc]",
    soft: "bg-purple-50 text-purple-700",
    icon: "Shield",
  },
  {
    slug: "screen-protection",
    name: "Screen Protection",
    blurb: "Tempered glass, privacy glass and camera guards",
    gradient: "from-[#0c4a6e] via-[#0284c7] to-[#7dd3fc]",
    soft: "bg-sky-50 text-sky-700",
    icon: "Layers",
  },
  {
    slug: "tablets",
    name: "Tablets & iPads",
    blurb: "Tablets for study, work and entertainment",
    gradient: "from-[#1f2937] via-[#475569] to-[#94a3b8]",
    soft: "bg-slate-100 text-slate-700",
    icon: "Tablet",
  },
  {
    slug: "smart-watches",
    name: "Smart Watches",
    blurb: "Smart watches, straps and watch chargers",
    gradient: "from-[#3b0764] via-[#a21caf] to-[#f0abfc]",
    soft: "bg-fuchsia-50 text-fuchsia-700",
    icon: "Watch",
  },
  {
    slug: "car-accessories",
    name: "Car Accessories",
    blurb: "Holders, magnets, FM transmitters and more",
    gradient: "from-[#1c1917] via-[#44403c] to-[#a8a29e]",
    soft: "bg-stone-100 text-stone-700",
    icon: "Car",
  },
  {
    slug: "gaming",
    name: "Gaming Accessories",
    blurb: "Triggers, fingers and gaming headsets",
    gradient: "from-[#450a0a] via-[#b91c1c] to-[#f87171]",
    soft: "bg-red-50 text-red-700",
    icon: "Gamepad2",
  },
  {
    slug: "storage",
    name: "Storage & USB",
    blurb: "Memory cards, USB drives and enclosures",
    gradient: "from-[#052e16] via-[#15803d] to-[#86efac]",
    soft: "bg-green-50 text-green-700",
    icon: "HardDrive",
  },
  {
    slug: "network",
    name: "Network & Wi-Fi",
    blurb: "Routers and home connectivity",
    gradient: "from-[#083344] via-[#0e7490] to-[#67e8f9]",
    soft: "bg-cyan-50 text-cyan-700",
    icon: "Wifi",
  },
  {
    slug: "repair-parts",
    name: "Repair Parts",
    blurb: "Batteries, displays and service items",
    gradient: "from-[#422006] via-[#a16207] to-[#fde047]",
    soft: "bg-amber-50 text-amber-800",
    icon: "Wrench",
  },
  {
    slug: "sim-cards",
    name: "SIM Cards",
    blurb: "du, Etisalat, Alo, Five and eSIM",
    gradient: "from-[#500724] via-[#be185d] to-[#f9a8d4]",
    soft: "bg-pink-50 text-pink-700",
    icon: "Signal",
  },
  {
    slug: "electronics",
    name: "Electronics & Gadgets",
    blurb: "Routers, hubs, mice, speakers and smart gadgets",
    gradient: "from-[#164e63] via-[#0369a1] to-[#38bdf8]",
    soft: "bg-sky-50 text-sky-700",
    icon: "Cpu",
  },
  {
    slug: "accessories",
    name: "Everyday Accessories",
    blurb: "Stands, ring holders, straps and useful extras",
    gradient: "from-[#292524] via-[#57534e] to-[#d6d3d1]",
    soft: "bg-stone-100 text-stone-700",
    icon: "ShoppingBag",
  },
];

export const CATEGORY_MAP: Record<string, CategoryDef> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c]),
);

export const SERVICES = [
  {
    title: "Mobile Repairing",
    text: "Screen, battery, charging port and software help for all major phone brands.",
    icon: "Wrench",
  },
  {
    title: "Used Laptops & Mobiles",
    text: "Checked pre-owned laptops and phones at friendly prices. Ask for today's list.",
    icon: "Laptop",
  },
  {
    title: "SIM Cards",
    text: "Local SIM cards, recharge and eSIM support from the leading UAE networks.",
    icon: "Signal",
  },
  {
    title: "Accessories & Electronics",
    text: "Chargers, cables, covers, glass, earbuds, power banks, storage and more.",
    icon: "Headphones",
  },
];

export const HERO_SLIDES = [
  {
    eyebrow: "New arrivals in Ras Al Khaimah",
    title: "The latest phones. The right price.",
    text: "Samsung, Apple, Honor, vivo and more — see what is in stock today before you visit.",
    cta: "Explore mobile phones",
    href: "/explore?category=mobile-phones",
    image: "/images/hero-phones.jpg",
    tone: "dark" as const,
  },
  {
    eyebrow: "Accessories that keep you going",
    title: "Chargers, earbuds and covers for every phone.",
    text: "Fast chargers, braided cables, noise-cancelling earbuds and protection for your screen.",
    cta: "Shop accessories",
    href: "/explore?category=headphones",
    image: "",
    tone: "orange" as const,
  },
  {
    eyebrow: "Repair • SIM • Trade",
    title: "More than a phone shop.",
    text: "Mobile repairing, used laptops and mobiles, SIM cards and everyday electronics — all under one roof.",
    cta: "See our services",
    href: "/about",
    image: "",
    tone: "teal" as const,
  },
];

export const BRAND_NAMES = [
  "Samsung",
  "Apple",
  "Honor",
  "Xiaomi",
  "Oppo",
  "Vivo",
  "Nokia",
  "Motorola",
  "Realme",
  "Anker",
  "Oraimo",
  "JBL",
  "Soundcore",
  "SanDisk",
  "TP-Link",
];
