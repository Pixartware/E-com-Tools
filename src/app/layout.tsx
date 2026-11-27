import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { TopAnnouncementBar } from "@/components/PromoTopBanner";
import { Footer } from "@/components/Footer";
import { PolyfillLoader } from "@/components/PolyfillLoader";
import { OG_IMAGE, SITE_URL } from "@/lib/seo";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "E-com Tools — 30 Free Indian E-Commerce Seller Tools",
    template: "%s | E-com Tools",
  },
  description:
    "All 30 e-commerce seller tools 100% free forever: Shipping Label Cropper, Meesho/Flipkart/Amazon Price & Profit Calculators, Payment Reconciliation, GST Invoice, GSTR-1 Maker, Photo Studio, Listing SEO & more.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "E-com Tools",
    locale: "en_IN",
    title: "E-com Tools — 30 Free Indian E-Commerce Seller Tools",
    description:
      "Every tool an Indian e-commerce seller needs — free forever. Crop shipping labels, calculate margins, reconcile payments, build GST invoices & GSTR-1 reports, and get our free Chrome Extension.",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "E-com Tools — 30 Free Indian E-Commerce Seller Tools",
    description:
      "Every tool an Indian e-commerce seller needs — free forever. Zero paywalls, zero login walls.",
    images: ["/og-banner.jpg"],
  },
  icons: {
    icon: [
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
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
