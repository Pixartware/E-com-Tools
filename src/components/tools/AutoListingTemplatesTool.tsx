"use client";

import { useEffect, useState } from "react";
import JSZip from "jszip";
import { Zap, Plus, Copy, Check, Download, Trash2, Puzzle } from "lucide-react";
import { downloadBlob, downloadTextFile, sanitizeCsvCell } from "@/lib/format";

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

  useEffect(() => {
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
    }, 0);
    return () => clearTimeout(id);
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

  const downloadChromeExtensionZip = async () => {
    const zip = new JSZip();
    const manifest = {
      manifest_version: 3,
      name: "E-com Tools Listing Autofill",
      version: "1.0.0",
      description: "Free local seller listing autofill helper for Amazon, Flipkart & Meesho.",
      permissions: ["activeTab", "scripting", "storage"],
      action: {
        default_popup: "popup.html",
      },
    };

    const popupHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>E-com Tools Autofill</title>
<style>
  body { font-family: system-ui, sans-serif; width: 320px; margin: 0; padding: 12px; background: #f8fafc; color: #0f172a; }
  h1 { font-size: 14px; margin: 0 0 8px; }
  label { display: block; font-size: 11px; font-weight: 700; margin: 8px 0 3px; }
  input, textarea, select { width: 100%; box-sizing: border-box; padding: 6px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px; }
  button { width: 100%; margin-top: 10px; padding: 8px; border: 0; border-radius: 8px; background: #f26430; color: #fff; font-weight: 700; cursor: pointer; }
  #status { margin-top: 8px; font-size: 11px; color: #047857; }
</style>
</head>
<body>
  <h1>E-com Tools Autofill (Free)</h1>
  <label for="tplSelect">Saved Template</label>
  <select id="tplSelect"></select>
  <label for="fTitle">Title</label>
  <input id="fTitle" type="text">
  <label for="fBrand">Brand</label>
  <input id="fBrand" type="text">
  <label for="fDesc">Description</label>
  <textarea id="fDesc" rows="3"></textarea>
  <label for="fPrice">Selling Price / MRP</label>
  <input id="fPrice" type="text">
  <button id="fillBtn" type="button">Autofill Matching Inputs on Page</button>
  <div id="status"></div>
  <script src="popup.js"></script>
</body>
</html>`;

    const popupJs = `const bundledTemplates = ${JSON.stringify(templates)};
const sel = document.getElementById("tplSelect");
const fTitle = document.getElementById("fTitle");
const fBrand = document.getElementById("fBrand");
const fDesc = document.getElementById("fDesc");
const fPrice = document.getElementById("fPrice");
const status = document.getElementById("status");

function loadTemplate(t) {
  fTitle.value = t.title || "";
  fBrand.value = t.brand || "";
  fDesc.value = t.description || "";
  fPrice.value = t.sellingPrice || "";
}

async function init() {
  const stored = await chrome.storage.local.get("templates");
  const list = Array.isArray(stored.templates) && stored.templates.length ? stored.templates : bundledTemplates;
  await chrome.storage.local.set({ templates: list });
  sel.innerHTML = "";
  list.forEach((t, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    opt.textContent = t.name + " (" + t.marketplace + ")";
    sel.appendChild(opt);
  });
  if (list[0]) loadTemplate(list[0]);
  sel.addEventListener("change", () => loadTemplate(list[Number(sel.value)] || list[0]));
}

document.getElementById("fillBtn").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  const payload = { title: fTitle.value, brand: fBrand.value, description: fDesc.value, price: fPrice.value };
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: (data) => {
      const setVal = (el, val) => {
        if (!el || !val) return false;
        const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const desc = Object.getOwnPropertyDescriptor(proto, "value");
        if (desc?.set) desc.set.call(el, val);
        else el.value = val;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      };
      let filled = 0;
      for (const el of document.querySelectorAll("input, textarea")) {
        const hint = ((el.name || "") + " " + (el.id || "") + " " + (el.placeholder || "") + " " + (el.getAttribute("aria-label") || "")).toLowerCase();
        if (hint.includes("title") || hint.includes("product name")) { if (setVal(el, data.title)) filled++; }
        else if (hint.includes("brand")) { if (setVal(el, data.brand)) filled++; }
        else if (hint.includes("description") || el.tagName === "TEXTAREA") { if (setVal(el, data.description)) filled++; }
        else if (hint.includes("price") || hint.includes("mrp")) { if (setVal(el, data.price)) filled++; }
      }
      return filled;
    },
    args: [payload],
  });
  status.textContent = "Autofill triggered on active seller tab!";
});

init();`;

    zip.file("manifest.json", JSON.stringify(manifest, null, 2));
    zip.file("popup.html", popupHtml);
    zip.file("popup.js", popupJs);

    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, "ecom-tools-autofill-extension-mv3.zip");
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
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <Puzzle className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            Free Chrome Autofill Extension
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Bundle your saved templates above into a clean, zero-cost Manifest V3 Chrome Extension. Unzip and load unpacked in <code className="text-[#ff8559]">chrome://extensions</code>.
          </p>
          <button
            type="button"
            onClick={downloadChromeExtensionZip}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#d95322] cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Download Free MV3 Extension (.zip)
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            Export Templates CSV
          </button>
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
