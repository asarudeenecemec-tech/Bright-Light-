"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail, Phone, UserRound, UserRoundPlus } from "lucide-react";
import { safeNext } from "@/lib/nav";

export default function RegisterForm({ next = "" }: { next?: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", username: "", email: "", phone: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not create your account. Please try again.");
        setBusy(false);
        return;
      }
      router.push(safeNext(next) || "/account");
      router.refresh();
    } catch {
      setError("Connection problem. Please check your network and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="reg-name">Full name</label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input id="reg-name" className="input !pl-10" value={form.name} onChange={set("name")} placeholder="Ahmed Ali" autoComplete="name" required maxLength={80} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="reg-username">Username</label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              id="reg-username"
              className="input !pl-10"
              value={form.username}
              onChange={set("username")}
              placeholder="ahmed.ali"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={3}
              maxLength={30}
            />
          </div>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="reg-email">Email address</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          <input id="reg-email" type="email" className="input !pl-10" value={form.email} onChange={set("email")} placeholder="you@example.com" autoComplete="email" required maxLength={120} />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="reg-phone">WhatsApp number</label>
        <div className="relative">
          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
          <input
            id="reg-phone"
            type="tel"
            inputMode="tel"
            className="input !pl-10"
            value={form.phone}
            onChange={set("phone")}
            placeholder="+971 50 000 0000"
            autoComplete="tel"
            required
            maxLength={30}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-navy-400">We use WhatsApp to confirm stock, prices and repair updates.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="reg-password">Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              id="reg-password"
              type={show ? "text" : "password"}
              className="input !pl-10 !pr-10"
              value={form.password}
              onChange={set("password")}
              placeholder="At least 6 characters"
              autoComplete="new-password"
              required
              minLength={6}
              maxLength={100}
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="reg-confirm">Confirm password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              id="reg-confirm"
              type={show ? "text" : "password"}
              className="input !pl-10 !pr-10"
              value={form.confirm}
              onChange={set("confirm")}
              placeholder="Repeat password"
              autoComplete="new-password"
              required
              minLength={6}
              maxLength={100}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-2.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-navy-400 transition hover:bg-navy-50 hover:text-navy-800"
              aria-label={show ? "Hide passwords" : "Show passwords"}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary w-full py-3">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserRoundPlus className="h-4 w-4" />}
        {busy ? "Creating account…" : "Create my account"}
      </button>

      <p className="text-center text-[11px] leading-relaxed text-navy-400">
        By creating an account you agree that we may contact you about your enquiries. We do not sell your details.
      </p>
    </form>
  );
}
