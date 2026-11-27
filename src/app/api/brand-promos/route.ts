import { NextRequest } from "next/server";

export interface BrandPromoItem {
  id: string;
  brand: "Stagato" | "Craftique";
  tagline: string;
  title: string;
  desc: string;
  url: string;
  imageUrl: string;
  price?: number;
  badge: string;
  accentHex: string;
}

function cleanImageUrl(raw: string, baseUrl: string): string {
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  try {
    const encoded = encodeURI(decodeURI(raw));
    return `${baseUrl}${encoded.startsWith("/") ? "" : "/"}${encoded}`;
  } catch {
    return `${baseUrl}${raw.startsWith("/") ? "" : "/"}${raw}`;
  }
}

export async function GET(request: NextRequest) {
  void request.nextUrl.searchParams;

  const [stRes, crRes] = await Promise.allSettled([
    fetch("https://stagato.vercel.app/api/products", {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: "application/json" },
    }).then((r) => (r.ok ? r.json() : null)),
    fetch("https://craftique-art.vercel.app/api/products", {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: "application/json" },
    }).then((r) => (r.ok ? r.json() : null)),
  ]);

  const stagatoItems: BrandPromoItem[] = [];
  const craftiqueItems: BrandPromoItem[] = [];

  if (stRes.status === "fulfilled" && Array.isArray(stRes.value?.products)) {
    for (const p of stRes.value.products.slice(0, 6)) {
      if (!p?.title) continue;
      const img = p.image || p.galleryImages?.[0];
      if (!img) continue;
      stagatoItems.push({
        id: `st-${String(p.id || p.title)}`,
        brand: "Stagato",
        tagline: "Premium Labels & Stickers · AKSHAR SALES",
        title: String(p.title),
        desc: String(p.description || "High-adhesion waterproof custom stickers & sheets."),
        url: p.id ? `https://stagato.vercel.app/product/${p.id}` : "https://stagato.vercel.app/",
        imageUrl: cleanImageUrl(String(img), "https://stagato.vercel.app"),
        price: typeof p.price === "number" ? p.price : undefined,
        badge: String(p.badge || "Stagato Hit"),
        accentHex: "#3b82f6",
      });
    }
  }

  if (crRes.status === "fulfilled" && Array.isArray(crRes.value?.data)) {
    for (const p of crRes.value.data.slice(0, 6)) {
      const title = p?.name || p?.title;
      if (!title) continue;
      const img = p.images?.[0] || p.image;
      if (!img) continue;
      craftiqueItems.push({
        id: `cr-${String(p.id || title)}`,
        brand: "Craftique",
        tagline: "Handmade Canvas Art · Bespoke Décor",
        title: String(title),
        desc: String(p.short_description || "Museum-grade archival canvas & custom wall art."),
        url: "https://craftique-art.vercel.app/",
        imageUrl: cleanImageUrl(String(img), "https://craftique-art.vercel.app"),
        price: Number(p.selling_price || p.base_price) || undefined,
        badge: "Craftique Art",
        accentHex: "#f97316",
      });
    }
  }

  const items: BrandPromoItem[] = [];
  const max = Math.max(stagatoItems.length, craftiqueItems.length);
  for (let i = 0; i < max; i++) {
    if (stagatoItems[i]) items.push(stagatoItems[i]);
    if (craftiqueItems[i]) items.push(craftiqueItems[i]);
  }

  return Response.json(
    { items },
    {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    }
  );
}
