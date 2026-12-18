"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const REFRESH_MS = 8000;

// Server-rendered stock pages (Home, Brands, Product) re-fetch their stock
// data on their own so customers see admin changes without a manual refresh.
export default function StockAutoRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  const enabled = pathname === "/" || pathname === "/brands" || pathname.startsWith("/product/");

  useEffect(() => {
    if (!enabled) return;
    let busy = false;

    const refresh = () => {
      if (document.visibilityState !== "visible" || busy) return;
      busy = true;
      router.refresh();
      window.setTimeout(() => {
        busy = false;
      }, 1500);
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };

    const id = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [enabled, router]);

  return null;
}
