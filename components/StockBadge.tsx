import { statusChipClass, statusDotClass, type StockStatusKey } from "@/lib/catalog";

export default function StockBadge({
  status,
  label,
  className = "",
}: {
  status: StockStatusKey;
  label: string;
  className?: string;
}) {
  return (
    <span className={`chip shadow-sm backdrop-blur ${statusChipClass(status)} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass(status)} ${status === "in" ? "animate-pulse" : ""}`} />
      {label}
    </span>
  );
}
