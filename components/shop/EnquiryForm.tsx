"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Lock, Send } from "lucide-react";

type UserLike = { name: string; email: string; phone: string; username?: string; role?: string } | null;

type Result = {
  reference: string;
  notifications?: {
    email?: { ok: boolean };
    whatsapp?: { ok: boolean };
  };
};

export default function EnquiryForm({
  product,
  user,
  general = false,
  title,
  subtitle,
  onDone,
}: {
  product?: { id: number; name: string };
  user: UserLike;
  general?: boolean;
  title?: string;
  subtitle?: string;
  onDone?: () => void;
}) {
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [whatsapp, setWhatsapp] = useState(user?.phone || "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  if (!user) {
    return (
      <div className="rounded-2xl border border-navy-100 bg-navy-50/60 p-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-navy-700 shadow-sm">
          <Lock className="h-5 w-5" />
        </span>
        <h3 className="mt-3 font-display text-xl font-semibold text-navy-950">Sign in to send an enquiry</h3>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-navy-500">
          Browsing is open to everyone. Sign in so we can save your enquiry and contact you about this item.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/login" className="btn-dark btn-sm">Sign in</Link>
        </div>
      </div>
    );
  }

  if (user.role !== "admin" && String(user.username || "").toLowerCase() === "guest") {
    return (
      <div className="rounded-2xl border border-navy-100 bg-navy-50/60 p-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-navy-700 shadow-sm">
          <Lock className="h-5 w-5" />
        </span>
        <h3 className="mt-3 font-display text-xl font-semibold text-navy-950">Guest login is read-only</h3>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-navy-500">
          You can browse the stock and view My Account. Sending new enquiries is closed for now.
        </p>
        <div className="mt-4 flex justify-center">
          <Link href="/explore" className="btn-dark btn-sm">Explore stock</Link>
        </div>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product?.id,
          productName: product?.name,
          name,
          email,
          whatsapp,
          message,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not send your enquiry. Please try again.");
        return;
      }
      setResult({ reference: data.reference, notifications: data.notifications });
      setMessage("");
      onDone?.();
    } catch {
      setError("Connection problem. Please check your network and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <div className="animate-fade-up rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/25">
          <CheckCircle2 className="h-6 w-6" />
        </span>
        <h3 className="mt-4 font-display text-2xl font-semibold text-navy-950">Your enquiry is with our team.</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-navy-600">
          Reference <span className="font-bold text-navy-950">{result.reference}</span>. We will contact you on
          WhatsApp or email. You can also follow updates in My Account.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/account" className="btn-dark btn-sm">View my enquiries</Link>
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setMessage("");
            }}
            className="btn-outline btn-sm"
          >
            Send another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h3 className="font-display text-2xl font-semibold text-navy-950">{title || (product ? "Ask about this item" : "Send us a message")}</h3>
        <p className="mt-1 text-sm text-navy-500">
          {subtitle || (product ? `We will check "${product.name}" and reply with availability and the best price.` : "Questions, repairs, used devices or a part you need — tell us below.")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="enq-name">Your name</label>
          <input id="enq-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        </div>
        <div>
          <label className="label" htmlFor="enq-whatsapp">WhatsApp number</label>
          <input
            id="enq-whatsapp"
            className="input"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="+971 50 000 0000"
            inputMode="tel"
            required
            maxLength={30}
          />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="enq-email">Email address</label>
        <input
          id="enq-email"
          type="email"
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          maxLength={120}
        />
        <p className="mt-1.5 text-[11px] text-navy-400">We use your email and WhatsApp only to answer this enquiry.</p>
      </div>
      <div>
        <label className="label" htmlFor="enq-message">{general ? "How can we help?" : "Your question"}</label>
        <textarea
          id="enq-message"
          className="input min-h-[112px] resize-y"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={general ? "Example: I need a screen repair for my Samsung A54. What is the cost and time?" : "Example: Is this available today? Can you keep one for me?"}
          required
          minLength={5}
          maxLength={1500}
        />
      </div>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary w-full py-3">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {busy ? "Sending…" : "Send enquiry"}
      </button>
      <p className="text-center text-[11px] text-navy-400">
        No payment is needed now. Our team confirms stock and price with you first.
      </p>
    </form>
  );
}
