import type { Metadata } from "next";
import { MarketplaceHub } from "@/components/MarketplaceHub";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Amazon India Seller Tools (100% Free)",
  description:
    "Free Amazon Easy Ship label & invoice splitter, 1600×1600 white-BG photo studio, Safe-T claim writer, MTR GSTR-1 maker & keyword analyzer.",
  path: "/amazon-seller-tools",
});

export default function AmazonSellerToolsPage() {
  return (
    <MarketplaceHub
      marketplace="amazon"
      title="Amazon India Seller Tools — 100% Free Forever"
      subtitle="Split Amazon Easy Ship labels & invoices, optimize titles & 249-byte backend search terms, clean product photos to 1600×1600 pure white, and convert MTR reports to GSTR-1."
      highlights={[
        "Easy Ship Label & Invoice Splitter",
        "1600×1600 White-BG Photo Studio",
        "Amazon MTR → GSTR-1 & Safe-T Claim Writer",
      ]}
    />
  );
}
