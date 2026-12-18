import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Headphones,
  MapPin,
  Phone,
  Radio,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wrench,
} from "lucide-react";
import EnquiryForm from "@/components/shop/EnquiryForm";
import { getCurrentUser } from "@/lib/auth";
import { SERVICES, SHOP } from "@/lib/site";

export const metadata: Metadata = {
  title: "About & Contact",
  description: "Visit Bright Light Electronics behind Gulf Cinema, near Ajman Building, Ras Al Khaimah. Mobile repairing, used laptops and mobiles, SIM cards and electronics.",
};

const SERVICE_ICONS: Record<string, React.ReactNode> = {
  Wrench: <Wrench className="h-5 w-5" />,
  Laptop: <Sparkles className="h-5 w-5" />,
  Signal: <Radio className="h-5 w-5" />,
  Headphones: <Headphones className="h-5 w-5" />,
};

export default async function AboutPage() {
  const user = await getCurrentUser();

  return (
    <>
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-96 w-96 rounded-full bg-ember-500/25 blur-3xl" />
        <div className="container-x relative py-12 sm:py-16">
          <span className="eyebrow !text-ember-300"><MapPin className="h-3.5 w-3.5" /> About & Contact</span>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Your neighbourhood electronics shop in Ras Al Khaimah.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/65">
            {SHOP.slogan}. We help you find the right phone or accessory, repair the device you already own, and get connected — with straight answers and fair prices.
          </p>
        </div>
      </section>

      {/* Visit + services */}
      <section className="container-x py-12 sm:py-16">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="relative h-full overflow-hidden rounded-3xl bg-navy-950 p-7 text-white shadow-lift sm:p-8">
              <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
              <div className="pointer-events-none absolute -bottom-16 -right-12 h-56 w-56 rounded-full bg-ember-500/25 blur-2xl" />
              <div className="relative">
                <span className="chip bg-ember-500/20 text-ember-200"><MapPin className="h-3.5 w-3.5" /> Visit the shop</span>
                <h2 className="mt-5 font-display text-3xl font-semibold leading-tight">{SHOP.name}</h2>
                <p className="mt-1 text-sm text-white/50" dir="rtl" lang="ar">{SHOP.arabic}</p>

                <div className="mt-7 space-y-5">
                  <div className="flex items-start gap-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-ember-300">
                      <MapPin className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Address</p>
                      <p className="mt-1 text-sm font-semibold leading-relaxed">{SHOP.address}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-ember-300">
                      <Phone className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Phone</p>
                      <a href={`tel:${SHOP.phone.replace(/\s/g, "")}`} className="mt-1 block text-sm font-semibold transition hover:text-ember-300">
                        {SHOP.phone}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-ember-300">
                      <UserRound className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Business Partner</p>
                      <p className="mt-1 text-sm font-semibold">{SHOP.partner}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-ember-300">
                      <Clock3 className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Opening hours</p>
                      <p className="mt-1 text-sm font-semibold">Open daily — call us to confirm today&apos;s hours.</p>
                    </div>
                  </div>
                </div>

                <a href={SHOP.mapUrl} target="_blank" rel="noreferrer" className="btn-primary mt-8 w-full py-3">
                  <MapPin className="h-4 w-4" /> Open location in Google Maps <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <span className="eyebrow">What we do</span>
            <h2 className="section-title mt-2">One shop for phones, repairs and everyday electronics.</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-navy-500">
              Come in with a question, a broken phone or a budget in mind. Our team will show you what is in stock and explain your options clearly.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {SERVICES.map((s) => (
                <div key={s.title} className="rounded-2xl border border-navy-100 bg-white p-5 shadow-card">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-ember-50 text-ember-600">
                    {SERVICE_ICONS[s.icon]}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-navy-950">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-navy-500">{s.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-2xl border border-navy-100 bg-white p-5 shadow-card">
              <p className="text-sm font-bold text-navy-950">Also available in store</p>
              <div className="mt-3 grid gap-2 text-sm text-navy-600 sm:grid-cols-2">
                {[
                  "New and pre-owned phones",
                  "Tablets, smart watches and earbuds",
                  "Chargers, cables, covers and glass",
                  "Power banks, storage and car accessories",
                  "SIM cards, recharge and eSIM",
                  "Honest advice before you buy",
                ].map((item) => (
                  <p key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    {item}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="scroll-mt-24 border-t border-navy-100 bg-white py-14 sm:py-18">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <span className="eyebrow">Talk to us</span>
              <h2 className="section-title mt-2">Tell us what you need.</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-navy-500">
                Looking for a specific model? Need a repair? Want to know if we buy used laptops or phones? Send a message and our team will get back to you on WhatsApp or email.
              </p>

              <div className="mt-7 space-y-3">
                <div className="flex items-start gap-3 rounded-2xl border border-navy-100 bg-[#f7f5f2] p-4">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-ember-600" />
                  <div>
                    <p className="text-sm font-bold text-navy-950">Your enquiry is saved for our team</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-navy-500">
                      Every message appears in our admin panel with your email and WhatsApp number. Follow updates under My Account.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-navy-100 bg-[#f7f5f2] p-4">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-ember-600" />
                  <div>
                    <p className="text-sm font-bold text-navy-950">Come and see the stock</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-navy-500">{SHOP.address}.</p>
                    <a href={SHOP.mapUrl} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-ember-600 hover:underline">
                      Get directions <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>

              <Link href="/explore" className="btn-outline mt-6">
                Browse stock first <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-navy-100 bg-[#f7f5f2]/60 p-5 shadow-card sm:p-7">
                <EnquiryForm
                  general
                  user={user ? { name: user.name, email: user.email, phone: user.phone, username: user.username, role: user.role } : null}
                  title="Send an enquiry"
                  subtitle="Repairs, used devices, a product you cannot find, or any general question. We usually reply during shop hours."
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
