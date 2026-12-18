"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { formatAED } from "@/lib/catalog";
import { VAT_RATE, vatFromInclusive } from "@/lib/vat";
import type { AdminProduct } from "@/lib/products";

type CartLine = {
  productId: number;
  name: string;
  sku: string;
  stock: number;
  quantity: number;
  unitPrice: number;
};

export default function InvoiceCreator({ cashierName }: { cashierName: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AdminProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchTouched, setSearchTouched] = useState(false);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "" });
  const [discount, setDiscount] = useState("");
  const [withVat, setWithVat] = useState(false);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const searchRef = useRef<HTMLDivElement>(null);

  // Search stock as the admin types.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/products?q=${encodeURIComponent(q)}&status=active&limit=12&sort=name-asc`, {
          signal: ctrl.signal,
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) setResults(data.items || []);
      } catch {
        /* ignore aborted searches */
      } finally {
        if (!ctrl.signal.aborted) setSearching(false);
      }
    }, 260);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);

  // Close the result list on an outside click.
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchTouched(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function addProduct(p: AdminProduct) {
    setError("");
    setQuery("");
    setResults([]);
    setSearchTouched(false);
    setLines((prev) => {
      const existing = prev.find((l) => l.productId === p.id);
      if (existing) {
        return prev.map((l) => (l.productId === p.id ? { ...l, quantity: Math.min(l.stock, l.quantity + 1) || l.quantity + 1 } : l));
      }
      return [
        ...prev,
        {
          productId: p.id,
          name: p.name,
          sku: p.sku,
          stock: p.stock,
          quantity: 1,
          unitPrice: p.sellingPrice > 0 ? p.sellingPrice : p.cost,
        },
      ];
    });
  }

  const setLine = (productId: number, key: "quantity" | "unitPrice", raw: string) => {
    const n = raw === "" ? NaN : Number(raw);
    setLines((prev) => prev.map((l) => (l.productId === productId ? { ...l, [key]: n } : l)));
  };

  const removeLine = (productId: number) => setLines((prev) => prev.filter((l) => l.productId !== productId));

  const lineError = (l: CartLine): string => {
    if (!Number.isFinite(l.quantity) || l.quantity <= 0 || !Number.isInteger(l.quantity)) return "Enter a whole quantity above zero.";
    if (l.quantity > l.stock) return `Only ${Math.max(0, l.stock)} in stock.`;
    if (!Number.isFinite(l.unitPrice) || l.unitPrice < 0) return "Enter a valid price.";
    return "";
  };

  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + (Number.isFinite(l.quantity) && Number.isFinite(l.unitPrice) ? Math.max(0, l.quantity) * Math.max(0, l.unitPrice) : 0), 0),
    [lines],
  );
  const discountNum = Number(discount || 0);
  const safeDiscount = Number.isFinite(discountNum) ? Math.min(Math.max(0, discountNum), subtotal) : 0;
  const total = subtotal - safeDiscount;
  const vatSplit = withVat ? vatFromInclusive(total) : { excl: total, vat: 0, total };
  const hasLineErrors = lines.some((l) => Boolean(lineError(l)));
  const canSubmit = lines.length > 0 && !hasLineErrors && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (lines.length === 0) {
      setError("Add at least one product to the invoice.");
      return;
    }
    if (hasLineErrors) {
      setError("Fix the highlighted lines before creating the invoice.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customer.name.trim(),
          customerPhone: customer.phone.trim(),
          customerEmail: customer.email.trim(),
          discount: safeDiscount,
          notes: notes.trim(),
          withVat,
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, unitPrice: l.unitPrice })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not create the invoice.");
        setBusy(false);
        return;
      }
      router.push(`/admin/invoices/${data.id}?created=1`);
      router.refresh();
    } catch {
      setError("Connection problem. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Link href="/admin/invoices" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-ember-600">
            <ArrowLeft className="h-3.5 w-3.5" /> All invoices
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-navy-950 sm:text-4xl">Create invoice</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Add products or scan-style type the ID. Stock comes off the shelf when you save. Cashier: <span className="font-semibold text-navy-800">{cashierName}</span>.
          </p>
        </div>
        <Link href="/admin/returns" className="btn-outline btn-sm shrink-0">Return stock instead</Link>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        {/* Left: products & customer */}
        <div className="space-y-5 xl:col-span-8">
          {/* Product picker */}
          <div className="admin-card p-5">
            <h2 className="font-display text-xl font-semibold text-navy-950">1. Add products</h2>
            <p className="mt-0.5 text-xs text-slate-500">Search by product name, ID / SKU or brand.</p>
            <div className="relative mt-4" ref={searchRef}>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchTouched(true);
                }}
                onFocus={() => setSearchTouched(true)}
                placeholder="Type to search stock… e.g. Samsung A07 or 0550-005679"
                className="input !py-3 !pl-10 !pr-10"
                aria-label="Search products to add"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              )}

              {searchTouched && query.trim() !== "" && (
                <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-[340px] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl scroll-thin">
                  {searching && (
                    <p className="flex items-center gap-2 px-4 py-3 text-xs text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching stock…</p>
                  )}
                  {!searching && results.length === 0 && (
                    <p className="px-4 py-4 text-xs text-slate-500">No active stock matches “{query.trim()}”. Check the spelling, or add the product first.</p>
                  )}
                  {!searching && results.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => addProduct(p)}
                      className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 text-left transition last:border-0 hover:bg-ember-50/60"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold text-navy-950">{p.name}</span>
                        <span className="mt-0.5 block text-[11px] text-slate-400">{p.brand} · <span className="font-mono">{p.sku}</span></span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className={`block text-xs font-bold ${p.stock <= 0 ? "text-rose-600" : p.stock <= 3 ? "text-amber-600" : "text-emerald-600"}`}>
                          {p.stock <= 0 ? "Out of stock" : `${p.stock} in stock`}
                        </span>
                        <span className="block text-[11px] text-slate-400">
                          {p.sellingPrice > 0 ? formatAED(p.sellingPrice) : `Cost ${formatAED(p.cost)}`}
                        </span>
                      </span>
                      <Plus className="ml-1 h-4 w-4 shrink-0 text-ember-500" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cart */}
            {lines.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-200 px-5 py-9 text-center">
                <ShoppingCart className="mx-auto h-7 w-7 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-600">No products on this invoice yet.</p>
                <p className="mt-0.5 text-xs text-slate-400">Use the search box above to add the first item.</p>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[660px] text-left text-sm">
                  <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    <tr>
                      <th className="px-3.5 py-2.5">Product</th>
                      <th className="w-28 px-3 py-2.5">Price (AED)</th>
                      <th className="w-24 px-3 py-2.5">Qty</th>
                      <th className="w-28 px-3 py-2.5 text-right">Line total</th>
                      <th className="w-12 px-3 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lines.map((l) => {
                      const err = lineError(l);
                      const lineTotal = Number.isFinite(l.quantity) && Number.isFinite(l.unitPrice) ? Math.max(0, l.quantity) * Math.max(0, l.unitPrice) : 0;
                      return (
                        <tr key={l.productId} className="align-top">
                          <td className="px-3.5 py-3">
                            <p className="text-[13px] font-semibold leading-snug text-navy-950">{l.name}</p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              <span className="font-mono">{l.sku}</span> · {l.stock} in stock
                            </p>
                            {err && <p className="mt-1 text-[11px] font-semibold text-rose-600">{err}</p>}
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={Number.isFinite(l.unitPrice) ? l.unitPrice : ""}
                              onChange={(e) => setLine(l.productId, "unitPrice", e.target.value)}
                              className={`input !px-2.5 !py-1.5 text-[13px] ${!Number.isFinite(l.unitPrice) || l.unitPrice < 0 ? "!border-rose-300" : ""}`}
                              aria-label={`Unit price for ${l.name}`}
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <input
                              type="number"
                              min={1}
                              max={Math.max(1, l.stock)}
                              step={1}
                              value={Number.isFinite(l.quantity) ? l.quantity : ""}
                              onChange={(e) => setLine(l.productId, "quantity", e.target.value)}
                              className={`input !px-2.5 !py-1.5 text-[13px] ${err ? "!border-rose-300" : ""}`}
                              aria-label={`Quantity for ${l.name}`}
                            />
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right text-[13px] font-bold text-navy-950">{formatAED(lineTotal)}</td>
                          <td className="px-3 py-2.5 text-right">
                            <button type="button" onClick={() => removeLine(l.productId)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600" title="Remove line" aria-label={`Remove ${l.name}`}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Customer */}
          <div className="admin-card p-5">
            <h2 className="font-display text-xl font-semibold text-navy-950">2. Customer details <span className="text-sm font-normal text-slate-400">(optional)</span></h2>
            <p className="mt-0.5 text-xs text-slate-500">Leave empty for a walk-in sale. These details appear on the invoice and PDF.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="inv-name">Customer name</label>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input id="inv-name" className="input !pl-10" value={customer.name} onChange={(e) => setCustomer((c) => ({ ...c, name: e.target.value }))} placeholder="Walk-in customer" maxLength={100} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="inv-phone">Phone / WhatsApp</label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input id="inv-phone" type="tel" className="input !pl-10" value={customer.phone} onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))} placeholder="+971 50 000 0000" maxLength={30} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="inv-email">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input id="inv-email" type="email" className="input !pl-10" value={customer.email} onChange={(e) => setCustomer((c) => ({ ...c, email: e.target.value }))} placeholder="Optional" maxLength={120} />
                </div>
              </div>
            </div>
            <div className="mt-4">
              <label className="label" htmlFor="inv-notes">Notes on invoice (optional)</label>
              <textarea id="inv-notes" className="input min-h-[70px] resize-y" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Example: Warranty note, IMEI, repair reference…" maxLength={1000} />
            </div>
          </div>
        </div>

        {/* Right: summary */}
        <div className="xl:col-span-4">
          <div className="sticky top-6 space-y-4">
            <div className="overflow-hidden rounded-2xl bg-navy-950 text-white shadow-lift">
              <div className="bg-grid pointer-events-none absolute inset-0 opacity-30" />
              <div className="relative p-5">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-ember-500 text-white"><ReceiptText className="h-4 w-4" /></span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Invoice summary</p>
                    <p className="text-sm font-semibold">Bright Light Electronics</p>
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">Billing option</p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl bg-white/10 p-1" role="group" aria-label="VAT billing option">
                    <button
                      type="button"
                      onClick={() => setWithVat(false)}
                      aria-pressed={!withVat}
                      className={`rounded-lg px-2 py-1.5 text-[11.5px] font-bold transition ${!withVat ? "bg-white text-navy-950 shadow" : "text-white/60 hover:text-white"}`}
                    >
                      Without VAT
                    </button>
                    <button
                      type="button"
                      onClick={() => setWithVat(true)}
                      aria-pressed={withVat}
                      className={`rounded-lg px-2 py-1.5 text-[11.5px] font-bold transition ${withVat ? "bg-ember-500 text-white shadow" : "text-white/60 hover:text-white"}`}
                    >
                      With VAT {VAT_RATE}%
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between text-white/70">
                    <span>Items ({lines.reduce((s, l) => s + (Number.isFinite(l.quantity) ? Math.max(0, l.quantity) : 0), 0)})</span>
                    <span className="font-semibold text-white">{formatAED(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-white/70">
                    <label htmlFor="inv-discount" className="shrink-0">Discount (AED)</label>
                    <input
                      id="inv-discount"
                      type="number"
                      min={0}
                      max={subtotal}
                      step="0.01"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      placeholder="0.00"
                      className="w-28 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-right text-sm font-semibold text-white placeholder:text-white/30 focus:border-ember-400 focus:outline-none"
                    />
                  </div>
                  {withVat && (
                    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 text-[12.5px] text-white/70">
                      <div className="flex items-center justify-between gap-3">
                        <span>Excl. price (before VAT)</span>
                        <span className="font-semibold text-white">{formatAED(vatSplit.excl)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>VAT {VAT_RATE}%</span>
                        <span className="font-semibold text-white">{formatAED(vatSplit.vat)}</span>
                      </div>
                    </div>
                  )}
                  <div className="mt-3 flex items-baseline justify-between border-t border-white/10 pt-3">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-white/45">Total</span>
                    <span className="font-display text-3xl font-semibold text-white">{formatAED(total)}</span>
                  </div>
                </div>

                {error && (
                  <p className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-2.5 text-xs leading-relaxed text-rose-100" role="alert">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                  </p>
                )}

                <button type="submit" disabled={!canSubmit} className="btn-primary mt-5 w-full py-3">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {busy ? "Creating invoice…" : "Create invoice & remove stock"}
                </button>
                <p className="mt-3 text-center text-[11px] leading-relaxed text-white/45">
                  Saving creates the invoice, takes the sold quantity off stock, and opens the invoice page with the PDF download.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-500">
              <p className="font-bold text-navy-950">Good to know</p>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>Prices start from the selling price set in stock. If it is blank, the cost price is used.</li>
                <li>With VAT 5%: prices are VAT inclusive. Example: 100.00 = Excl. 95.00 + VAT 5% 5.00.</li>
                <li>You can change the price for this sale only. The stock price is not changed.</li>
                <li>If there is not enough stock, the invoice is not created and no stock is removed.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
