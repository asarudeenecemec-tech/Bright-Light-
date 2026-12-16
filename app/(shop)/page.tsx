import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Clock3,
  Headphones,
  MapPin,
  PlugZap,
  Radio,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import HeroSlider from "@/components/shop/HeroSlider";
import ProductCard from "@/components/ProductCard";
import BrandLogo from "@/components/BrandLogo";
import { CategoryGlyph } from "@/components/ProductArt";
import {
  filterProducts,
  getBrandStats,
  getCategoryCounts,
  listPublicProducts,
} from "@/lib/products";
import { BRAND_NAMES, CATEGORY_MAP, SERVICES, SHOP, type CategorySlug } from "@/lib/site";
import { formatNumber } from "@/lib/catalog";

const FEATURED_CATEGORIES: CategorySlug[] = [
  "mobile-phones",
  "headphones",
  "chargers-cables",
  "power-banks",
  "cases-covers",
  "screen-protection",
  "smart-watches",
  "tablets",
];

const SERVICE_ICONS: Record<string, React.ReactNode> = {
  Wrench: <Wrench className="h-5 w-5" />,
  Laptop: <Sparkles className="h-5 w-5" />,
  Signal: <Radio className="h-5 w-5" />,
  Headphones: <Headphones className="h-5 w-5" />,
};

export default async function HomePage() {
  const all = await listPublicProducts();
  const counts = getCategoryCounts(all);
  const brands = getBrandStats(all);
  const phones = filterProducts(all, { category: "mobile-phones", stock: "in", sort: "newest" }).slice(0, 8);
  const audio = filterProducts(all, { category: "headphones", stock: "in", sort: "stock-desc" }).slice(0, 4);
  const charging = filterProducts(all, { category: "chargers-cables", stock: "in", sort: "stock-desc" }).slice(0, 4);
  const brandCounts = new Map(brands.map((b) => [b.name.toLowerCase(), b.products]));

  return (
    <>
      <HeroSlider stats={{ skus: all.length, brands: brands.length }} />

      {/* Trust strip */}
      <section className="border-b border-navy-100 bg-white">
        <div className="container-x grid grid-cols-2 gap-px overflow-hidden py-6 sm:grid-cols-4">
          {[
            { icon: <BadgeCheck className="h-5 w-5" />, title: "Genuine stock", text: "Branded products from trusted suppliers" },
            { icon: <Radio className="h-5 w-5" />, title: "Live stock status", text: "See in stock, low stock or out of stock" },
            { icon: <Wrench className="h-5 w-5" />, title: "Repair desk", text: "Screens, batteries and software help" },
            { icon: <MapPin className="h-5 w-5" />, title: "In Ras Al Khaimah", text: "Behind Gulf Cinema, near Ajman Building" },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3 px-2 py-2 sm:px-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ember-50 text-ember-600">{item.icon}</span>
              <div>
                <p className="text-sm font-bold text-navy-950">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-navy-500">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="container-x py-16 sm:py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="eyebrow"><Sparkles className="h-3.5 w-3.5" /> Explore the shop</span>
            <h2 className="section-title mt-2">Find what you need.</h2>
            <p className="mt-2 max-w-xl text-[15px] text-navy-500">
              From the newest phones to the small things that make them last longer. Tap a category to see live stock.
            </p>
          </div>
          <Link href="/explore" className="btn-outline shrink-0">
            Explore all stock <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {FEATURED_CATEGORIES.map((slug, i) => {
            const cat = CATEGORY_MAP[slug];
            const count = counts[slug] || 0;
            return (
              <Link
                key={slug}
                href={`/explore?category=${slug}`}
                className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${cat.gradient} p-5 text-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift ${
                  i === 0 ? "col-span-2 row-span-2 min-h-[220px] sm:min-h-[280px]" : "min-h-[140px] sm:min-h-[150px]"
                }`}
              >
                <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
                <div className="pointer-events-none absolute -bottom-10 -right-8 h-36 w-36 rounded-full bg-white/10 blur-xl" />
                <span className="pointer-events-none absolute right-4 top-4 h-16 w-16 rounded-full border border-white/20" />
                <div className="relative flex h-full flex-col">
                  <span className={`grid place-items-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-sm ${i === 0 ? "h-16 w-16" : "h-11 w-11"}`}>
                    <CategoryGlyph icon={cat.icon} className={i === 0 ? "h-8 w-8" : "h-5 w-5"} />
                  </span>
                  <div className="mt-auto pt-6">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/70">{formatNumber(count)} products</p>
                    <h3 className={`mt-1 font-display font-semibold leading-tight ${i === 0 ? "text-3xl sm:text-4xl" : "text-lg"}`}>
                      {cat.name}
                    </h3>
                    <p className={`mt-1.5 text-white/70 ${i === 0 ? "max-w-xs text-sm" : "line-clamp-1 text-[11.5px]"}`}>{cat.blurb}</p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold">
                      View stock <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured phones */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-x">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="eyebrow">Latest arrivals</span>
              <h2 className="section-title mt-2">Mobile phones in stock.</h2>
              <p className="mt-2 max-w-xl text-[15px] text-navy-500">
                Samsung, Apple, Honor, vivo, OPPO, Motorola and more. Prices are shared on enquiry, so you always get today&apos;s best deal.
              </p>
            </div>
            <Link href="/explore?category=mobile-phones" className="btn-dark shrink-0">
              All mobile phones <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {phones.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Promo banners */}
      <section className="container-x py-16 sm:py-20">
        <div className="grid gap-4 lg:grid-cols-2">
          <Link
            href="/explore?category=headphones"
            className="group relative min-h-[280px] overflow-hidden rounded-3xl bg-gradient-to-br from-[#7c2d12] via-[#c2410c] to-[#fb923c] p-8 text-white shadow-card transition hover:shadow-lift sm:p-10"
          >
            <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
            <div className="pointer-events-none absolute -right-10 -top-10 h-64 w-64 rounded-full border border-white/20" />
            <div className="pointer-events-none absolute right-12 top-12 h-40 w-40 rounded-full border border-white/15" />
            <Headphones className="pointer-events-none absolute -bottom-6 right-4 h-56 w-56 rotate-[-12deg] text-white/15" strokeWidth={1} />
            <span className="chip bg-white/15 text-white">Audio & Headphones</span>
            <h3 className="mt-5 max-w-sm font-display text-3xl font-semibold leading-tight sm:text-4xl">
              Sound that moves with you.
            </h3>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
              Earbuds, headsets and speakers from Soundcore, Oraimo, Honor, Starfire and more.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-navy-950 transition group-hover:gap-3">
              Shop audio <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/explore?category=chargers-cables"
            className="group relative min-h-[280px] overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1628] via-[#1f3250] to-[#2c476c] p-8 text-white shadow-card transition hover:shadow-lift sm:p-10"
          >
            <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
            <div className="pointer-events-none absolute -right-10 -top-10 h-64 w-64 rounded-full border border-white/15" />
            <div className="pointer-events-none absolute right-14 top-14 h-36 w-36 rounded-full bg-ember-500/20 blur-2xl" />
            <PlugZap className="pointer-events-none absolute -bottom-4 right-6 h-52 w-52 rotate-[10deg] text-ember-400/25" strokeWidth={1} />
            <span className="chip bg-ember-500/20 text-ember-200">Chargers & Cables</span>
            <h3 className="mt-5 max-w-sm font-display text-3xl font-semibold leading-tight sm:text-4xl">
              Power up. Every day.
            </h3>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">
              Fast adaptors, durable cables and power banks from Anker, Oraimo, Samsung, Starfire and U&amp;i.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-ember-500 px-4 py-2 text-xs font-bold text-white transition group-hover:gap-3">
              Shop chargers <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </section>

      {/* Accessories picks */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-x">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="eyebrow">Everyday essentials</span>
              <h2 className="section-title mt-2">The extras that matter.</h2>
              <p className="mt-2 max-w-xl text-[15px] text-navy-500">
                Covers, glass, chargers and earbuds that customers ask for most. All with live shop stock.
              </p>
            </div>
            <Link href="/explore?sort=stock-desc" className="btn-outline shrink-0">
              See popular stock <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[...audio, ...charging].map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="relative overflow-hidden bg-navy-950 py-16 text-white sm:py-20">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-ember-500/20 blur-3xl" />
        <div className="container-x relative">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ember-300">
                <Wrench className="h-3.5 w-3.5" /> More than a phone shop
              </span>
              <h2 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">
                Repairs, trade-ins and honest advice.
              </h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">
                Our counter team helps you choose the right device, fix the one you have, or find a quality pre-owned option.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/about" className="btn-primary">
                  About & Contact <ArrowUpRight className="h-4 w-4" />
                </Link>
                <a
                  href={SHOP.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn border border-white/20 bg-white/5 text-white hover:border-white/50 hover:bg-white/10"
                >
                  <MapPin className="h-4 w-4 text-ember-300" /> Open in Maps
                </a>
              </div>
              <div className="mt-8 inline-flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-ember-500 text-sm font-black text-white">NA</span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Business Partner</p>
                  <p className="text-sm font-semibold">{SHOP.partner}</p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
              {SERVICES.map((s) => (
                <div key={s.title} className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur transition hover:border-ember-400/50 hover:bg-white/[0.09]">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-ember-500/20 text-ember-300">
                    {SERVICE_ICONS[s.icon]}
                  </span>
                  <h3 className="mt-4 text-base font-bold">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Brands */}
      <section className="container-x py-16 sm:py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="eyebrow">Brands we stock</span>
            <h2 className="section-title mt-2">Names you know. Stock you can check.</h2>
          </div>
          <Link href="/brands" className="btn-outline shrink-0">
            View all brands <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {BRAND_NAMES.map((name) => (
            <Link
              key={name}
              href={`/explore?brand=${encodeURIComponent(name)}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-navy-100 bg-white p-3 shadow-card transition hover:-translate-y-0.5 hover:border-ember-200"
            >
              <BrandLogo brand={name} size="sm" />
              <span className="pr-1 text-right">
                <span className="block text-sm font-bold text-navy-950">{brandCounts.get(name.toLowerCase()) || 0}</span>
                <span className="block text-[10px] uppercase tracking-wider text-navy-400">items</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-x pb-16 sm:pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ember-600 via-ember-500 to-ember-400 px-6 py-10 text-white shadow-lift sm:px-12 sm:py-14">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
          <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border border-white/20" />
          <div className="pointer-events-none absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-white/10" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="chip bg-white/20 text-white"><Clock3 className="h-3.5 w-3.5" /> We reply during shop hours</span>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-4xl">
                Looking for a model you don&apos;t see?
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-white/85">
                Tell us what you need. We check the stock room, confirm the price and hold it for you when we can.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/explore" className="btn bg-white px-6 py-3 text-navy-950 hover:bg-navy-50">
                Explore stock <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/about#contact" className="btn border border-white/40 bg-white/10 px-6 py-3 text-white hover:bg-white/20">
                Send an enquiry
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
