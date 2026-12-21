"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { formatDate } from "@/lib/catalog";

type ProfileUser = {
  id: number;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: "admin" | "customer";
  createdAt: string;
};

export default function ProfileEditor({ user }: { user: ProfileUser }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: user.name,
    username: user.username,
    email: user.email,
    phone: user.phone,
    currentPassword: "",
    newPassword: "",
  });

  useEffect(() => {
    if (!editing) {
      setForm({
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone,
        currentPassword: "",
        newPassword: "",
      });
    }
  }, [user, editing]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  function startEdit() {
    setError("");
    setMessage("");
    setForm({
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone,
      currentPassword: "",
      newPassword: "",
    });
    setEditing(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (form.newPassword && form.newPassword.length < 6) {
      setError("The new password must be at least 6 characters.");
      return;
    }
    if (form.newPassword && !form.currentPassword) {
      setError("Enter your current password to set a new one.");
      return;
    }
    setBusy(true);
    try {
      const payload: Record<string, string> = {
        name: form.name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      };
      if (form.newPassword) {
        payload.currentPassword = form.currentPassword;
        payload.newPassword = form.newPassword;
      }
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not save your profile.");
        setBusy(false);
        return;
      }
      setEditing(false);
      setMessage("Profile saved.");
      router.refresh();
    } catch {
      setError("Connection problem. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="rounded-2xl border border-navy-100 bg-white p-6 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold text-navy-950">Profile</h2>
        <div className="flex items-center gap-2">
          <span className={`chip border ${user.role === "admin" ? "border-ember-200 bg-ember-50 text-ember-700" : "border-navy-200 bg-navy-50 text-navy-700"}`}>
            {user.role === "admin" ? <ShieldCheck className="h-3 w-3" /> : <UserRound className="h-3 w-3" />}
            {user.role === "admin" ? "Shop admin" : "Customer"}
          </span>
          {!editing && (
            <button type="button" onClick={startEdit} className="btn-outline btn-sm" aria-label="Edit profile">
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}
        </div>
      </div>

      {editing ? (
        <form onSubmit={save} className="mt-5 space-y-4">
          <div>
            <label className="label" htmlFor="profile-name">Full name *</label>
            <input id="profile-name" className="input" value={form.name} onChange={set("name")} required minLength={2} maxLength={80} />
          </div>
          <div>
            <label className="label" htmlFor="profile-username">Username *</label>
            <input
              id="profile-username"
              className="input"
              value={form.username}
              onChange={set("username")}
              required
              minLength={3}
              maxLength={30}
              autoCapitalize="none"
              spellCheck={false}
            />
            <p className="mt-1 text-[11px] text-slate-400">You use this name to sign in. Letters, numbers, dots, dashes and underscores.</p>
          </div>
          <div>
            <label className="label" htmlFor="profile-email">Email</label>
            <input id="profile-email" type="email" className="input" value={form.email} onChange={set("email")} maxLength={120} placeholder="name@example.com" />
          </div>
          <div>
            <label className="label" htmlFor="profile-phone">Phone / WhatsApp</label>
            <input id="profile-phone" type="tel" className="input" value={form.phone} onChange={set("phone")} maxLength={30} placeholder="+971 50 000 0000" />
          </div>
          <div className="rounded-xl border border-navy-100 bg-navy-50/40 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-bold text-navy-800">
              <KeyRound className="h-3.5 w-3.5" /> Change password (optional)
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label !mb-1 !text-[11px]" htmlFor="profile-current">Current password</label>
                <input id="profile-current" type="password" className="input" value={form.currentPassword} onChange={set("currentPassword")} autoComplete="current-password" maxLength={100} />
              </div>
              <div>
                <label className="label !mb-1 !text-[11px]" htmlFor="profile-new">New password</label>
                <input id="profile-new" type="password" className="input" value={form.newPassword} onChange={set("newPassword")} autoComplete="new-password" minLength={6} maxLength={100} placeholder="At least 6 characters" />
              </div>
            </div>
          </div>
          {error && (
            <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setEditing(false)} className="btn-outline btn-sm" disabled={busy}>
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
            <button type="submit" className="btn-primary btn-sm" disabled={busy}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      ) : (
        <>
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
          {message && (
            <p className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-700" role="status">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {message}
            </p>
          )}
          <div className="mt-6 border-t border-navy-100 pt-4">
            <p className="text-xs leading-relaxed text-navy-500">
              Tap Edit to change your name, username, email or WhatsApp number.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
