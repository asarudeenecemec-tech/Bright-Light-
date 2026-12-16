"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  Headphones,
  Laptop,
  PlugZap,
  Shield,
  Signal,
  Smartphone,
  Wrench,
} from "lucide-react";
import { HERO_SLIDES } from "@/lib/site";

function ArtPanel({ index }: { index: number }) {
  if (index === 1) {
    return (
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] items-center justify-center lg:flex">
        <div className="absolute h-[440px] w-[440px] rounded-full border border-white/20" />
        <div className="absolute h-[320px] w-[320px] rounded-full border border-white/15" />
        <div className="relative h-56 w-56 animate-floaty rounded-[3rem] border border-white/25 bg-white/15 shadow-2xl backdrop-blur-md">
          <Headphones className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 text-white" strokeWidth={1.3} />
        </div>
        <div className="absolute left-10 top-20 flex h-20 w-20 rotate-[-10deg] items-center justify-center rounded-3xl border border-white/25 bg-white/15 shadow-xl backdrop-blur-md">
          <PlugZap className="h-9 w-9 text-white" strokeWidth={1.6} />
        </div>
        <div className="absolute bottom-24 left-24 flex h-20 w-20 rotate-[8deg] items-center justify-center rounded-3xl border border-white/25 bg-white/15 shadow-xl backdrop-blur-md">
          <BatteryCharging className="h-9 w-9 text-white" strokeWidth={1.6} />
        </div>
        <div className="absolute right-8 bottom-36 flex h-20 w-20 rotate-[14deg] items-center justify-center rounded-3xl border border-white/25 bg-white/15 shadow-xl backdrop-blur-md">
          <Shield className="h-9 w-9 text-white" strokeWidth={1.6} />
        </div>
        <div className="absolute right-24 top-24 flex h-16 w-16 rotate-[6deg] items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-xl backdrop-blur-md">
          <Smartphone className="h-8 w-8 text-white" strokeWidth={1.6} />
        </div>
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] items-center justify-center lg:flex">
      <div className="absolute h-[430px] w-[430px] rounded-full border border-white/20" />
      <div className="absolute h-[300px] w-[300px] rounded-full border border-white/15" />
      <div className="relative h-56 w-56 animate-floaty rounded-[3rem] border border-white/25 bg-white/15 shadow-2xl backdrop-blur-md">
        <Wrench className="absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 text-white" strokeWidth={1.3} />
      </div>
      <div className="absolute left-10 top-24 flex h-20 w-20 rotate-[-8deg] items-center justify-center rounded-3xl border border-white/25 bg-white/15 shadow-xl backdrop-blur-md">
        <Laptop className="h-9 w-9 text-white" strokeWidth={1.6} />
      </div>
      <div className="absolute bottom-24 left-24 flex h-20 w-20 rotate-[8deg] items-center justify-center rounded-3xl border border-white/25 bg-white/15 shadow-xl backdrop-blur-md">
        <Signal className="h-9 w-9 text-white" strokeWidth={1.6} />
      </div>
      <div className="absolute right-8 bottom-36 flex h-20 w-20 rotate-[12deg] items-center justify-center rounded-3xl border border-white/25 bg-white/15 shadow-xl backdrop-blur-md">
        <Smartphone className="h-9 w-9 text-white" strokeWidth={1.6} />
      </div>
    </div>
  );
}

export default function HeroSlider({ stats }: { stats?: { skus: number; brands: number } }) {
  const [active, setActive] = useState(0);
  const total = HERO_SLIDES.length;

  const go = useCallback((next: number) => setActive(((next % total) + total) % total), [total]);

  useEffect(() => {
    const t = setInterval(() => setActive((v) => (v + 1) % total), 6500);
    return () => clearInterval(t);
  }, [total, active]);

  return (
    <section className="relative h-[670px] overflow-hidden bg-navy-950 sm:h-[640px] lg:h-[620px]" aria-label="Featured collections">
      {HERO_SLIDES.map((slide, i) => {
        const isActive = i === active;
        const dark = slide.tone === "dark";
        const orange = slide.tone === "orange";
        return (
          <div
            key={slide.title}
            className={`absolute inset-0 transition-all duration-700 ease-out ${
              isActive ? "pointer-events-auto opacity-100" : "pointer-events-none translate-y-2 opacity-0"
            }`}
            aria-hidden={!isActive}
          >
            <div
              className={`absolute inset-0 ${
                dark
                  ? "bg-navy-950"
                  : orange
                    ? "bg-gradient-to-br from-[#7c2d12] via-[#c2410c] to-[#f97316]"
                    : "bg-gradient-to-br from-[#071e2b] via-[#0e4f5c] to-[#0e7490]"
              }`}
            />
            {dark && slide.image && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.image}
                  alt="Latest premium smartphones available at Bright Light Electronics"
                  className="absolute inset-0 h-full w-full object-cover object-[72%_center] sm:object-[68%_center]"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/90 to-navy-950/20 sm:via-navy-950/80 lg:via-navy-950/60" />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-navy-950/20" />
              </>
            )}
            {(orange || !dark) && (
              <>
                <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
                <ArtPanel index={i} />
              </>
            )}
            {dark && <div className="bg-grid pointer-events-none absolute inset-0 opacity-30" />}

            <div className="container-x relative flex h-full items-center">
              <div className="max-w-2xl pb-16 pt-6 sm:pb-14">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur">
                  <span className="h-1.5 w-1.5 rounded-full bg-ember-300" />
                  {slide.eyebrow}
                </span>
                <h1 className="mt-5 font-display text-[40px] font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-[62px]">
                  {slide.title}
                </h1>
                <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/75 sm:text-base">{slide.text}</p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link href={slide.href} className="btn-primary px-6 py-3 text-[14px]">
                    {slide.cta}
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/brands"
                    className="btn border border-white/25 bg-white/5 px-6 py-3 text-[14px] text-white backdrop-blur hover:border-white/60 hover:bg-white/10"
                  >
                    Browse brands
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2 text-xs text-white/65">
                  <span className="flex items-center gap-2">
                    <span className="font-display text-2xl font-semibold text-white">{stats ? stats.skus.toLocaleString() : "2,000+"}</span>
                    stock lines
                  </span>
                  <span className="h-8 w-px bg-white/15" />
                  <span className="flex items-center gap-2">
                    <span className="font-display text-2xl font-semibold text-white">{stats ? `${stats.brands}+` : "40+"}</span>
                    brands
                  </span>
                  <span className="h-8 w-px bg-white/15" />
                  <span className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-70" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                    </span>
                    Live stock status
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">
        <div className="container-x flex items-center justify-between pb-6">
          <div className="pointer-events-auto flex items-center gap-2">
            {HERO_SLIDES.map((s, i) => (
              <button
                key={s.title}
                onClick={() => go(i)}
                aria-label={`Show slide ${i + 1}: ${s.eyebrow}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === active ? "w-8 bg-ember-400" : "w-3 bg-white/35 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onClick={() => go(active - 1)}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition hover:bg-white hover:text-navy-950"
              aria-label="Previous slide"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => go(active + 1)}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition hover:bg-white hover:text-navy-950"
              aria-label="Next slide"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
