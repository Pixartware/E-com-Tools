"use client";

import { useState, useCallback } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Upload, Scissors, Download, FileCheck2, AlertCircle, Trash2 } from "lucide-react";
import { extractPdfPagesInfo, renderPdfPageToDataUrl } from "@/lib/pdf-client";
import { downloadBlob } from "@/lib/format";

type MarketplaceMode = "auto" | "meesho" | "flipkart" | "amazon" | "custom";
type PrintLayout = "thermal_4x6" | "thermal_3x5" | "a4_4up";
type SortOrder = "original" | "courier" | "sku" | "courier_sku";
type InvoiceMode = "none" | "separate_a4" | "separate_thermal" | "interleaved";

interface UploadedPdf {
  id: string;
  name: string;
  bytes: ArrayBuffer;
  pageCount: number;
  detectedMarketplace: Exclude<MarketplaceMode, "auto" | "custom">;
  previewUrl?: string;
}

interface ParsedPageMeta {
  fileId: string;
  pageIndex: number;
  width: number;
  height: number;
  marketplace: "meesho" | "flipkart" | "amazon";
  isInvoiceOnly: boolean;
  hasEmbeddedInvoice: boolean;
  courier: string;
  sku: string;
  qty: number;
}

function detectMarketplaceFromText(text: string): "meesho" | "flipkart" | "amazon" {
  const lower = text.toLowerCase();
  if (lower.includes("meesho") || lower.includes("valmo") || lower.includes("fashnear")) return "meesho";
  if (lower.includes("flipkart") || lower.includes("ekart") || lower.includes("e-kart")) return "flipkart";
  if (lower.includes("amazon") || lower.includes("easy ship") || lower.includes("ats")) return "amazon";
  return "meesho";
}

function extractCourier(text: string): string {
  const candidates = [
    "Valmo",
    "Shadowfax",
    "Delhivery",
    "XpressBees",
    "Xpressbees",
    "Ekart",
    "Ecom Express",
    "BlueDart",
    "Blue Dart",
    "DTDC",
    "ATS",
    "Amazon Transportation",
    "India Post",
    "Shree Maruti",
  ];
  const lower = text.toLowerCase();
  for (const c of candidates) {
    if (lower.includes(c.toLowerCase())) return c;
  }
  return "Standard";
}

function extractSkuAndQty(text: string): { sku: string; qty: number } {
  const skuMatch =
    text.match(/(?:SKU|Seller SKU|Product SKU)\s*[:\-]?\s*([A-Za-z0-9\-_\/]{2,32})/i) ||
    text.match(/\b([A-Z0-9]{2,6}[-_][A-Z0-9\-_]{2,20})\b/);
  const qtyMatch =
    text.match(/(?:Qty|Quantity)\s*[:\-]?\s*(\d{1,3})\b/i) ||
    text.match(/\bPCS\s*[:\-]?\s*(\d{1,3})\b/i);
  return {
    sku: skuMatch?.[1] ? skuMatch[1].trim() : "UNKNOWN-SKU",
    qty: qtyMatch?.[1] ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1,
  };
}

export function LabelCropperTool() {
  const [files, setFiles] = useState<UploadedPdf[]>([]);
  const [marketplaceMode, setMarketplaceMode] = useState<MarketplaceMode>("auto");
  const [printLayout, setPrintLayout] = useState<PrintLayout>("thermal_4x6");
  const [sortOrder, setSortOrder] = useState<SortOrder>("original");
  const [showSkuStrip, setShowSkuStrip] = useState(true);
  const [invoiceMode, setInvoiceMode] = useState<InvoiceMode>("none");
  const [customBox, setCustomBox] = useState({ top: 4, bottom: 52, left: 4, right: 4 });
  const [processing, setProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleFilesSelected = useCallback(async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage("");
    setStatusMessage("Inspecting uploaded PDF pages…");

    const loaded: UploadedPdf[] = [];
    try {
      for (const file of Array.from(fileList)) {
        if (!file.name.toLowerCase().endsWith(".pdf")) continue;
        const bytes = await file.arrayBuffer();
        const pages = await extractPdfPagesInfo(bytes);
        const firstText = pages[0]?.fullText || "";
        const detected = detectMarketplaceFromText(firstText);
        let previewUrl: string | undefined;
        try {
          const rendered = await renderPdfPageToDataUrl(bytes, 0, 1.0);
          previewUrl = rendered.dataUrl;
        } catch {
          previewUrl = undefined;
        }
        loaded.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          name: file.name,
          bytes,
          pageCount: pages.length,
          detectedMarketplace: detected,
          previewUrl,
        });
      }
      setFiles((prev) => [...prev, ...loaded]);
      setStatusMessage(
        loaded.length > 0
          ? `Added ${loaded.length} PDF file(s) totaling ${loaded.reduce((a, f) => a + f.pageCount, 0)} pages.`
          : "No valid PDF files selected."
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not read PDF file.");
      setStatusMessage("");
    }
  }, []);

  const getCropRect = (
    pageWidth: number,
    pageHeight: number,
    mp: "meesho" | "flipkart" | "amazon",
    isInvoice = false
  ) => {
    if (marketplaceMode === "custom") {
      const left = (customBox.left / 100) * pageWidth;
      const right = pageWidth - (customBox.right / 100) * pageWidth;
      const top = pageHeight - (customBox.top / 100) * pageHeight;
      const bottom = (customBox.bottom / 100) * pageHeight;
      return {
        left: Math.max(0, left),
        bottom: Math.max(0, Math.min(bottom, top - 20)),
        right: Math.min(pageWidth, Math.max(right, left + 20)),
        top: Math.min(pageHeight, top),
      };
    }

    if (isInvoice) {
      // Lower portion for Meesho/Flipkart combined PDFs
      if (mp === "meesho") {
        return { left: 14, bottom: 18, right: pageWidth - 14, top: pageHeight * 0.49 };
      }
      return { left: 16, bottom: 20, right: pageWidth - 16, top: pageHeight * 0.53 };
    }

    if (mp === "meesho") {
      // If already compact thermal size, keep near-full bounds
      if (pageHeight < 500) {
        return { left: 8, bottom: 8, right: pageWidth - 8, top: pageHeight - 8 };
      }
      return {
        left: pageWidth * 0.03,
        bottom: pageHeight * 0.49,
        right: pageWidth * 0.97,
        top: pageHeight * 0.985,
      };
    }

    if (mp === "flipkart") {
      if (pageHeight < 500) {
        return { left: 8, bottom: 8, right: pageWidth - 8, top: pageHeight - 8 };
      }
      return {
        left: pageWidth * 0.16,
        bottom: pageHeight * 0.51,
        right: pageWidth * 0.84,
        top: pageHeight * 0.985,
      };
    }

    // Amazon Easy Ship
    if (pageHeight < 500) {
      return { left: 8, bottom: 8, right: pageWidth - 8, top: pageHeight - 8 };
    }
    return {
      left: pageWidth * 0.04,
      bottom: pageHeight * 0.06,
      right: pageWidth * 0.96,
      top: pageHeight * 0.96,
    };
  };

  const handleProcess = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setErrorMessage("");
    setStatusMessage("Extracting labels and building print-ready PDF…");

    try {
      const sourceDocs = new Map<string, PDFDocument>();
      const items: ParsedPageMeta[] = [];
      const standaloneInvoices: ParsedPageMeta[] = [];

      for (const file of files) {
        const srcDoc = await PDFDocument.load(file.bytes.slice(0));
        sourceDocs.set(file.id, srcDoc);
        const pagesInfo = await extractPdfPagesInfo(file.bytes);

        for (const p of pagesInfo) {
          const mp =
            marketplaceMode === "auto" || marketplaceMode === "custom"
              ? file.detectedMarketplace
              : marketplaceMode;
          const lower = p.fullText.toLowerCase();
          const hasLabelMarkers =
            lower.includes("awb") ||
            lower.includes("tracking") ||
            lower.includes("customer address") ||
            lower.includes("ship to") ||
            lower.includes("return address") ||
            lower.includes("order id") ||
            lower.includes("pickup");
          const isAmazonInvoicePage =
            mp === "amazon" &&
            lower.includes("tax invoice") &&
            !lower.includes("ship to") &&
            !lower.includes("awb");
          const hasEmbeddedInvoice =
            (mp === "meesho" || mp === "flipkart") &&
            lower.includes("tax invoice") &&
            p.height > 650;

          const { sku, qty } = extractSkuAndQty(p.fullText);
          const meta: ParsedPageMeta = {
            fileId: file.id,
            pageIndex: p.pageIndex,
            width: p.width,
            height: p.height,
            marketplace: mp,
            isInvoiceOnly: isAmazonInvoicePage && !hasLabelMarkers,
            hasEmbeddedInvoice,
            courier: extractCourier(p.fullText),
            sku,
            qty,
          };

          if (meta.isInvoiceOnly) {
            standaloneInvoices.push(meta);
          } else {
            items.push(meta);
          }
        }
      }

      if (sortOrder === "courier") {
        items.sort((a, b) => a.courier.localeCompare(b.courier));
      } else if (sortOrder === "sku") {
        items.sort((a, b) => a.sku.localeCompare(b.sku));
      } else if (sortOrder === "courier_sku") {
        items.sort((a, b) =>
          a.courier === b.courier ? a.sku.localeCompare(b.sku) : a.courier.localeCompare(b.courier)
        );
      }

      const outLabelsDoc = await PDFDocument.create();
      const fontBold = await outLabelsDoc.embedFont(StandardFonts.HelveticaBold);
      const outSeparateInvoicesDoc = await PDFDocument.create();

      const targetSize =
        printLayout === "thermal_3x5"
          ? { w: 216, h: 360 }
          : printLayout === "thermal_4x6"
            ? { w: 288, h: 432 }
            : { w: 595.28, h: 841.89 };

      const drawEmbeddedCropped = async (
        targetDoc: PDFDocument,
        targetPage: ReturnType<PDFDocument["addPage"]>,
        meta: ParsedPageMeta,
        boxRect: { left: number; bottom: number; right: number; top: number },
        destX: number,
        destY: number,
        destW: number,
        destH: number,
        withStrip: boolean
      ) => {
        const srcDoc = sourceDocs.get(meta.fileId)!;
        const [embedded] = await targetDoc.embedPages([srcDoc.getPage(meta.pageIndex)], [boxRect]);
        const stripH = withStrip ? 18 : 0;
        const availH = Math.max(20, destH - stripH - 4);
        const cropW = Math.max(10, boxRect.right - boxRect.left);
        const cropH = Math.max(10, boxRect.top - boxRect.bottom);
        const scale = Math.min(destW / cropW, availH / cropH);
        const drawW = cropW * scale;
        const drawH = cropH * scale;
        const offsetX = destX + (destW - drawW) / 2;
        const offsetY = destY + (availH - drawH) / 2;

        targetPage.drawPage(embedded, {
          x: offsetX,
          y: offsetY,
          width: drawW,
          height: drawH,
        });

        if (withStrip) {
          const stripY = destY + destH - stripH;
          const isMulti = meta.qty > 1;
          targetPage.drawRectangle({
            x: destX,
            y: stripY,
            width: destW,
            height: stripH,
            color: isMulti ? rgb(0.06, 0.09, 0.14) : rgb(0.94, 0.96, 0.98),
          });
          const labelStr = `QTY: ${meta.qty}  |  SKU: ${meta.sku.slice(0, 26)}  |  ${meta.courier}`;
          targetPage.drawText(labelStr, {
            x: destX + 6,
            y: stripY + 5,
            size: 7.5,
            font: fontBold,
            color: isMulti ? rgb(1, 1, 1) : rgb(0.08, 0.12, 0.18),
          });
        }
      };

      if (printLayout === "a4_4up") {
        const margin = 16;
        const cellW = (targetSize.w - margin * 3) / 2;
        const cellH = (targetSize.h - margin * 3) / 2;
        for (let i = 0; i < items.length; i += 4) {
          const page = outLabelsDoc.addPage([targetSize.w, targetSize.h]);
          for (let slot = 0; slot < 4 && i + slot < items.length; slot++) {
            const meta = items[i + slot];
            const col = slot % 2;
            const row = Math.floor(slot / 2);
            const x = margin + col * (cellW + margin);
            const y = targetSize.h - margin - (row + 1) * cellH - row * margin;
            const rect = getCropRect(meta.width, meta.height, meta.marketplace, false);
            await drawEmbeddedCropped(
              outLabelsDoc,
              page,
              meta,
              rect,
              x,
              y,
              cellW,
              cellH,
              showSkuStrip
            );
          }
        }
      } else {
        for (const meta of items) {
          const page = outLabelsDoc.addPage([targetSize.w, targetSize.h]);
          const rect = getCropRect(meta.width, meta.height, meta.marketplace, false);
          await drawEmbeddedCropped(
            outLabelsDoc,
            page,
            meta,
            rect,
            8,
            8,
            targetSize.w - 16,
            targetSize.h - 16,
            showSkuStrip
          );

          if (invoiceMode === "interleaved" && meta.hasEmbeddedInvoice) {
            const invPage = outLabelsDoc.addPage([targetSize.w, targetSize.h]);
            const invRect = getCropRect(meta.width, meta.height, meta.marketplace, true);
            await drawEmbeddedCropped(
              outLabelsDoc,
              invPage,
              meta,
              invRect,
              8,
              8,
              targetSize.w - 16,
              targetSize.h - 16,
              false
            );
          }
        }
      }

      if (invoiceMode === "interleaved" && standaloneInvoices.length > 0) {
        for (const invMeta of standaloneInvoices) {
          const invPage = outLabelsDoc.addPage([targetSize.w, targetSize.h]);
          const rect = { left: 10, bottom: 10, right: invMeta.width - 10, top: invMeta.height - 10 };
          await drawEmbeddedCropped(
            outLabelsDoc,
            invPage,
            invMeta,
            rect,
            8,
            8,
            targetSize.w - 16,
            targetSize.h - 16,
            false
          );
        }
      }

      if (invoiceMode === "separate_a4" || invoiceMode === "separate_thermal") {
        const invSources: Array<{ meta: ParsedPageMeta; embeddedCrop: boolean }> = [
          ...items.filter((m) => m.hasEmbeddedInvoice).map((meta) => ({ meta, embeddedCrop: true })),
          ...standaloneInvoices.map((meta) => ({ meta, embeddedCrop: false })),
        ];

        if (invoiceMode === "separate_a4") {
          const w = 595.28;
          const h = 841.89;
          for (let i = 0; i < invSources.length; i += 2) {
            const p = outSeparateInvoicesDoc.addPage([w, h]);
            for (let s = 0; s < 2 && i + s < invSources.length; s++) {
              const { meta, embeddedCrop } = invSources[i + s];
              const rect = embeddedCrop
                ? getCropRect(meta.width, meta.height, meta.marketplace, true)
                : { left: 10, bottom: 10, right: meta.width - 10, top: meta.height - 10 };
              const cellH = (h - 48) / 2;
              const y = s === 0 ? h - 16 - cellH : 16;
              await drawEmbeddedCropped(outSeparateInvoicesDoc, p, meta, rect, 16, y, w - 32, cellH, false);
            }
          }
        } else {
          for (const { meta, embeddedCrop } of invSources) {
            const p = outSeparateInvoicesDoc.addPage([288, 432]);
            const rect = embeddedCrop
              ? getCropRect(meta.width, meta.height, meta.marketplace, true)
              : { left: 10, bottom: 10, right: meta.width - 10, top: meta.height - 10 };
            await drawEmbeddedCropped(outSeparateInvoicesDoc, p, meta, rect, 8, 8, 272, 416, false);
          }
        }
      }

      const labelBytes = await outLabelsDoc.save();
      downloadBlob(
        new Blob([new Uint8Array(labelBytes)], { type: "application/pdf" }),
        `ecom-tools-labels-${printLayout}.pdf`
      );

      if (
        (invoiceMode === "separate_a4" || invoiceMode === "separate_thermal") &&
        outSeparateInvoicesDoc.getPageCount() > 0
      ) {
        const invBytes = await outSeparateInvoicesDoc.save();
        downloadBlob(
          new Blob([new Uint8Array(invBytes)], { type: "application/pdf" }),
          `ecom-tools-invoices.pdf`
        );
      }

      setStatusMessage(
        `Done! Generated ${items.length} cropped label(s) across ${outLabelsDoc.getPageCount()} print page(s).`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to crop labels.");
      setStatusMessage("");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-5">
        {/* Step 1: Drop PDFs */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs card-surface">
          <div className="flex items-center gap-2.5 mb-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f1e26] text-xs font-bold text-white">
              1
            </span>
            <h2 className="text-base font-bold text-slate-900">Upload Shipping Label PDF(s)</h2>
          </div>

          <label
            htmlFor="label-pdf-input"
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-[#f26430] hover:bg-orange-50/30 transition-colors cursor-pointer"
          >
            <Upload className="w-8 h-8 text-[#c2410c] mb-2" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900">
              Click to select PDF files (Meesho, Flipkart, Amazon Easy Ship)
            </span>
            <span className="mt-1 text-xs text-slate-600">
              Multi-file supported · Cropped locally in your browser · Never uploaded
            </span>
            <input
              id="label-pdf-input"
              type="file"
              accept="application/pdf"
              multiple
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="visually-hidden"
            />
          </label>

          {files.length > 0 && (
            <ul className="mt-4 space-y-2">
              {files.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{f.name}</p>
                    <p className="text-xs text-slate-600">
                      {f.pageCount} page(s) · Auto-detected:{" "}
                      <span className="font-bold uppercase text-[#c2410c]">
                        {f.detectedMarketplace}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((item) => item.id !== f.id))}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                    aria-label={`Remove ${f.name}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Step 2: Crop & Print Options */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs card-surface space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f1e26] text-xs font-bold text-white">
              2
            </span>
            <h2 className="text-base font-bold text-slate-900">Marketplace &amp; Thermal Settings</h2>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
              Marketplace Crop Detection
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["auto", "Auto-detect"],
                  ["meesho", "Meesho"],
                  ["flipkart", "Flipkart"],
                  ["amazon", "Amazon Easy Ship"],
                  ["custom", "Custom Crop Box"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMarketplaceMode(id)}
                  aria-pressed={marketplaceMode === id}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                    marketplaceMode === id
                      ? "border-[#f26430] bg-[#f26430] text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {marketplaceMode === "custom" && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-orange-200 bg-orange-50/50 p-3.5">
              {(["top", "bottom", "left", "right"] as const).map((edge) => (
                <div key={edge} className="flex flex-col gap-1">
                  <label htmlFor={`crop-${edge}`} className="text-xs font-bold capitalize text-slate-800">
                    Trim {edge} (%)
                  </label>
                  <input
                    id={`crop-${edge}`}
                    type="number"
                    min={0}
                    max={85}
                    value={customBox[edge]}
                    onChange={(e) =>
                      setCustomBox((prev) => ({
                        ...prev,
                        [edge]: Math.max(0, Math.min(85, Number(e.target.value) || 0)),
                      }))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="print-layout-select" className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Print Paper Size
              </label>
              <select
                id="print-layout-select"
                value={printLayout}
                onChange={(e) => setPrintLayout(e.target.value as PrintLayout)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
              >
                <option value="thermal_4x6">4×6 inch thermal (1 label/page)</option>
                <option value="thermal_3x5">3×5 inch thermal (1 label/page)</option>
                <option value="a4_4up">A4 sheet — 4 labels per page</option>
              </select>
            </div>

            <div>
              <label htmlFor="sort-order-select" className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Sort Labels By
              </label>
              <select
                id="sort-order-select"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
              >
                <option value="original">As in the PDF</option>
                <option value="courier">Courier partner</option>
                <option value="sku">SKU (same products together)</option>
                <option value="courier_sku">Courier, then SKU</option>
              </select>
            </div>

            <div>
              <label htmlFor="tax-invoice-select" className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Tax Invoice Handling
              </label>
              <select
                id="tax-invoice-select"
                value={invoiceMode}
                onChange={(e) => setInvoiceMode(e.target.value as InvoiceMode)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
              >
                <option value="none">No — labels only</option>
                <option value="separate_a4">Separate PDF — A4 (2 per sheet)</option>
                <option value="separate_thermal">Separate PDF — 4×6 thermal</option>
                <option value="interleaved">Right after each label (same PDF)</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 cursor-pointer w-full">
                <input
                  type="checkbox"
                  checked={showSkuStrip}
                  onChange={(e) => setShowSkuStrip(e.target.checked)}
                  className="h-4 w-4 accent-[#f26430]"
                />
                <span>Print SKU &amp; Qty strip on top (Qty &gt; 1 highlighted)</span>
              </label>
            </div>
          </div>
        </section>
      </div>

      {/* Right Summary & Live Preview */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-2xl border border-slate-800 bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Scissors className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              Print Output Summary
            </h2>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
              100% Free
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Uploaded PDFs</dt>
              <dd className="text-xl font-extrabold mt-0.5">{files.length}</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Total Pages</dt>
              <dd className="text-xl font-extrabold mt-0.5">
                {files.reduce((sum, f) => sum + f.pageCount, 0)}
              </dd>
            </div>
          </dl>

          {files[0]?.previewUrl && (
            <div className="rounded-xl bg-white p-3 text-slate-900">
              <p className="text-xs font-bold text-slate-600 mb-2">
                Page 1 Reference Preview ({files[0].name})
              </p>
              <div className="relative mx-auto max-h-64 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={files[0].previewUrl}
                  alt="First uploaded label page preview"
                  className="max-h-64 w-auto object-contain"
                />
                {marketplaceMode === "custom" && (
                  <div
                    className="pointer-events-none absolute border-2 border-[#f26430] bg-[#f26430]/10"
                    style={{
                      top: `${customBox.top}%`,
                      bottom: `${customBox.bottom}%`,
                      left: `${customBox.left}%`,
                      right: `${customBox.right}%`,
                    }}
                  />
                )}
              </div>
            </div>
          )}

          {errorMessage && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusMessage && (
            <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs text-emerald-200">
              <FileCheck2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          <button
            type="button"
            disabled={files.length === 0 || processing}
            onClick={handleProcess}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-5 py-3.5 text-sm font-extrabold text-white shadow-lg hover:bg-[#d95322] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {processing ? "Cropping labels…" : "Crop & Download Print PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
