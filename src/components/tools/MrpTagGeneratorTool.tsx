"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Plus, Trash2, Download, Tag } from "lucide-react";
import { renderCode128PngBytes } from "@/lib/pdf-client";
import { downloadBlob } from "@/lib/format";

interface MrpSkuItem {
  id: number;
  name: string;
  mrp: string;
  barcode: string;
  qty: number;
}

type FormatOption = "a4_12" | "a4_24" | "a4_40" | "thermal_4x6" | "thermal_3x5" | "thermal_1x4";

export function MrpTagGeneratorTool() {
  const [brandName, setBrandName] = useState("MY BRAND");
  const [dateType, setDateType] = useState("Mfd./Pkd.");
  const [monthYear, setMonthYear] = useState("11/2026");
  const [netQty, setNetQty] = useState("1 Unit");
  const [customerCare, setCustomerCare] = useState("");
  const [format, setFormat] = useState<FormatOption>("a4_24");
  const [skipFirstSheet, setSkipFirstSheet] = useState(0);
  const [includeBarcode, setIncludeBarcode] = useState(true);
  const [showCutLine, setShowCutLine] = useState(true);
  const [items, setItems] = useState<MrpSkuItem[]>([
    { id: 1, name: "Cotton Floral Kurti - M", mrp: "999", barcode: "KRT-FLR-M", qty: 12 },
  ]);

  const totalTags = useMemo(
    () => items.reduce((sum, item) => sum + Math.max(0, item.qty), 0),
    [items]
  );

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const firstSkuCode = items[0]?.barcode || "SKU-001";

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !includeBarcode || items.length === 0) return;
    try {
      JsBarcode(canvas, firstSkuCode.trim() || "SKU-001", {
        format: "CODE128",
        width: 2,
        height: 36,
        displayValue: true,
        fontSize: 13,
        margin: 4,
        background: "#ffffff",
        lineColor: "#000000",
      });
    } catch {
      // Ignore invalid barcode characters while typing
    }
  }, [includeBarcode, firstSkuCode, items.length]);

  const sheetCapacity = format === "a4_12" ? 12 : format === "a4_24" ? 24 : format === "a4_40" ? 40 : 1;
  const totalPages = Math.max(1, Math.ceil((totalTags + (format.startsWith("a4") ? skipFirstSheet : 0)) / sheetCapacity));

  const generatePdf = async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

    // Flatten queue of tags
    const queue: MrpSkuItem[] = [];
    for (const item of items) {
      for (let i = 0; i < item.qty; i++) queue.push(item);
    }
    if (queue.length === 0) return;

    // Cache barcode PNG embeds per SKU code
    const barcodeCache = new Map<string, Awaited<ReturnType<PDFDocument["embedPng"]>>>();
    if (includeBarcode) {
      for (const item of items) {
        const key = item.barcode.trim() || "SKU-001";
        if (!barcodeCache.has(key)) {
          const pngBytes = renderCode128PngBytes(key, { width: 2, height: 42, displayValue: true });
          barcodeCache.set(key, await doc.embedPng(pngBytes));
        }
      }
    }

    const drawTagInRect = (
      page: ReturnType<PDFDocument["addPage"]>,
      item: MrpSkuItem,
      x: number,
      y: number,
      w: number,
      h: number
    ) => {
      if (showCutLine) {
        page.drawRectangle({
          x,
          y,
          width: w,
          height: h,
          borderWidth: 0.6,
          borderColor: rgb(0.7, 0.75, 0.8),
        });
      }
      const pad = Math.min(8, w * 0.05);
      const topY = y + h - pad - 9;
      page.drawText(brandName.slice(0, 28), {
        x: x + pad,
        y: topY,
        size: h > 100 ? 10 : 7.5,
        font: fontBold,
        color: rgb(0.05, 0.08, 0.14),
      });
      page.drawText(item.name.slice(0, 34), {
        x: x + pad,
        y: topY - (h > 100 ? 13 : 10),
        size: h > 100 ? 8.5 : 6.8,
        font,
        color: rgb(0.15, 0.2, 0.28),
      });
      page.drawText(`MRP: Rs. ${item.mrp}/- (Incl. of all taxes)`, {
        x: x + pad,
        y: topY - (h > 100 ? 27 : 20),
        size: h > 100 ? 9.5 : 7.2,
        font: fontBold,
        color: rgb(0.05, 0.08, 0.14),
      });
      const metaLine = `${dateType}: ${monthYear}   |   Net Qty: ${netQty}`;
      page.drawText(metaLine.slice(0, 44), {
        x: x + pad,
        y: topY - (h > 100 ? 40 : 29),
        size: h > 100 ? 7.5 : 5.8,
        font,
        color: rgb(0.3, 0.35, 0.42),
      });
      if (customerCare.trim()) {
        page.drawText(customerCare.trim().slice(0, 46), {
          x: x + pad,
          y: topY - (h > 100 ? 50 : 37),
          size: 5.5,
          font,
          color: rgb(0.35, 0.4, 0.48),
        });
      }
      if (includeBarcode) {
        const key = item.barcode.trim() || "SKU-001";
        const img = barcodeCache.get(key);
        if (img) {
          const maxBw = w - pad * 2;
          const maxBh = Math.max(18, h * 0.36);
          const scale = Math.min(maxBw / img.width, maxBh / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          page.drawImage(img, {
            x: x + (w - dw) / 2,
            y: y + pad * 0.6,
            width: dw,
            height: dh,
          });
        }
      }
    };

    if (format.startsWith("a4_")) {
      const cols = format === "a4_12" ? 2 : format === "a4_24" ? 3 : 4;
      const rows = format === "a4_12" ? 6 : format === "a4_24" ? 8 : 10;
      const pageW = 595.28;
      const pageH = 841.89;
      const margin = 16;
      const cellW = (pageW - margin * 2) / cols;
      const cellH = (pageH - margin * 2) / rows;

      const slotsTotal = skipFirstSheet + queue.length;
      const numPages = Math.ceil(slotsTotal / (cols * rows));
      let qIdx = 0;

      for (let p = 0; p < numPages; p++) {
        const page = doc.addPage([pageW, pageH]);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const globalSlot = p * (cols * rows) + r * cols + c;
            if (globalSlot < skipFirstSheet) continue;
            if (qIdx >= queue.length) break;
            const x = margin + c * cellW;
            const y = pageH - margin - (r + 1) * cellH;
            drawTagInRect(page, queue[qIdx++], x + 2, y + 2, cellW - 4, cellH - 4);
          }
        }
      }
    } else {
      const size =
        format === "thermal_4x6"
          ? ([288, 432] as [number, number])
          : format === "thermal_3x5"
            ? ([216, 360] as [number, number])
            : ([288, 72] as [number, number]); // 4×1 inch landscape thermal roll
      for (const item of queue) {
        const page = doc.addPage(size);
        drawTagInRect(page, item, 4, 4, size[0] - 8, size[1] - 8);
      }
    }

    const bytes = await doc.save();
    downloadBlob(
      new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
      `mrp-tags-${format}.pdf`
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <h2 className="text-base font-bold text-slate-900">1. Brand &amp; Legal Metrology Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="mrp-brand" className="block text-xs font-semibold text-slate-700 mb-1">Brand name</label>
              <input id="mrp-brand" type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="mrp-datetype" className="block text-xs font-semibold text-slate-700 mb-1">Date label</label>
              <select id="mrp-datetype" value={dateType} onChange={(e) => setDateType(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
                <option value="Mfd./Pkd.">Mfd./Pkd.</option>
                <option value="Mfd.">Mfd.</option>
                <option value="Pkd.">Pkd.</option>
              </select>
            </div>
            <div>
              <label htmlFor="mrp-my" className="block text-xs font-semibold text-slate-700 mb-1">Month / Year</label>
              <input id="mrp-my" type="text" value={monthYear} onChange={(e) => setMonthYear(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="mrp-qty" className="block text-xs font-semibold text-slate-700 mb-1">Net quantity</label>
              <input id="mrp-qty" type="text" value={netQty} onChange={(e) => setNetQty(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="mrp-care" className="block text-xs font-semibold text-slate-700 mb-1">Customer care / email (optional)</label>
              <input id="mrp-care" type="text" value={customerCare} onChange={(e) => setCustomerCare(e.target.value)} placeholder="care@mybrand.in" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">2. SKUs &amp; MRP Stickers</h2>
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  { id: Date.now(), name: "New Product SKU", mrp: "499", barcode: `SKU-${prev.length + 1}`, qty: 12 },
                ])
              }
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add another SKU
            </button>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-600">SKU #{idx + 1}</span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                      className="text-rose-700 text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <div className="sm:col-span-2">
                    <label htmlFor={`sku-name-${item.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">Product / SKU Name</label>
                    <input
                      id={`sku-name-${item.id}`}
                      type="text"
                      value={item.name}
                      onChange={(e) => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, name: e.target.value } : x)))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor={`sku-mrp-${item.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">MRP (₹)</label>
                    <input
                      id={`sku-mrp-${item.id}`}
                      type="text"
                      value={item.mrp}
                      onChange={(e) => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, mrp: e.target.value } : x)))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor={`sku-qty-${item.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">No. of tags</label>
                    <input
                      id={`sku-qty-${item.id}`}
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono"
                    />
                  </div>
                </div>
                <div className="mt-2">
                  <label htmlFor={`sku-code-${item.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">SKU Code (for Code 128 Barcode)</label>
                  <input
                    id={`sku-code-${item.id}`}
                    type="text"
                    value={item.barcode}
                    onChange={(e) => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, barcode: e.target.value } : x)))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <h2 className="text-base font-bold text-slate-900">3. Sheet &amp; Sticker Options</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="mrp-format" className="block text-xs font-semibold text-slate-700 mb-1">Print Format</label>
              <select id="mrp-format" value={format} onChange={(e) => setFormat(e.target.value as FormatOption)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="a4_12">A4 Sheet — 12 per sheet (105×49.5 mm)</option>
                <option value="a4_24">A4 Sheet — 24 per sheet (70×37 mm)</option>
                <option value="a4_40">A4 Sheet — 40 per sheet (52.5×29.7 mm)</option>
                <option value="thermal_4x6">4×6 inch thermal</option>
                <option value="thermal_3x5">3×5 inch thermal</option>
                <option value="thermal_1x4">4×1 inch thermal roll</option>
              </select>
            </div>
            <div>
              <label htmlFor="mrp-skip" className="block text-xs font-semibold text-slate-700 mb-1">Skip used stickers on Sheet 1</label>
              <input id="mrp-skip" type="number" min={0} max={39} value={skipFirstSheet} onChange={(e) => setSkipFirstSheet(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
              <input type="checkbox" checked={includeBarcode} onChange={(e) => setIncludeBarcode(e.target.checked)} className="h-4 w-4 accent-[#f26430]" />
              Include Code 128 SKU barcode
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
              <input type="checkbox" checked={showCutLine} onChange={(e) => setShowCutLine(e.target.checked)} className="h-4 w-4 accent-[#f26430]" />
              Draw cut line around each tag
            </label>
          </div>
        </section>
      </div>

      {/* Live Preview */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Tag className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            Live Sticker Preview
          </h2>

          {items[0] && (
            <div className="rounded-xl bg-white p-5 text-slate-900 border-2 border-dashed border-slate-300 space-y-1">
              <p className="text-sm font-extrabold tracking-tight">{brandName || "BRAND"}</p>
              <p className="text-xs text-slate-700">{items[0].name}</p>
              <p className="text-sm font-extrabold">MRP: ₹{items[0].mrp}/- <span className="text-[11px] font-normal text-slate-500">(Incl. of all taxes)</span></p>
              <p className="text-[11px] text-slate-600">{dateType}: {monthYear} · Net Qty: {netQty}</p>
              {customerCare && <p className="text-[10px] text-slate-500">{customerCare}</p>}
              {includeBarcode && (
                <div className="pt-2 flex justify-center">
                  <canvas
                    ref={previewCanvasRef}
                    aria-label="Code 128 barcode preview"
                    className="max-h-14 w-auto"
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={totalTags === 0}
            onClick={generatePdf}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-5 py-3.5 text-sm font-extrabold text-white hover:bg-[#d95322] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Download {totalTags} tags · {totalPages} page(s)
          </button>
        </div>
      </div>
    </div>
  );
}
