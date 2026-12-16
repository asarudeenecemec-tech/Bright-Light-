import {
  BatteryCharging,
  Car,
  Cpu,
  Gamepad2,
  HardDrive,
  Headphones,
  Laptop,
  Layers,
  PlugZap,
  Shield,
  ShoppingBag,
  Signal,
  Smartphone,
  Tablet,
  Watch,
  Wifi,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { CATEGORY_MAP, type CategoryDef } from "@/lib/site";
import { brandTheme } from "@/lib/catalog";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Smartphone,
  Tablet,
  Watch,
  Headphones,
  PlugZap,
  BatteryCharging,
  Shield,
  Layers,
  Wrench,
  Laptop,
  Signal,
  HardDrive,
  Car,
  Gamepad2,
  Wifi,
  Cpu,
  ShoppingBag,
};

export function CategoryGlyph({ icon, className = "h-6 w-6" }: { icon: string; className?: string }) {
  const Icon = CATEGORY_ICONS[icon] ?? ShoppingBag;
  return <Icon className={className} strokeWidth={1.8} />;
}

export default function ProductArt({
  product,
  size = "md",
  className = "",
}: {
  product: { category: string; brand: string; name: string; imageUrl?: string };
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const cat: CategoryDef = CATEGORY_MAP[product.category] ?? CATEGORY_MAP.accessories;
  const theme = brandTheme(product.brand);
  const watermark = theme.mark || product.brand;

  if (product.imageUrl) {
    return (
      <div className={`relative h-full w-full overflow-hidden bg-white ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" loading="lazy" />
      </div>
    );
  }

  const iconSize = size === "lg" ? "h-24 w-24 sm:h-28 sm:w-28" : size === "sm" ? "h-7 w-7" : "h-12 w-12 sm:h-14 sm:w-14";

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br ${cat.gradient} ${className}`}
      role="img"
      aria-label={`${cat.name}: ${product.name}`}
    >
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-70" />
      <div className="pointer-events-none absolute -left-10 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-8 h-44 w-44 rounded-full bg-black/20 blur-2xl" />
      <div className="pointer-events-none absolute right-4 top-4 h-16 w-16 rounded-full border border-white/20 sm:h-20 sm:w-20" />
      <div className="pointer-events-none absolute right-9 top-9 h-6 w-6 rounded-full bg-white/20 sm:h-8 sm:w-8" />

      <span
        className={`pointer-events-none absolute select-none font-black uppercase leading-none tracking-tighter text-white/10 ${
          size === "lg" ? "-bottom-2 right-2 text-[5.5rem] sm:text-[7rem]" : size === "sm" ? "-bottom-1 right-1 text-2xl" : "-bottom-2 right-2 text-[3.6rem] sm:text-[4.4rem]"
        }`}
      >
        {watermark.slice(0, 11)}
      </span>

      <div className="relative flex flex-col items-center gap-3">
        <span
          className={`grid place-items-center rounded-[28%] border border-white/25 bg-white/15 text-white shadow-[0_18px_40px_-16px_rgba(0,0,0,0.6)] backdrop-blur-sm ${
            size === "lg" ? "h-36 w-36 sm:h-40 sm:w-40" : size === "sm" ? "h-12 w-12" : "h-20 w-20 sm:h-24 sm:w-24"
          }`}
        >
          <CategoryGlyph icon={cat.icon} className={iconSize} />
        </span>
        {size !== "sm" && (
          <span className="rounded-full bg-black/25 px-3 py-1 text-[9.5px] font-bold uppercase tracking-[0.18em] text-white/90 backdrop-blur-sm sm:text-[10px]">
            {cat.name}
          </span>
        )}
      </div>
    </div>
  );
}
