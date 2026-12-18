import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  Info,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import ProductArt from "@/components/ProductArt";
import ProductCard from "@/components/ProductCard";
import StockBadge from "@/components/StockBadge";
import EnquiryForm from "@/components/shop/EnquiryForm";
import { getCurrentUser } from "@/lib/auth";
import { filterProducts, getPublicProduct, listPublicProducts, type PublicProduct } from "@/lib/products";
import { SHOP } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await getPublicProduct(Number(id));
  if (!product) return { title: "Product not found" };
  return {
    title: `${product.name} — ${product.brand}`,
    description: product.description,
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) notFound();
  const product = await getPublicProduct(numericId);
  if (!product) notFound();

  const user = await getCurrentUser();
  const all = await listPublicProducts();
  const related: PublicProduct[] = filterProducts(all, {
    category: product.category,
    stock: "in",
    sort: "stock-desc",
  })
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  const availabilityNote =
    product.status === "in"
      ? `Available now. ${product.stock} unit${product.stock === 1 ? "" : "s"} on the shelf.`
      : product.status === "low"
        ? `Only ${product.stock} left. Ask us to hold one for you.`
        : "Out of stock right now. Ask us when it returns or for a close alternative.";

  return (
    <>
      <div className="border-b border-navy-100 bg-white">
        <div className="container-x flex items-center gap-2 overflow-hidden py-4 text-xs text-navy-500">
          <Link href="/" className="inline-flex shrink-0 items-center gap-1 transition hover:text-ember-600">
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-navy-300" />
          <Link href="/explore" className="shrink-0 transition hover:text-ember-600">Explore</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-navy-300" />
          <Link href={`/explore?category=${product.category}`} className="hidden shrink-0 transition hover:text-ember-600 sm:inline">
            {product.categoryName}
          </Link>
          <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-navy-300 sm:inline" />
          <span className="truncate font-semibold text-navy-800">{product.name}</span>
        </div>
      </div>

      <section className="container-x py-7 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Visual */}
          <div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-navy-100 shadow-lift">
              <ProductArt product={product} size="lg" />
              <span className="absolute left-4 top-4">
                <StockBadge status={product.status} label={product.statusLabel} className="!px-3 !py-1.5 !text-xs" />
              </span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-navy-100 bg-white p-3.5 text-center shadow-card">
                <ShieldCheck className="mx-auto h-5 w-5 text-ember-500" />
                <p className="mt-1.5 text-[11px] font-bold text-navy-900">Genuine stock</p>
                <p className="text-[10px] text-navy-400">From trusted suppliers</p>
              </div>
              <div className="rounded-2xl border border-navy-100 bg-white p-3.5 text-center shadow-card">
                <PackageCheck className="mx-auto h-5 w-5 text-ember-500" />
                <p className="mt-1.5 text-[11px] font-bold text-navy-900">Store pickup</p>
                <p className="text-[10px] text-navy-400">Pay at the counter</p>
              </div>
              <div className="rounded-2xl border border-navy-100 bg-white p-3.5 text-center shadow-card">
                <MapPin className="mx-auto h-5 w-5 text-ember-500" />
                <p className="mt-1.5 text-[11px] font-bold text-navy-900">Ras Al Khaimah</p>
                <p className="text-[10px] text-navy-400">Behind Gulf Cinema</p>
              </div>
            </div>
          </div>

          {/* Details + enquiry */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <BrandLogo brand={product.brand} size="sm" />
              <span className="chip bg-navy-50 text-navy-700">{product.categoryName}</span>
              <span className="text-xs font-semibold text-ember-600">Price on request</span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-navy-950 sm:text-[40px]">
              {product.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-navy-500">
              <span>Product code: <span className="font-bold text-navy-900">{product.sku}</span></span>
              <span className="hidden h-3 w-px bg-navy-200 sm:block" />
              <span>Sold by: <span className="font-bold text-navy-900">{product.unit}</span></span>
              {product.brands.length > 1 && (
                <>
                  <span className="hidden h-3 w-px bg-navy-200 sm:block" />
                  <span>Brands: <span className="font-bold text-navy-900">{product.brands.join(", ")}</span></span>
                </>
              )}
            </div>

            <div className="mt-5 rounded-2xl border border-navy-100 bg-white p-4 shadow-card">
              <div className="flex items-start gap-3">
                <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${product.status === "in" ? "bg-emerald-500" : product.status === "low" ? "bg-amber-500" : "bg-rose-500"}`} />
                <div>
                  <p className="text-sm font-bold text-navy-950">{product.statusLabel}</p>
                  <p className="mt-0.5 text-[13px] text-navy-500">{availabilityNote}</p>
                </div>
                <StockBadge status={product.status} label={product.statusLabel} className="ml-auto hidden sm:inline-flex" />
              </div>
            </div>

            <p className="mt-5 text-[15px] leading-relaxed text-navy-600">{product.description}</p>

            <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-ember-50 px-4 py-3 text-[12.5px] leading-relaxed text-ember-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ember-600" />
              <p>
                We do not show prices online because shop offers change often. Send an enquiry below and our team will reply with today&apos;s best price and stock.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a href={`tel:${SHOP.phone.replace(/\s/g, "")}`} className="btn-outline btn-sm">
                <Phone className="h-3.5 w-3.5" /> Call {SHOP.phone}
              </a>
              <a href={SHOP.mapUrl} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
                <MapPin className="h-3.5 w-3.5" /> Get directions
              </a>
            </div>

            <div className="mt-7 rounded-3xl border border-navy-100 bg-white p-5 shadow-card sm:p-6">
              <EnquiryForm
                product={{ id: product.id, name: product.name }}
                user={user ? { name: user.name, email: user.email, phone: user.phone, username: user.username, role: user.role } : null}
              />
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-navy-100 bg-white py-14 sm:py-16">
          <div className="container-x">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="eyebrow">You may also need</span>
                <h2 className="section-title mt-2">More in {product.categoryName}.</h2>
              </div>
              <Link href={`/explore?category=${product.category}`} className="btn-outline btn-sm hidden shrink-0 sm:inline-flex">
                View all
              </Link>
            </div>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} compact />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
