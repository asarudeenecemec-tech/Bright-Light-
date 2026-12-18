import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CircleDollarSign,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  MessageSquareText,
  Package,
  PackageX,
  PlusCircle,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { getAdminUser } from "@/lib/auth";
import { formatAED, formatDateTime, formatNumber, timeAgo } from "@/lib/catalog";
import { getDashboardData } from "@/lib/products";
import { CATEGORY_MAP } from "@/lib/site";

export const metadata: Metadata = { title: "Dashboard" };

const ENQ_LABELS: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  available: "Available",
  ready: "Ready",
  completed: "Completed",
  closed: "Closed",
};

export default async function AdminDashboardPage() {
  const [user, data] = await Promise.all([getAdminUser(), getDashboardData()]);
  const { stats } = data;
  const maxCatValue = Math.max(1, ...data.categoryBreakdown.map((c) => c.value));
  const topCats = data.categoryBreakdown.slice(0, 8);

  const mainStats = [
    {
      label: "Stock lines",
      value: formatNumber(stats.skus),
      sub: `${formatNumber(stats.units)} units on the shelf`,
      icon: <Package className="h-5 w-5" />,
      tone: "bg-navy-950 text-white",
      href: "/admin/products",
    },
    {
      label: "Stock value (cost)",
      value: formatAED(stats.stockValue),
      sub: "What your current stock cost",
      icon: <Wallet className="h-5 w-5" />,
      tone: "bg-ember-500 text-white",
      href: "/admin/products?sort=value-desc",
    },
    {
      label: "Low stock",
      value: formatNumber(stats.lowStock),
      sub: "Lines with 1–3 units left",
      icon: <AlertTriangle className="h-5 w-5" />,
      tone: "bg-amber-500 text-white",
      href: "/admin/products?status=low",
    },
    {
      label: "Out of stock",
      value: formatNumber(stats.outOfStock),
      sub: "Lines that need reordering",
      icon: <PackageX className="h-5 w-5" />,
      tone: "bg-rose-500 text-white",
      href: "/admin/products?status=out",
    },
  ];

  const miniStats = [
    { label: "In stock", value: formatNumber(stats.inStock), icon: <Boxes className="h-4 w-4" />, href: "/admin/products?status=in", color: "text-emerald-600 bg-emerald-50" },
    { label: "Stock lines", value: formatNumber(stats.skus), icon: <Package className="h-4 w-4" />, href: "/admin/products", color: "text-sky-600 bg-sky-50" },
    { label: "New enquiries", value: formatNumber(stats.newEnquiries), icon: <MessageSquareText className="h-4 w-4" />, href: "/admin/enquiries?status=new", color: "text-ember-600 bg-ember-50" },
    { label: "Invoices", value: formatNumber(stats.invoices), icon: <FileText className="h-4 w-4" />, href: "/admin/invoices", color: "text-violet-600 bg-violet-50" },
    { label: "Sales total", value: formatAED(stats.salesTotal), icon: <CircleDollarSign className="h-4 w-4" />, href: "/admin/invoices", color: "text-emerald-600 bg-emerald-50" },
    { label: "Customers", value: formatNumber(stats.customers), icon: <Users className="h-4 w-4" />, href: "/admin/customers", color: "text-navy-700 bg-navy-50" },
    { label: "Retail potential", value: formatAED(stats.retailValue), icon: <TrendingUp className="h-4 w-4" />, href: "/admin/products?sort=value-desc", color: "text-ember-600 bg-ember-50" },
    { label: "Brands", value: formatNumber(stats.brands), icon: <Boxes className="h-4 w-4" />, href: "/admin/products", color: "text-navy-700 bg-navy-50" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ember-600">Overview</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-navy-950 sm:text-4xl">
            Good day, {user?.name.split(" ")[0] || "Admin"}.
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">Here is the shop at a glance — live stock, value, invoices and customer enquiries.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/invoices/new" className="btn-primary btn-sm"><PlusCircle className="h-3.5 w-3.5" /> New invoice</Link>
          <Link href="/admin/products?add=1" className="btn-dark btn-sm"><Package className="h-3.5 w-3.5" /> Add product</Link>
          <a href="/api/admin/products/export" className="btn-outline btn-sm" title="Excel file with Dashboard sheet + Stock sheet"><ArrowDownToLine className="h-3.5 w-3.5" /> Export stock</a>
          <a href="/api/admin/reports/all" className="btn-dark btn-sm" title="Excel file with Dashboard, Stock, Invoices, Returns, Enquiries and Customers"><FileSpreadsheet className="h-3.5 w-3.5" /> All reports</a>
        </div>
      </div>

      {/* Main stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {mainStats.map((s) => (
          <Link key={s.label} href={s.href} className="admin-card group relative overflow-hidden p-5 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="flex items-start justify-between">
              <span className={`grid h-11 w-11 place-items-center rounded-xl ${s.tone}`}>{s.icon}</span>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-ember-500" />
            </div>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">{s.label}</p>
            <p className="mt-1 break-words font-display text-[26px] font-semibold leading-tight text-navy-950 sm:text-[28px]">{s.value}</p>
            <p className="mt-1 text-xs text-slate-500">{s.sub}</p>
          </Link>
        ))}
      </div>

      {/* Mini stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {miniStats.map((s) => (
          <Link key={s.label} href={s.href} className="admin-card flex items-center gap-3 p-3 transition hover:border-ember-200">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${s.color}`}>{s.icon}</span>
            <div className="min-w-0">
              <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400">{s.label}</p>
              <p className="truncate text-sm font-bold text-navy-950">{s.value}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        {/* Category breakdown */}
        <div className="admin-card p-5 xl:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-navy-950">Stock by category</h2>
              <p className="mt-0.5 text-xs text-slate-500">Value at cost per category</p>
            </div>
            <Link href="/admin/products" className="text-xs font-bold text-ember-600 hover:underline">View stock</Link>
          </div>
          <div className="mt-5 space-y-4">
            {topCats.map((c) => (
              <div key={c.category}>
                <div className="flex items-baseline justify-between gap-3">
                  <Link href={`/admin/products?category=${c.category}`} className="truncate text-[13px] font-semibold text-navy-900 hover:text-ember-600">
                    {CATEGORY_MAP[c.category]?.name || c.name}
                  </Link>
                  <span className="shrink-0 text-xs font-bold text-navy-950">{formatAED(c.value)}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-ember-400 to-ember-600" style={{ width: `${Math.max(3, (c.value / maxCatValue) * 100)}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{c.skus} lines · {formatNumber(c.units)} units</p>
              </div>
            ))}
          </div>
        </div>

        {/* Low stock */}
        <div className="admin-card overflow-hidden xl:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-navy-950">Reorder soon</h2>
              <p className="mt-0.5 text-xs text-slate-500">Lowest stock lines in the shop</p>
            </div>
            <Link href="/admin/products?status=low" className="text-xs font-bold text-ember-600 hover:underline">See all</Link>
          </div>
          {data.lowStock.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">Every line has healthy stock.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.lowStock.slice(0, 8).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <Link href={`/admin/products?q=${encodeURIComponent(p.sku)}`} className="block truncate text-[13px] font-semibold text-navy-950 hover:text-ember-600">
                      {p.name}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-slate-400">{p.brand} · {p.sku}</p>
                  </div>
                  <span className={`chip shrink-0 border ${p.stock <= 0 ? "border-rose-200 bg-rose-50 text-rose-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>
                    {p.stock <= 0 ? "Out" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent invoices */}
        <div className="admin-card overflow-hidden xl:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-navy-950">Latest invoices</h2>
              <p className="mt-0.5 text-xs text-slate-500">Sales and returns</p>
            </div>
            <Link href="/admin/invoices" className="text-xs font-bold text-ember-600 hover:underline">See all</Link>
          </div>
          {data.recentInvoices.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-slate-400">No invoices yet.</p>
              <Link href="/admin/invoices/new" className="btn-primary btn-sm mt-3"><FilePlus2 className="h-3.5 w-3.5" /> Create first invoice</Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recentInvoices.slice(0, 6).map((inv) => (
                <li key={inv.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <Link href={`/admin/invoices/${inv.id}`} className="block text-[13px] font-bold text-navy-950 hover:text-ember-600">
                      {inv.invoice_no}
                    </Link>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">{inv.customer_name} · {timeAgo(inv.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-bold text-navy-950">{formatAED(inv.total)}</p>
                    <p className="text-[10px] text-slate-400">{inv.item_count || 0} item{Number(inv.item_count) === 1 ? "" : "s"}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent enquiries */}
      <div className="admin-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-navy-950">Recent enquiries</h2>
            <p className="mt-0.5 text-xs text-slate-500">Price checks, repair questions and general messages from customers</p>
          </div>
          <Link href="/admin/enquiries" className="btn-outline btn-sm">All enquiries <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        {data.recentEnquiries.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-slate-400">No enquiries yet. New messages from the shop and product pages will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">About</th>
                  <th className="px-5 py-3">Message</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentEnquiries.map((e) => (
                  <tr key={e.id} className="align-top hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-950">{e.name}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{e.email}</p>
                      <p className="text-xs text-slate-400">{e.whatsapp || e.phone}</p>
                    </td>
                    <td className="max-w-[220px] px-5 py-3.5">
                      <p className="line-clamp-2 text-xs font-semibold text-navy-800">{e.product_name || "General enquiry"}</p>
                    </td>
                    <td className="max-w-[300px] px-5 py-3.5">
                      <p className="line-clamp-2 text-xs text-slate-500">{e.message}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="chip border border-slate-200 bg-slate-50 text-slate-600">{ENQ_LABELS[e.status] || e.status}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-400" title={formatDateTime(e.created_at)}>{timeAgo(e.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
