"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpenCheck, Search, ArrowRight } from "lucide-react";

interface HsnEntry {
  hsn4: string;
  hsn6: string;
  title: string;
  gstNote: string;
  defaultRate: number;
  keywords: string[];
}

const HSN_DB: HsnEntry[] = [
  { hsn4: "6204", hsn6: "620442", title: "Women's Kurti, Suits, Dresses & Ensembles (Woven/Cotton)", gstNote: "5% up to ₹2,500 per piece · 18% above ₹2,500", defaultRate: 5, keywords: ["kurti", "dress", "suit", "salwar", "palazzo", "women"] },
  { hsn4: "6109", hsn6: "610910", title: "T-Shirts, Singlets & Knitted Vests (Cotton)", gstNote: "5% up to ₹2,500 per piece · 18% above ₹2,500", defaultRate: 5, keywords: ["tshirt", "t-shirt", "vest", "baniyan", "polo", "top"] },
  { hsn4: "5407", hsn6: "540752", title: "Sarees (Silk / Cotton / Synthetic Woven Fabrics)", gstNote: "5% across price slabs", defaultRate: 5, keywords: ["saree", "sari", "dupatta", "fabrics"] },
  { hsn4: "6203", hsn6: "620342", title: "Men's Jeans, Trousers, Shirts & Shorts", gstNote: "5% up to ₹2,500 · 18% above ₹2,500", defaultRate: 5, keywords: ["jeans", "trouser", "pant", "men", "shorts", "shirt"] },
  { hsn4: "6404", hsn6: "640411", title: "Footwear (Sports Shoes, Casual Shoes, Sandals)", gstNote: "5% up to ₹2,500 · 18% above ₹2,500", defaultRate: 12, keywords: ["shoes", "sandals", "slippers", "footwear", "sneakers"] },
  { hsn4: "6302", hsn6: "630221", title: "Bedsheets, Pillow Covers, Table & Kitchen Linen", gstNote: "5% up to ₹2,500 · 12% above ₹2,500", defaultRate: 5, keywords: ["bedsheet", "pillow", "towel", "curtain", "linen"] },
  { hsn4: "7117", hsn6: "711719", title: "Imitation Jewellery (Bangles, Earrings, Necklaces)", gstNote: "3% GST", defaultRate: 3, keywords: ["jewellery", "chudiyan", "bangles", "earrings", "necklace"] },
  { hsn4: "3304", hsn6: "330410", title: "Cosmetics, Lipsticks, Creams, Kajal & Skincare", gstNote: "18% GST", defaultRate: 18, keywords: ["lipstick", "cosmetics", "cream", "serum", "kajal", "makeup"] },
  { hsn4: "3924", hsn6: "392410", title: "Plastic Kitchenware, Bottles, Containers & Household Items", gstNote: "18% GST", defaultRate: 18, keywords: ["plastic", "bottle", "container", "kitchen", "storage", "lunchbox"] },
  { hsn4: "7323", hsn6: "732393", title: "Stainless Steel Utensils, Bottles & Cookware", gstNote: "12% GST", defaultRate: 12, keywords: ["steel bottle", "utensils", "cookware", "pan", "tiffin"] },
  { hsn4: "8518", hsn6: "851830", title: "Earphones, Headphones, Bluetooth Speakers & Microphones", gstNote: "18% GST", defaultRate: 18, keywords: ["earbuds", "bluetooth", "speaker", "headphone", "mic"] },
  { hsn4: "3926", hsn6: "392690", title: "Mobile Back Covers, Plastic Cases & Polybags", gstNote: "18% GST", defaultRate: 18, keywords: ["mobile cover", "phone case", "polybag", "packaging"] },
  { hsn4: "4819", hsn6: "481910", title: "Corrugated Boxes, Cartons & Paper Bags", gstNote: "12% GST", defaultRate: 12, keywords: ["corrugated box", "carton", "box", "packaging"] },
  { hsn4: "4202", hsn6: "420222", title: "Handbags, Backpacks, Wallets & Travel Pouches", gstNote: "18% GST", defaultRate: 18, keywords: ["bag", "backpack", "handbag", "wallet", "purse"] },
  { hsn4: "9503", hsn6: "950300", title: "Toys, Dolls, Puzzles & Educational Games", gstNote: "12% (Non-electronic) · 18% (Electronic)", defaultRate: 12, keywords: ["toys", "games", "kids", "puzzle", "doll"] },
  { hsn4: "0405", hsn6: "040590", title: "Desi Ghee & Dairy Fats", gstNote: "12% GST", defaultRate: 12, keywords: ["ghee", "butter", "dairy"] },
  { hsn4: "0910", hsn6: "091099", title: "Indian Spices, Masala, Turmeric & Curry Powders", gstNote: "5% GST", defaultRate: 5, keywords: ["masala", "spices", "haldi", "turmeric", "chai"] },
  { hsn4: "4901", hsn6: "490110", title: "Printed Books, Brochures & Educational Literature", gstNote: "0% Exempt", defaultRate: 0, keywords: ["books", "printed book", "novel"] },
];

export function HsnCodeFinderTool() {
  const [query, setQuery] = useState("kurti");

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HSN_DB;
    return HSN_DB.filter(
      (h) =>
        h.hsn4.includes(q) ||
        h.hsn6.includes(q) ||
        h.title.toLowerCase().includes(q) ||
        h.keywords.some((kw) => kw.includes(q) || q.includes(kw))
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <search>
          <label htmlFor="hsn-search" className="block text-sm font-bold text-slate-900 mb-1.5">
            Search product name, Hinglish keyword, or HSN digits
          </label>
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
            <input
              id="hsn-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. kurti, steel bottle, 6109, bedsheet, mobile cover"
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
        </search>

        <div className="flex flex-wrap gap-2">
          {["kurti", "saree", "steel bottle", "6109", "mobile cover", "earbuds", "jewellery", "masala"].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setQuery(p)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
                query.toLowerCase() === p
                  ? "border-[#f26430] bg-orange-50 text-[#c2410c]"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {matches.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No HSN matched &ldquo;{query}&rdquo;. Try broader terms like &ldquo;cotton&rdquo;, &ldquo;plastic&rdquo;, &ldquo;steel&rdquo;, or &ldquo;electronics&rdquo;.
          </div>
        ) : (
          matches.map((item) => (
            <div key={item.hsn6} className="rounded-2xl border border-slate-200 bg-white p-5 card-surface flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e26] px-3 py-1 font-mono text-xs font-extrabold text-[#ff8559]">
                    <BookOpenCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    HSN {item.hsn4} · {item.hsn6}
                  </span>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    {item.defaultRate}% GST
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold text-slate-900">{item.title}</h2>
                <p className="mt-1 text-xs text-slate-600">{item.gstNote}</p>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <Link
                  href={`/tools/gst-invoice-generator?hsn=${item.hsn4}&rate=${item.defaultRate}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#f26430] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#d95322]"
                >
                  Use in GST Invoice <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={`/tools/gst-calculator?rate=${item.defaultRate}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  Calculate {item.defaultRate}% GST
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
