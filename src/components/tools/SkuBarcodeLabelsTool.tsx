"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Barcode, Download } from "lucide-react";
import { renderCode128PngBytes } from "@/lib/pdf-client";
import { downloadBlob } from "@/lib/format";

interface BarcodeLine {
  sku: string;
  name: string;
  qty: number;
}

const DEFAULT_LINES = `KRT-RED-M, Red Floral Kurti (M), 6
KRT-RED-L, Red Floral Kurti (L), 8
KRT-BLU-M, Blue Cotton Kurti (M), 6`;

export function SkuBarcodeLabelsTool() {
  const [rawText, setRawText] = useState(DEFAULT_LINES);
  const [defaultQty, setDefaultQty] = useState(1);
  const [sheetType, setSheetType] = useState<"a4_24" | "a4_40" | "roll_4x1" | "roll_2x1">("a4_24");
  const [showName, setShowName] = useState(true);
  const [showCutLine, setShowCutLine] = useState(true);

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const draft = window.localStorage.getItem("ecom_tools_barcode_draft");
        if (draft) {
          setRawText(draft);
          window.localStorage.removeItem("ecom_tools_barcode_draft");
        }
      } catch {
        // Ignore storage access errors
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const parsedLines = useMemo<BarcodeLine[]>(() => {
    return rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(/[\t,|;]+/).map((p) => p.trim());
        const sku = parts[0] || "SKU-001";
        let name = "";
        let qty = defaultQty;
        if (parts.length === 2) {
          if (/^\d+$/.test(parts[1])) qty = Math.max(1, parseInt(parts[1], 10));
          else name = parts[1];
        } else if (parts.length >= 3) {
          name = parts[1];
          qty = Math.max(1, parseInt(parts[2], 10) || defaultQty);
        }
        return { sku, name, qty };
      });
  }, [rawText, defaultQty]);

  const totalLabels = useMemo(
    () => parsedLines.reduce((sum, l) => sum + l.qty, 0),
    [parsedLines]
  );

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const firstSku = parsedLines[0]?.sku || "";

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !firstSku) return;
    try {
      JsBarcode(canvas, firstSku, {
        format: "CODE128",
        width: 2,
        height: 44,
        displayValue: true,
        fontSize: 13,
        margin: 4,
        background: "#ffffff",
        lineColor: "#000000",
      });
    } catch {
      // Ignore invalid characters while typing
    }
  }, [firstSku]);

  const exportPdf = async () => {
    if (parsedLines.length === 0) return;
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.HelveticaBold);

    const queue: BarcodeLine[] = [];
    for (const item of parsedLines) {
      for (let i = 0; i < item.qty; i++) queue.push(item);
    }

    const cache = new Map<string, Awaited<ReturnType<PDFDocument["embedPng"]>>>();
    for (const item of parsedLines) {
      if (!cache.has(item.sku)) {
        const bytes = renderCode128PngBytes(item.sku, { width: 2, height: 46, displayValue: true });
        cache.set(item.sku, await doc.embedPng(bytes));
      }
    }

    const drawCell = (
      page: ReturnType<PDFDocument["addPage"]>,
      item: BarcodeLine,
      x: number,
      y: number,
      w: number,
      h: number
    ) => {
      if (showCutLine) {
        page.drawRectangle({ x, y, width: w, height: h, borderWidth: 0.5, borderColor: rgb(0.75, 0.78, 0.82) });
      }
      const pad = 6;
      let bodyH = h - pad * 2;
      if (showName && item.name) {
        page.drawText(item.name.slice(0, 32), {
          x: x + pad,
          y: y + h - pad - 8,
          size: 7,
          font,
          color: rgb(0.1, 0.14, 0.2),
        });
        bodyH -= 12;
      }
      const img = cache.get(item.sku)!;
      const scale = Math.min((w - pad * 2) / img.width, bodyH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      page.drawImage(img, {
        x: x + (w - dw) / 2,
        y: y + (bodyH - dh) / 2 + pad * 0.6,
        width: dw,
        height: dh,
      });
    };

    if (sheetType === "a4_24" || sheetType === "a4_40") {
      const cols = sheetType === "a4_24" ? 3 : 4;
      const rows = sheetType === "a4_24" ? 8 : 10;
      const w = 595.28;
      const h = 841.89;
      const m = 16;
      const cw = (w - m * 2) / cols;
      const ch = (h - m * 2) / rows;
      let idx = 0;
      while (idx < queue.length) {
        const page = doc.addPage([w, h]);
        for (let r = 0; r < rows && idx < queue.length; r++) {
          for (let c = 0; c < cols && idx < queue.length; c++) {
            drawCell(page, queue[idx++], m + c * cw + 2, h - m - (r + 1) * ch + 2, cw - 4, ch - 4);
          }
        }
      }
    } else {
      const size: [number, number] = sheetType === "roll_4x1" ? [288, 72] : [144, 72];
      for (const item of queue) {
        const page = doc.addPage(size);
        drawCell(page, item, 4, 4, size[0] - 8, size[1] - 8);
      }
    }

    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), `sku-barcodes-${sheetType}.pdf`);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <div>
            <label htmlFor="sku-bulk-input" className="block text-sm font-bold text-slate-900 mb-1">
              Paste SKUs from Excel or Google Sheets (`SKU, Product Name, Labels`)
            </label>
            <textarea
              id="sku-bulk-input"
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs text-slate-900"
              placeholder="KRT-BLK-M, Black Kurti M, 10"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sku-def-qty" className="block text-xs font-semibold text-slate-700 mb-1">
                Default labels per SKU (when omitted)
              </label>
              <input
                id="sku-def-qty"
                type="number"
                min={1}
                value={defaultQty}
                onChange={(e) => setDefaultQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="sku-format" className="block text-xs font-semibold text-slate-700 mb-1">
                Label Paper Format
              </label>
              <select
                id="sku-format"
                value={sheetType}
                onChange={(e) => setSheetType(e.target.value as typeof sheetType)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="a4_24">A4 Sheet — 24 per page</option>
                <option value="a4_40">A4 Sheet — 40 per page</option>
                <option value="roll_4x1">4×1 inch (100×25 mm) thermal roll</option>
                <option value="roll_2x1">2×1 inch (50×25 mm) thermal roll</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-sm">
            <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
              <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} className="h-4 w-4 accent-[#f26430]" />
              Print product name above barcode
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
              <input type="checkbox" checked={showCutLine} onChange={(e) => setShowCutLine(e.target.checked)} className="h-4 w-4 accent-[#f26430]" />
              Cut line around each label
            </label>
          </div>
        </section>
      </div>

      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Barcode className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            Code 128 Label Preview
          </h2>

          {parsedLines[0] && (
            <div className="rounded-xl bg-white p-5 text-center text-slate-900">
              {showName && parsedLines[0].name && (
                <p className="text-xs font-bold text-slate-800 mb-1">{parsedLines[0].name}</p>
              )}
              <canvas
                ref={previewCanvasRef}
                aria-label={`Barcode for ${parsedLines[0].sku}`}
                className="mx-auto max-h-20 w-auto"
              />
            </div>
          )}

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Unique SKUs</dt>
              <dd className="text-xl font-extrabold">{parsedLines.length}</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Total Labels</dt>
              <dd className="text-xl font-extrabold">{totalLabels}</dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={totalLabels === 0}
            onClick={exportPdf}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-5 py-3.5 text-sm font-extrabold text-white hover:bg-[#d95322] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Download {totalLabels} barcode labels
          </button>
        </div>
      </div>
    </div>
  );
}
