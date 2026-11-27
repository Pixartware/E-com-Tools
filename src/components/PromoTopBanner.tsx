"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Pause, Play, Palette, Sparkles, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { ScrambleText } from "./ScrambleText";

interface PromoAd {
  id: string;
  brand: "Stagato" | "Craftique";
  tagline: string;
  title: string;
  desc: string;
  url: string;
  imageUrl?: string;
  price?: number;
  badge: string;
  accentHex: string;
}

const FALLBACK_PROMOS: PromoAd[] = [
  {
    id: "stagato-1",
    brand: "Stagato",
    tagline: "Premium Labels & Stickers · AKSHAR SALES",
    title: "Cute Krishna & Custom Roll Stickers",
    desc: "Water-resistant glossy packaging labels, kids name stickers & festive rolls.",
    url: "https://stagato.vercel.app/",
    imageUrl: "https://stagato.vercel.app/products/01%20Krishna%20Labels/08_Cute_Krishna_32pcs_Hero.jpg",
    price: 60,
    badge: "Best Seller",
    accentHex: "#3b82f6",
  },
  {
    id: "craftique-1",
    brand: "Craftique",
    tagline: "Handmade Canvas Art · Bespoke Décor",
    title: "Personalized Canvas Scroll Wall Art",
    desc: "Archival textured 380 GSM canvas prints, floating frames & personalized gifts.",
    url: "https://craftique-art.vercel.app/",
    imageUrl: "https://craftique-art.vercel.app/catalog-images/01.%20Canvas%20Hanging/01%206x8/03_Craftique_hero_983b.jpg",
    price: 699,
    badge: "Handcrafted",
    accentHex: "#f97316",
  },
  {
    id: "stagato-2",
    brand: "Stagato",
    tagline: "Festive & Packaging Stickers",
    title: "Ganesha Rangoli & Seller Roll Labels",
    desc: "Vibrant UV-printed adhesive sheets & custom brand packaging seals.",
    url: "https://stagato.vercel.app/",
    imageUrl: "https://stagato.vercel.app/products/54%20Ganesha%20Rangoli%20Stickers/01_Diwali%20Ganesh%206_Main.jpg",
    price: 85,
    badge: "Festive",
    accentHex: "#3b82f6",
  },
  {
    id: "craftique-2",
    brand: "Craftique",
    tagline: "Custom Gifting & Wall Frames",
    title: "Archival Canvas Hanging 8×12 Art",
    desc: "Ready-to-hang photo canvas scrolls with teak finish dowels & gift wrapping.",
    url: "https://craftique-art.vercel.app/",
    imageUrl: "https://craftique-art.vercel.app/catalog-images/01.%20Canvas%20Hanging/01%206x8/02_2_Craftique_Size_8_x_12_Inch_983b.jpg",
    price: 899,
    badge: "Trending",
    accentHex: "#f97316",
  },
];

/** Top site-wide promo banner highlighting Stagato & Craftique. */
export function TopAnnouncementBar() {
  return (
    <div className="bg-[#091319] border-b border-slate-800 text-white text-xs">
      <div className="mx-auto max-w-7xl px-3 py-2 sm:px-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f26430] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shrink-0">
            <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
            Our Brands
          </span>

          <a
            href="https://stagato.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 rounded-full border border-blue-400/35 bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-100 hover:bg-blue-500/25 transition-colors"
          >
            <Star className="w-3 h-3 text-blue-400 fill-blue-400 shrink-0" aria-hidden="true" />
            <ScrambleText text="STAGATO" pill className="font-extrabold text-white" />
            <span className="hidden md:inline text-blue-200/90">— Custom Stickers &amp; Seller Labels</span>
            <ExternalLink className="w-2.5 h-2.5 text-blue-300" aria-hidden="true" />
          </a>

          <a
            href="https://craftique-art.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 rounded-full border border-orange-400/35 bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-orange-100 hover:bg-orange-500/25 transition-colors"
          >
            <Palette className="w-3 h-3 text-orange-400 shrink-0" aria-hidden="true" />
            <ScrambleText text="CRAFTIQUE" pill className="font-extrabold text-white" />
            <span className="hidden md:inline text-orange-200/90">— Custom Canvas Wall Art &amp; Gifts</span>
            <ExternalLink className="w-2.5 h-2.5 text-orange-300" aria-hidden="true" />
          </a>
        </div>

        <span className="hidden lg:inline text-[11px] text-slate-400 font-medium">
          Official Partner Stores · Direct Factory &amp; Studio Pricing
        </span>
      </div>
    </div>
  );
}

/** Interactive rotating Stagato & Craftique product promo card in the Hero banner. */
export function HeroBrandSpotlight() {
  const [ads, setAds] = useState<PromoAd[]>(FALLBACK_PROMOS);
  const [filterBrand, setFilterBrand] = useState<"All" | "Stagato" | "Craftique">("All");
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    let active = true;

    const loadLive = async () => {
      try {
        const res = await fetch("/api/brand-promos");
        if (!res.ok || !active) return;
        const data = (await res.json()) as { items?: PromoAd[] };
        if (active && Array.isArray(data.items) && data.items.length >= 2) {
          setAds(data.items);
          setIndex(0);
        }
      } catch {
        // Keep reliable fallback showcase ads
      }
    };

    void loadLive();
    return () => {
      active = false;
    };
  }, []);

  const visibleAds =
    filterBrand === "All" ? ads : ads.filter((item) => item.brand === filterBrand);
  const current = visibleAds[index % Math.max(1, visibleAds.length)] || FALLBACK_PROMOS[0];

  useEffect(() => {
    if (isPaused || visibleAds.length <= 1) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % visibleAds.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPaused, visibleAds.length]);

  const imgBroken = !current.imageUrl || Boolean(failedUrls[current.imageUrl]);

  return (
    <aside
      aria-label="Featured Store Spotlight: Stagato and Craftique"
      className="rounded-2xl border border-white/15 bg-slate-950/65 p-3.5 shadow-2xl backdrop-blur-md space-y-3"
    >
      {/* Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1" role="group" aria-label="Filter spotlight brand">
          {(["All", "Stagato", "Craftique"] as const).map((brand) => {
            const active = filterBrand === brand;
            return (
              <button
                key={brand}
                type="button"
                onClick={() => {
                  setFilterBrand(brand);
                  setIndex(0);
                }}
                aria-pressed={active}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? brand === "Craftique"
                      ? "bg-orange-500 text-white"
                      : brand === "Stagato"
                        ? "bg-blue-600 text-white"
                        : "bg-white text-slate-900"
                    : "bg-white/10 text-slate-300 hover:bg-white/15"
                }`}
              >
                {brand}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setIndex((prev) => (prev - 1 + visibleAds.length) % Math.max(1, visibleAds.length))
            }
            aria-label="Previous brand showcase"
            className="rounded-lg bg-white/10 p-1 text-slate-300 hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? "Play brand spotlight rotation" : "Pause brand spotlight rotation"}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/20 cursor-pointer"
          >
            {isPaused ? (
              <>
                <Play className="w-3 h-3" aria-hidden="true" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % Math.max(1, visibleAds.length))}
            aria-label="Next brand showcase"
            className="rounded-lg bg-white/10 p-1 text-slate-300 hover:bg-white/20 hover:text-white cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Product Showcase Card */}
      <a
        href={current.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group block rounded-xl border border-white/10 bg-slate-900/90 overflow-hidden hover:border-amber-400/50 transition-colors"
      >
        <div className="relative aspect-[16/10] w-full bg-slate-950 overflow-hidden">
          {!imgBroken && current.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.imageUrl}
              alt={current.title}
              width={480}
              height={300}
              fetchPriority="high"
              onError={() =>
                setFailedUrls((prev) => ({
                  ...prev,
                  [current.imageUrl || ""]: true,
                }))
              }
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 p-4 text-center">
              {current.brand === "Stagato" ? (
                <Star className="w-10 h-10 text-blue-400 fill-blue-400/40 mb-1" aria-hidden="true" />
              ) : (
                <Palette className="w-10 h-10 text-orange-400 mb-1" aria-hidden="true" />
              )}
              <span className="text-sm font-extrabold text-white">{current.brand}</span>
              <span className="text-xs text-slate-400">{current.tagline}</span>
            </div>
          )}

          {/* Brand Pill */}
          <span
            className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-md backdrop-blur-md border"
            style={{
              backgroundColor: "rgba(15, 23, 42, 0.85)",
              borderColor: `${current.accentHex}88`,
            }}
          >
            {current.brand === "Stagato" ? (
              <Star className="w-2.5 h-2.5 text-blue-400 fill-blue-400" aria-hidden="true" />
            ) : (
              <Palette className="w-2.5 h-2.5 text-orange-400" aria-hidden="true" />
            )}
            {current.brand}
          </span>

          {/* Tag Pill */}
          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-rose-600/95 px-2 py-0.5 text-[10px] font-bold text-white shadow">
            {current.badge}
          </span>

          {/* Price Pill */}
          {typeof current.price === "number" && (
            <span className="absolute bottom-2.5 left-2.5 rounded-md border border-white/20 bg-slate-950/90 px-2 py-0.5 font-mono text-xs font-extrabold text-white">
              ₹{current.price}
            </span>
          )}
        </div>

        <div className="p-3 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm font-bold text-white leading-snug line-clamp-1 group-hover:text-amber-300">
              <ScrambleText text={current.title} mono={false} pill />
            </h2>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5 group-hover:text-amber-300" aria-hidden="true" />
          </div>
          <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{current.desc}</p>
          <div className="pt-1 flex items-center justify-between text-[11px] font-bold">
            <span className="text-slate-400">{current.tagline}</span>
            <span className="text-[#ff9b75] group-hover:underline">Shop {current.brand} →</span>
          </div>
        </div>
      </a>
    </aside>
  );
}
