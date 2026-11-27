"use client";

import { useEffect, useState } from "react";
import { Zap, Plus, Copy, Check, Download, Trash2, Puzzle, Send } from "lucide-react";
import { askExtension, isExtensionInstalled } from "@/lib/extension-bridge";
import { downloadTextFile, sanitizeCsvCell } from "@/lib/format";

interface ListingTemplate {
  id: string;
  name: string;
  marketplace: "Amazon" | "Flipkart" | "Meesho";
  brand: string;
  title: string;
  bullets: string;
  description: string;
  material: string;
  color: string;
  size: string;
  hsn: string;
  mrp: string;
  sellingPrice: string;
  keywords: string;
}

const STORAGE_KEY = "ecom_tools_listing_templates_v1";

const DEFAULT_TEMPLATE: ListingTemplate = {
  id: "tpl-default",
  name: "Cotton Kurti Template",
  marketplace: "Meesho",
  brand: "Shreeji Fab",
  title: "Women Pure Cotton Printed Straight Kurti for Daily & Office Wear",
  bullets:
    "100% Pure Breathable Cotton Fabric\nColourfast Floral Block Print\nComfortable 3/4th Sleeves with Side Pocket\nIdeal for Office, College & Daily Wear\nEasy Machine & Hand Wash",
  description:
    "Crafted from pure breathable Indian cotton, this straight kurti offers all-day comfort and stylish appeal.",
  material: "100% Cotton",
  color: "Navy Blue",
  size: "M, L, XL, XXL",
  hsn: "6204",
  mrp: "999",
  sellingPrice: "449",
  keywords: "cotton kurti women daily wear office kurti straight printed kurta",
};

export function AutoListingTemplatesTool() {
  const [templates, setTemplates] = useState<ListingTemplate[]>([DEFAULT_TEMPLATE]);
  const [active, setActive] = useState<ListingTemplate>(DEFAULT_TEMPLATE);
  const [copiedField, setCopiedField] = useState<string>("");
  const [extVersion, setExtVersion] = useState<string>("");
  const [extStatus, setExtStatus] = useState<string>("");
  const [syncingExt, setSyncingExt] = useState(false);

  useEffect(() => {
    let mounted = true;
    const id = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const list = JSON.parse(raw) as ListingTemplate[];
          if (list.length > 0) {
            setTemplates(list);
            setActive(list[0]);
          }
        }
      } catch {
        // Ignore storage error
      }
      void isExtensionInstalled().then((ver) => {
        if (mounted && ver) setExtVersion(ver);
      });
    }, 0);
    return () => {
      mounted = false;
      clearTimeout(id);
    };
  }, []);

  const persist = (next: ListingTemplate[]) => {
    setTemplates(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota error
    }
  };

  const saveCurrent = () => {
    const exists = templates.some((t) => t.id === active.id);
    const next = exists
      ? templates.map((t) => (t.id === active.id ? active : t))
      : [...templates, active];
    persist(next);
  };

  const createNew = () => {
    const fresh: ListingTemplate = {
      ...DEFAULT_TEMPLATE,
      id: `tpl-${Date.now()}`,
      name: `Template #${templates.length + 1}`,
      title: "",
      bullets: "",
      description: "",
    };
    persist([...templates, fresh]);
    setActive(fresh);
  };

  const deleteTemplate = (id: string) => {
    if (templates.length <= 1) return;
    const next = templates.filter((t) => t.id !== id);
    persist(next);
    if (active.id === id) setActive(next[0]);
  };

  const copyField = async (label: string, val: string) => {
    await navigator.clipboard.writeText(val);
    setCopiedField(label);
    setTimeout(() => setCopiedField(""), 1500);
  };

  const exportCsv = () => {
    const headers = ["Name", "Marketplace", "Brand", "Title", "Bullets", "Description", "Material", "Color", "Size", "HSN", "MRP", "SellingPrice", "Keywords"];
    const rows = [
      headers.join(","),
      ...templates.map((t) =>
        [t.name, t.marketplace, t.brand, t.title, t.bullets, t.description, t.material, t.color, t.size, t.hsn, t.mrp, t.sellingPrice, t.keywords]
          .map(sanitizeCsvCell)
          .join(",")
      ),
    ];
    downloadTextFile(rows.join("\n"), "ecom-tools-listing-templates.csv", "text/csv;charset=utf-8");
  };

  const syncToExtension = async () => {
    setSyncingExt(true);
    setExtStatus("");
    try {
      const merged = templates.some((t) => t.id === active.id)
        ? templates.map((t) => (t.id === active.id ? active : t))
        : [active, ...templates];
      persist(merged);

      const mapped = merged.map((t) => ({
        _id: t.id,
        name: t.name || "Untitled Template",
        category: `${t.marketplace} Listing`,
        fields: [
          { key: "product_name", label: "Product Name", kind: "text" as const, value: t.title },
          { key: "brand", label: "Brand", kind: "text" as const, value: t.brand },
          { key: "description", label: "Description", kind: "text" as const, value: t.description },
          { key: "bullet_points", label: "Key Features", kind: "text" as const, value: t.bullets },
          { key: "material", label: "Material", kind: "text" as const, value: t.material },
          { key: "color", label: "Color", kind: "text" as const, value: t.color },
          { key: "size", label: "Size", kind: "text" as const, value: t.size },
          { key: "hsn", label: "HSN Code", kind: "text" as const, value: t.hsn },
          { key: "mrp", label: "MRP", kind: "text" as const, value: t.mrp },
          { key: "selling_price", label: "Selling Price", kind: "text" as const, value: t.sellingPrice },
          { key: "search_keywords", label: "Search Keywords", kind: "text" as const, value: t.keywords },
        ].filter((f) => f.value.trim().length > 0),
      }));

      const res = await askExtension<{ imported: number; total: number }>(
        { type: "importTemplates", templates: mapped },
        4000
      );

      if (!res) {
        setExtStatus(
          "Extension not detected yet — download & unzip the Chrome Extension below, then load it in chrome://extensions."
        );
      } else if (res.ok) {
        setExtVersion((prev) => prev || "1.0.0");
        setExtStatus(
          `Synced ${res.data?.imported ?? mapped.length} template(s) directly to your Chrome Extension!`
        );
      } else {
        setExtStatus(res.error || "Could not sync templates to extension.");
      }
    } finally {
      setSyncingExt(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-4 space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Saved Templates ({templates.length})</h2>
            <button type="button" onClick={createNew} className="inline-flex items-center gap-1 rounded-lg bg-[#0f1e26] px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> New
            </button>
          </div>
          <ul className="space-y-1.5">
            {templates.map((t) => (
              <li key={t.id} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${active.id === t.id ? "border-[#f26430] bg-orange-50/70 font-bold" : "border-slate-200"}`}>
                <button type="button" onClick={() => setActive(t)} className="text-left flex-1 truncate cursor-pointer">
                  {t.name} <span className="text-slate-500 font-normal">({t.marketplace})</span>
                </button>
                {templates.length > 1 && (
                  <button type="button" onClick={() => deleteTemplate(t.id)} aria-label={`Delete ${t.name}`} className="text-rose-700 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-[#0f1e26] p-5 text-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <Puzzle className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              Free Chrome Extension
            </h2>
            {extVersion && (
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                v{extVersion} Ready
              </span>
            )}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Full Manifest V3 extension — 100% free &amp; unlimited: <strong>Meesho &amp; Flipkart</strong> form autofill,{" "}
            <strong>Amazon 5-tab Smart Autofill</strong>, daily health monitor, and combo generator.
          </p>
          <a
            href="/downloads/ecom-tools-extension.zip"
            download="ecom-tools-extension.zip"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#d95322] transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Download Full Extension (.zip)
          </a>
          <button
            type="button"
            onClick={syncToExtension}
            disabled={syncingExt}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            {syncingExt ? "Syncing…" : "Sync Templates to Extension"}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Export Templates CSV
          </button>
          {extStatus && <p className="text-[11px] text-amber-200 leading-relaxed">{extStatus}</p>}
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Install: Unzip → open <code className="text-[#ff8559]">chrome://extensions</code> → enable Developer mode → Load unpacked.
          </p>
        </section>
      </div>

      <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#c2410c]" aria-hidden="true" />
            Template Editor &amp; 1-Click Field Copy
          </h2>
          <button type="button" onClick={saveCurrent} className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer">
            Save Template Changes
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="at-name" className="block text-xs font-semibold text-slate-700 mb-1">Template Name</label>
            <input id="at-name" type="text" value={active.name} onChange={(e) => setActive({ ...active, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="at-mp" className="block text-xs font-semibold text-slate-700 mb-1">Marketplace</label>
            <select id="at-mp" value={active.marketplace} onChange={(e) => setActive({ ...active, marketplace: e.target.value as ListingTemplate["marketplace"] })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="Meesho">Meesho</option>
              <option value="Flipkart">Flipkart</option>
              <option value="Amazon">Amazon India</option>
            </select>
          </div>
          <div>
            <label htmlFor="at-brand" className="block text-xs font-semibold text-slate-700 mb-1">Brand</label>
            <input id="at-brand" type="text" value={active.brand} onChange={(e) => setActive({ ...active, brand: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>

        {(
          [
            ["Title", "title", false],
            ["Bullet Points", "bullets", true],
            ["Description", "description", true],
            ["Backend Search Keywords", "keywords", false],
          ] as const
        ).map(([label, key, multiline]) => (
          <div key={key}>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor={`at-${key}`} className="text-xs font-semibold text-slate-700">{label}</label>
              <button
                type="button"
                onClick={() => copyField(label, active[key])}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#c2410c] cursor-pointer"
              >
                {copiedField === label ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                {copiedField === label ? "Copied" : "Copy"}
              </button>
            </div>
            {multiline ? (
              <textarea id={`at-${key}`} rows={3} value={active[key]} onChange={(e) => setActive({ ...active, [key]: e.target.value })} className="w-full rounded-xl border border-slate-300 p-2.5 text-sm" />
            ) : (
              <input id={`at-${key}`} type="text" value={active[key]} onChange={(e) => setActive({ ...active, [key]: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            )}
          </div>
        ))}

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
          {(
            [
              ["Material", "material"],
              ["Color", "color"],
              ["Sizes", "size"],
              ["HSN", "hsn"],
              ["MRP ₹", "mrp"],
              ["Price ₹", "sellingPrice"],
            ] as const
          ).map(([lbl, k]) => (
            <div key={k}>
              <label htmlFor={`at-${k}`} className="block text-[11px] font-semibold text-slate-600 mb-1">{lbl}</label>
              <input id={`at-${k}`} type="text" value={active[k]} onChange={(e) => setActive({ ...active, [k]: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
