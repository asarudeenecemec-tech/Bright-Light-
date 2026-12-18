"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  CheckCircle2,
  History,
  Loader2,
  PackagePlus,
  ReceiptText,
  RefreshCw,
  Search,
} from "lucide-react";
import { formatAED, formatDateTime } from "@/lib/catalog";
import type { InvoiceDetail, ReturnRow } from "@/lib/invoices";

export default function ReturnsManager({
  initialInvoice = "",
  initialItem = null,
}: {
  initialInvoice?: string;
  initialItem?: number | null;
}) {
  const [invoiceNo, setInvoiceNo] = useState(initialInvoice);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [detail, setDetail] = useState<InvoiceDetail | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [history, setHistory] = useState<ReturnRow[]>([]);
  const [historyBusy, setHistoryBusy] = useState(true);
  const [historyError, setHistoryError] = useState("");

  async function loadHistory() {
    setHistoryBusy(true);
    setHistoryError("");
    try {
      const res = await fetch("/api/admin/returns", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not load returns.");
      setHistory(data.items || []);
    } catch (err) {
      setHistoryError((err as Error).message || "Could not load returns.");
    } finally {
      setHistoryBusy(false);
    }
  }

  async function lookup(no: string, preselect?: number | null) {
    const clean = no.trim();
    if (!clean) {
      setLookupError("Enter an invoice number first.");
      return;
    }
    setLookupError("");
    setError("");
    setLookupBusy(true);
    try {
      const res = await fetch(`/api/admin/invoices/lookup?no=${encodeURIComponent(clean)}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDetail(null);
        setSelectedId(null);
        setLookupError(data.error || "Invoice not found.");
        return;
      }
      const d = data as InvoiceDetail;
      setDetail(d);
      setInvoiceNo(d.invoice.invoice_no);
      const returnable = d.items.filter((it) => (it.remaining_qty || 0) > 0);
      const found =
        (preselect ? returnable.find((it) => Number(it.id) === Number(preselect)) : undefined) || returnable[0] || null;
      setSelectedId(found ? Number(found.id) : null);
      setUnitPrice(found ? String(found.unit_price) : "");
      setQuantity("1");
    } catch {
      setLookupError("Connection problem. Please try again.");
    } finally {
      setLookupBusy(false);
    }
  }

  useEffect(() => {
    loadHistory();
    if (initialInvoice) lookup(initialInvoice, initialItem);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items = detail?.items || [];
  const selected = items.find((it) => Number(it.id) === selectedId) || null;
  const remaining = selected ? Number(selected.remaining_qty || 0) : 0;
  const qtyNum = Number(quantity);
  const priceNum = Number(unitPrice);
  const qtyValid = Number.isFinite(qtyNum) && Number.isInteger(qtyNum) && qtyNum > 0 && qtyNum <= remaining;
  const priceValid = unitPrice !== "" && Number.isFinite(priceNum) && priceNum >= 0;
  const refund = qtyValid && priceValid ? qtyNum * priceNum : 0;
  const canSubmit = Boolean(selected) && qtyValid && priceValid && !busy;

  function pickItem(itemId: number) {
    setSelectedId(itemId);
    const it = items.find((x) => Number(x.id) === itemId);
    if (it) {
      setUnitPrice(String(it.unit_price));
      setQuantity("1");
      setError("");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!detail || !selected) {
      setError("Find an invoice and select the item that is coming back.");
      return;
    }
    if (!qtyValid) {
      setError(`Enter a whole quantity between 1 and ${remaining}.`);
      return;
    }
    if (!priceValid) {
      setError("Enter a return price of zero or more.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceNo: detail.invoice.invoice_no,
          invoiceItemId: Number(selected.id),
          quantity: qtyNum,
          unitPrice: priceNum,
          reason: reason.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not process the return.");
        setBusy(false);
        return;
      }
      const msg = `${data.quantity ?? qtyNum} × ${data.productName || selected.name} returned on ${data.invoiceNo || detail.invoice.invoice_no}. Refund ${formatAED(Number(data.refund || refund))}. Stock is back in.`;
      setSuccess(msg);
      setReason("");
      await Promise.all([lookup(detail.invoice.invoice_no), loadHistory()]);
    } catch {
      setError("Connection problem. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ember-600">Stock control</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-navy-950 sm:text-4xl">Returns</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            Enter the invoice number, quantity and return price. The returned quantity goes straight back into shop stock.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/invoices" className="btn-outline btn-sm shrink-0"><ReceiptText className="h-3.5 w-3.5" /> All invoices</Link>
          <a href="/api/admin/reports/returns" className="btn-outline btn-sm shrink-0"><ArrowDownToLine className="h-3.5 w-3.5" /> Download Excel</a>
        </div>
      </div>

      {success && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5" role="status">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div className="flex-1">
            <p className="text-sm font-bold text-emerald-900">Stock returned to the shelf.</p>
            <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">{success}</p>
          </div>
          <button onClick={() => setSuccess("")} className="text-xs font-bold text-emerald-700 hover:underline">Dismiss</button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-12">
        {/* Return form */}
        <form onSubmit={submit} className="space-y-5 xl:col-span-7">
          {/* Step 1 */}
          <div className="admin-card p-5">
            <h2 className="font-display text-xl font-semibold text-navy-950">1. Find the invoice</h2>
            <p className="mt-0.5 text-xs text-slate-500">Type the invoice number from the customer&apos;s receipt, for example INV-1001.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <ReceiptText className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  placeholder="INV-1001"
                  className="input !py-3 !pl-10 font-mono uppercase"
                  aria-label="Invoice number"
                  maxLength={40}
                />
              </div>
              <button
                type="button"
                onClick={() => lookup(invoiceNo)}
                disabled={lookupBusy}
                className="btn-dark shrink-0 px-5 py-3"
              >
                {lookupBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                {lookupBusy ? "Looking…" : "Find invoice"}
              </button>
            </div>
            {lookupError && (
              <p className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {lookupError}
              </p>
            )}

            {detail && (
              <div className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-navy-950 px-4 py-3 text-white">
                  <div>
                    <p className="font-mono text-sm font-bold">{detail.invoice.invoice_no}</p>
                    <p className="mt-0.5 text-[11px] text-white/55">
                      {detail.invoice.customer_name || "Walk-in customer"} · {formatDateTime(detail.invoice.created_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/45">Invoice total</p>
                    <p className="text-sm font-bold">{formatAED(detail.invoice.total)}</p>
                  </div>
                </div>

                <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Choose the item coming back</p>
                <div className="mt-2 space-y-2">
                  {items.map((it) => {
                    const rem = Number(it.remaining_qty || 0);
                    const active = Number(it.id) === selectedId;
                    const disabled = rem <= 0;
                    return (
                      <label
                        key={it.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                          disabled
                            ? "cursor-not-allowed border-slate-100 bg-slate-50 opacity-60"
                            : active
                              ? "border-ember-400 bg-ember-50/60 ring-2 ring-ember-100"
                              : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="return-item"
                          className="mt-1 h-4 w-4 accent-ember-500"
                          checked={active}
                          disabled={disabled}
                          onChange={() => pickItem(Number(it.id))}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-semibold leading-snug text-navy-950">{it.name}</span>
                          <span className="mt-0.5 block font-mono text-[11px] text-slate-400">{it.sku}</span>
                          <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            <span>Sold: <b className="text-navy-800">{it.quantity}</b></span>
                            <span>Already returned: <b className="text-navy-800">{it.returned_qty || 0}</b></span>
                            <span>Can return: <b className={rem > 0 ? "text-emerald-700" : "text-rose-600"}>{rem}</b></span>
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-[13px] font-bold text-navy-950">{formatAED(it.unit_price)}</span>
                          <span className="block text-[10px] text-slate-400">sold price</span>
                          {rem <= 0 && <span className="mt-1 inline-block rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">Fully returned</span>}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {items.every((it) => Number(it.remaining_qty || 0) <= 0) && (
                  <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                    Every item on this invoice has already been returned. Nothing can be returned again.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Step 2 */}
          <div className={`admin-card p-5 transition ${detail && selected ? "" : "opacity-60"}`}>
            <h2 className="font-display text-xl font-semibold text-navy-950">2. Quantity and return price</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {selected
                ? `Returning: ${selected.name}. Up to ${remaining} can come back on this invoice.`
                : "Find an invoice above to choose an item first."}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="ret-qty">Return quantity</label>
                <input
                  id="ret-qty"
                  type="number"
                  min={1}
                  max={Math.max(1, remaining)}
                  step={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  disabled={!selected}
                  className={`input !py-3 ${selected && !qtyValid ? "!border-rose-300" : ""}`}
                />
                {selected && !qtyValid && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600">Enter a whole number from 1 to {remaining}.</p>
                )}
              </div>
              <div>
                <label className="label" htmlFor="ret-price">Return price per unit (AED)</label>
                <input
                  id="ret-price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  disabled={!selected}
                  placeholder="0.00"
                  className={`input !py-3 ${selected && !priceValid ? "!border-rose-300" : ""}`}
                />
                <p className="mt-1 text-[11px] text-slate-400">Starts from the price on the invoice. Change it only if you agreed a different refund.</p>
              </div>
            </div>
            <div className="mt-4">
              <label className="label" htmlFor="ret-reason">Reason (optional)</label>
              <input
                id="ret-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={!selected}
                placeholder="Example: Customer changed mind, item faulty, wrong model…"
                className="input !py-3"
                maxLength={300}
              />
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Refund total</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {selected && qtyValid && priceValid ? `${qtyNum} × ${formatAED(priceNum)}` : "Enter quantity and price"}
                </p>
              </div>
              <p className="font-display text-2xl font-semibold text-navy-950">{formatAED(refund)}</p>
            </div>

            {error && (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}

            <button type="submit" disabled={!canSubmit} className="btn-primary mt-4 w-full py-3">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackagePlus className="h-4 w-4" />}
              {busy ? "Returning to stock…" : "Return to stock"}
            </button>
            <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
              <ArrowLeftRight className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              This records the refund and adds the quantity back to the product&apos;s stock in one step. It cannot be undone from this page, so check the quantity and price first.
            </p>
          </div>
        </form>

        {/* History */}
        <div className="xl:col-span-5">
          <div className="admin-card overflow-hidden xl:sticky xl:top-6">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-navy-950">
                  <History className="h-4 w-4 text-slate-400" /> Return history
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">Latest {history.length} return{history.length === 1 ? "" : "s"}</p>
              </div>
              <button onClick={loadHistory} disabled={historyBusy} className="btn-outline btn-sm" aria-label="Refresh return history">
                <RefreshCw className={`h-3.5 w-3.5 ${historyBusy ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
            {historyError && <p className="border-b border-rose-100 bg-rose-50 px-5 py-2.5 text-xs text-rose-700">{historyError}</p>}
            {historyBusy && history.length === 0 ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-16 w-full rounded-xl" />)}
              </div>
            ) : history.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400"><ArrowLeftRight className="h-5 w-5" /></span>
                <p className="mt-3 text-sm font-semibold text-slate-600">No returns yet.</p>
                <p className="mt-1 text-xs text-slate-400">Returns you process will be listed here with the refund and reason.</p>
              </div>
            ) : (
              <ul className="max-h-[620px] divide-y divide-slate-100 overflow-y-auto scroll-thin">
                {history.map((r) => (
                  <li key={r.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold leading-snug text-navy-950">{r.name}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-400">{r.sku}</p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] font-bold text-ember-600">{r.invoice_no}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                      <span className="text-slate-500">
                        <b className="text-navy-900">{r.quantity}</b> returned at {formatAED(r.unit_price)}
                      </span>
                      <span className="font-bold text-emerald-700">Refund {formatAED(r.refund_total)}</span>
                    </div>
                    {r.reason && <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11.5px] text-slate-600">{r.reason}</p>}
                    <p className="mt-1.5 text-[10.5px] text-slate-400">
                      {formatDateTime(r.created_at)}{r.created_by_name ? ` · by ${r.created_by_name}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
