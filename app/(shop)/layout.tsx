import Header from "@/components/shop/Header";
import Footer from "@/components/shop/Footer";
import StockAutoRefresh from "@/components/shop/StockAutoRefresh";
import { getCurrentUser } from "@/lib/auth";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} />
      <main className="flex-1">{children}</main>
      <Footer />
      <StockAutoRefresh />
    </div>
  );
}
