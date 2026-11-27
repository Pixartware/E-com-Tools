import type { Metadata } from "next";
import { MarketplaceHub } from "@/components/MarketplaceHub";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Meesho Seller Tools (100% Free)",
  description:
    "Free Meesho label cropper, 0% commission price calculator, Meesho payment ZIP reconciler, GSTR-1 & non-GST enrolment tools.",
  path: "/meesho-seller-tools",
});

export default function MeeshoSellerToolsPage() {
  return (
    <MarketplaceHub
      marketplace="meesho"
      title="Meesho Seller Tools — 100% Free Forever"
      subtitle="Crop Meesho 4×6 thermal labels with SKU/Qty headers, price products with 0% commission + return loss, reconcile Meesho payment ZIPs, and prepare GSTR-1 returns without paying monthly fees."
      highlights={[
        "Auto Meesho PDF Label & Invoice Cropper",
        "0% Commission + RTO Return Buffer Pricing",
        "Meesho Payment ZIP & Orders Reconciler",
      ]}
    />
  );
}
