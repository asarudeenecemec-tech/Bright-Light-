"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import type { BrandStat } from "@/lib/products";

export default function BrandsGrid({ brands }: { brands: BrandStat[] }) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return brands;
    return brands.filter((b) => b.name.toLowerCase().includes(term));
  }, [brands, q]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-navy-950">{brands.length} brands in our catalogue</p>
          <p className="mt-0.5 text-xs text-navy-500">Select a brand to see its live stock in Explore.</p>
        </div>
        <div className="flex w-full items-center gap-2 rounded-full border border-navy-200 bg-white px-4 py-2.5 sm:w-72">
          <Search className="h-4 w-4 shrink-0 text-navy-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find a brand…"
            className="w-full bg-transparent text-sm focus:outline-none"
            aria-label="Find a brand"
          />
          {q && (
            <button onClick={() => setQ("")} aria-label="Clear brand search" className="text-navy-400 hover:text-navy-800">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-navy-200 bg-white p-12 text-center">
          <p className="font-display text-2xl font-semibold text-navy-950">No brand matches “{q}”.</p>
          <p className="mt-2 text-sm text-navy-500">Ask us at the shop. We can often order a brand for you.</p>
          <Link href="/about#contact" className="btn-dark btn-sm mt-4">Ask our team</Link>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {filtered.map((b) => (
            <Link
              key={b.name}
              href={`/explore?brand=${encodeURIComponent(b.name)}`}
              className="group relative flex flex-col rounded-2xl border border-navy-100 bg-white p-4 shadow-card transition duration-300 hover:-translate-y-1 hover:border-ember-200 hover:shadow-lift"
            >
              <BrandLogo brand={b.name} size="lg" />
              <div className="mt-4 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-[15px] font-bold text-navy-950">{b.name}</h3>
                  <p className="mt-0.5 text-xs text-navy-500">
                    {b.products} item{b.products === 1 ? "" : "s"} · <span className="text-emerald-700">{b.inStock} available</span>
                  </p>
                </div>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy-50 text-navy-600 transition group-hover:bg-ember-500 group-hover:text-white">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
