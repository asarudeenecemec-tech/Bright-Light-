"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Phone,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";
import { SHOP } from "@/lib/site";
import type { SessionUser } from "@/lib/auth";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/brands", label: "Brands" },
  { href: "/about", label: "About & Contact" },
  { href: "/account", label: "My Account" },
];

export default function Header({ user }: { user: SessionUser | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50">
      {user?.role === "admin" && (
        <div className="bg-ember-500 text-white">
          <div className="container-x flex h-10 items-center gap-4 overflow-x-auto whitespace-nowrap text-[12.5px] font-semibold scroll-thin">
            <Link href="/admin" className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 transition hover:bg-white/30">
              <LayoutDashboard className="h-3.5 w-3.5" /> Back to admin panel
            </Link>
            <Link href="/admin" className="shrink-0 transition hover:underline">Dashboard</Link>
            <Link href="/admin/products" className="shrink-0 transition hover:underline">Stock</Link>
            <Link href="/admin/products?add=1" className="shrink-0 transition hover:underline">Add stock</Link>
            <Link href="/admin/invoices/new" className="shrink-0 transition hover:underline">Create invoice</Link>
            <Link href="/admin/invoices" className="shrink-0 transition hover:underline">Invoices</Link>
            <Link href="/admin/returns" className="shrink-0 transition hover:underline">Returns</Link>
          </div>
        </div>
      )}
      <div className="hidden bg-navy-950 text-[11.5px] text-white/65 md:block">
        <div className="container-x flex h-9 items-center justify-between gap-4">
          <a
            href={SHOP.mapUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 transition hover:text-white"
          >
            <MapPin className="h-3.5 w-3.5 text-ember-400" />
            {SHOP.address}
          </a>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              Live stock status
            </span>
            <a href={`tel:${SHOP.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 transition hover:text-white">
              <Phone className="h-3.5 w-3.5 text-ember-400" />
              {SHOP.phone}
            </a>
          </div>
        </div>
      </div>

      <div className="border-b border-navy-100 bg-white/90 backdrop-blur-xl">
        <div className="container-x flex h-[72px] items-center justify-between gap-4">
          <Logo />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative rounded-full px-4 py-2 text-[13.5px] font-semibold transition ${
                  isActive(item.href)
                    ? "bg-navy-950 text-white"
                    : "text-navy-700 hover:bg-navy-50 hover:text-navy-950"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/explore"
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-navy-200 text-navy-700 transition hover:border-navy-950 hover:bg-navy-950 hover:text-white sm:inline-flex"
              aria-label="Search stock"
            >
              <Search className="h-4 w-4" />
            </Link>
            <Link href="/admin" className="btn-outline btn-sm hidden lg:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              {user?.role === "admin" ? "Admin panel" : "Admin"}
            </Link>
            <Link
              href="/admin"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-navy-200 text-navy-800 lg:hidden"
              aria-label="Admin access"
              title="Admin access"
            >
              <ShieldCheck className="h-4 w-4" />
            </Link>

            {user ? (
              <div className="hidden items-center gap-2 lg:flex">
                <Link
                  href="/account"
                  className="inline-flex items-center gap-2 rounded-full border border-navy-200 bg-white py-1.5 pl-2 pr-3.5 text-xs font-semibold text-navy-900 transition hover:border-navy-950"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-ember-100 text-xs font-black text-ember-700">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[90px] truncate">{user.name.split(" ")[0]}</span>
                </Link>
                <button
                  onClick={logout}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-navy-500 transition hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 lg:flex">
                <Link href="/login" className="btn-primary btn-sm">
                  Sign in
                </Link>
              </div>
            )}

            <Link
              href={user ? "/account" : "/login"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-navy-200 text-navy-800 lg:hidden"
              aria-label="My account"
            >
              <UserRound className="h-4 w-4" />
            </Link>
            <button
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-navy-950 text-white lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-navy-100 bg-white lg:hidden">
            <div className="container-x space-y-1 py-4">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold ${
                    isActive(item.href) ? "bg-navy-950 text-white" : "text-navy-800 hover:bg-navy-50"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-4 space-y-2 border-t border-navy-100 pt-4">
                {user?.role !== "admin" && (
                  <Link href="/admin" onClick={() => setOpen(false)} className="btn-outline w-full">
                    <ShieldCheck className="h-4 w-4" /> Admin access
                  </Link>
                )}
                {user ? (
                  <>
                    {user.role === "admin" && (
                      <Link href="/admin" onClick={() => setOpen(false)} className="btn-dark w-full">
                        <LayoutDashboard className="h-4 w-4" /> Admin panel
                      </Link>
                    )}
                    <button onClick={logout} className="btn-outline w-full text-rose-600">
                      <LogOut className="h-4 w-4" /> Sign out ({user.username})
                    </button>
                  </>
                ) : (
                  <Link href="/login" onClick={() => setOpen(false)} className="btn-dark w-full">
                    Sign in
                  </Link>
                )}
              </div>
              <a
                href={SHOP.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-4 pt-3 text-xs text-navy-500"
              >
                <MapPin className="h-3.5 w-3.5 text-ember-500" />
                {SHOP.address}
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
