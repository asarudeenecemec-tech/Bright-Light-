"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  PackageSearch,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { CategoryGlyph } from "@/components/ProductArt";
import { CATEGORIES } from "@/lib/site";
import type { BrandStat, PublicProduct } from "@/lib/products";

type Filters = { q: string; category: string; brand: string; stock: string; sort: string };

type ApiResponse = {
  items: PublicProduct[];
  total: number;
  page: number;
  pages: number;
  limit: number;
  totalAll: number;
  facets: {
    brands: BrandStat[];
    categories: { slug: string; name: string; count: number }[];
    status: { in: number; low: number; out: number };
  };
};

const SORTS = [
  { value: "relevance", label: "Best match" },
  { value: "stock-desc", label: "Most stock first" },
  { value: "name-asc", label: "Name A to Z" },
  { value: "name-desc", label: "Name Z to A" },
  { value: "brand", label: "Brand A to Z" },
  { value: "newest", label: "Newest stock lines" },
];

const STATUS_OPTIONS = [
  { key: "in", label: "In stock", dot: "bg-emerald-500" },
  { key: "low", label: "Low stock", dot: "bg-amber-500" },
  { key: "out", label: "Out of stock", dot: "bg-rose-500" },
];

const POLL_MS = 8000;

function buildParams(filters: Filters, page: number): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.brand) params.set("brand", filters.brand);
  if (filters.stock) params.set("stock", filters.stock);
  if (filters.sort) params.set("sort", filters.sort);
  params.set("page", String(page));
  params.set("limit", "24");
  return params;
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white">
      <div className="skeleton aspect-[4/3] w-full" />
      <div className="space-y-2.5 p-4">
        <div className="skeleton h-3 w-1/3 rounded-full" />
        <div className="skeleton h-4 w-5/6 rounded-full" />
        <div className="skeleton h-3 w-full rounded-full" />
        <div className="skeleton h-3 w-2/3 rounded-full" />
        <div className="skeleton mt-3 h-8 w-full rounded-full" />
      </div>
    </div>
  );
}

export default function ExploreClient({
  initial,
  totalCount,
}: {
  initial: Filters;
  totalCount: number;
}) {
  const [filters, setFilters] = useState<Filters>(initial);
  const [qInput, setQInput] = useState(initial.q);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const firstLoad = useRef(true);
  const silentBusy = useRef(false);

  // Sync the debounced search text into filters.
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.q === qInput ? f : { ...f, q: qInput }));
    }, 320);
    return () => clearTimeout(t);
  }, [qInput]);

  // Keep the browser URL in step with the filters.
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.category) params.set("category", filters.category);
    if (filters.brand) params.set("brand", filters.brand);
    if (filters.stock) params.set("stock", filters.stock);
    if (filters.sort && filters.sort !== "relevance") params.set("sort", filters.sort);
    const qs = params.toString();
    window.history.replaceState(null, "", `/explore${qs ? `?${qs}` : ""}`);
  }, [filters]);

  // Reset to page 1 when filters change.
  useEffect(() => {
    setPage(1);
  }, [filters.q, filters.category, filters.brand, filters.stock, filters.sort]);

  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = buildParams(filters, page);
        const res = await fetch(`/api/products?${params.toString()}`, { signal: ctrl.signal, cache: "no-store" });
        if (!res.ok) throw new Error("Request failed");
        const json = (await res.json()) as ApiResponse;
        setData(json);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Could not load stock right now. Please try again.");
        }
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => ctrl.abort();
  }, [filters, page]);

  // Keep stock status fresh while the page stays open, without a loading spinner.
  const silentRefresh = useCallback(async () => {
    if (silentBusy.current) return;
    silentBusy.current = true;
    try {
      const res = await fetch(`/api/products?${buildParams(filters, page).toString()}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as ApiResponse;
      setData(json);
    } catch {
      // Keep the current stock list if a background check fails.
    } finally {
      silentBusy.current = false;
    }
  }, [filters, page]);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      void silentRefresh();
    };
    const id = window.setInterval(tick, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [silentRefresh]);

  const update = useCallback((patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setShowFilters(false);
  }, []);

  const clearAll = () => {
    setFilters({ q: "", category: "", brand: "", stock: "", sort: "relevance" });
    setQInput("");
    setPage(1);
  };

  const activeChips = useMemo(() => {
    const chips: { key: keyof Filters; label: string }[] = [];
    if (filters.q) chips.push({ key: "q", label: `“${filters.q}”` });
    if (filters.category) chips.push({ key: "category", label: CATEGORIES.find((c) => c.slug === filters.category)?.name || filters.category });
    if (filters.brand) chips.push({ key: "brand", label: filters.brand });
    if (filters.stock) chips.push({ key: "stock", label: STATUS_OPTIONS.find((s) => s.key === filters.stock)?.label || filters.stock });
    return chips;
  }, [filters]);

  const hasFilters = activeChips.length > 0;
  const selectedCategory = CATEGORIES.find((c) => c.slug === filters.category);
  const showingFrom = data && data.total > 0 ? (data.page - 1) * data.limit + 1 : 0;
  const showingTo = data ? Math.min(data.page * data.limit, data.total) : 0;

  function goPage(next: number) {
    setPage(next);
    setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  const filterPanel = (
    <div className="space-y-7">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-navy-400">Stock status</h3>
          {filters.stock && (
            <button onClick={() => update({ stock: "" })} className="text-[11px] font-semibold text-ember-600 hover:underline">
              Any
            </button>
          )}
        </div>
        <div className="mt-3 space-y-1.5">
          {STATUS_OPTIONS.map((s) => {
            const count = (data?.facets.status as Record<string, number> | undefined)?.[s.key] ?? 0;
            const selected = filters.stock === s.key;
            return (
              <button
                key={s.key}
                onClick={() => update({ stock: selected ? "" : s.key })}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition ${
                  selected ? "bg-navy-950 text-white" : "text-navy-700 hover:bg-navy-50"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                  {s.label}
                </span>
                <span className={`text-[11px] font-bold ${selected ? "text-white/70" : "text-navy-400"}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-navy-400">Categories</h3>
        <div className="mt-3 max-h-[330px] space-y-1 overflow-y-auto pr-1 scroll-thin">
          <button
            onClick={() => update({ category: "" })}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] font-medium transition ${
              !filters.category ? "bg-navy-950 text-white" : "text-navy-700 hover:bg-navy-50"
            }`}
          >
            All categories
            <span className={`text-[11px] font-bold ${!filters.category ? "text-white/70" : "text-navy-400"}`}>{data?.totalAll ?? totalCount}</span>
          </button>
          {CATEGORIES.map((c) => {
            const facet = data?.facets.categories.find((x) => x.slug === c.slug);
            const count = facet?.count ?? 0;
            if (count === 0 && filters.category !== c.slug) return null;
            const selected = filters.category === c.slug;
            return (
              <button
                key={c.slug}
                onClick={() => update({ category: selected ? "" : c.slug })}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition ${
                  selected ? "bg-navy-950 text-white" : "text-navy-700 hover:bg-navy-50"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg ${selected ? "bg-white/15 text-white" : c.soft}`}>
                    <CategoryGlyph icon={c.icon} className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate">{c.name}</span>
                </span>
                <span className={`shrink-0 text-[11px] font-bold ${selected ? "text-white/70" : "text-navy-400"}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-navy-400">Brands</h3>
          {filters.brand && (
            <button onClick={() => update({ brand: "" })} className="text-[11px] font-semibold text-ember-600 hover:underline">
              Any
            </button>
          )}
        </div>
        <div className="mt-3 max-h-[300px] space-y-1 overflow-y-auto pr-1 scroll-thin">
          {(data?.facets.brands || []).map((b) => {
            const selected = filters.brand.toLowerCase() === b.name.toLowerCase();
            return (
              <button
                key={b.name}
                onClick={() => update({ brand: selected ? "" : b.name })}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] font-medium transition ${
                  selected ? "bg-navy-950 text-white" : "text-navy-700 hover:bg-navy-50"
                }`}
              >
                <span className="truncate">{b.name}</span>
                <span className={`ml-2 shrink-0 text-[11px] font-bold ${selected ? "text-white/70" : "text-navy-400"}`}>{b.products}</span>
              </button>
            );
          })}
          {data && data.facets.brands.length === 0 && (
            <p className="px-3 py-2 text-xs text-navy-400">No brands match this search.</p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Header band */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-ember-500/25 blur-3xl" />
        <div className="container-x relative py-10 sm:py-14">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="eyebrow !text-ember-300">Explore the stock room</span>
              <h1 className="mt-2 font-display text-4xl font-semibold leading-tight sm:text-5xl">
                Search every item we have.
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/65">
                {(data?.totalAll ?? totalCount).toLocaleString()} stock lines with live in stock, low stock and out of stock status. Search by model, brand, code or category.
              </p>
            </div>
            <div className="hidden rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-white/60 backdrop-blur lg:block">
              <p className="font-semibold text-white">Prices are shared on enquiry.</p>
              <p className="mt-0.5">Send an enquiry and our team confirms today&apos;s best price.</p>
            </div>
          </div>

          <form
            className="mt-7 flex flex-col gap-2 rounded-2xl border border-white/10 bg-white p-2 shadow-lift sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              setFilters((f) => ({ ...f, q: qInput.trim() }));
              setPage(1);
            }}
          >
            <div className="flex flex-1 items-center gap-2.5 px-2">
              <Search className="h-5 w-5 shrink-0 text-navy-400" />
              <input
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder="Search Samsung A07, 20W charger, glass, 0550-005679…"
                className="w-full bg-transparent py-2.5 text-sm text-navy-950 placeholder:text-navy-300 focus:outline-none sm:text-[15px]"
                aria-label="Search stock"
                maxLength={100}
              />
              {qInput && (
                <button
                  type="button"
                  onClick={() => {
                    setQInput("");
                    setFilters((f) => ({ ...f, q: "" }));
                  }}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-navy-400 hover:bg-navy-100 hover:text-navy-800"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button type="submit" className="btn-primary px-6 py-3">
              <Search className="h-4 w-4" /> Search stock
            </button>
          </form>
        </div>
      </section>

      <section className="container-x py-8 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 rounded-2xl border border-navy-100 bg-white p-5 shadow-card">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-navy-950">Filters</h2>
                {hasFilters && (
                  <button onClick={clearAll} className="inline-flex items-center gap-1 text-[11px] font-bold text-ember-600 hover:underline">
                    <RotateCcw className="h-3 w-3" /> Clear all
                  </button>
                )}
              </div>
              {filterPanel}
            </div>
          </aside>

          {/* Results */}
          <div ref={resultsRef} className="min-w-0 scroll-mt-28">
            <div className="flex flex-col gap-3 rounded-2xl border border-navy-100 bg-white px-4 py-3.5 shadow-card sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-navy-950">
                  {selectedCategory ? selectedCategory.name : filters.brand ? `${filters.brand} products` : "All products"}
                </p>
                <p className="mt-0.5 text-xs text-navy-500">
                  {loading && !data ? "Checking stock…" : data ? `${data.total.toLocaleString()} items found${data.total > 0 ? ` · showing ${showingFrom}–${showingTo}` : ""}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowFilters((v) => !v)}
                  className={`btn-outline btn-sm lg:hidden ${hasFilters ? "!border-ember-300 !text-ember-700" : ""}`}
                  aria-expanded={showFilters}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Filters{hasFilters ? ` (${activeChips.length})` : ""}
                </button>
                <label htmlFor="sort" className="sr-only">Sort products</label>
                <select
                  id="sort"
                  value={filters.sort}
                  onChange={(e) => update({ sort: e.target.value })}
                  className="select min-w-[170px] !py-2 text-[13px] font-medium"
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {showFilters && (
              <div className="mt-3 rounded-2xl border border-navy-100 bg-white p-5 shadow-card lg:hidden">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-xl font-semibold">Filters</h2>
                  <div className="flex items-center gap-3">
                    {hasFilters && (
                      <button onClick={clearAll} className="text-xs font-bold text-ember-600">Clear all</button>
                    )}
                    <button onClick={() => setShowFilters(false)} className="grid h-8 w-8 place-items-center rounded-full bg-navy-50" aria-label="Close filters">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {filterPanel}
              </div>
            )}

            {activeChips.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-navy-400">Active:</span>
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    onClick={() => {
                      if (chip.key === "q") setQInput("");
                      update({ [chip.key]: "" } as Partial<Filters>);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-navy-950 px-3 py-1.5 text-[11.5px] font-semibold text-white transition hover:bg-ember-600"
                  >
                    {chip.label} <X className="h-3 w-3" />
                  </button>
                ))}
                <button onClick={clearAll} className="text-[11.5px] font-bold text-ember-600 hover:underline">Clear all</button>
              </div>
            )}

            {error && (
              <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
                <p className="text-sm font-semibold text-rose-700">{error}</p>
                <button onClick={() => setPage((p) => p)} className="btn-outline btn-sm mt-3">Try again</button>
              </div>
            )}

            {!error && loading && !data && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            )}

            {data && data.items.length === 0 && !loading && (
              <div className="mt-5 rounded-2xl border border-dashed border-navy-200 bg-white px-6 py-14 text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-navy-50 text-navy-400">
                  <PackageSearch className="h-7 w-7" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold text-navy-950">No stock matches these filters.</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-500">
                  Try a shorter search, choose another brand, or clear the filters. You can also ask us and we will check the stock room for you.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button onClick={clearAll} className="btn-dark btn-sm"><RotateCcw className="h-3.5 w-3.5" /> Clear filters</button>
                  <Link href="/about#contact" className="btn-outline btn-sm">Ask our team</Link>
                </div>
              </div>
            )}

            {data && data.items.length > 0 && (
              <>
                <div className={`mt-5 grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-50" : "opacity-100"}`}>
                  {data.items.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>

                {data.pages > 1 && (
                  <div className="mt-8 flex flex-col items-center justify-between gap-3 rounded-2xl border border-navy-100 bg-white px-4 py-3 shadow-card sm:flex-row">
                    <p className="text-xs text-navy-500">
                      Page <span className="font-bold text-navy-950">{data.page}</span> of {data.pages} · {data.total.toLocaleString()} items
                    </p>
                    <div className="flex items-center gap-2">
                      <button onClick={() => goPage(data.page - 1)} disabled={data.page <= 1 || loading} className="btn-outline btn-sm">
                        <ChevronLeft className="h-3.5 w-3.5" /> Previous
                      </button>
                      {Array.from({ length: Math.min(5, data.pages) }).map((_, i) => {
                        const start = Math.max(1, Math.min(data.page - 2, data.pages - 4));
                        const p = start + i;
                        if (p > data.pages) return null;
                        return (
                          <button
                            key={p}
                            onClick={() => goPage(p)}
                            disabled={loading}
                            className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold transition ${
                              p === data.page ? "bg-navy-950 text-white" : "text-navy-600 hover:bg-navy-100"
                            }`}
                            aria-label={`Page ${p}`}
                            aria-current={p === data.page ? "page" : undefined}
                          >
                            {p}
                          </button>
                        );
                      })}
                      <button onClick={() => goPage(data.page + 1)} disabled={data.page >= data.pages || loading} className="btn-outline btn-sm">
                        Next <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
                {loading && (
                  <p className="mt-4 flex items-center justify-center gap-2 text-xs font-medium text-navy-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating live stock…
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
