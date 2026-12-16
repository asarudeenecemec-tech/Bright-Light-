import type { Metadata } from "next";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Bright Light Electronics | Phones, Accessories & Repair in Ras Al Khaimah",
    template: "%s | Bright Light Electronics",
  },
  description:
    "Premium brands – accessories, laptops, mobile phones and electronics. Bright Light Electronics, Behind Gulf Cinema, Near Ajman Building, Ras Al Khaimah.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
