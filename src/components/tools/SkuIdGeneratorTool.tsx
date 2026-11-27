"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { Copy, Check, Download, Barcode, Hash } from "lucide-react";
import { downloadTextFile, sanitizeCsvCell } from "@/lib/format";

function cleanToken(s: string): string {
  return s
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "")
    .slice(0, 12);
}

export function SkuIdGeneratorTool() {
  const router = useRouter();
  const [brand, setBrand] = useState("ET");
  const [product, setProduct] = useState("KURTI");
  const [model, setModel] = useState("FLR01");
  const [colours, setColours] = useState("RED, BLK, NVY");
  const [sizes, setSizes] = useState("S, M, L, XL, XXL");
  const [rack, setRack] = useState("R1");
  const [separator, setSeparator] = useState<"-" | "_">("-");
  const [copied, setCopied] = useState(false);

  const skus = useMemo(() => {
    const b = cleanToken(brand);
    const p = cleanToken(product);
    const m = cleanToken(model);
    const r = cleanToken(rack);

    const colorList = colours
      .split(",")
      .map(cleanToken)
      .filter(Boolean);
    const sizeList = sizes
      .split(",")
      .map(cleanToken)
      .filter(Boolean);

    const cArr = colorList.length > 0 ? colorList : [""];
    const sArr = sizeList.length > 0 ? sizeList : [""];

    const generated: Array<{ sku: string; colour: string; size: string; rack: string }> = [];
    for (const c of cArr) {
      for (const s of sArr) {
        const parts = [b, p, m, c, s, r].filter(Boolean);
        if (parts.length > 0) {
          generated.push({
            sku: parts.join(separator),
            colour: c || "—",
            size: s || "—",
            rack: r || "—",
          });
        }
      }
    }
    return generated;
  }, [brand, product, model, colours, sizes, rack, separator]);

  const copyAll = async () => {
    await navigator.clipboard.writeText(skus.map((s) => s.sku).join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const exportCsv = () => {
    const rows = [
      ["SKU", "Brand", "Product", "Model", "Colour", "Size", "Rack"].join(","),
      ...skus.map((item) =>
        [item.sku, brand, product, model, item.colour, item.size, item.rack]
          .map(sanitizeCsvCell)
          .join(",")
      ),
    ];
    downloadTextFile(rows.join("\n"), "sku-ids.csv", "text/csv;charset=utf-8");
  };

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(skus);
    XLSX.utils.book_append_sheet(wb, ws, "SKUs");
    XLSX.writeFile(wb, "sku-ids.xlsx");
  };

  const sendToBarcodes = () => {
    const lines = skus.map((s) => `${s.sku}, ${product} ${s.colour} ${s.size}`.trim()).join("\n");
    try {
      window.localStorage.setItem("ecom_tools_barcode_draft", lines);
    } catch {
      // Ignore storage error
    }
    router.push("/tools/sku-barcode-labels");
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="sku-brand" className="block text-xs font-semibold text-slate-700 mb-1">Brand / shop code</label>
            <input id="sku-brand" type="text" value={brand} onChange={(e) => setBrand(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase" />
          </div>
          <div>
            <label htmlFor="sku-prod" className="block text-xs font-semibold text-slate-700 mb-1">Product / category</label>
            <input id="sku-prod" type="text" value={product} onChange={(e) => setProduct(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="sku-model" className="block text-xs font-semibold text-slate-700 mb-1">Model (optional)</label>
            <input id="sku-model" type="text" value={model} onChange={(e) => setModel(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase" />
          </div>
          <div>
            <label htmlFor="sku-rack" className="block text-xs font-semibold text-slate-700 mb-1">Rack (optional)</label>
            <input id="sku-rack" type="text" value={rack} onChange={(e) => setRack(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase" />
          </div>
          <div>
            <label htmlFor="sku-sep" className="block text-xs font-semibold text-slate-700 mb-1">Separator</label>
            <select id="sku-sep" value={separator} onChange={(e) => setSeparator(e.target.value as "-" | "_")} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="-">Dash (-)</option>
              <option value="_">Underscore (_)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="sku-colors" className="block text-xs font-semibold text-slate-700 mb-1">
            Colours (comma-separated)
          </label>
          <input id="sku-colors" type="text" value={colours} onChange={(e) => setColours(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase" />
        </div>

        <div>
          <label htmlFor="sku-sizes" className="block text-xs font-semibold text-slate-700 mb-1">
            Sizes (comma-separated)
          </label>
          <input id="sku-sizes" type="text" value={sizes} onChange={(e) => setSizes(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase" />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              ["S, M, L, XL, XXL", "Apparel"],
              ["28, 30, 32, 34, 36", "Jeans"],
              ["6, 7, 8, 9, 10", "Footwear"],
              ["FREE", "Free Size"],
            ].map(([val, label]) => (
              <button
                key={label}
                type="button"
                onClick={() => setSizes(val)}
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-6 space-y-4">
        <div className="rounded-2xl bg-[#0f1e26] p-5 text-white shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Hash className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              {skus.length} Unique SKU IDs
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyAll}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                {copied ? "Copied!" : "Copy All"}
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" /> CSV
              </button>
              <button
                type="button"
                onClick={exportExcel}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" /> Excel
              </button>
            </div>
          </div>

          <ul className="max-h-72 overflow-y-auto rounded-xl bg-slate-900/70 p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-xs">
            {skus.map((s) => (
              <li key={s.sku} className="rounded bg-white/5 px-2.5 py-1.5 text-emerald-300">
                {s.sku}
              </li>
            ))}
          </ul>

          <button
            type="button"
            disabled={skus.length === 0}
            onClick={sendToBarcodes}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#d95322] cursor-pointer"
          >
            <Barcode className="w-4 h-4" aria-hidden="true" />
            Print Barcodes for These {skus.length} SKUs →
          </button>
        </div>
      </div>
    </div>
  );
}
