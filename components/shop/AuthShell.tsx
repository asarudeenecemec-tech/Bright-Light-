import Link from "next/link";
import { BadgeCheck, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import Logo from "@/components/Logo";
import { SHOP } from "@/lib/site";

export default function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="container-x py-8 sm:py-12">
      <div className="grid overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-lift lg:grid-cols-2">
        {/* Brand panel */}
        <div className="relative hidden overflow-hidden bg-navy-950 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-12">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-ember-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full border border-white/10" />
          <div className="relative">
            <Logo dark />
          </div>
          <div className="relative py-10">
            <span className="eyebrow !text-ember-300">{SHOP.slogan}</span>
            <h2 className="mt-4 max-w-md font-display text-4xl font-semibold leading-[1.1] xl:text-[44px]">
              Your account for a faster visit to the counter.
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">
              Save your enquiries, follow our replies, and keep your contact details ready for your next repair or purchase.
            </p>
            <ul className="mt-8 space-y-3.5">
              {[
                { icon: <MessageCircle className="h-4 w-4" />, text: "Ask about any item and get the price on WhatsApp or email" },
                { icon: <BadgeCheck className="h-4 w-4" />, text: "Repairs, used laptops and phones, SIM cards and more" },
                { icon: <ShieldCheck className="h-4 w-4" />, text: "Enquiries are saved for our team, with no payment online" },
              ].map((item) => (
                <li key={item.text} className="flex items-start gap-3 text-sm text-white/80">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/10 text-ember-300">{item.icon}</span>
                  <span className="pt-1.5">{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative flex items-start gap-2.5 border-t border-white/10 pt-6 text-xs leading-relaxed text-white/50">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ember-400" />
            <span>
              {SHOP.address}
              <br />
              Business Partner: {SHOP.partner}
            </span>
          </div>
        </div>

        {/* Form panel */}
        <div className="flex flex-col justify-center px-5 py-9 sm:px-10 sm:py-12 xl:px-14">
          <div className="mb-8 lg:hidden">
            <Logo compact />
          </div>
          <div className="mx-auto w-full max-w-md">
            <span className="eyebrow">{eyebrow}</span>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-navy-950 sm:text-4xl">{title}</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-navy-500">{subtitle}</p>
            <div className="mt-7">{children}</div>
            {footer && <div className="mt-7 border-t border-navy-100 pt-5 text-center text-sm text-navy-500">{footer}</div>}
          </div>
          <p className="mt-8 text-center text-[11px] text-navy-400 lg:hidden">
            <Link href="/" className="font-semibold text-navy-600 hover:text-ember-600">← Back to the shop</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
