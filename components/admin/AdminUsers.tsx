"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  UserRoundPlus,
  Users,
  X,
} from "lucide-react";
import { formatDate } from "@/lib/catalog";

type UserItem = {
  id: number;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  created_at: string;
  enquiry_count: number;
};

const ROLE_TONE: Record<string, string> = {
  admin: "border-ember-200 bg-ember-50 text-ember-700",
  customer: "border-slate-200 bg-slate-100 text-slate-600",
};

export default function AdminUsers({ currentUserId }: { currentUserId: number }) {
  const [items, setItems] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [q, setQ] = useState("");
  const [toast, setToast] = useState("");
  const [rowBusy, setRowBusy] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/admin/users", { signal: ctrl.signal, cache: "no-store" });
        if (res.status === 401) {
          window.location.href = "/login?next=/admin/customers";
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not load users.");
        setItems((data.items || []) as UserItem[]);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setError((err as Error).message || "Could not load users.");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => ctrl.abort();
  }, [reloadKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return items;
    return items.filter((u) => `${u.name} ${u.username} ${u.email} ${u.phone}`.toLowerCase().includes(term));
  }, [items, q]);

  const counts = useMemo(() => {
    const admins = items.filter((u) => u.role === "admin").length;
    return { total: items.length, admins, customers: items.length - admins };
  }, [items]);

  async function toggleRole(u: UserItem) {
    const newRole = u.role === "admin" ? "customer" : "admin";
    if (newRole === "customer" && !window.confirm(`Remove admin access from ${u.name}?`)) return;
    setRowBusy(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(data.error || "Could not change the role.");
        return;
      }
      setToast(`${u.name} is now ${newRole === "admin" ? "an admin" : "a customer"}.`);
      setReloadKey((k) => k + 1);
    } catch {
      setToast("Connection problem. Please try again.");
    } finally {
      setRowBusy(null);
    }
  }

  async function resetPassword(u: UserItem) {
    const pwd = window.prompt(`Set a new password for ${u.name} (@${u.username}).\n\nUse at least 6 characters. Share it with the user yourself — it is not shown again.`);
    if (pwd === null) return;
    if (pwd.length < 6) {
      setToast("Password must be at least 6 characters.");
      return;
    }
    setRowBusy(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pwd }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(data.error || "Could not reset the password.");
        return;
      }
      setToast(`Password changed for ${u.name}. Share the new password with them.`);
    } catch {
      setToast("Connection problem. Please try again.");
    } finally {
      setRowBusy(null);
    }
  }

  async function removeUser(u: UserItem) {
    if (!window.confirm(`Delete ${u.name} (@${u.username})?\n\nThey will not be able to sign in again. Their past enquiries stay in the system without a linked account.`)) return;
    setRowBusy(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(data.error || "Could not delete the user.");
        return;
      }
      setToast(`Deleted ${u.name}.`);
      setReloadKey((k) => k + 1);
    } catch {
      setToast("Connection problem. Please try again.");
    } finally {
      setRowBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ember-600">Team & customers</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-navy-950 sm:text-4xl">Users</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-500">
            Add shop staff or customer accounts, change roles, reset passwords and remove accounts you no longer need.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/admin/reports/customers" className="btn-outline btn-sm"><ArrowDownToLine className="h-3.5 w-3.5" /> Download Excel</a>
          <button onClick={() => setModalOpen(true)} className="btn-primary btn-sm"><UserRoundPlus className="h-3.5 w-3.5" /> Add user</button>
          <button onClick={() => setReloadKey((k) => k + 1)} disabled={loading} className="btn-outline btn-sm"><RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh</button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="admin-card flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700"><Users className="h-5 w-5" /></span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">All users</p>
            <p className="font-display text-2xl font-semibold text-navy-950">{counts.total}</p>
          </div>
        </div>
        <div className="admin-card flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ember-50 text-ember-600"><ShieldCheck className="h-5 w-5" /></span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Admins</p>
            <p className="font-display text-2xl font-semibold text-navy-950">{counts.admins}</p>
          </div>
        </div>
        <div className="admin-card flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><UserRound className="h-5 w-5" /></span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Customers</p>
            <p className="font-display text-2xl font-semibold text-navy-950">{counts.customers}</p>
          </div>
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, username, email…" className="input !py-2 !pl-10 !pr-9" aria-label="Search users" />
            {q && (
              <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700" aria-label="Clear search">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="text-xs text-slate-500">{loading && items.length === 0 ? "Loading users…" : `${filtered.length} of ${items.length} user${items.length === 1 ? "" : "s"}`}</p>
        </div>

        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{error}</span>
            <button onClick={() => setReloadKey((k) => k + 1)} className="btn-outline btn-sm">Try again</button>
          </div>
        )}

        {loading && items.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-14 w-full rounded-xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400"><Users className="h-5 w-5" /></span>
            <p className="mt-3 text-sm font-semibold text-slate-600">{items.length === 0 ? "No users yet." : "No user matches your search."}</p>
            {(q || items.length === 0) && (
              <button onClick={() => (q ? setQ("") : setModalOpen(true))} className="btn-dark btn-sm mt-4">
                {q ? "Clear search" : "Add the first user"}
              </button>
            )}
          </div>
        ) : (
          <div className={`overflow-x-auto ${loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[940px] text-left text-sm">
              <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-right">Enquiries</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((u) => {
                  const isSelf = Number(u.id) === Number(currentUserId);
                  const busy = rowBusy === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-black ${u.role === "admin" ? "bg-ember-100 text-ember-700" : "bg-navy-50 text-navy-700"}`}>
                            {u.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 text-[13px] font-bold text-navy-950">
                              <span className="truncate">{u.name}</span>
                              {isSelf && <span className="rounded bg-navy-950 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">You</span>}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">@{u.username}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="max-w-[210px] truncate">{u.email || "—"}</span>
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{u.phone || "—"}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`chip border ${ROLE_TONE[u.role] || ROLE_TONE.customer}`}>
                          {u.role === "admin" ? <ShieldCheck className="h-3 w-3" /> : <UserRound className="h-3 w-3" />}
                          {u.role === "admin" ? "Admin" : "Customer"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-[13px] font-semibold text-navy-950">{Number(u.enquiry_count || 0)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">{formatDate(u.created_at)}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => toggleRole(u)}
                            disabled={busy || (isSelf && u.role === "admin")}
                            className="rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:bg-navy-950 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                            title={u.role === "admin" ? "Make customer" : "Make admin"}
                          >
                            {u.role === "admin" ? "Make customer" : "Make admin"}
                          </button>
                          <button
                            onClick={() => resetPassword(u)}
                            disabled={busy}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-amber-100 hover:text-amber-700 disabled:opacity-40"
                            title="Reset password"
                            aria-label={`Reset password for ${u.name}`}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => removeUser(u)}
                            disabled={busy || isSelf}
                            className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                            title={isSelf ? "You cannot delete your own account" : "Delete user"}
                            aria-label={`Delete ${u.name}`}
                          >
                            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                          </button>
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

      <p className="text-center text-[11px] text-slate-400">
        Passwords are stored securely as hashes and can never be viewed. Use “Reset password” to set a new one.
      </p>

      {modalOpen && (
        <AddUserModal
          onClose={() => setModalOpen(false)}
          onAdded={(name) => {
            setModalOpen(false);
            setToast(`Added ${name}. Share the username and password with them directly.`);
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[80] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 animate-fade-up">
          <div className="flex items-center gap-2.5 rounded-2xl bg-navy-950 px-4 py-3 text-sm font-semibold text-white shadow-2xl">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="flex-1">{toast}</span>
            <button onClick={() => setToast("")} aria-label="Dismiss" className="text-white/50 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

function AddUserModal({ onClose, onAdded }: { onClose: () => void; onAdded: (name: string) => void }) {
  const [form, setForm] = useState({ name: "", username: "", email: "", phone: "", password: "", role: "customer" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          role: form.role,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not add the user.");
        setBusy(false);
        return;
      }
      onAdded(form.name.trim());
    } catch {
      setError("Connection problem. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto">
      <button className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={onClose} aria-label="Close dialog" />
      <div className="relative flex min-h-full items-start justify-center p-4 sm:p-8">
        <form onSubmit={submit} className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-navy-950">Add user</h2>
              <p className="mt-0.5 text-xs text-slate-500">Create a sign-in for a staff member or a customer.</p>
            </div>
            <button type="button" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 px-5 py-5 sm:px-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="u-name">Full name *</label>
                <input id="u-name" className="input" value={form.name} onChange={set("name")} placeholder="Staff or customer name" required maxLength={80} />
              </div>
              <div>
                <label className="label" htmlFor="u-username">Username *</label>
                <input
                  id="u-username"
                  className="input"
                  value={form.username}
                  onChange={set("username")}
                  placeholder="e.g. staff.ali"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  minLength={3}
                  maxLength={30}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="u-email">Email</label>
                <input id="u-email" type="email" className="input" value={form.email} onChange={set("email")} placeholder="Optional" maxLength={120} />
              </div>
              <div>
                <label className="label" htmlFor="u-phone">Phone / WhatsApp</label>
                <input id="u-phone" type="tel" className="input" value={form.phone} onChange={set("phone")} placeholder="Optional" maxLength={30} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="u-password">Temporary password *</label>
                <input id="u-password" type="text" className="input" value={form.password} onChange={set("password")} placeholder="At least 6 characters" autoComplete="new-password" required minLength={6} maxLength={100} />
                <p className="mt-1 text-[11px] text-slate-400">Share this with the user yourself. It is not shown again after saving.</p>
              </div>
              <div>
                <label className="label" htmlFor="u-role">Role</label>
                <select id="u-role" className="select" value={form.role} onChange={set("role")}>
                  <option value="customer">Customer — can enquire, sees no admin pages</option>
                  <option value="admin">Admin — full access to stock, invoices, users</option>
                </select>
              </div>
            </div>
            {error && (
              <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {busy ? "Adding…" : "Add user"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
