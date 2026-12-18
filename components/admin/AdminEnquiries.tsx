"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquareText,
  Phone,
  RefreshCw,
  Search,
  Send,
  UserRound,
  X,
} from "lucide-react";
import { formatDateTime, timeAgo } from "@/lib/catalog";
import type { EnquiryRow } from "@/lib/products";

const STATUSES = [
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "available", label: "Available" },
  { key: "ready", label: "Ready for pickup" },
  { key: "completed", label: "Completed" },
  { key: "closed", label: "Closed" },
];

const STATUS_CLS: Record<string, string> = {
  new: "border-sky-200 bg-sky-50 text-sky-700",
  contacted: "border-amber-200 bg-amber-50 text-amber-700",
  available: "border-violet-200 bg-violet-50 text-violet-700",
  ready: "border-orange-200 bg-orange-50 text-orange-700",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  closed: "border-slate-200 bg-slate-100 text-slate-600",
};

type Feedback = { tone: "ok" | "warn" | "err"; text: string; details?: string[] };

function statusLabel(key: string) {
  return STATUSES.find((s) => s.key === key)?.label || key;
}

export default function AdminEnquiries({ initialStatus = "all" }: { initialStatus?: string }) {
  const [items, setItems] = useState<EnquiryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState(initialStatus && (initialStatus === "all" || STATUSES.some((s) => s.key === initialStatus)) ? initialStatus : "all");
  const [q, setQ] = useState("");
  const [draftStatus, setDraftStatus] = useState<Record<number, string>>({});
  const [draftNote, setDraftNote] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<{ id: number; kind: "save" | "notify" } | null>(null);
  const [feedback, setFeedback] = useState<Record<number, Feedback>>({});

  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/admin/enquiries", { signal: ctrl.signal, cache: "no-store" });
        if (res.status === 401) {
          window.location.href = "/login?next=/admin/enquiries";
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not load enquiries.");
        setItems((data.items || []) as EnquiryRow[]);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setError((err as Error).message || "Could not load enquiries.");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => ctrl.abort();
  }, [reloadKey]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    STATUSES.forEach((s) => (c[s.key] = 0));
    items.forEach((e) => {
      c[e.status] = (c[e.status] || 0) + 1;
    });
    return c;
  }, [items]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((e) => {
      if (tab !== "all" && e.status !== tab) return false;
      if (!term) return true;
      return `${e.name} ${e.email} ${e.phone} ${e.whatsapp} ${e.product_name} ${e.message} ${e.username || ""} ${e.admin_note}`
        .toLowerCase()
        .includes(term);
    });
  }, [items, tab, q]);

  const newCount = counts.new || 0;
  const exportHref = `/api/admin/reports/enquiries?status=${encodeURIComponent(tab)}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`;

  function setFeedbackFor(id: number, fb: Feedback | null) {
    setFeedback((prev) => {
      const next = { ...prev };
      if (fb) next[id] = fb;
      else delete next[id];
      return next;
    });
  }

  async function save(e: EnquiryRow, notify: boolean) {
    const status = draftStatus[e.id] ?? e.status;
    const adminNote = draftNote[e.id] ?? e.admin_note;
    setBusy({ id: e.id, kind: notify ? "notify" : "save" });
    setFeedbackFor(e.id, null);
    try {
      const res = await fetch(`/api/admin/enquiries/${e.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedbackFor(e.id, { tone: "err", text: data.error || "Could not save the enquiry." });
        return;
      }
      const updated = data.enquiry as EnquiryRow;
      setItems((prev) => prev.map((x) => (x.id === e.id ? { ...x, ...updated } : x)));
      setDraftStatus((prev) => {
        const n = { ...prev };
        delete n[e.id];
        return n;
      });
      setDraftNote((prev) => {
        const n = { ...prev };
        delete n[e.id];
        return n;
      });

      if (!notify) {
        setFeedbackFor(e.id, {
          tone: "ok",
          text: `Saved as “${statusLabel(status)}”. The customer sees this status and your reply in My Account.`,
        });
        return;
      }

      setBusy({ id: e.id, kind: "notify" });
      const nres = await fetch(`/api/admin/enquiries/${e.id}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const ndata = await nres.json().catch(() => ({}));
      if (!nres.ok) {
        setFeedbackFor(e.id, {
          tone: "warn",
          text: `Saved, but the notification could not be sent: ${ndata.error || "unknown error"}.`,
        });
        return;
      }
      if (ndata.enquiry) setItems((prev) => prev.map((x) => (x.id === e.id ? { ...x, ...ndata.enquiry } : x)));
      const details: string[] = [];
      const n = ndata.notifications || {};
      if (n.email) details.push(`Email: ${n.email.ok ? "sent" : n.email.skipped ? "not configured" : `failed — ${n.email.detail || "error"}`}`);
      if (n.whatsapp) details.push(`WhatsApp: ${n.whatsapp.ok ? "sent" : n.whatsapp.skipped ? "not configured" : `failed — ${n.whatsapp.detail || "error"}`}`);
      setFeedbackFor(e.id, {
        tone: ndata.sent ? "ok" : "warn",
        text: ndata.message || (ndata.sent ? "Notification sent." : "Nothing was sent outside the admin panel."),
        details,
      });
    } catch {
      setFeedbackFor(e.id, { tone: "err", text: "Connection problem. Please try again." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ember-600">Customer care</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-navy-950 sm:text-4xl">Enquiries</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            Price checks, repair requests and messages from the shop. Reply, move the status forward, and notify the customer on email or WhatsApp when it helps.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={exportHref} className="btn-outline btn-sm" title="Download the enquiries shown in this tab and search">
            <ArrowDownToLine className="h-3.5 w-3.5" /> Download Excel
          </a>
          <button onClick={() => setReloadKey((k) => k + 1)} disabled={loading} className="btn-outline btn-sm shrink-0">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs leading-relaxed text-sky-900">
        <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Every reply is saved and shown to the signed-in customer under <b>My Account</b>. Email and WhatsApp sending are optional: if their keys are not set, the status and reply are still saved here.
        </p>
      </div>

      {/* Tabs + search */}
      <div className="admin-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setTab("all")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${tab === "all" ? "bg-navy-950 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
            >
              All <span className={`rounded-full px-1.5 text-[10px] ${tab === "all" ? "bg-white/15" : "bg-white"}`}>{counts.all || 0}</span>
            </button>
            {STATUSES.map((s) => (
              <button
                key={s.key}
                onClick={() => setTab(s.key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  tab === s.key ? "bg-navy-950 text-white" : s.key === "new" && (counts.new || 0) > 0 ? "bg-ember-50 text-ember-700 hover:bg-ember-100" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {s.label} <span className={`rounded-full px-1.5 text-[10px] ${tab === s.key ? "bg-white/15" : "bg-white"}`}>{counts[s.key] || 0}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, product…" className="input !py-2 !pl-10 !pr-9" aria-label="Search enquiries" />
            {q && (
              <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700" aria-label="Clear search">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {loading && items.length === 0 ? "Loading enquiries…" : `${filtered.length} enquir${filtered.length === 1 ? "y" : "ies"} shown${newCount > 0 ? ` · ${newCount} new waiting for a reply` : ""}`}
        </p>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button onClick={() => setReloadKey((k) => k + 1)} className="btn-outline btn-sm">Try again</button>
        </div>
      )}

      {loading && items.length === 0 && (
        <div className="grid gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-72 w-full rounded-2xl" />)}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="admin-card px-6 py-14 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-400"><MessageSquareText className="h-6 w-6" /></span>
          <h2 className="mt-3 font-display text-2xl font-semibold text-navy-950">
            {items.length === 0 ? "No enquiries yet." : "Nothing matches these filters."}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            {items.length === 0
              ? "When a customer sends an enquiry from a product page or the About & Contact page, it appears here."
              : "Try another status tab or clear the search."}
          </p>
          {(tab !== "all" || q) && (
            <button
              onClick={() => {
                setTab("all");
                setQ("");
              }}
              className="btn-dark btn-sm mt-4"
            >
              Show all enquiries
            </button>
          )}
        </div>
      )}

      {filtered.length > 0 && (
        <div className={`grid gap-4 xl:grid-cols-2 ${loading ? "opacity-60" : ""}`}>
          {filtered.map((e) => {
            const phoneDigits = (e.whatsapp || e.phone || "").replace(/\D/g, "");
            const st = draftStatus[e.id] ?? e.status;
            const note = draftNote[e.id] ?? e.admin_note;
            const fb = feedback[e.id];
            const isBusy = busy?.id === e.id;
            const rowLoading = isBusy || loading;
            return (
              <article key={e.id} className="admin-card flex flex-col overflow-hidden">
                {/* Card header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-white px-2 py-1 font-mono text-[11px] font-bold text-navy-800 shadow-sm">ENQ-{String(e.id).padStart(4, "0")}</span>
                    <span className={`chip border ${STATUS_CLS[e.status] || "border-slate-200 bg-slate-100 text-slate-600"}`}>{statusLabel(e.status)}</span>
                    {e.product_id && (
                      <Link href={`/product/${e.product_id}`} target="_blank" className="text-[11px] font-semibold text-ember-600 hover:underline">
                        View product ↗
                      </Link>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400" title={formatDateTime(e.created_at)}>{timeAgo(e.created_at)}</span>
                </div>

                <div className="flex flex-1 flex-col gap-4 px-5 py-4">
                  {/* Customer */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ember-100 text-sm font-black text-ember-700">
                        {e.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-navy-950">{e.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {e.username ? `@${e.username}` : "Customer"} · {formatDateTime(e.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {e.email && (
                        <a href={`mailto:${e.email}`} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-navy-950 hover:text-navy-950">
                          <Mail className="h-3 w-3" /> Email
                        </a>
                      )}
                      {(e.whatsapp || e.phone) && (
                        <>
                          {phoneDigits.length >= 8 && (
                            <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100">
                              WhatsApp
                            </a>
                          )}
                          <a href={`tel:${(e.phone || e.whatsapp).replace(/\s/g, "")}`} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-navy-950 hover:text-navy-950">
                            <Phone className="h-3 w-3" /> Call
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-1.5 rounded-xl bg-[#f7f5f2] px-3.5 py-3 text-[12px] text-slate-600 sm:grid-cols-2">
                    <p className="truncate"><span className="text-slate-400">Email:</span> <span className="font-semibold text-navy-900">{e.email || "—"}</span></p>
                    <p className="truncate"><span className="text-slate-400">WhatsApp:</span> <span className="font-semibold text-navy-900">{e.whatsapp || e.phone || "—"}</span></p>
                  </div>

                  {/* About + message */}
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">About</p>
                    <p className="mt-1 text-[13px] font-semibold text-navy-950">{e.product_name || "General enquiry"}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">Message</p>
                    <p className="mt-1.5 whitespace-pre-line rounded-xl border border-slate-100 bg-white px-3.5 py-3 text-[13px] leading-relaxed text-slate-700">{e.message}</p>
                  </div>

                  {/* Reply controls */}
                  <div className="mt-auto space-y-3 border-t border-slate-100 pt-4">
                    <div className="grid gap-3 sm:grid-cols-[190px_minmax(0,1fr)]">
                      <div>
                        <label className="label" htmlFor={`enq-status-${e.id}`}>Status</label>
                        <select id={`enq-status-${e.id}`} className="input !py-2" value={st} onChange={(ev) => setDraftStatus((prev) => ({ ...prev, [e.id]: ev.target.value }))} disabled={isBusy}>
                          {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="label" htmlFor={`enq-note-${e.id}`}>Reply / internal note</label>
                        <textarea
                          id={`enq-note-${e.id}`}
                          className="input min-h-[74px] resize-y !py-2 text-[13px]"
                          value={note}
                          onChange={(ev) => setDraftNote((prev) => ({ ...prev, [e.id]: ev.target.value }))}
                          placeholder="Example: Available today. We can hold one until 6 pm — 575 AED."
                          maxLength={1500}
                          disabled={isBusy}
                        />
                        <p className="mt-1 text-[10.5px] text-slate-400">Shown to the customer in My Account and included in email / WhatsApp updates when configured.</p>
                      </div>
                    </div>

                    {fb && (
                      <div
                        className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                          fb.tone === "ok"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : fb.tone === "warn"
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : "border-rose-200 bg-rose-50 text-rose-700"
                        }`}
                        role="status"
                      >
                        <p className="flex items-start gap-2 font-semibold">
                          {fb.tone === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
                          {fb.text}
                        </p>
                        {fb.details && fb.details.length > 0 && (
                          <ul className="mt-1.5 space-y-0.5 pl-6 text-[11px]">
                            {fb.details.map((d, i) => <li key={i}>{d}</li>)}
                          </ul>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => save(e, false)} disabled={rowLoading} className="btn-dark btn-sm">
                        {busy?.id === e.id && busy.kind === "save" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        {busy?.id === e.id && busy.kind === "save" ? "Saving…" : "Save reply"}
                      </button>
                      <button onClick={() => save(e, true)} disabled={rowLoading} className="btn-primary btn-sm">
                        {busy?.id === e.id && busy.kind === "notify" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                        {busy?.id === e.id && busy.kind === "notify" ? "Sending…" : "Save & notify customer"}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <UserRound className="h-3.5 w-3.5" /> Showing the latest {items.length} enquiries. Older messages stay in the database.
        </p>
      )}
    </div>
  );
}
