"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Award, Search, ExternalLink } from "lucide-react";

interface NiceClass {
  num: number;
  type: "Goods" | "Services";
  title: string;
  desc: string;
  keywords: string[];
}

const NICE_CLASSES: NiceClass[] = [
  { num: 3, type: "Goods", title: "Cosmetics, Soaps & Cleaning", desc: "Lipstick, creams, face wash, perfume, hair oil, detergent, incense/agarbatti.", keywords: ["lipstick", "cream", "cosmetics", "soap", "shampoo", "perfume", "agarbatti", "makeup"] },
  { num: 5, type: "Goods", title: "Pharmaceuticals & Supplements", desc: "Ayurvedic churna, protein powder, vitamins, sanitizers, baby diapers.", keywords: ["supplement", "protein", "ayurvedic", "medicine", "diaper", "vitamin"] },
  { num: 9, type: "Goods", title: "Electronics, Mobile Accessories & Software", desc: "Mobile covers, tempered glass, earbuds, speakers, powerbanks, smartwatches, cables.", keywords: ["mobile cover", "phone case", "earbuds", "speaker", "charger", "smartwatch", "electronics"] },
  { num: 11, type: "Goods", title: "Appliances, LED Lights & Fans", desc: "Mixer grinders, LED bulbs, kettles, hair dryers, water purifiers.", keywords: ["light", "bulb", "kettle", "appliance", "fan", "lamp"] },
  { num: 14, type: "Goods", title: "Jewellery, Imitation Jewellery & Watches", desc: "Chudiyan, bangles, necklaces, earrings, silver/gold ornaments, wristwatches.", keywords: ["jewellery", "chudiyan", "bangles", "earrings", "necklace", "watch", "ring"] },
  { num: 16, type: "Goods", title: "Paper, Corrugated Boxes & Stationery", desc: "Corrugated packaging boxes, thermal labels, notebooks, pens, polybags (paper/plastic wrap).", keywords: ["corrugated box", "carton", "stationery", "notebook", "diary", "sticker", "tape", "polybag"] },
  { num: 18, type: "Goods", title: "Bags, Wallets, Belts & Luggage", desc: "Backpacks, handbags, sling bags, leather wallets, laptop sleeves.", keywords: ["bag", "backpack", "handbag", "wallet", "purse", "luggage"] },
  { num: 20, type: "Goods", title: "Furniture, Mirrors & Home Decor", desc: "Wooden racks, pillows, mattresses, photo frames, plastic hangers.", keywords: ["furniture", "mirror", "pillow", "decor", "frame"] },
  { num: 21, type: "Goods", title: "Kitchenware, Bottles & Utensils", desc: "Steel water bottles, lunchboxes, mugs, scrubbers, storage jars, cookware.", keywords: ["bottle", "kitchen", "utensils", "mug", "jar", "lunchbox", "cookware"] },
  { num: 24, type: "Goods", title: "Textiles, Bedsheets, Curtains & Towels", desc: "Bedsheets, cushion covers, blankets, unstitched dress material, towels.", keywords: ["bedsheet", "towel", "curtain", "blanket", "fabric", "kapda"] },
  { num: 25, type: "Goods", title: "Clothing, Ethnic Wear & Footwear", desc: "Kurti, saree, t-shirt, jeans, lehenga, shoes, sandals, socks, caps.", keywords: ["saree", "kurti", "tshirt", "jeans", "shirt", "shoes", "sandal", "chappal", "clothing", "garments"] },
  { num: 26, type: "Goods", title: "Hair Accessories, Laces & Buttons", desc: "Hair clips, rubber bands, scrunchies, embroidery laces, artificial flowers.", keywords: ["hair clip", "scrunchie", "lace", "button", "needle"] },
  { num: 28, type: "Goods", title: "Toys, Games & Sports Goods", desc: "Kids toys, board games, yoga mats, cricket bats, gym resistance bands.", keywords: ["toys", "games", "yoga mat", "sports", "gym"] },
  { num: 29, type: "Goods", title: "Ghee, Dry Fruits, Pickles & Dairy", desc: "Desi ghee, almonds, cashews, makhana, mango pickle, paneer.", keywords: ["ghee", "dry fruits", "achar", "pickle", "makhana", "oil"] },
  { num: 30, type: "Goods", title: "Spices, Masala, Tea, Coffee & Snacks", desc: "Haldi, garam masala, tea leaves, honey, namkeen, biscuits, papad.", keywords: ["masala", "spices", "tea", "coffee", "honey", "namkeen", "papad", "snacks"] },
  { num: 35, type: "Services", title: "Online Store, E-Commerce Retail & Wholesale", desc: "Running an online marketplace store, D2C website, trading, wholesale & retail branding.", keywords: ["online store", "ecommerce", "retail", "shop", "website", "amazon store", "flipkart store"] },
  { num: 39, type: "Services", title: "Packaging, Warehousing & Courier Delivery", desc: "Parcel shipping, fulfillment warehouse, transport & logistics services.", keywords: ["courier", "logistics", "delivery", "shipping", "warehouse"] },
  { num: 42, type: "Services", title: "SaaS, Software & Web Development", desc: "Software tools, mobile apps, tech platforms & design services.", keywords: ["software", "saas", "app", "website", "it"] },
];

export function TrademarkClassFinderTool() {
  const [query, setQuery] = useState("saree");
  const [filterType, setFilterType] = useState<"All" | "Goods" | "Services">("All");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NICE_CLASSES.filter((c) => {
      if (filterType !== "All" && c.type !== filterType) return false;
      if (!q) return true;
      return (
        String(c.num) === q ||
        c.title.toLowerCase().includes(q) ||
        c.desc.toLowerCase().includes(q) ||
        c.keywords.some((kw) => kw.includes(q) || q.includes(kw))
      );
    });
  }, [query, filterType]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <search className="flex-1 min-w-[240px]">
            <label htmlFor="tm-search" className="block text-sm font-bold text-slate-900 mb-1.5">
              What do you sell? (English or Hinglish)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
              <input
                id="tm-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. saree, chudiyan, mobile cover, bedsheet, online store"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
          </search>

          <div className="flex gap-1.5">
            {(
              [
                ["All", "All Classes"],
                ["Goods", "Products (1–34)"],
                ["Services", "Services (35–45)"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterType(k)}
                aria-pressed={filterType === k}
                className={`rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                  filterType === k ? "border-[#0f1e26] bg-[#0f1e26] text-white" : "border-slate-300 text-slate-700"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {["saree", "chudiyan", "mobile cover", "bedsheet", "corrugated box", "masala", "online store"].map(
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
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {results.map((c) => (
          <div key={c.num} className="rounded-2xl border border-slate-200 bg-white p-5 card-surface flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e26] px-3 py-1 text-xs font-extrabold text-[#ff8559]">
                  <Award className="w-3.5 h-3.5" aria-hidden="true" />
                  Class {c.num}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                  {c.type}
                </span>
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-900">{c.title}</h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">{c.desc}</p>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <a
                href="https://tmrsearch.ipindia.gov.in/tmrpublicsearch/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-[#f26430] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#d95322]"
              >
                IP India Public Search <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <Link
                href="/tools/business-registration-documents"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                TM Documents &amp; ₹4,500 Fee Guide
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
