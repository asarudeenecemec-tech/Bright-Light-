"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import ProductArt from "@/components/ProductArt";
import { CATEGORIES } from "@/lib/site";
import { formatAED, formatNumber } from "@/lib/catalog";
import type { AdminProduct } from "@/lib/products";

type Filters = { q: string; category: string; brand: string; status: string; sort: string };
type Summary = { skus: number; units: number; value: number; low: number; out: number; inactive: number };
type ListResponse = {
  items: AdminProduct[];
  total: number;
  page: number;
  pages: number;
  limit: number;
  summary: Summary;
  brands: string[];
};
type ImportResult = { inserted: number; updated: number; skipped: number; total: number; errors: string[]; sheet: string };
type Modal = { mode: "add" } | { mode: "edit"; product: AdminProduct } | { mode: "import" } | null;
type PickedPhoto = { file: File; preview: string };
const MAX_PHOTOS = 12;

const SORTS = [
  { value: "name-asc", label: "Name A to Z" },
  { value: "name-desc", label: "Name Z to A" },
  { value: "stock-asc", label: "Lowest stock first" },
  { value: "stock-desc", label: "Highest stock first" },
  { value: "value-desc", label: "Highest stock value" },
  { value: "price-desc", label: "Highest cost price" },
  { value: "newest", label: "Newest lines" },
];

const STATUS_FILTERS = [
  { value: "", label: "All statuses" },
  { value: "in", label: "In stock" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
  { value: "inactive", label: "Hidden from shop" },
];

function stockTone(p: AdminProduct) {
  if (p.stock <= 0) return "border-rose-200 bg-rose-50 text-rose-700";
  if (p.stock <= 3) return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

/* ------------------------------------------------------------------ */
/* Add / edit modal                                                    */
/* ------------------------------------------------------------------ */
function ProductModal({
  product,
  brands,
  onClose,
  onSaved,
}: {
  product: AdminProduct | null;
  brands: string[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [form, setForm] = useState({
    name: product?.name || "",
    sku: product?.sku || "",
    brands: product?.brands.join(", ") || "",
    category: product?.category || "",
    unit: product?.unit || "PCS",
    stock: product ? String(product.stock) : "0",
    cost: product && product.cost ? String(product.cost) : "",
    sellingPrice: product && product.sellingPrice ? String(product.sellingPrice) : "",
    description: product?.description || "",
    isActive: product ? product.isActive : true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [photos, setPhotos] = useState<string[]>(product?.storedImages || []);
  const [newPhotos, setNewPhotos] = useState<PickedPhoto[]>([]);
  const [linkInput, setLinkInput] = useState("");
  const [savedId, setSavedId] = useState<number | null>(product?.id ?? null);
  const fileInput = useRef<HTMLInputElement>(null);
  const newPhotosRef = useRef<PickedPhoto[]>([]);
  newPhotosRef.current = newPhotos;
  const set = (key: keyof typeof form, value: string | boolean) => setForm((f) => ({ ...f, [key]: value }));
  const photoCount = photos.length + newPhotos.length;

  useEffect(() => {
    return () => {
      newPhotosRef.current.forEach((p) => URL.revokeObjectURL(p.preview));
    };
  }, []);

  function choosePhotos(e: React.ChangeEvent<HTMLInputElement>) {
    setError("");
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "image/avif"];
    const accepted: PickedPhoto[] = [];
    for (const pickedFile of picked) {
      if (!allowed.includes((pickedFile.type || "").toLowerCase())) {
        setError(`"${pickedFile.name}" is not a supported photo. Use JPG, PNG, WEBP, GIF or AVIF.`);
        continue;
      }
      if (pickedFile.size > 5 * 1024 * 1024) {
        setError(`"${pickedFile.name}" is too large. Use photos under 5 MB each.`);
        continue;
      }
      if (photoCount + accepted.length >= MAX_PHOTOS) {
        setError(`You can keep up to ${MAX_PHOTOS} photos for one product.`);
        break;
      }
      accepted.push({ file: pickedFile, preview: URL.createObjectURL(pickedFile) });
    }
    if (accepted.length) setNewPhotos((list) => [...list, ...accepted]);
    e.target.value = "";
  }

  function removeNewPhoto(index: number) {
    setNewPhotos((list) => {
      const item = list[index];
      if (item) URL.revokeObjectURL(item.preview);
      return list.filter((_, i) => i !== index);
    });
  }

  function removePhoto(url: string) {
    setPhotos((list) => list.filter((u) => u !== url));
  }

  function addPhotoLink() {
    setError("");
    const url = linkInput.trim();
    if (!url) return;
    if (!/^(https?:\/\/|\/)/.test(url)) {
      setError("Image link must start with http(s):// or /.");
      return;
    }
    if (photoCount >= MAX_PHOTOS) {
      setError(`You can keep up to ${MAX_PHOTOS} photos for one product.`);
      return;
    }
    if (!photos.includes(url)) setPhotos((list) => [...list, url]);
    setLinkInput("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        brands: form.brands.trim() || "Others",
        category: form.category,
        unit: form.unit.trim() || "PCS",
        stock: Number(form.stock || 0),
        cost: Number(form.cost || 0),
        sellingPrice: Number(form.sellingPrice || 0),
        imageUrls: photos,
        description: form.description.trim(),
        isActive: form.isActive,
      };
      const res = await fetch(savedId ? `/api/admin/products/${savedId}` : "/api/admin/products", {
        method: savedId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not save the product.");
        setBusy(false);
        return;
      }
      const productId = Number(data?.product?.id ?? savedId);
      if (productId) setSavedId(productId);
      const addedToExisting = data?.addedToExisting === true;

      if (newPhotos.length && productId && !addedToExisting) {
        const fd = new FormData();
        newPhotos.forEach((p) => fd.append("files", p.file));
        const up = await fetch(`/api/admin/products/${productId}/image`, { method: "POST", body: fd });
        const upData = await up.json().catch(() => ({}));
        if (!up.ok) {
          setError(
            `The product was saved, but the photos did not upload: ${upData.error || "please try again."}`,
          );
          setBusy(false);
          return;
        }
      }
      onSaved(
        data?.message ||
          (product || savedId
            ? `Saved changes to ${payload.name}${newPhotos.length ? " and updated its photos" : ""}.`
            : addedToExisting
              ? `Added ${payload.stock} units to existing ${payload.name} stock.${newPhotos.length ? " Existing product details and photos were kept; edit the product to change its photos." : ""}`
              : `Added ${payload.name} to stock.`),
      );
      onClose();
    } catch {
      setError("Connection problem. Please try again.");
      setBusy(false);
    }
  }

  const costValue = Math.max(0, Number(form.stock || 0)) * Math.max(0, Number(form.cost || 0));

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto">
      <button className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={onClose} aria-label="Close dialog" />
      <div className="relative flex min-h-full items-start justify-center p-4 sm:p-8">
        <form onSubmit={save} className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-navy-950">{product ? "Edit product" : "Add product"}</h2>
              <p className="mt-0.5 text-xs text-slate-500">Cost and selling prices are visible to admins only.</p>
            </div>
            <button type="button" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 px-5 py-5 sm:px-6">
            <div>
              <label className="label" htmlFor="p-name">Product name *</label>
              <input id="p-name" className="input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Example: SAMSUNG A07 4/128 GB" required maxLength={200} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="p-sku">Product ID / SKU *</label>
                <input id="p-sku" className="input font-mono text-[13px]" value={form.sku} onChange={(e) => set("sku", e.target.value)} placeholder="0550-005679" required maxLength={60} />
                <p className="mt-1 text-[11px] text-slate-400">{product ? "Import matches rows by this ID." : "If this ID already exists, the quantity is added and its details/prices are kept."}</p>
              </div>
              <div>
                <label className="label" htmlFor="p-brands">Brand(s)</label>
                <input id="p-brands" className="input" value={form.brands} onChange={(e) => set("brands", e.target.value)} placeholder="Samsung" list="brand-suggestions" maxLength={200} />
                <datalist id="brand-suggestions">
                  {brands.map((b) => <option key={b} value={b} />)}
                </datalist>
                <p className="mt-1 text-[11px] text-slate-400">Separate more than one brand with a comma.</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="p-category">Category</label>
                <select id="p-category" className="select" value={form.category} onChange={(e) => set("category", e.target.value)}>
                  <option value="">Auto — choose from the name</option>
                  {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="p-unit">Unit</label>
                <input id="p-unit" className="input" value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="PCS" maxLength={12} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="p-stock">Stock quantity *</label>
                <input id="p-stock" type="number" className="input" value={form.stock} onChange={(e) => set("stock", e.target.value)} min={0} max={999999} step={1} required />
              </div>
              <div>
                <label className="label" htmlFor="p-cost">Cost price (AED)</label>
                <input id="p-cost" type="number" className="input" value={form.cost} onChange={(e) => set("cost", e.target.value)} min={0} step="0.01" placeholder="0.00" />
              </div>
              <div>
                <label className="label" htmlFor="p-selling">Selling price (AED)</label>
                <input id="p-selling" type="number" className="input" value={form.sellingPrice} onChange={(e) => set("sellingPrice", e.target.value)} min={0} step="0.01" placeholder="0.00" />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-slate-500">Stock value at cost</span>
              <span className="font-bold text-navy-950">{formatAED(costValue)}</span>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="label !mb-0">Product photos</span>
                <span className="text-[11px] text-slate-400">{photoCount}/{MAX_PHOTOS}</span>
              </div>
              {photoCount === 0 && product?.imageUrl && (
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={product.imageUrl} alt="Automatic product photo" className="h-full w-full object-contain" />
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Automatic model photos (front, back and colour views). Add your own photos to replace them. Photos change automatically every 5 seconds.
                  </p>
                </div>
              )}
              {photoCount > 0 && (
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {photos.map((url) => (
                    <div key={url} className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="Product photo" className="h-full w-full object-contain" />
                      <button
                        type="button"
                        onClick={() => removePhoto(url)}
                        className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-rose-600 shadow-sm transition hover:bg-rose-500 hover:text-white"
                        aria-label="Remove photo"
                        title="Remove photo"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {newPhotos.map((p, i) => (
                    <div key={p.preview} className="relative aspect-square overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.preview} alt="New product photo" className="h-full w-full object-contain" />
                      <button
                        type="button"
                        onClick={() => removeNewPhoto(i)}
                        className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white/90 text-rose-600 shadow-sm transition hover:bg-rose-500 hover:text-white"
                        aria-label="Remove new photo"
                        title="Remove photo"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="btn-outline btn-sm cursor-pointer">
                  <ImagePlus className="h-3.5 w-3.5" /> Add photos
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    multiple
                    onChange={choosePhotos}
                    className="sr-only"
                    aria-label="Upload product photos"
                  />
                </label>
                {newPhotos.length > 0 && (
                  <span className="text-[11px] font-semibold text-emerald-700">
                    {newPhotos.length} new photo{newPhotos.length === 1 ? "" : "s"} upload when you save.
                  </span>
                )}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                Add one or more photos. The shop changes them automatically every 5 seconds. JPG, PNG, WEBP, GIF or AVIF, up to 5 MB each, up to {MAX_PHOTOS} photos. The first photo is the main one.
              </p>
              <div className="mt-2 flex gap-2">
                <input
                  id="p-image"
                  className="input !py-1.5 text-[13px]"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addPhotoLink();
                    }
                  }}
                  placeholder="Or paste an image link (https://… or /images/photo.jpg)"
                  maxLength={500}
                />
                <button type="button" onClick={addPhotoLink} className="btn-outline btn-sm shrink-0">Add link</button>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="p-desc">Description</label>
              <textarea id="p-desc" className="input min-h-[86px] resize-y" value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Leave empty to generate a simple description from the name and brand." maxLength={2000} />
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-3.5 py-3">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-ember-500" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
              <span>
                <span className="block text-sm font-semibold text-navy-950">Show in the shop</span>
                <span className="block text-xs text-slate-500">Turn off to hide this line from customers. Stock and history stay in the admin panel.</span>
              </span>
            </label>
            {error && (
              <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {busy ? (newPhotos.length ? "Saving and uploading photos…" : "Saving…") : product ? "Save changes" : "Add product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Import modal                                                        */
/* ------------------------------------------------------------------ */
function ImportModal({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Choose an Excel or CSV file first.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/products/import", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not import the file.");
        setBusy(false);
        return;
      }
      setResult(data.result as ImportResult);
      onImported();
    } catch {
      setError("Connection problem. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto">
      <button className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={onClose} aria-label="Close dialog" />
      <div className="relative flex min-h-full items-start justify-center p-4 sm:p-8">
        <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-navy-950">Import stock from Excel</h2>
              <p className="mt-0.5 text-xs text-slate-500">Update quantities, costs and new lines in one step.</p>
            </div>
            <button onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-5 py-5 sm:px-6">
            {result ? (
              <div>
                <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <h3 className="mt-3 font-display text-xl font-semibold text-navy-950">Import finished</h3>
                <p className="mt-1 text-sm text-slate-500">Sheet: <span className="font-semibold text-navy-900">{result.sheet}</span> · {result.total} rows read</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-emerald-50 p-3">
                    <p className="font-display text-2xl font-semibold text-emerald-700">{result.inserted}</p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">New lines</p>
                  </div>
                  <div className="rounded-xl bg-sky-50 p-3">
                    <p className="font-display text-2xl font-semibold text-sky-700">{result.updated}</p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-600">Stock added</p>
                  </div>
                  <div className="rounded-xl bg-slate-100 p-3">
                    <p className="font-display text-2xl font-semibold text-slate-600">{result.skipped}</p>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Skipped</p>
                  </div>
                </div>
                {result.errors.length > 0 && (
                  <div className="mt-4 max-h-40 overflow-y-auto rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    <p className="font-bold">Rows with problems ({result.errors.length})</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4">
                      {result.errors.slice(0, 30).map((er, i) => <li key={i}>{er}</li>)}
                    </ul>
                  </div>
                )}
                <button onClick={onClose} className="btn-primary mt-5 w-full py-3">Done</button>
              </div>
            ) : (
              <form onSubmit={upload} className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                  <p className="font-bold text-navy-950">How the import works</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4">
                    <li>Rows with an existing <span className="font-semibold">ID / SKU</span> add the Excel quantity to current stock. New IDs are added.</li>
                    <li>Columns can be: ID, Name, Brands, Unit, Stock, Cost, Category, Selling Price.</li>
                    <li>Existing stock is increased by the imported quantity. Provided details/prices are updated; blank optional fields keep their current values. Invoice records are not changed.</li>
                    <li>Accepted files: .xlsx, .xls, .csv (up to 12 MB).</li>
                  </ul>
                </div>
                <div>
                  <label className="label" htmlFor="import-file">Excel or CSV file</label>
                  <input
                    id="import-file"
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="block w-full cursor-pointer rounded-xl border border-dashed border-slate-300 bg-white px-3.5 py-6 text-sm text-slate-500 file:mr-4 file:rounded-full file:border-0 file:bg-navy-950 file:px-4 file:py-2 file:text-xs file:font-bold file:text-white hover:border-ember-300"
                  />
                  {file && <p className="mt-1.5 text-xs text-slate-500">Selected: <span className="font-semibold text-navy-900">{file.name}</span> ({Math.ceil(file.size / 1024)} KB)</p>}
                </div>
                {error && (
                  <p className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700" role="alert">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                  </p>
                )}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
                  <button type="submit" disabled={busy || !file} className="btn-primary">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {busy ? "Importing…" : "Import stock"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main stock manager                                                  */
/* ------------------------------------------------------------------ */
export default function AdminProducts({
  initial,
}: {
  initial: Filters & { page: number; limit: number; add: boolean };
}) {
  const [filters, setFilters] = useState<Filters>({
    q: initial.q,
    category: initial.category,
    brand: initial.brand,
    status: initial.status,
    sort: initial.sort || "name-asc",
  });
  const [qInput, setQInput] = useState(initial.q);
  const [page, setPage] = useState(initial.page || 1);
  const [limit, setLimit] = useState(initial.limit || 25);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<Modal>(initial.add ? { mode: "add" } : null);
  const [reloadKey, setReloadKey] = useState(0);
  const [toast, setToast] = useState("");
  const prevQ = useRef(initial.q);

  // Debounced search text -> filters.
  useEffect(() => {
    const t = setTimeout(() => {
      const q = qInput.trim();
      setFilters((f) => (f.q === q ? f : { ...f, q }));
    }, 350);
    return () => clearTimeout(t);
  }, [qInput]);

  // When the search text changes, go back to page 1.
  useEffect(() => {
    if (prevQ.current !== filters.q) {
      prevQ.current = filters.q;
      setPage(1);
    }
  }, [filters.q]);

  // Keep the URL shareable.
  useEffect(() => {
    const p = new URLSearchParams();
    if (filters.q) p.set("q", filters.q);
    if (filters.category) p.set("category", filters.category);
    if (filters.brand) p.set("brand", filters.brand);
    if (filters.status) p.set("status", filters.status);
    if (filters.sort && filters.sort !== "name-asc") p.set("sort", filters.sort);
    if (page > 1) p.set("page", String(page));
    if (limit !== 25) p.set("limit", String(limit));
    const qs = p.toString();
    window.history.replaceState(null, "", `/admin/products${qs ? `?${qs}` : ""}`);
  }, [filters, page, limit]);

  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const p = new URLSearchParams();
        if (filters.q) p.set("q", filters.q);
        if (filters.category) p.set("category", filters.category);
        if (filters.brand) p.set("brand", filters.brand);
        if (filters.status) p.set("status", filters.status);
        if (filters.sort) p.set("sort", filters.sort);
        p.set("page", String(page));
        p.set("limit", String(limit));
        const res = await fetch(`/api/admin/products?${p.toString()}`, { signal: ctrl.signal, cache: "no-store" });
        if (res.status === 401) {
          window.location.href = "/login?next=/admin/products";
          return;
        }
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Could not load stock.");
        setData(json as ListResponse);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setError((err as Error).message || "Could not load stock.");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => ctrl.abort();
  }, [filters, page, limit, reloadKey]);

  // Show a toast after save/delete even after the modal closed.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const update = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  const clearAll = () => {
    setQInput("");
    prevQ.current = "";
    setFilters({ q: "", category: "", brand: "", status: "", sort: "name-asc" });
    setPage(1);
  };

  const hasFilters = Boolean(filters.q || filters.category || filters.brand || filters.status);
  const summary = data?.summary;
  const showingFrom = data && data.total > 0 ? (data.page - 1) * data.limit + 1 : 0;
  const showingTo = data ? Math.min(data.page * data.limit, data.total) : 0;
  const categoryOptions = useMemo(() => CATEGORIES.map((c) => ({ value: c.slug, label: c.name })), []);

  async function remove(p: AdminProduct) {
    if (!window.confirm(`Delete "${p.name}" (${p.sku}) from stock?\n\nThis cannot be undone. Past invoices keep the item name.`)) return;
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setToast(json.error || "Could not delete the product.");
        return;
      }
      setToast(`Deleted ${p.name}.`);
      setReloadKey((k) => k + 1);
    } catch {
      setToast("Connection problem. Please try again.");
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ember-600">Inventory</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-navy-950 sm:text-4xl">Stock</h1>
          <p className="mt-1.5 text-sm text-slate-500">Add products, adjust quantities, set prices, and import or export the full Excel sheet.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setModal({ mode: "add" })} className="btn-primary btn-sm"><Plus className="h-3.5 w-3.5" /> Add product</button>
          <button onClick={() => setModal({ mode: "import" })} className="btn-dark btn-sm"><Upload className="h-3.5 w-3.5" /> Import Excel</button>
          <a href="/api/admin/products/export" className="btn-outline btn-sm" title="Excel file with Dashboard sheet + Stock sheet"><ArrowDownToLine className="h-3.5 w-3.5" /> Download Excel (Dashboard + Stock)</a>
          <a href="/api/admin/products/template" className="btn-outline btn-sm"><FileSpreadsheet className="h-3.5 w-3.5" /> Template</a>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="admin-card p-4">
          <div className="flex items-center gap-2 text-slate-400"><Boxes className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-wider">Stock lines</span></div>
          <p className="mt-2 font-display text-2xl font-semibold text-navy-950">{summary ? formatNumber(summary.skus) : "—"}</p>
          <p className="text-[11px] text-slate-500">{summary ? `${formatNumber(summary.units)} units in total` : "Loading"}</p>
        </div>
        <div className="admin-card p-4">
          <div className="flex items-center gap-2 text-slate-400"><Wallet className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-wider">Cost value</span></div>
          <p className="mt-2 break-words font-display text-2xl font-semibold text-navy-950">{summary ? formatAED(summary.value) : "—"}</p>
          <p className="text-[11px] text-slate-500">Stock × cost price</p>
        </div>
        <div className="admin-card p-4">
          <div className="flex items-center gap-2 text-amber-500"><AlertTriangle className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-wider">Low stock</span></div>
          <p className="mt-2 font-display text-2xl font-semibold text-amber-600">{summary ? formatNumber(summary.low) : "—"}</p>
          <button onClick={() => update({ status: "low" })} className="text-[11px] font-semibold text-amber-700 hover:underline">Show low stock</button>
        </div>
        <div className="admin-card p-4">
          <div className="flex items-center gap-2 text-rose-500"><AlertTriangle className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-wider">Out of stock</span></div>
          <p className="mt-2 font-display text-2xl font-semibold text-rose-600">{summary ? formatNumber(summary.out) : "—"}</p>
          <button onClick={() => update({ status: "out" })} className="text-[11px] font-semibold text-rose-700 hover:underline">Show out of stock</button>
        </div>
        <div className="admin-card col-span-2 p-4 lg:col-span-1">
          <div className="flex items-center gap-2 text-slate-400"><Search className="h-4 w-4" /><span className="text-[10px] font-bold uppercase tracking-wider">Filtered result</span></div>
          <p className="mt-2 font-display text-2xl font-semibold text-navy-950">{data ? formatNumber(data.total) : "—"}</p>
          <p className="text-[11px] text-slate-500">lines match your filters</p>
        </div>
      </div>

      {/* Filters */}
      <div className="admin-card p-4">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <form
            className="relative lg:col-span-4"
            onSubmit={(e) => {
              e.preventDefault();
              const q = qInput.trim();
              setFilters((f) => ({ ...f, q }));
            }}
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="Search name, ID, brand…"
              className="input !py-2 !pl-10"
              aria-label="Search stock"
            />
            {qInput && (
              <button type="button" onClick={() => setQInput("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700" aria-label="Clear search">
                <X className="h-4 w-4" />
              </button>
            )}
          </form>
          <select className="select !py-2 lg:col-span-2" value={filters.category} onChange={(e) => update({ category: e.target.value })} aria-label="Filter by category">
            <option value="">All categories</option>
            {categoryOptions.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <select className="select !py-2 lg:col-span-2" value={filters.brand} onChange={(e) => update({ brand: e.target.value })} aria-label="Filter by brand">
            <option value="">All brands</option>
            {filters.brand && !(data?.brands || []).some((b) => b.toLowerCase() === filters.brand.toLowerCase()) && (
              <option value={filters.brand}>{filters.brand}</option>
            )}
            {(data?.brands || []).map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <select className="select !py-2 lg:col-span-2" value={filters.status} onChange={(e) => update({ status: e.target.value })} aria-label="Filter by stock status">
            {STATUS_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select className="select !py-2 lg:col-span-2" value={filters.sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort stock">
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        {hasFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Active filters:</span>
            {filters.q && <span className="chip bg-navy-950 text-white">Search: “{filters.q}”</span>}
            {filters.category && <span className="chip bg-navy-950 text-white">{CATEGORIES.find((c) => c.slug === filters.category)?.name}</span>}
            {filters.brand && <span className="chip bg-navy-950 text-white">{filters.brand}</span>}
            {filters.status && <span className="chip bg-navy-950 text-white">{STATUS_FILTERS.find((s) => s.value === filters.status)?.label}</span>}
            <button onClick={clearAll} className="inline-flex items-center gap-1 text-[11.5px] font-bold text-ember-600 hover:underline">
              <RotateCcw className="h-3 w-3" /> Clear all
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="admin-card overflow-hidden">
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-700">
            <span>{error}</span>
            <button onClick={() => setReloadKey((k) => k + 1)} className="btn-outline btn-sm">Try again</button>
          </div>
        )}
        <div className={`overflow-x-auto transition-opacity ${loading && data ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[1020px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Brand</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Cost (AED)</th>
                <th className="px-4 py-3 text-right">Selling (AED)</th>
                <th className="px-4 py-3 text-right">Stock value</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.items.map((p) => (
                <tr key={p.id} className={`align-middle hover:bg-slate-50/70 ${!p.isActive ? "bg-slate-50/50" : ""}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200">
                        <ProductArt product={p} size="sm" />
                      </div>
                      <div className="min-w-0">
                        <p className={`max-w-[300px] truncate font-semibold ${p.isActive ? "text-navy-950" : "text-slate-400 line-through"}`} title={p.name}>{p.name}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-mono">{p.sku}</span>
                          <span>· {p.unit}</span>
                          {!p.isActive && <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-600">Hidden</span>}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[140px] px-4 py-3"><p className="truncate text-[13px] text-slate-700" title={p.brands.join(", ")}>{p.brands.join(", ")}</p></td>
                  <td className="whitespace-nowrap px-4 py-3"><span className="chip border border-slate-200 bg-slate-50 text-slate-600">{p.categoryName}</span></td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <span className={`chip border font-bold ${stockTone(p)}`}>{formatNumber(p.stock)}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-[13px] text-slate-700">{p.cost ? Number(p.cost).toFixed(2) : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-[13px] text-slate-700">{p.sellingPrice ? Number(p.sellingPrice).toFixed(2) : <span className="text-slate-300">—</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-[13px] font-bold text-navy-950">{formatAED(p.value)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button onClick={() => setModal({ mode: "edit", product: p })} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-navy-950 hover:text-white" title="Edit product" aria-label={`Edit ${p.name}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => remove(p)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-500 hover:text-white" title="Delete product" aria-label={`Delete ${p.name}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {loading && !data && (
          <div className="space-y-3 p-5">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-14 w-full rounded-xl" />)}
          </div>
        )}

        {data && data.items.length === 0 && !loading && (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-slate-400"><Search className="h-6 w-6" /></span>
            <h3 className="mt-3 font-display text-xl font-semibold text-navy-950">No stock lines match.</h3>
            <p className="mt-1 text-sm text-slate-500">Try a shorter search or clear the filters.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {hasFilters && <button onClick={clearAll} className="btn-dark btn-sm"><RotateCcw className="h-3.5 w-3.5" /> Clear filters</button>}
              <button onClick={() => setModal({ mode: "add" })} className="btn-outline btn-sm"><Plus className="h-3.5 w-3.5" /> Add product</button>
            </div>
          </div>
        )}

        {data && data.total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span>
                Showing <span className="font-bold text-navy-950">{formatNumber(showingFrom)}–{formatNumber(showingTo)}</span> of {formatNumber(data.total)} lines
                {loading && <Loader2 className="ml-2 inline h-3 w-3 animate-spin" />}
              </span>
              <label className="flex items-center gap-1.5">
                Rows
                <select
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-navy-900"
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {[25, 50, 100, 250].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={data.page <= 1 || loading} className="btn-outline btn-sm">
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <span className="px-2 text-xs font-semibold text-slate-600">Page {data.page} of {data.pages}</span>
              <button onClick={() => setPage((p) => Math.min(data.pages, p + 1))} disabled={data.page >= data.pages || loading} className="btn-outline btn-sm">
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {modal?.mode === "add" && (
        <ProductModal
          product={null}
          brands={data?.brands || []}
          onClose={() => setModal(null)}
          onSaved={(message) => {
            setToast(message);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
      {modal?.mode === "edit" && (
        <ProductModal
          product={modal.product}
          brands={data?.brands || []}
          onClose={() => setModal(null)}
          onSaved={(message) => {
            setToast(message);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
      {modal?.mode === "import" && (
        <ImportModal
          onClose={() => setModal(null)}
          onImported={() => {
            setToast("Stock import finished. The list is refreshed.");
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[80] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 animate-fade-up">
          <div className="flex items-center gap-2.5 rounded-2xl bg-navy-950 px-4 py-3 text-sm font-semibold text-white shadow-2xl">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="flex-1">{toast}</span>
            <button onClick={() => setToast("")} aria-label="Dismiss" className="text-white/50 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
