"use client";

import { useMemo, useState } from "react";
import { Package } from "lucide-react";

const STANDARD_POLYBAGS = [
  { name: "6 × 8 inch", w: 6, l: 8, bestFor: "Jewellery, phone cases, small cables" },
  { name: "8 × 10 inch", w: 8, l: 10, bestFor: "T-shirts, cosmetics, small kurtis" },
  { name: "10 × 12 inch", w: 10, l: 12, bestFor: "Apparel, folded shirts, 1 pair leggings" },
  { name: "12 × 16 inch", w: 12, l: 16, bestFor: "Sarees, heavy kurtas, 2-3 garments" },
  { name: "14 × 18 inch", w: 14, l: 18, bestFor: "Jeans, hoodies, shoe boxes" },
  { name: "16 × 20 inch", w: 16, l: 20, bestFor: "Bedsheets, winter jackets, multi-packs" },
  { name: "19 × 24 inch", w: 19, l: 24, bestFor: "Large cushions, bulk apparel" },
];

const FLIPKART_SB_BAGS = [
  { code: "SB0", w: 6, l: 8, cm: "15 × 20 cm" },
  { code: "SB1", w: 8, l: 10, cm: "20 × 25 cm" },
  { code: "SB2", w: 10, l: 12, cm: "25 × 30 cm" },
  { code: "SB3", w: 11, l: 14, cm: "28 × 35 cm" },
  { code: "SB4", w: 12, l: 16, cm: "30 × 40 cm" },
  { code: "SB5", w: 14, l: 18, cm: "35 × 45 cm" },
  { code: "SB6", w: 16, l: 20, cm: "40 × 50 cm" },
  { code: "SB7", w: 19, l: 24, cm: "48 × 60 cm" },
  { code: "SB8", w: 22, l: 28, cm: "55 × 70 cm" },
];

const MARKETPLACE_SPECS: Record<string, string> = {
  All: "Use 50–60 micron LDPE courier bags with permanent tamper-evident glue strip & POD jacket.",
  Meesho: "Plain white/grey opaque polybags without competitor logos. Keep POD/shipping label flat on largest face.",
  Flipkart: "Mandatory Flipkart-branded Security Bag (SB0–SB8) with serial barcode & POD sleeve for most categories.",
  Amazon: "Transparent polybag with suffocation warning for FBA, or opaque tamper-proof bag for Easy Ship.",
  Myntra: "Branded or plain opaque 60-micron polybags with clear SKU/barcode sticker visible.",
  Shopsy: "Follows Flipkart Security Bag (SB series) norms for Flipkart fulfillment; plain opaque for self-ship.",
  Plain: "Generic 55+ micron waterproof courier bags for D2C Shopify / WooCommerce orders.",
};

export function PolybagSizeTool() {
  const [unit, setUnit] = useState<"inch" | "cm">("inch");
  const [length, setLength] = useState(10);
  const [width, setWidth] = useState(8);
  const [height, setHeight] = useState(2);
  const [marginInch, setMarginInch] = useState(1.5);
  const [marketplace, setMarketplace] = useState("All");

  const result = useMemo(() => {
    const div = unit === "cm" ? 2.54 : 1;
    const lIn = length / div;
    const wIn = width / div;
    const hIn = height / div;

    const reqW = wIn + hIn + marginInch;
    const reqL = lIn + hIn + marginInch;

    const matchedBag =
      STANDARD_POLYBAGS.find((b) => b.w >= reqW && b.l >= reqL) ||
      STANDARD_POLYBAGS[STANDARD_POLYBAGS.length - 1];
    const matchedSb =
      FLIPKART_SB_BAGS.find((b) => b.w >= reqW && b.l >= reqL) ||
      FLIPKART_SB_BAGS[FLIPKART_SB_BAGS.length - 1];

    return {
      reqWIn: reqW,
      reqLIn: reqL,
      reqWCm: reqW * 2.54,
      reqLCm: reqL * 2.54,
      matchedBag,
      matchedSb,
    };
  }, [unit, length, width, height, marginInch]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Product Dimensions</h2>
            <div className="flex gap-1.5">
              {(["inch", "cm"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  aria-pressed={unit === u}
                  className={`rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer ${
                    unit === u ? "border-[#0f1e26] bg-[#0f1e26] text-white" : "border-slate-300 text-slate-700"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="pb-l" className="block text-xs font-semibold text-slate-700 mb-1">Length ({unit})</label>
              <input id="pb-l" type="number" step="0.5" min={0.5} value={length} onChange={(e) => setLength(Math.max(0.5, Number(e.target.value) || 1))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label htmlFor="pb-w" className="block text-xs font-semibold text-slate-700 mb-1">Width ({unit})</label>
              <input id="pb-w" type="number" step="0.5" min={0.5} value={width} onChange={(e) => setWidth(Math.max(0.5, Number(e.target.value) || 1))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label htmlFor="pb-h" className="block text-xs font-semibold text-slate-700 mb-1">Height ({unit})</label>
              <input id="pb-h" type="number" step="0.5" min={0} value={height} onChange={(e) => setHeight(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Extra margin (seal &amp; slip room)</p>
            <div className="flex gap-2">
              {[1, 1.5, 2].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMarginInch(m)}
                  aria-pressed={marginInch === m}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                    marginInch === m ? "border-[#f26430] bg-[#f26430] text-white" : "border-slate-300 text-slate-700"
                  }`}
                >
                  +{m} inch
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Marketplace compliance rule</p>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {Object.keys(MARKETPLACE_SPECS).map((mp) => (
                <button
                  key={mp}
                  type="button"
                  onClick={() => setMarketplace(mp)}
                  aria-pressed={marketplace === mp}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                    marketplace === mp ? "border-[#0f1e26] bg-[#0f1e26] text-white" : "border-slate-300 text-slate-700"
                  }`}
                >
                  {mp}
                </button>
              ))}
            </div>
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 leading-relaxed">
              {MARKETPLACE_SPECS[marketplace]}
            </p>
          </div>
        </section>
      </div>

      <div className="lg:col-span-6 space-y-5">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Package className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              Recommended Polybag Size
            </h2>
            <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-200">
              Flipkart: {result.matchedSb.code}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs text-slate-300">Minimum Calculated Bag</p>
              <p className="text-2xl font-extrabold text-[#ff8559] mt-1">
                {result.reqWIn.toFixed(1)} × {result.reqLIn.toFixed(1)} in
              </p>
              <p className="text-xs text-slate-300 mt-1">
                ({result.reqWCm.toFixed(0)} × {result.reqLCm.toFixed(0)} cm)
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <p className="text-xs text-slate-300">Closest Standard Market Size</p>
              <p className="text-2xl font-extrabold text-emerald-300 mt-1">
                {result.matchedBag.name}
              </p>
              <p className="text-xs text-slate-300 mt-1">{result.matchedBag.bestFor}</p>
            </div>
          </div>

          <details className="rounded-xl bg-white/5 p-3.5 text-xs">
            <summary className="cursor-pointer font-bold text-slate-200">
              View all Flipkart Security Bag sizes (SB0 – SB8)
            </summary>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {FLIPKART_SB_BAGS.map((sb) => (
                <div
                  key={sb.code}
                  className={`rounded-lg border p-2 ${
                    sb.code === result.matchedSb.code
                      ? "border-[#f26430] bg-[#f26430]/20 text-white"
                      : "border-slate-700 bg-slate-900/40 text-slate-300"
                  }`}
                >
                  <p className="font-bold">{sb.code}</p>
                  <p>{sb.w}×{sb.l} in</p>
                  <p className="text-[10px] text-slate-400">{sb.cm}</p>
                </div>
              ))}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
