import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { TopAnnouncementBar } from "@/components/PromoTopBanner";
import { Footer } from "@/components/Footer";
import { PolyfillLoader } from "@/components/PolyfillLoader";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "E-com Tools — 30 Free Indian E-Commerce Seller Tools",
    template: "%s | E-com Tools",
  },
  description:
    "All 30 e-commerce seller tools 100% free forever: Shipping Label Cropper, Meesho/Flipkart/Amazon Price & Profit Calculators, Payment Reconciliation, GST Invoice, GSTR-1 Maker, Photo Studio, Listing SEO & more.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <PolyfillLoader />
        <TopAnnouncementBar />
        <Navbar />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
