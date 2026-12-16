import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Layers, Search } from "lucide-react";
import BrandsGrid from "@/components/shop/BrandsGrid";
import { getBrandStats, listPublicProducts } from "@/lib/products";

export const metadata: Metadata = {
  title: "Brands",
  description: "Browse the brands in stock at Bright Light Electronics — Samsung, Apple, Honor, vivo, OPPO, Anker, Oraimo and more.",
};

export default async function BrandsPage() {
  const products = await listPublicProducts();
  const brands = getBrandStats(products);
  const top = brands.slice(0, 8);

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-96 w-96 rounded-full bg-ember-500/25 blur-3xl" />
        <div className="container-x relative py-12 sm:py-16">
          <span className="eyebrow !text-ember-300"><BadgeCheck className="h-3.5 w-3.5" /> Shop by brand</span>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
            The brands you trust, all in one shop.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/65">
            Pick a brand to see every matching item and its live stock status. From global names to the accessory brands our customers ask for by name.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
            <div>
              <p className="font-display text-3xl font-semibold">{brands.length}</p>
              <p className="text-xs uppercase tracking-wider text-white/45">Brands in catalogue</p>
            </div>
            <span className="hidden h-10 w-px bg-white/15 sm:block" />
            <div>
              <p className="font-display text-3xl font-semibold">{products.length.toLocaleString()}</p>
              <p className="text-xs uppercase tracking-wider text-white/45">Stock lines</p>
            </div>
            <span className="hidden h-10 w-px bg-white/15 sm:block" />
            <div className="flex -space-x-1.5">
              {top.slice(0, 6).map((b, i) => (
                <span
                  key={b.name}
                  className="grid h-10 w-10 place-items-center rounded-full border-2 border-navy-950 bg-white text-[11px] font-black text-navy-950"
                  style={{ zIndex: 10 - i }}
                >
                  {b.name.slice(0, 1)}
                </span>
              ))}
              <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-navy-950 bg-ember-500 text-[10px] font-black text-white">
                +{Math.max(0, brands.length - 6)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="container-x py-10 sm:py-14">
        <BrandsGrid brands={brands} />
      </section>

      <section className="container-x pb-16 sm:pb-20">
        <div className="relative overflow-hidden rounded-3xl border border-navy-100 bg-white p-7 shadow-card sm:p-10">
          <div className="bg-dots pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ember-50 text-ember-600">
                <Layers className="h-6 w-6" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-semibold text-navy-950 sm:text-3xl">Can&apos;t find a brand?</h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-navy-500">
                  Our catalogue covers more than 40 brands and changes with every delivery. Tell us the model you want and we will check availability for you.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link href="/explore" className="btn-dark"><Search className="h-4 w-4" /> Search all stock</Link>
              <Link href="/about#contact" className="btn-outline">Ask us <ArrowUpRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
