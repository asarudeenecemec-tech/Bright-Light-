import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  LayoutDashboard,
  Mail,
  MessageSquareText,
  PackageSearch,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import LogoutButton from "@/components/shop/LogoutButton";
import { getCurrentUser } from "@/lib/auth";
import { listEnquiriesForUser } from "@/lib/enquiries";
import { formatDate, formatDateTime, timeAgo } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "My Account",
  description: "View your Bright Light Electronics profile and the enquiries you have sent to our team.",
};

const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: "Received", cls: "border-sky-200 bg-sky-50 text-sky-700" },
  contacted: { label: "Contacted", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  available: { label: "Available", cls: "border-violet-200 bg-violet-50 text-violet-700" },
  ready: { label: "Ready for you", cls: "border-orange-200 bg-orange-50 text-orange-700" },
  completed: { label: "Completed", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  closed: { label: "Closed", cls: "border-slate-200 bg-slate-100 text-slate-600" },
};

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  const enquiries = await listEnquiriesForUser(user.id);

  const openCount = enquiries.filter((e) => e.status !== "completed" && e.status !== "closed").length;

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-96 w-96 rounded-full bg-ember-500/25 blur-3xl" />
        <div className="container-x relative py-10 sm:py-12">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-ember-400 to-ember-600 font-display text-2xl font-bold text-white shadow-lg shadow-ember-900/30">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <div>
                <span className="eyebrow !text-ember-300">My Account</span>
                <h1 className="mt-1.5 font-display text-3xl font-semibold leading-tight sm:text-4xl">Hello, {user.name.split(" ")[0]}.</h1>
                <p className="mt-1 text-sm text-white/55">@{user.username} · Member since {formatDate(user.createdAt)}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {user.role === "admin" && (
                <Link href="/admin" className="btn-primary btn-sm">
                  <LayoutDashboard className="h-3.5 w-3.5" /> Admin panel
                </Link>
              )}
              <Link href="/explore" className="btn border border-white/20 bg-white/5 text-white hover:border-white/50 hover:bg-white/10 btn-sm">
                <PackageSearch className="h-3.5 w-3.5" /> Explore stock
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-x py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Profile */}
          <aside className="space-y-4">
            <div className="rounded-2xl border border-navy-100 bg-white p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-navy-950">Profile</h2>
                <span className={`chip border ${user.role === "admin" ? "border-ember-200 bg-ember-50 text-ember-700" : "border-navy-200 bg-navy-50 text-navy-700"}`}>
                  {user.role === "admin" ? <ShieldCheck className="h-3 w-3" /> : <UserRound className="h-3 w-3" />}
                  {user.role === "admin" ? "Shop admin" : "Customer"}
                </span>
              </div>
              <dl className="mt-5 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-500"><UserRound className="h-4 w-4" /></span>
                  <div className="min-w-0">
                    <dt className="text-[10px] font-bold uppercase tracking-[0.15em] text-navy-400">Full name</dt>
                    <dd className="mt-0.5 break-words text-sm font-semibold text-navy-950">{user.name}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-500"><Mail className="h-4 w-4" /></span>
                  <div className="min-w-0">
                    <dt className="text-[10px] font-bold uppercase tracking-[0.15em] text-navy-400">Email</dt>
                    <dd className="mt-0.5 break-all text-sm font-semibold text-navy-950">{user.email || "Not set"}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-500"><Phone className="h-4 w-4" /></span>
                  <div className="min-w-0">
                    <dt className="text-[10px] font-bold uppercase tracking-[0.15em] text-navy-400">WhatsApp</dt>
                    <dd className="mt-0.5 break-words text-sm font-semibold text-navy-950">{user.phone || "Not set"}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-500"><CalendarDays className="h-4 w-4" /></span>
                  <div className="min-w-0">
                    <dt className="text-[10px] font-bold uppercase tracking-[0.15em] text-navy-400">Member since</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-navy-950">{formatDate(user.createdAt)}</dd>
                  </div>
                </div>
              </dl>
              <div className="mt-6 border-t border-navy-100 pt-4">
                <p className="text-xs leading-relaxed text-navy-500">
                  Need to change your name, email or WhatsApp number? Tell us at the counter or include it with your next enquiry.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-navy-100 bg-white p-5 shadow-card">
              <LogoutButton className="btn-outline w-full text-rose-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700" />
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-navy-950 p-5 text-white shadow-card">
              <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
              <div className="relative">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-ember-500/20 text-ember-300"><Sparkles className="h-5 w-5" /></span>
                <p className="mt-3 font-display text-lg font-semibold leading-snug">Found a phone or accessory you like?</p>
                <p className="mt-1 text-xs leading-relaxed text-white/60">Open the item and tap “Ask about this item”. We reply with today&apos;s price and stock.</p>
                <Link href="/explore" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-ember-300 hover:text-ember-200">
                  Explore stock <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </aside>

          {/* Enquiries */}
          <div className="min-w-0">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-2xl font-semibold text-navy-950 sm:text-3xl">My enquiries</h2>
                <p className="mt-1 text-sm text-navy-500">
                  {enquiries.length === 0
                    ? "You have not sent any enquiries yet."
                    : `${enquiries.length} enquir${enquiries.length === 1 ? "y" : "ies"} · ${openCount} open`}
                </p>
              </div>
              <Link href="/about#contact" className="btn-dark btn-sm shrink-0">
                New general enquiry
              </Link>
            </div>

            {enquiries.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-navy-200 bg-white px-6 py-14 text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ember-50 text-ember-600">
                  <MessageSquareText className="h-7 w-7" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-semibold text-navy-950">No enquiries yet.</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-navy-500">
                  Find an item in Explore and ask us about price and availability. You can also send a general message about repairs or used devices.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <Link href="/explore" className="btn-primary btn-sm"><PackageSearch className="h-3.5 w-3.5" /> Explore stock</Link>
                  <Link href="/about#contact" className="btn-outline btn-sm">Ask about a repair</Link>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {enquiries.map((e) => {
                  const st = STATUS[e.status] || { label: e.status, cls: "border-navy-200 bg-navy-50 text-navy-700" };
                  return (
                    <article key={e.id} className="rounded-2xl border border-navy-100 bg-white p-5 shadow-card">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-navy-50 px-2 py-1 font-mono text-[11px] font-bold text-navy-700">ENQ-{String(e.id).padStart(4, "0")}</span>
                          <span className={`chip border ${st.cls}`}>{st.label}</span>
                        </div>
                        <span className="text-[11px] text-navy-400" title={formatDateTime(e.created_at)}>{timeAgo(e.created_at)}</span>
                      </div>

                      <div className="mt-3 flex items-start gap-2.5">
                        <PackageSearch className="mt-0.5 h-4 w-4 shrink-0 text-ember-500" />
                        {e.product_id ? (
                          <Link href={`/product/${e.product_id}`} className="text-sm font-bold text-navy-950 hover:text-ember-600">
                            {e.product_name}
                          </Link>
                        ) : (
                          <p className="text-sm font-bold text-navy-950">{e.product_name || "General enquiry"}</p>
                        )}
                      </div>

                      <p className="mt-2 whitespace-pre-line rounded-xl bg-[#f7f5f2] px-3.5 py-2.5 text-[13px] leading-relaxed text-navy-700">{e.message}</p>

                      {e.admin_note && (
                        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                            <MessageSquareText className="h-3 w-3" /> Reply from our team
                          </p>
                          <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-navy-800">{e.admin_note}</p>
                        </div>
                      )}

                      <p className="mt-3 text-[11px] text-navy-400">Sent {formatDateTime(e.created_at)}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
