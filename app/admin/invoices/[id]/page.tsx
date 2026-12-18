import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftRight,
  BadgeCheck,
  CheckCircle2,
  CircleDollarSign,
  Mail,
  Phone,
  RotateCcw,
  UserRound,
} from "lucide-react";
import InvoiceActions from "@/components/admin/InvoiceActions";
import { formatAED, formatDateTime } from "@/lib/catalog";
import { getInvoiceDetailById } from "@/lib/invoices";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const detail = await getInvoiceDetailById(Number(id));
  return { title: detail ? `Invoice ${detail.invoice.invoice_no}` : "Invoice not found" };
}

export default async function InvoiceDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const detail = await getInvoiceDetailById(Number(id));
  if (!detail) notFound();

  const { invoice, items, returns } = detail;
  const created = (Array.isArray(sp.created) ? sp.created[0] : sp.created) === "1";
  const canReturn = items.some((it) => (it.remaining_qty || 0) > 0);
  const refundTotal = returns.reduce((s, r) => s + Number(r.refund_total || 0), 0);
  const netTotal = Math.max(0, Number(invoice.total) - refundTotal);
  const vatRate = Number(invoice.vat_rate || 0);
  const taxableAmount = Number(invoice.taxable_amount || 0);
  const vatAmount = Number(invoice.vat_amount || 0);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Link href="/admin/invoices" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-ember-600">
            ← All invoices
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-navy-950 sm:text-4xl">
            Invoice <span className="font-mono text-[0.85em]">{invoice.invoice_no}</span>
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">Created {formatDateTime(invoice.created_at)} by {invoice.created_by_name || "Admin"}.</p>
        </div>
        <InvoiceActions invoiceId={Number(invoice.id)} invoiceNo={invoice.invoice_no} canReturn={canReturn} />
      </div>

      {created && (
        <div className="no-print flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="text-sm font-bold text-emerald-900">Invoice {invoice.invoice_no} created. Stock is updated.</p>
            <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
              Download the PDF for the customer, or print this page. If the customer brings something back, use “Return stock”.
            </p>
          </div>
        </div>
      )}

      {/* Printable invoice */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {/* Letterhead */}
        <div className="relative overflow-hidden bg-navy-950 px-6 py-7 text-white sm:px-8">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
            <div>
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-ember-400 to-ember-600 text-lg font-black text-white">B</span>
                <div>
                  <p className="font-display text-2xl font-bold leading-none">Bright Light Electronics</p>
                  <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-ember-300">Premium brands · Ras Al Khaimah</p>
                </div>
              </div>
              <p className="mt-5 max-w-xs text-xs leading-relaxed text-white/60">
                Behind Gulf Cinema, Near Ajman Building, Ras Al Khaimah
                <br />
                Business Partner: Naser Ali .D
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
                {vatRate > 0 ? `Tax invoice · VAT ${vatRate}%` : "Receipt"}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-white">{invoice.invoice_no}</p>
              <p className="mt-1 text-xs text-white/60">{formatDateTime(invoice.created_at)}</p>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white/80">
                <BadgeCheck className="h-3 w-3 text-ember-300" /> Walk-in sale
              </span>
            </div>
          </div>
        </div>

        {/* Customer + totals strip */}
        <div className="grid gap-4 border-b border-slate-100 px-6 py-5 sm:grid-cols-3 sm:px-8">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"><UserRound className="h-4 w-4" /></span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Customer</p>
              <p className="mt-0.5 truncate text-sm font-bold text-navy-950">{invoice.customer_name || "Walk-in customer"}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"><Phone className="h-4 w-4" /></span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Phone</p>
              <p className="mt-0.5 truncate text-sm font-bold text-navy-950">{invoice.customer_phone || "—"}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"><Mail className="h-4 w-4" /></span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Email</p>
              <p className="mt-0.5 truncate text-sm font-bold text-navy-950">{invoice.customer_email || "—"}</p>
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              <tr>
                <th className="px-6 py-3 sm:px-8">Item</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Unit price</th>
                <th className="px-4 py-3 text-right">Line total</th>
                <th className="no-print px-6 py-3 text-right sm:px-8">Returned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it) => (
                <tr key={it.id} className="align-top">
                  <td className="px-6 py-4 sm:px-8">
                    <p className="text-[13.5px] font-semibold text-navy-950">{it.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">{it.sku}</p>
                    {!it.product_id && <p className="mt-1 text-[11px] font-semibold text-amber-600">This product was deleted from stock after the sale.</p>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right text-[13px] text-slate-700">{it.quantity}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-right text-[13px] text-slate-700">{formatAED(it.unit_price)}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-right text-[13px] font-bold text-navy-950">{formatAED(it.line_total)}</td>
                  <td className="no-print whitespace-nowrap px-6 py-4 text-right sm:px-8">
                    {Number(it.returned_qty || 0) > 0 ? (
                      <span className="chip border border-amber-200 bg-amber-50 text-amber-700">{it.returned_qty} returned</span>
                    ) : (
                      <span className="text-xs text-slate-300">None</span>
                    )}
                    {(it.remaining_qty || 0) > 0 && (
                      <Link
                        href={`/admin/returns?invoice=${encodeURIComponent(invoice.invoice_no)}&item=${it.id}`}
                        className="ml-2 inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:border-ember-300 hover:text-ember-600"
                      >
                        <RotateCcw className="h-3 w-3" /> Return
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals + notes */}
        <div className="grid gap-6 border-t border-slate-100 px-6 py-6 sm:grid-cols-2 sm:px-8">
          <div className="text-xs leading-relaxed text-slate-500">
            {invoice.notes ? (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Notes</p>
                <p className="mt-1.5 whitespace-pre-line text-[13px] text-slate-700">{invoice.notes}</p>
              </>
            ) : (
              <p className="italic text-slate-400">No notes on this invoice.</p>
            )}
            <p className="mt-6 text-[11px] text-slate-400">This document was created by Bright Light Electronics. Keep it for warranty and returns.</p>
          </div>
          <div className="sm:justify-self-end sm:pl-8">
            <dl className="w-full space-y-2 text-sm sm:min-w-[260px]">
              {(vatRate === 0 || Number(invoice.discount) > 0) && (
                <div className="flex justify-between gap-8 text-slate-600">
                  <dt>Subtotal</dt>
                  <dd className="font-semibold text-navy-950">{formatAED(invoice.subtotal)}</dd>
                </div>
              )}
              {Number(invoice.discount) > 0 && (
                <div className="flex justify-between gap-8 text-slate-600">
                  <dt>Discount</dt>
                  <dd className="font-semibold text-rose-600">− {formatAED(invoice.discount)}</dd>
                </div>
              )}
              {vatRate > 0 && (
                <>
                  <div className="flex justify-between gap-8 text-slate-600">
                    <dt>Excl. price (before VAT)</dt>
                    <dd className="font-semibold text-navy-950">{formatAED(taxableAmount)}</dd>
                  </div>
                  <div className="flex justify-between gap-8 text-slate-600">
                    <dt>VAT {vatRate}%</dt>
                    <dd className="font-semibold text-navy-950">{formatAED(vatAmount)}</dd>
                  </div>
                </>
              )}
              <div className="flex items-baseline justify-between gap-8 border-t border-slate-200 pt-2.5">
                <dt className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Total</dt>
                <dd className="font-display text-2xl font-semibold text-navy-950">{formatAED(invoice.total)}</dd>
              </div>
              {refundTotal > 0 && (
                <>
                  <div className="flex justify-between gap-8 text-amber-700">
                    <dt>Refunded on returns</dt>
                    <dd className="font-semibold">− {formatAED(refundTotal)}</dd>
                  </div>
                  <div className="flex justify-between gap-8 rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800">
                    <dt className="font-bold">Net after returns</dt>
                    <dd className="font-bold">{formatAED(netTotal)}</dd>
                  </div>
                </>
              )}
            </dl>
          </div>
        </div>
      </div>

      {/* Returns on this invoice */}
      <div className="no-print admin-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-navy-950">Returns on this invoice</h2>
            <p className="mt-0.5 text-xs text-slate-500">Each return puts the quantity back into stock.</p>
          </div>
          {canReturn && (
            <Link href={`/admin/returns?invoice=${encodeURIComponent(invoice.invoice_no)}`} className="btn-dark btn-sm">
              <RotateCcw className="h-3.5 w-3.5" /> Return an item
            </Link>
          )}
        </div>
        {returns.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">Nothing has been returned from this invoice.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                <tr>
                  <th className="px-5 py-3">Item</th>
                  <th className="px-5 py-3 text-right">Qty</th>
                  <th className="px-5 py-3 text-right">Unit price</th>
                  <th className="px-5 py-3 text-right">Refund</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returns.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-3">
                      <p className="text-[13px] font-semibold text-navy-950">{r.name}</p>
                      <p className="font-mono text-[11px] text-slate-400">{r.sku}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-[13px] text-slate-700">{r.quantity}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-[13px] text-slate-700">{formatAED(r.unit_price)}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-[13px] font-bold text-navy-950">{formatAED(r.refund_total)}</td>
                    <td className="max-w-[240px] px-5 py-3 text-xs text-slate-500">{r.reason || "—"}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">{formatDateTime(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="no-print flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
        {canReturn ? <ArrowLeftRight className="h-4 w-4 shrink-0 text-ember-500" /> : <CircleDollarSign className="h-4 w-4 shrink-0 text-slate-400" />}
        {canReturn
          ? "To restock a returned item, enter the invoice number, quantity and return price on the Returns page. Stock goes back in automatically."
          : "Every item on this invoice has been fully returned or fully checked. Nothing more can be returned."}
      </div>
    </div>
  );
}
