import Link from "next/link";
import { ArrowUpRight, MapPin, Phone, Wrench } from "lucide-react";
import Logo from "@/components/Logo";
import { CATEGORIES, SHOP } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-navy-950 text-white">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -right-24 top-0 h-80 w-80 rounded-full bg-ember-500/20 blur-3xl" />
      <div className="container-x relative py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo dark />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">{SHOP.slogan}.</p>
            <div className="mt-6 space-y-3 text-sm text-white/70">
              <a href={SHOP.mapUrl} target="_blank" rel="noreferrer" className="flex items-start gap-2.5 transition hover:text-white">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember-400" />
                <span>{SHOP.address}</span>
              </a>
              <a href={`tel:${SHOP.phone.replace(/\s/g, "")}`} className="flex items-center gap-2.5 transition hover:text-white">
                <Phone className="h-4 w-4 shrink-0 text-ember-400" />
                <span>{SHOP.phone}</span>
              </a>
            </div>
            <div className="mt-6 inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-ember-500/20 text-ember-300">
                <Wrench className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Business Partner</p>
                <p className="text-sm font-semibold text-white">{SHOP.partner}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-ember-300">Visit</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/65">
              <li><Link href="/" className="transition hover:text-white">Home</Link></li>
              <li><Link href="/explore" className="transition hover:text-white">Explore stock</Link></li>
              <li><Link href="/brands" className="transition hover:text-white">Brands</Link></li>
              <li><Link href="/about" className="transition hover:text-white">About & Contact</Link></li>
              <li><Link href="/account" className="transition hover:text-white">My Account</Link></li>
              <li><Link href="/login" className="transition hover:text-white">Sign in</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-ember-300">Shop by category</h4>
            <ul className="mt-4 grid grid-cols-1 gap-2.5 text-sm text-white/65 sm:grid-cols-2 lg:grid-cols-1">
              {CATEGORIES.slice(0, 8).map((c) => (
                <li key={c.slug}>
                  <Link href={`/explore?category=${c.slug}`} className="transition hover:text-white">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-ember-300">What we do</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/65">
              <li>Mobile repairing</li>
              <li>Used laptops & mobiles</li>
              <li>SIM cards & recharge</li>
              <li>Accessories & electronics</li>
              <li>Phones, tablets and smart watches</li>
            </ul>
            <a
              href={SHOP.mapUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold text-white transition hover:border-ember-400 hover:bg-ember-500/10"
            >
              Open in Google Maps <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/40 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {SHOP.name}. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Stock status updates live from the shop system
          </p>
        </div>
      </div>
    </footer>
  );
}
