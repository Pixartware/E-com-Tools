"use client";

import { useMemo, useState } from "react";
import { Box, Search, ShieldAlert } from "lucide-react";

interface PackagingSpec {
  id: string;
  category: string;
  keywords: string[];
  outerBoxOrBag: string;
  innerProtection: string;
  tapeAndLabels: string;
  fragile: boolean;
  tip: string;
}

const PACKAGING_DB: PackagingSpec[] = [
  {
    id: "apparel",
    category: "Apparel & Ethnic Wear (Kurti, Saree, T-Shirt, Jeans)",
    keywords: ["kurti", "saree", "tshirt", "t-shirt", "shirt", "jeans", "kapde", "cloth", "apparel", "lehenga", "dupatta", "dress"],
    outerBoxOrBag: "55–60 micron Tamper-Proof Polybag (10×12\" or 12×16\") or Flipkart SB2–SB4 bag",
    innerProtection: "Inner transparent LDPE polybag (100 gauge) + silica gel pouch during monsoon",
    tapeAndLabels: "Waterproof thermal 4×6 label on flat side; avoid taping over barcode",
    fragile: false,
    tip: "Fold tightly to minimize thickness and keep volumetric weight under 500g slab.",
  },
  {
    id: "glass",
    category: "Glassware, Jars, Mirrors & Ceramics",
    keywords: ["glass", "jar", "bottle", "mirror", "ceramic", "mug", "cup", "kaanch", "crockery", "bottle", "lamp"],
    outerBoxOrBag: "5-Ply Heavy Duty Corrugated Box (32 ECT+)",
    innerProtection: "2 layers of 10mm Bubble Wrap + Honeycomb/Foam sheet + Edge protectors + Crumpled kraft filler",
    tapeAndLabels: "H-taping on top & bottom flaps with 2-inch BOPP tape + 'FRAGILE / HANDLE WITH CARE' sticker",
    fragile: true,
    tip: "Perform a 1-meter drop check after shaking: zero rattling inside box prevents transit damage claims.",
  },
  {
    id: "electronics",
    category: "Electronics, Earbuds, Speakers & Gadgets",
    keywords: ["earbuds", "speaker", "bluetooth", "charger", "watch", "smartwatch", "camera", "electronics", "gadget", "powerbank"],
    outerBoxOrBag: "3-Ply or 5-Ply Corrugated Box (avoid polybag-only shipping for rigid electronics)",
    innerProtection: "EPE foam sleeve or 2-layer bubble wrap around retail product box",
    tapeAndLabels: "Branded/tamper-evident security tape + Battery Warning label (if Li-ion battery inside)",
    fragile: true,
    tip: "Record 360° packing CCTV footage with visible AWB for Safe-T / SPF claims on high-value gadgets.",
  },
  {
    id: "cosmetics",
    category: "Cosmetics, Liquids, Oils & Ghee",
    keywords: ["lipstick", "cream", "serum", "oil", "shampoo", "ghee", "honey", "liquid", "cosmetic", "perfume", "makeup"],
    outerBoxOrBag: "3-Ply Corrugated Box with leak-proof inner pouch",
    innerProtection: "Shrink-wrap or neck-seal cap with induction foil + zip-lock leak pouch + bubble wrap sleeve",
    tapeAndLabels: "Seal flaps securely + 'THIS SIDE UP' arrow sticker on liquid bottles",
    fragile: true,
    tip: "Always wrap bottle caps with electrical/parafilm tape or shrink band before polybagging so leaks don't spoil other parcels.",
  },
  {
    id: "footwear",
    category: "Footwear (Shoes, Sandals, Slippers)",
    keywords: ["shoe", "shoes", "sandal", "slipper", "chappal", "footwear", "sneaker", "heels", "joota"],
    outerBoxOrBag: "Retail Shoe Box + Tamper-proof Polybag (14×18\") or 3-Ply outer shipper box",
    innerProtection: "Butter paper wrapping + silica pouch inside shoe box; tape lid shut before polybag",
    tapeAndLabels: "Stick barcode/MRP sticker cleanly on side of shoe box + shipping label on outer bag",
    fragile: false,
    tip: "Use a stronger 3-ply box if shipping premium sneakers so the shoe box isn't crushed in transit.",
  },
  {
    id: "jewellery",
    category: "Imitation Jewellery & Small Accessories",
    keywords: ["jewellery", "jewelry", "chudiyan", "bangles", "earring", "necklace", "ring", "payal", "accessories", "watch"],
    outerBoxOrBag: "Compact Rigid Cardboard Box (6×4×2\" or 8×6×2\") inside SB0/6×8\" polybag",
    innerProtection: "Small zip-lock pouch + foam insert or bubble wrap cushion",
    tapeAndLabels: "Wrap barcode label flat; small rigid box avoids crushing delicate stones/pins",
    fragile: true,
    tip: "Never ship bangles or earrings in a polybag without an inner rigid box — courier sorting belts will crush them.",
  },
  {
    id: "food",
    category: "Grocery, Spices, Masala, Dry Fruits & Snacks",
    keywords: ["masala", "spice", "dry fruit", "namkeen", "tea", "coffee", "food", "pickle", "achar", "snack", "biscuit"],
    outerBoxOrBag: "3-Ply Corrugated Box (for glass/jars) or Rigid Box for stand-up pouches",
    innerProtection: "Food-grade heat-sealed pouch + outer secondary polybag to prevent odor/bursting",
    tapeAndLabels: "Visible FSSAI number, Best Before / Mfd date & Veg symbol on retail pack",
    fragile: false,
    tip: "Avoid shipping fragile papad/chips without rigid outer cardboard box and air cushions.",
  },
  {
    id: "books",
    category: "Books, Stationery & Posters",
    keywords: ["book", "notebook", "diary", "pen", "stationery", "poster", "art", "kitaab"],
    outerBoxOrBag: "Cardboard Book Mailer / Corrugated Wrap or Bubble Mailer",
    innerProtection: "Shrink wrap or waterproof poly sleeve to protect book corners from rain & bends",
    tapeAndLabels: "Reinforce spine corners with kraft paper or corner folds",
    fragile: false,
    tip: "Corner-dent returns are #1 for books — wrap cardboard corners tightly before bagging.",
  },
];

export function PackagingMaterialFinderTool() {
  const [query, setQuery] = useState("kurti");

  const matched = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PACKAGING_DB[0];
    const direct = PACKAGING_DB.find(
      (item) =>
        item.keywords.some((kw) => q.includes(kw) || kw.includes(q)) ||
        item.category.toLowerCase().includes(q)
    );
    return (
      direct || {
        id: "custom",
        category: `General Parcel (${query})`,
        keywords: [],
        outerBoxOrBag: "3-Ply Corrugated Box (for rigid/breakable items) OR 60-micron Tamper-Proof Polybag (for soft goods)",
        innerProtection: "2-layer Bubble Wrap + transparent poly dust cover + void fill paper",
        tapeAndLabels: "2-inch BOPP transparent/brown tape (H-seal) + flat 4×6 thermal shipping label",
        fragile: false,
        tip: "Measure packed L×W×H in our Volumetric Weight Calculator to keep billing in the lowest 500g slab.",
      }
    );
  }, [query]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <search>
            <label htmlFor="pack-query" className="block text-sm font-bold text-slate-900 mb-1.5">
              What do you sell? (English or Hinglish)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
              <input
                id="pack-query"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. kurti, glass jar, earbuds, ghee, shoes, chudiyan"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
          </search>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
              Quick product presets
            </p>
            <div className="flex flex-wrap gap-2">
              {["kurti", "glass jar", "earbuds", "lipstick", "shoes", "chudiyan", "masala", "books"].map(
                (preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuery(preset)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
                      query.toLowerCase() === preset
                        ? "border-[#f26430] bg-orange-50 text-[#c2410c]"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {preset}
                  </button>
                )
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-3">
          <h2 className="text-base font-bold text-slate-900">Marketplace Packaging Rules</h2>
          <dl className="space-y-2.5 text-xs text-slate-700">
            <div>
              <dt className="font-bold text-slate-900">Amazon India (Easy Ship / FBA)</dt>
              <dd>Opaque tamper-proof bags for Easy Ship; clear polybags with suffocation warning for FBA units; no loose void fill in FBA.</dd>
            </div>
            <div>
              <dt className="font-bold text-slate-900">Flipkart Assured</dt>
              <dd>Use Flipkart-branded Security Bags (SB0–SB8) or branded tape/boxes matching seller tier requirements.</dd>
            </div>
            <div>
              <dt className="font-bold text-slate-900">Meesho</dt>
              <dd>Plain white/grey polybags or plain brown corrugated boxes — strictly avoid Amazon/Flipkart branded material.</dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Box className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              {matched.category}
            </h2>
            {matched.fragile && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" /> Fragile / Leak Risk
              </span>
            )}
          </div>

          <div className="space-y-3 text-sm">
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#ff8559]">
                1. Outer Box or Polybag
              </p>
              <p className="mt-1 text-slate-100">{matched.outerBoxOrBag}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#ff8559]">
                2. Inner Cushioning &amp; Protection
              </p>
              <p className="mt-1 text-slate-100">{matched.innerProtection}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#ff8559]">
                3. Tape, Seals &amp; Label Placement
              </p>
              <p className="mt-1 text-slate-100">{matched.tapeAndLabels}</p>
            </div>
          </div>

          <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-3.5 text-xs text-emerald-100">
            <strong>Pro packing tip:</strong> {matched.tip}
          </p>
        </div>
      </div>
    </div>
  );
}
