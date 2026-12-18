import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpRight, CircleDollarSign, FileText, PlusCircle, RotateCcw } from "lucide-react";
import { formatAED, formatDateTime } from "@/lib/catalog";
import { listInvoices } from "@/lib/invoices";

export const metadata: Metadata = { title: "Invoices" };

export default async function AdminInvoicesPage() {
  const invoices = await listInvoices(500);
  const total = invoices.reduce((s, i) => s + Number(i.total || 0), 0);
  const returned = invoices.reduce((s, i) => s + Number(i.returned_count || 0), 0);
  const returnedInvoices = invoices.filter((i) => Number(i.returned_count || 0) > 0).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ember-600">Sales</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-navy-950 sm:text-4xl">Invoices</h1>
          <p className="mt-1.5 text-sm text-slate-500">Every sale, the stock it removed, and the PDF you gave the customer.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/invoices/new" className="btn-primary btn-sm"><PlusCircle className="h-3.5 w-3.5" /> Create invoice</Link>
          <a href="/api/admin/reports/invoices" className="btn-outline btn-sm"><ArrowDownToLine className="h-3.5 w-3.5" /> Download Excel</a>
          <Link href="/admin/returns" className="btn-outline btn-sm"><RotateCcw className="h-3.5 w-3.5" /> Process a return</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="admin-card p-4">
          <div className="flex items-center gap-2 text-slate-400"><FileText className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-wider">Invoices</span></div>
          <p className="mt-2 font-display text-2xl font-semibold text-navy-950">{invoices.length}</p>
        </div>
        <div className="admin-card p-4">
          <div className="flex items-center gap-2 text-slate-400"><CircleDollarSign className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-wider">Total sales</span></div>
          <p className="mt-2 break-words font-display text-2xl font-semibold text-navy-950">{formatAED(total)}</p>
        </div>
        <div className="admin-card p-4">
          <div className="flex items-center gap-2 text-slate-400"><RotateCcw className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-wider">Units returned</span></div>
          <p className="mt-2 font-display text-2xl font-semibold text-navy-950">{returned}</p>
          <p className="text-[11px] text-slate-500">on {returnedInvoices} invoice{returnedInvoices === 1 ? "" : "s"}</p>
        </div>
        <div className="admin-card p-4">
          <div className="flex items-center gap-2 text-slate-400"><FileText className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-wider">Average sale</span></div>
          <p className="mt-2 break-words font-display text-2xl font-semibold text-navy-950">{formatAED(invoices.length ? total / invoices.length : 0)}</p>
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        {invoices.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-400"><FileText className="h-6 w-6" /></span>
            <h2 className="mt-3 font-display text-2xl font-semibold text-navy-950">No invoices yet.</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">Create your first invoice for a sale. Stock is reduced automatically and you can download the PDF.</p>
            <Link href="/admin/invoices/new" className="btn-primary btn-sm mt-4"><PlusCircle className="h-3.5 w-3.5" /> Create invoice</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                <tr>
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3 text-right">Items</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Cashier</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => {
                  const returnedQty = Number(inv.returned_count || 0);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <Link href={`/admin/invoices/${inv.id}`} className="font-mono text-[13px] font-bold text-navy-950 hover:text-ember-600">
                          {inv.invoice_no}
                        </Link>
                        {returnedQty > 0 && (
                          <span className="ml-2 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                            {returnedQty} returned
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">{formatDateTime(inv.created_at)}</td>
                      <td className="px-5 py-3.5">
                        <p className="text-[13px] font-semibold text-navy-950">{inv.customer_name}</p>
                        {(inv.customer_phone || inv.customer_email) && (
                          <p className="mt-0.5 text-[11px] text-slate-400">{[inv.customer_phone, inv.customer_email].filter(Boolean).join(" · ")}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-[13px] text-slate-600">{inv.item_count ?? 0}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-[13px] font-bold text-navy-950">
                        {formatAED(inv.total)}
                        {Number(inv.vat_rate || 0) > 0 && (
                          <span className="block text-[10px] font-semibold text-slate-400">incl. VAT {Number(inv.vat_rate)}%</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">{inv.created_by_name || "—"}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link href={`/admin/invoices/${inv.id}`} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-navy-800 transition hover:bg-navy-950 hover:text-white">
                            View <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                          <a href={`/api/admin/invoices/${inv.id}/pdf`} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-ember-500 hover:text-white" title="Download PDF" aria-label={`Download PDF for ${inv.invoice_no}`}>
                            <ArrowDownToLine className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
