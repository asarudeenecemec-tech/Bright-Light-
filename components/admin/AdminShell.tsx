"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  PlusCircle,
  Store,
  UserRound,
  Users,
  X,
} from "lucide-react";
import Logo, { LogoMark } from "@/components/Logo";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Stock", icon: Package, exact: false },
  { href: "/admin/invoices/new", label: "Create invoice", icon: PlusCircle, exact: true },
  { href: "/admin/invoices", label: "Invoices", icon: FileText, exact: false },
  { href: "/admin/returns", label: "Returns", icon: ArrowLeftRight, exact: false },
  { href: "/admin/enquiries", label: "Enquiries", icon: MessageSquareText, exact: false },
  { href: "/admin/customers", label: "Users", icon: Users, exact: false },
];

export default function AdminShell({
  user,
  children,
}: {
  user: { name: string; username: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  function isActive(item: (typeof NAV)[number]) {
    if (item.exact) return pathname === item.href;
    // "Invoices" must not stay highlighted on the "Create invoice" page.
    if (item.href === "/admin/invoices") return pathname.startsWith("/admin/invoices") && pathname !== "/admin/invoices/new";
    return pathname.startsWith(item.href);
  }

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login?next=/admin");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2.5">
          <LogoMark className="h-9 w-9" />
          <span className="leading-none">
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-ember-300">Admin Panel</span>
            <span className="mt-1 block font-display text-[17px] font-bold text-white">Bright Light</span>
          </span>
        </Link>
        <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white lg:hidden" aria-label="Close menu">
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto px-3 scroll-thin" aria-label="Admin navigation">
        <p className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">Manage the shop</p>
        {NAV.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition ${
                active ? "bg-ember-500 text-white shadow-lg shadow-ember-900/30" : "text-white/65 hover:bg-white/10 hover:text-white"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="m-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ember-500 text-xs font-black text-white">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-white">{user.name}</p>
            <p className="truncate text-[11px] text-white/45">@{user.username} · Admin</p>
          </div>
        </div>
        <Link href="/account" className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-white/10 px-2 py-2 text-[11px] font-bold text-white/80 transition hover:bg-white/20 hover:text-white">
          <UserRound className="h-3.5 w-3.5" /> My account &amp; profile
        </Link>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Link href="/" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/10 px-2 py-2 text-[11px] font-bold text-white/80 transition hover:bg-white/20 hover:text-white">
            <Store className="h-3.5 w-3.5" /> Shop
          </Link>
          <button onClick={logout} disabled={busy} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/10 px-2 py-2 text-[11px] font-bold text-white/80 transition hover:bg-rose-500 hover:text-white disabled:opacity-50">
            <LogOut className="h-3.5 w-3.5" /> {busy ? "…" : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-hidden bg-navy-950 lg:flex">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-ember-500/20 blur-3xl" />
        <div className="relative flex h-full flex-col">{sidebar}</div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={() => setOpen(false)} aria-label="Close menu" />
          <aside className="relative h-full w-[280px] overflow-hidden bg-navy-950 shadow-2xl">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        {/* Mobile top bar */}
        <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl bg-navy-950 text-white" aria-label="Open admin menu">
            <Menu className="h-5 w-5" />
          </button>
          <Logo compact />
          <Link href="/" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600" aria-label="Open shop">
            <Store className="h-4 w-4" />
          </Link>
        </div>

        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
