import { Apple as AppleIcon } from "lucide-react";
import { brandTheme } from "@/lib/catalog";

const SIZE_CLASSES = {
  sm: "h-10 min-w-[68px] px-3 text-[11px] rounded-xl",
  md: "h-16 w-32 px-3 text-sm rounded-2xl",
  lg: "h-24 w-full px-4 text-lg rounded-2xl",
};

export default function BrandLogo({
  brand,
  size = "md",
  className = "",
}: {
  brand: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const theme = brandTheme(brand);
  const isApple = brand.toLowerCase() === "apple";
  const mark = theme.mark || brand;
  const long = mark.length > 9;
  return (
    <div
      className={`relative flex select-none items-center justify-center overflow-hidden font-black tracking-tight shadow-sm ${SIZE_CLASSES[size]} ${className}`}
      style={{ backgroundColor: theme.bg, color: theme.fg }}
      title={brand}
      aria-label={brand}
    >
      <span className="pointer-events-none absolute -right-4 -top-6 h-16 w-16 rounded-full bg-white/10" />
      <span className="pointer-events-none absolute -bottom-8 -left-4 h-20 w-20 rounded-full bg-black/10" />
      {isApple ? (
        <span className="relative flex items-center gap-1.5">
          <AppleIcon className={size === "sm" ? "h-3.5 w-3.5" : size === "md" ? "h-5 w-5" : "h-7 w-7"} strokeWidth={2.4} />
          <span className={size === "sm" ? "text-xs" : size === "md" ? "text-lg" : "text-2xl"} style={{ fontFamily: "var(--font-sans)" }}>
            Apple
          </span>
        </span>
      ) : (
        <span
          className={`relative whitespace-nowrap ${
            size === "sm"
              ? long
                ? "text-[9px]"
                : "text-[11px]"
              : size === "md"
                ? long
                  ? "text-xs"
                  : "text-base"
                : long
                  ? "text-base"
                  : "text-2xl"
          } ${brand === "Honor" || brand === "Oppo" || brand === "Vivo" || brand === "Realme" ? "lowercase" : ""}`}
          style={{ letterSpacing: brand === "Samsung" ? "0.02em" : "-0.02em" }}
        >
          {mark}
        </span>
      )}
    </div>
  );
}
