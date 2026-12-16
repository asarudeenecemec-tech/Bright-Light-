import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PublicProduct } from "@/lib/products";
import ProductArt from "./ProductArt";
import StockBadge from "./StockBadge";

export default function ProductCard({ product, compact = false }: { product: PublicProduct; compact?: boolean }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:border-ember-200 hover:shadow-lift">
      <Link href={`/product/${product.id}`} className="relative block aspect-[4/3] overflow-hidden">
        <div className="h-full w-full transition duration-500 group-hover:scale-[1.04]">
          <ProductArt product={product} />
        </div>
        <span className="absolute left-3 top-3">
          <StockBadge status={product.status} label={product.statusLabel} />
        </span>
        <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-navy-700 opacity-0 shadow-sm backdrop-blur transition group-hover:opacity-100">
          {product.sku}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-navy-400">
          <span className="truncate">{product.brand}</span>
          <span className="shrink-0 text-ember-600">{product.categoryName}</span>
        </div>
        <Link href={`/product/${product.id}`} className="mt-1.5">
          <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-navy-950 transition group-hover:text-ember-600">
            {product.name}
          </h3>
        </Link>
        {!compact && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-navy-500">{product.description}</p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-[11px] font-medium text-navy-400">Price on request</span>
          <Link
            href={`/product/${product.id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-navy-950 transition group-hover:text-ember-600"
          >
            {product.status === "out" ? "Ask about it" : "Enquire"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
