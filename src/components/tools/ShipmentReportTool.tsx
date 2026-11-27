"use client";

import { useEffect, useState, useMemo } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Upload, FileSpreadsheet, Download, Trash2, ClipboardList } from "lucide-react";
import { extractPdfPagesInfo } from "@/lib/pdf-client";
import { downloadBlob } from "@/lib/format";

interface ShipmentRow {
  orderId: string;
  awb: string;
  marketplace: string;
  courier: string;
  sku: string;
  qty: number;
  payment: string;
}

function normalizeKey(k: string): string {
  return k.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function pickField(obj: Record<string, unknown>, candidates: string[]): string {
  const entries = Object.entries(obj);
  for (const cand of candidates) {
    const found = entries.find(([k]) => normalizeKey(k).includes(cand));
    if (found && found[1] !== undefined && found[1] !== null) {
      const val = String(found[1]).trim();
      if (val) return val;
    }
  }
  return "";
}

function mapRecordToShipment(obj: Record<string, unknown>, filename: string): ShipmentRow | null {
  const orderId = pickField(obj, ["suborder", "orderid", "orderitem", "amazonorderid", "orderno"]);
  const sku = pickField(obj, ["sku", "msku", "sellersku", "fsn", "asin", "productname"]);
  if (!orderId && !sku) return null;

  const awb = pickField(obj, ["awb", "tracking", "waybill", "shipmentid"]);
  const courier = pickField(obj, ["courier", "carrier", "logistics"]) || "Marketplace";
  const qtyRaw = pickField(obj, ["qty", "quantity", "units"]);
  const payment = pickField(obj, ["payment", "cod", "mode", "type"]) || "—";

  const lowerName = filename.toLowerCase();
  const marketplace = lowerName.includes("meesho")
    ? "Meesho"
    : lowerName.includes("flipkart")
      ? "Flipkart"
      : lowerName.includes("amazon")
        ? "Amazon"
        : "Marketplace";

  return {
    orderId: orderId || "—",
    awb: awb || "—",
    marketplace,
    courier,
    sku: sku || "UNKNOWN-SKU",
    qty: Math.max(1, parseInt(qtyRaw, 10) || 1),
    payment,
  };
}

export function ShipmentReportTool() {
  const [businessName, setBusinessName] = useState("");
  const [handoverDate, setHandoverDate] = useState("2026-01-01");
  useEffect(() => {
    const id = setTimeout(() => {
      setHandoverDate(new Date().toISOString().slice(0, 10));
    }, 0);
    return () => clearTimeout(id);
  }, []);
  const [rows, setRows] = useState<ShipmentRow[]>([]);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLoading(true);
    const newRows: ShipmentRow[] = [];
    const addedFiles: string[] = [];

    try {
      for (const file of Array.from(fileList)) {
        const lower = file.name.toLowerCase();
        addedFiles.push(file.name);

        if (lower.endsWith(".csv") || lower.endsWith(".txt") || lower.endsWith(".tsv")) {
          const text = await file.text();
          const parsed = Papa.parse<Record<string, unknown>>(text, {
            header: true,
            skipEmptyLines: true,
          });
          for (const rec of parsed.data) {
            const row = mapRecordToShipment(rec, file.name);
            if (row) newRows.push(row);
          }
        } else if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
          const buf = await file.arrayBuffer();
          const wb = XLSX.read(buf, { type: "array" });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
          for (const rec of json) {
            const row = mapRecordToShipment(rec, file.name);
            if (row) newRows.push(row);
          }
        } else if (lower.endsWith(".pdf")) {
          const buf = await file.arrayBuffer();
          const pages = await extractPdfPagesInfo(buf);
          for (const p of pages) {
            const txt = p.fullText;
            const orderMatch = txt.match(/(?:Order\s*(?:ID|No\.?)|Sub\s*Order)\s*[:#-]?\s*([A-Za-z0-9\-_]{6,25})/i);
            const awbMatch = txt.match(/(?:AWB|Tracking\s*ID)\s*[:#-]?\s*([A-Za-z0-9\-]{6,26})/i);
            const skuMatch = txt.match(/(?:SKU)\s*[:\-]?\s*([A-Za-z0-9\-_\/]{2,28})/i);
            const qtyMatch = txt.match(/(?:Qty|Quantity)\s*[:\-]?\s*(\d{1,3})/i);
            const mp = txt.toLowerCase().includes("meesho")
              ? "Meesho"
              : txt.toLowerCase().includes("flipkart")
                ? "Flipkart"
                : txt.toLowerCase().includes("amazon")
                  ? "Amazon"
                  : "PDF Label";
            if (orderMatch || awbMatch || skuMatch) {
              newRows.push({
                orderId: orderMatch?.[1] || `PAGE-${p.pageIndex + 1}`,
                awb: awbMatch?.[1] || "—",
                marketplace: mp,
                courier: txt.toLowerCase().includes("valmo")
                  ? "Valmo"
                  : txt.toLowerCase().includes("delhivery")
                    ? "Delhivery"
                    : txt.toLowerCase().includes("ekart")
                      ? "Ekart"
                      : "Standard",
                sku: skuMatch?.[1] || "UNKNOWN-SKU",
                qty: qtyMatch?.[1] ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1,
                payment: txt.toLowerCase().includes("cod") ? "COD" : "Prepaid",
              });
            }
          }
        }
      }

      setRows((prev) => [...prev, ...newRows]);
      setFileNames((prev) => [...prev, ...addedFiles]);
    } finally {
      setLoading(false);
    }
  };

  const skuSummary = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rows) {
      map.set(r.sku, (map.get(r.sku) || 0) + r.qty);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const exportHandoverPdf = async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

    let page = doc.addPage([595.28, 841.89]);
    let y = 800;

    const drawHeader = () => {
      page.drawText(`${businessName || "E-com Tools"} — Daily Shipment Handover Report`, {
        x: 36,
        y,
        size: 14,
        font: fontBold,
        color: rgb(0.06, 0.12, 0.16),
      });
      y -= 18;
      page.drawText(
        `Handover Date: ${handoverDate}   |   Total Shipments: ${rows.length}   |   Total Units: ${rows.reduce((s, r) => s + r.qty, 0)}`,
        { x: 36, y, size: 9.5, font, color: rgb(0.28, 0.35, 0.42) }
      );
      y -= 16;
      page.drawRectangle({ x: 36, y: y - 4, width: 523, height: 18, color: rgb(0.06, 0.12, 0.16) });
      page.drawText("#   Order ID             AWB / Tracking        Courier      SKU                     Qty", {
        x: 42,
        y: y + 1,
        size: 8.5,
        font: fontBold,
        color: rgb(1, 1, 1),
      });
      y -= 20;
    };

    drawHeader();

    rows.forEach((row, idx) => {
      if (y < 60) {
        page = doc.addPage([595.28, 841.89]);
        y = 800;
        drawHeader();
      }
      const line = `${String(idx + 1).padEnd(4)}${row.orderId.slice(0, 18).padEnd(20)}${row.awb.slice(0, 19).padEnd(21)}${row.courier.slice(0, 12).padEnd(13)}${row.sku.slice(0, 22).padEnd(24)}${row.qty}`;
      page.drawText(line, { x: 42, y, size: 8, font, color: rgb(0.1, 0.15, 0.2) });
      y -= 14;
    });

    if (y < 90) {
      page = doc.addPage([595.28, 841.89]);
      y = 780;
    }
    y -= 18;
    page.drawText("Pickup Executive Name & Sign: ________________________    Date/Time: ______________", {
      x: 36,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0.1, 0.15, 0.2),
    });

    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), `handover-${handoverDate}.pdf`);
  };

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(rows);
    const ws2 = XLSX.utils.json_to_sheet(skuSummary.map(([sku, qty]) => ({ SKU: sku, TotalQty: qty })));
    XLSX.utils.book_append_sheet(wb, ws1, "Shipments");
    XLSX.utils.book_append_sheet(wb, ws2, "SKU Picklist");
    XLSX.writeFile(wb, `shipment-report-${handoverDate}.xlsx`);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-8 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ship-date" className="block text-sm font-semibold text-slate-800 mb-1">
                Handover date
              </label>
              <input
                id="ship-date"
                type="date"
                value={handoverDate}
                onChange={(e) => setHandoverDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ship-biz" className="block text-sm font-semibold text-slate-800 mb-1">
                Your business name (optional)
              </label>
              <input
                id="ship-biz"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Shreeji Enterprises"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label
            htmlFor="manifest-upload"
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-[#f26430] cursor-pointer"
          >
            <Upload className="w-8 h-8 text-[#c2410c] mb-2" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900">
              {loading ? "Reading manifests…" : "Drop CSV, Excel (.xlsx), TXT, or Label PDFs"}
            </span>
            <span className="text-xs text-slate-600 mt-1">
              Combine Amazon, Flipkart &amp; Meesho orders into one dispatch sheet
            </span>
            <input
              id="manifest-upload"
              type="file"
              multiple
              accept=".csv,.xlsx,.xls,.txt,.tsv,.pdf"
              onChange={(e) => handleFiles(e.target.files)}
              className="visually-hidden"
            />
          </label>

          {fileNames.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>Files loaded: {fileNames.join(", ")}</span>
              <button
                type="button"
                onClick={() => {
                  setRows([]);
                  setFileNames([]);
                }}
                className="inline-flex items-center gap-1 font-semibold text-rose-700 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Clear all
              </button>
            </div>
          )}
        </section>

        {rows.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
            <h2 id="shipment-table-caption" className="text-base font-bold text-slate-900 mb-3">
              Consolidated Shipment List ({rows.length} orders)
            </h2>
            <div tabIndex={0} role="region" aria-labelledby="shipment-table-caption" className="table-region rounded-xl border border-slate-200">
              <table className="text-left text-xs sm:text-sm">
                <thead className="bg-slate-100 text-slate-800 font-bold">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Order ID</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">AWB / Tracking</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Channel</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Courier</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">SKU</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.slice(0, 200).map((r, idx) => (
                    <tr key={`${r.orderId}-${idx}`}>
                      <th scope="row" className="px-3 py-2 font-mono text-xs text-slate-900">{r.orderId}</th>
                      <td className="px-3 py-2 font-mono text-xs text-slate-700">{r.awb}</td>
                      <td className="px-3 py-2">{r.marketplace}</td>
                      <td className="px-3 py-2">{r.courier}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">{r.sku}</td>
                      <td className="px-3 py-2 font-bold">{r.qty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <div className="lg:col-span-4 space-y-5">
        <div className="sticky top-24 rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            Handover &amp; Picklist
          </h2>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Shipments</dt>
              <dd className="text-xl font-extrabold">{rows.length}</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Total Units</dt>
              <dd className="text-xl font-extrabold">{rows.reduce((s, r) => s + r.qty, 0)}</dd>
            </div>
          </dl>

          {skuSummary.length > 0 && (
            <div className="rounded-xl bg-white/5 p-3 max-h-56 overflow-y-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Warehouse Picklist ({skuSummary.length} SKUs)
              </p>
              <ul className="space-y-1.5 text-xs">
                {skuSummary.map(([sku, qty]) => (
                  <li key={sku} className="flex justify-between gap-2">
                    <span className="truncate text-slate-200">{sku}</span>
                    <span className="font-bold text-[#ff8559] shrink-0">×{qty}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={rows.length === 0}
              onClick={exportHandoverPdf}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-4 py-3 text-sm font-bold text-white hover:bg-[#d95322] disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download Handover PDF
            </button>
            <button
              type="button"
              disabled={rows.length === 0}
              onClick={exportExcel}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/15 disabled:opacity-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              Export Excel (.xlsx)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
