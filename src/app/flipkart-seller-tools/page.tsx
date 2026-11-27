import type { Metadata } from "next";
import { MarketplaceHub } from "@/components/MarketplaceHub";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Flipkart Seller Tools (100% Free)",
  description:
    "Free Flipkart shipping label cropper, Security Bag SB0–SB8 calculator, commission/slab price calculator, payment XLSX reconciler & SPF claim writer.",
  path: "/flipkart-seller-tools",
});

export default function FlipkartSellerToolsPage() {
  return (
    <MarketplaceHub
      marketplace="flipkart"
      title="Flipkart Seller Tools — 100% Free Forever"
      subtitle="Crop Flipkart Seller Hub labels into 4×6 thermal or A4 4-up sheets, match Flipkart SB0–SB8 security bags, audit settlement payouts, and write SPF claims."
      highlights={[
        "Flipkart Label Cropper + Invoice Splitter",
        "SB0–SB8 Security Bag Matcher",
        "SPF Claim Ticket Writer & Settlement Audit",
      ]}
    />
  );
}
