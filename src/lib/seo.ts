import type { Metadata } from "next";

export const SITE_URL = "https://e-comtools.vercel.app";

export const OG_IMAGE = {
  url: "/og-banner.jpg",
  secureUrl: `${SITE_URL}/og-banner.jpg`,
  width: 1200,
  height: 630,
  alt: "E-com Tools — 30 Free Indian E-Commerce Seller Tools for Meesho, Flipkart & Amazon",
  type: "image/jpeg",
};

/** Build consistent Open Graph + Twitter summary_large_image metadata for child pages. */
export function buildPageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const fullTitle = `${title} | E-com Tools`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: "E-com Tools",
      locale: "en_IN",
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: ["/og-banner.jpg"],
    },
  };
}
