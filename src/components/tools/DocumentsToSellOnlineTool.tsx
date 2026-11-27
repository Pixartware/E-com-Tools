"use client";

import { useMemo, useState } from "react";
import { FileCheck2, Search } from "lucide-react";

interface ProductRule {
  keywords: string[];
  category: string;
  hsn: string;
  gst: string;
  amazonRule: string;
  flipkartRule: string;
  meeshoRule: string;
  requiredDocs: string[];
  packetRules: string[];
}

const PRODUCT_RULES: ProductRule[] = [
  {
    keywords: ["kurti", "saree", "tshirt", "shirt", "jeans", "apparel", "garment", "clothing"],
    category: "Apparel & Ethnic Wear",
    hsn: "6204 / 6109",
    gst: "5% (up to ₹2,500) / 12–18% above threshold",
    amazonRule: "GTIN Exemption available for unbranded/generic; Brand Registry requires TM.",
    flipkartRule: "Brand Authorization or Trademark preferred; Generic listing permitted in select verticals.",
    meeshoRule: "GSTIN OR Non-GST Enrolment ID (intra-state under ₹40L turnover) accepted; zero trademark needed for unbranded.",
    requiredDocs: ["GSTIN (or GST Enrolment ID on Meesho for intra-state)", "PAN Card & Active Bank Account", "Size Chart measurement guide"],
    packetRules: ["MRP (incl. of all taxes)", "Net Qty (e.g. 1 N)", "Month/Year of Mfd./Pkd.", "Size & Fabric care", "Manufacturer/Packer Name, Address & Customer Care Email/Phone"],
  },
  {
    keywords: ["ghee", "food", "masala", "honey", "oil", "tea", "coffee", "snack", "grocery"],
    category: "Food, Grocery & Consumables",
    hsn: "0405 / 0910 / 2106",
    gst: "5% – 12%",
    amazonRule: "Mandatory FSSAI License + Grocery Category Approval + Expiry/Shelf-life (>60% remaining).",
    flipkartRule: "Mandatory FSSAI License; Trademark/Brand Authorization needed.",
    meeshoRule: "Mandatory FSSAI License + GSTIN; strict packaged food declarations.",
    requiredDocs: ["FSSAI Registration / State License (foscos.fssai.gov.in)", "GSTIN + Bank Account", "Lab test report (if making organic/A2 purity claims)"],
    packetRules: ["14-digit FSSAI Logo & Number", "Veg (Green Dot) / Non-Veg symbol", "Best Before / Expiry Date & Batch No.", "Nutritional Information & Ingredients"],
  },
  {
    keywords: ["bluetooth", "speaker", "earbuds", "charger", "powerbank", "smartwatch", "electronics"],
    category: "Consumer Electronics & Wireless Gadgets",
    hsn: "8518 / 8504 / 8517",
    gst: "18%",
    amazonRule: "BIS CRS Certificate mandatory for wireless/power items + Brand/Invoice approval + Battery Hazmat sheet.",
    flipkartRule: "BIS compliance declaration + Brand Authorization/Trademark.",
    meeshoRule: "GSTIN mandatory; non-branded accessories allowed, BIS required for regulated electronics.",
    requiredDocs: ["BIS CRS Certification (for chargers, powerbanks, BT speakers, smartwatches)", "GSTIN + Supplier GST Invoices", "Lithium-ion Battery MSDS (if rechargeable)"],
    packetRules: ["BIS Standard Mark (R-number)", "MRP, Model No., Month/Year of Import/Mfd.", "Country of Origin", "Customer Care contact details"],
  },
  {
    keywords: ["toys", "toy", "kids", "game", "puzzle"],
    category: "Toys & Children's Products",
    hsn: "9503",
    gst: "12% (Non-electronic) / 18% (Electronic)",
    amazonRule: "Mandatory BIS ISI Mark (IS 9873 / IS 15644) — strictly gated without BIS certificate.",
    flipkartRule: "Mandatory BIS ISI certificate & age-grade declaration.",
    meeshoRule: "BIS ISI compliance mandatory per Govt of India Toy Quality Control Order.",
    requiredDocs: ["BIS ISI License (IS 9873 safety / IS 15644 electric)", "GSTIN", "Age suitability & Choking hazard warning"],
    packetRules: ["ISI Mark + CM/L License No.", "Recommended Age Group (e.g. 3+ Years)", "Choking Hazard Warning", "MRP & Packer Address"],
  },
  {
    keywords: ["lipstick", "cream", "serum", "cosmetic", "perfume", "makeup", "kajal", "shampoo"],
    category: "Beauty & Cosmetics",
    hsn: "3304 / 3305",
    gst: "18%",
    amazonRule: "Cosmetic Manufacturing/Import License (CDSCO Form COS-2 / State FDA) + Topicals Category Approval.",
    flipkartRule: "Brand Authorization + Manufacturer Cosmetic License + Ingredient list.",
    meeshoRule: "GSTIN + valid Cosmetic Manufacturing/Repacking details.",
    requiredDocs: ["State FDA Cosmetic Mfg License OR CDSCO Import Registration", "GSTIN", "Shelf-life / Expiry (>6 months on FBA)"],
    packetRules: ["Full Ingredients List", "Batch No. & Use Before / Expiry Date", "Mfg License No.", "MRP & Net Weight/Volume (g/ml)"],
  },
  {
    keywords: ["jewellery", "jewelry", "imitation", "bangles", "chudiyan", "necklace", "earring"],
    category: "Imitation & Fashion Jewellery",
    hsn: "7117",
    gst: "3%",
    amazonRule: "Unbranded allowed with GTIN exemption; clear metal/plating disclosure.",
    flipkartRule: "Generic or Branded allowed; strict material disclosure (alloy/brass/oxidised).",
    meeshoRule: "High-demand category; GSTIN or Enrolment ID accepted.",
    requiredDocs: ["GSTIN (or Enrolment ID for intra-state Meesho)", "PAN & Bank Account"],
    packetRules: ["MRP Tag & Net Qty", "Packer Address & Care Note (keep away from perfume/water)"],
  },
  {
    keywords: ["book", "books", "novel", "notebook", "diary"],
    category: "Books & Printed Publications",
    hsn: "4901",
    gst: "0% (Printed Books) / 12–18% (Blank Notebooks)",
    amazonRule: "ISBN required for published books (or ISBN exemption for self-published/notebooks).",
    flipkartRule: "ISBN & Publisher authorization / self-publisher declaration.",
    meeshoRule: "Printed books are GST-exempt (0%), though Meesho account still requires Enrolment ID or GSTIN.",
    requiredDocs: ["ISBN (for printed books — free via Raja Rammohun Roy Agency)", "PAN & Bank Account", "GSTIN / Enrolment ID"],
    packetRules: ["MRP Printed on Back Cover", "Publisher Name & Year", "ISBN Barcode"],
  },
];

export function DocumentsToSellOnlineTool() {
  const [query, setQuery] = useState("kurti");

  const rule = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (
      PRODUCT_RULES.find((r) => r.keywords.some((kw) => q.includes(kw) || kw.includes(q))) ||
      PRODUCT_RULES[0]
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <search>
          <label htmlFor="doc-sell-q" className="block text-sm font-bold text-slate-900 mb-1.5">
            What do you want to sell?
          </label>
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
            <input
              id="doc-sell-q"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. kurti, ghee, bluetooth speaker, toys, lipstick, jewellery, books"
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
        </search>

        <div className="flex flex-wrap gap-2">
          {["kurti", "ghee", "bluetooth speaker", "toys", "lipstick", "imitation jewellery", "books"].map(
            (p) => (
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
            )
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl bg-[#0f1e26] p-6 text-white space-y-4">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            {rule.category}
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-white/10 p-3">
              <dt className="text-slate-400">Common HSN</dt>
              <dd className="text-base font-mono font-bold text-[#ff8559] mt-0.5">{rule.hsn}</dd>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <dt className="text-slate-400">Typical GST Rate</dt>
              <dd className="text-xs font-bold mt-1">{rule.gst}</dd>
            </div>
          </dl>

          <div className="rounded-xl bg-white/10 p-4 space-y-2 text-xs">
            <p className="font-bold text-emerald-300 uppercase tracking-wide">Required Licenses &amp; Papers</p>
            <ul className="list-disc pl-4 space-y-1">
              {rule.requiredDocs.map((d) => <li key={d}>{d}</li>)}
            </ul>
          </div>

          <div className="rounded-xl bg-white/10 p-4 space-y-2 text-xs">
            <p className="font-bold text-amber-300 uppercase tracking-wide">Mandatory Packet Declarations (Legal Metrology)</p>
            <ul className="list-disc pl-4 space-y-1">
              {rule.packetRules.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 gap-4">
          {[
            { name: "Amazon India", text: rule.amazonRule, cls: "border-amber-300 bg-amber-50/50" },
            { name: "Flipkart", text: rule.flipkartRule, cls: "border-blue-300 bg-blue-50/50" },
            { name: "Meesho", text: rule.meeshoRule, cls: "border-pink-300 bg-pink-50/50" },
          ].map((mp) => (
            <div key={mp.name} className={`rounded-2xl border p-5 ${mp.cls}`}>
              <h3 className="text-base font-extrabold text-slate-900">{mp.name} Requirements</h3>
              <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{mp.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
