"use client";

import { useEffect, useMemo, useState } from "react";
import JSZip from "jszip";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Upload, FileSpreadsheet, AlertTriangle, TrendingUp, Trash2, Sparkles } from "lucide-react";
import { formatINR } from "@/lib/format";

interface SettlementTxn {
  orderId: string;
  sku: string;
  qty: number;
  status: "Delivered" | "Customer Return" | "RTO" | "Adjustment";
  grossSale: number;
  marketplaceFees: number;
  netPayout: number;
  source: string;
}

interface SkuCostEntry {
  cogs: number;
  packing: number;
}

const COST_STORAGE_KEY = "ecom_tools_sku_costs_v1";

function toNum(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const cleaned = String(v ?? "").replace(/[₹,\s]/g, "");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function findCol(row: Record<string, unknown>, keys: string[]): unknown {
  const entries = Object.entries(row);
  for (const k of keys) {
    const match = entries.find(([col]) =>
      col.toLowerCase().replace(/[^a-z0-9]/g, "").includes(k)
    );
    if (match && match[1] !== undefined && match[1] !== "") return match[1];
  }
  return undefined;
}

function classifyStatus(raw: string): SettlementTxn["status"] {
  const s = raw.toLowerCase();
  if (s.includes("rto") || s.includes("courier return") || s.includes("undelivered")) return "RTO";
  if (s.includes("return") || s.includes("refund") || s.includes("reverse")) return "Customer Return";
  if (s.includes("adjust") || s.includes("penalty") || s.includes("claim")) return "Adjustment";
  return "Delivered";
}

function mapRowToTxn(row: Record<string, unknown>, source: string): SettlementTxn | null {
  const orderId = String(
    findCol(row, ["suborder", "orderitemid", "orderid", "orderno"]) ?? ""
  ).trim();
  const sku = String(
    findCol(row, ["sku", "suppliersku", "sellersku", "msku", "fsn", "productname"]) ?? ""
  ).trim();

  const net = toNum(
    findCol(row, [
      "finalsettlement",
      "netsettlement",
      "netpayout",
      "banksettlement",
      "settlementamount",
      "total",
      "amount",
    ])
  );
  const gross = toNum(
    findCol(row, [
      "totalsale",
      "ordervalue",
      "invoiceamount",
      "sellingprice",
      "productcharges",
      "gross",
    ])
  );
  const feeCol = toNum(
    findCol(row, ["totalmarketplacefee", "marketplacefee", "commission", "shippingfee", "deduction"])
  );

  if (!orderId && !sku && net === 0 && gross === 0) return null;

  const statusRaw = String(
    findCol(row, ["orderstatus", "liveorderstatus", "type", "transactiontype", "reason", "status"]) ??
      (net < 0 ? "Customer Return" : "Delivered")
  );
  const status = classifyStatus(statusRaw);
  const qty = Math.max(1, Math.round(toNum(findCol(row, ["qty", "quantity"])) || 1));
  const fees = feeCol !== 0 ? Math.abs(feeCol) : Math.max(0, gross - net);

  return {
    orderId: orderId || `TXN-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    sku: sku || "UNMAPPED-SKU",
    qty,
    status,
    grossSale: gross,
    marketplaceFees: fees,
    netPayout: net !== 0 ? net : gross - fees,
    source,
  };
}

export function PaymentReconciliationTool() {
  const [txns, setTxns] = useState<SettlementTxn[]>([]);
  const [skuCosts, setSkuCosts] = useState<Record<string, SkuCostEntry>>({});
  const [loadedFiles, setLoadedFiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(COST_STORAGE_KEY);
        if (raw) setSkuCosts(JSON.parse(raw));
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const updateCost = (sku: string, field: "cogs" | "packing", val: number) => {
    setSkuCosts((prev) => {
      const next = {
        ...prev,
        [sku]: { cogs: prev[sku]?.cogs ?? 0, packing: prev[sku]?.packing ?? 12, [field]: Math.max(0, val) },
      };
      try {
        window.localStorage.setItem(COST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const parseBuffer = async (name: string, buf: ArrayBuffer): Promise<SettlementTxn[]> => {
    const lower = name.toLowerCase();
    const out: SettlementTxn[] = [];

    if (lower.endsWith(".zip")) {
      const zip = await JSZip.loadAsync(buf);
      for (const [entryName, entry] of Object.entries(zip.files)) {
        if (entry.dir) continue;
        if (/\.(csv|xlsx|xls|tsv)$/i.test(entryName)) {
          const innerBuf = await entry.async("arraybuffer");
          const sub = await parseBuffer(entryName, innerBuf);
          out.push(...sub);
        }
      }
      return out;
    }

    if (lower.endsWith(".csv") || lower.endsWith(".tsv") || lower.endsWith(".txt")) {
      const text = new TextDecoder("utf-8").decode(buf);
      const parsed = Papa.parse<Record<string, unknown>>(text, {
        header: true,
        skipEmptyLines: true,
      });
      for (const row of parsed.data) {
        const mapped = mapRowToTxn(row, name);
        if (mapped) out.push(mapped);
      }
      return out;
    }

    if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
      const wb = XLSX.read(buf, { type: "array" });
      for (const sheetName of wb.SheetNames) {
        const sheet = wb.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
        for (const row of json) {
          const mapped = mapRowToTxn(row, `${name}:${sheetName}`);
          if (mapped) out.push(mapped);
        }
      }
    }
    return out;
  };

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLoading(true);
    try {
      const collected: SettlementTxn[] = [];
      const names: string[] = [];
      for (const file of Array.from(fileList)) {
        names.push(file.name);
        const buf = await file.arrayBuffer();
        const rows = await parseBuffer(file.name, buf);
        collected.push(...rows);
      }
      setTxns((prev) => [...prev, ...collected]);
      setLoadedFiles((prev) => [...prev, ...names]);
    } finally {
      setLoading(false);
    }
  };

  const loadSample = () => {
    const sample: SettlementTxn[] = [
      { orderId: "MS-90121", sku: "KRT-FLR-M", qty: 1, status: "Delivered", grossSale: 499, marketplaceFees: 95, netPayout: 404, source: "Sample" },
      { orderId: "MS-90122", sku: "KRT-FLR-M", qty: 1, status: "Delivered", grossSale: 499, marketplaceFees: 95, netPayout: 404, source: "Sample" },
      { orderId: "MS-90123", sku: "KRT-FLR-M", qty: 1, status: "Customer Return", grossSale: 499, marketplaceFees: 145, netPayout: -145, source: "Sample" },
      { orderId: "MS-90124", sku: "KRT-FLR-M", qty: 1, status: "RTO", grossSale: 499, marketplaceFees: 0, netPayout: 0, source: "Sample" },
      { orderId: "FK-44101", sku: "SAR-SLK-RED", qty: 1, status: "Delivered", grossSale: 899, marketplaceFees: 215, netPayout: 684, source: "Sample" },
      { orderId: "FK-44102", sku: "SAR-SLK-RED", qty: 1, status: "Delivered", grossSale: 899, marketplaceFees: 215, netPayout: 684, source: "Sample" },
      { orderId: "AMZ-77801", sku: "BED-CTN-KNG", qty: 2, status: "Delivered", grossSale: 1398, marketplaceFees: 340, netPayout: 1058, source: "Sample" },
    ];
    setTxns(sample);
    setLoadedFiles(["Sample Marketplace Settlement"]);
    setSkuCosts((prev) => ({
      "KRT-FLR-M": prev["KRT-FLR-M"] ?? { cogs: 210, packing: 12 },
      "SAR-SLK-RED": prev["SAR-SLK-RED"] ?? { cogs: 360, packing: 15 },
      "BED-CTN-KNG": prev["BED-CTN-KNG"] ?? { cogs: 340, packing: 20 },
    }));
  };

  const skuBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        sku: string;
        delivered: number;
        returns: number;
        rto: number;
        gross: number;
        fees: number;
        payout: number;
      }
    >();

    for (const t of txns) {
      const curr = map.get(t.sku) || {
        sku: t.sku,
        delivered: 0,
        returns: 0,
        rto: 0,
        gross: 0,
        fees: 0,
        payout: 0,
      };
      if (t.status === "Delivered") curr.delivered += t.qty;
      else if (t.status === "Customer Return") curr.returns += t.qty;
      else if (t.status === "RTO") curr.rto += t.qty;
      curr.gross += t.grossSale;
      curr.fees += t.marketplaceFees;
      curr.payout += t.netPayout;
      map.set(t.sku, curr);
    }

    return Array.from(map.values()).map((row) => {
      const cost = skuCosts[row.sku] || { cogs: 0, packing: 12 };
      const shippedUnits = row.delivered + row.returns + row.rto;
      // Assume COGS lost on delivered + unrecoverable packing on all shipped units
      const totalCogs = row.delivered * cost.cogs;
      const totalPacking = shippedUnits * cost.packing;
      const netProfit = row.payout - totalCogs - totalPacking;
      const returnRate = shippedUnits > 0 ? ((row.returns + row.rto) / shippedUnits) * 100 : 0;
      return { ...row, cost, totalCogs, totalPacking, netProfit, returnRate };
    });
  }, [txns, skuCosts]);

  const totals = useMemo(() => {
    return skuBreakdown.reduce(
      (acc, r) => ({
        payout: acc.payout + r.payout,
        fees: acc.fees + r.fees,
        cogs: acc.cogs + r.totalCogs + r.totalPacking,
        profit: acc.profit + r.netProfit,
        delivered: acc.delivered + r.delivered,
        returns: acc.returns + r.returns + r.rto,
      }),
      { payout: 0, fees: 0, cogs: 0, profit: 0, delivered: 0, returns: 0 }
    );
  }, [skuBreakdown]);

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        skuBreakdown.map((r) => ({
          SKU: r.sku,
          Delivered: r.delivered,
          CustomerReturns: r.returns,
          RTO: r.rto,
          "Return+RTO %": Number(r.returnRate.toFixed(1)),
          NetBankPayout: Number(r.payout.toFixed(2)),
          UnitCOGS: r.cost.cogs,
          UnitPacking: r.cost.packing,
          NetProfit: Number(r.netProfit.toFixed(2)),
        }))
      ),
      "SKU Profit"
    );
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txns), "All Transactions");
    XLSX.writeFile(wb, "payment-reconciliation.xlsx");
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Upload Marketplace Payment Files</h2>
            <p className="text-xs text-slate-600">
              Supports Meesho Payment ZIP/XLSX, Flipkart Settlement XLSX, Amazon Settlement CSV/TSV — processed 100% locally.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadSample}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              Load Sample Data
            </button>
            {txns.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTxns([]);
                  setLoadedFiles([]);
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Clear
              </button>
            )}
          </div>
        </div>

        <label
          htmlFor="reco-upload"
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-[#f26430] cursor-pointer"
        >
          <Upload className="w-8 h-8 text-[#c2410c] mb-2" aria-hidden="true" />
          <span className="text-sm font-bold text-slate-900">
            {loading ? "Parsing settlement sheets…" : "Drop Payment ZIP, XLSX, CSV, or TSV files"}
          </span>
          <span className="text-xs text-slate-600 mt-1">
            {loadedFiles.length > 0 ? `Loaded: ${loadedFiles.join(", ")}` : "Your SKU costs save automatically in browser localStorage"}
          </span>
          <input
            id="reco-upload"
            type="file"
            multiple
            accept=".zip,.xlsx,.xls,.csv,.tsv,.txt"
            onChange={(e) => handleUpload(e.target.files)}
            className="visually-hidden"
          />
        </label>
      </section>

      {txns.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#0f1e26] p-4 text-white">
              <p className="text-xs text-slate-400">Net Bank Payout</p>
              <p className="text-2xl font-extrabold mt-1">{formatINR(totals.payout)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 card-surface">
              <p className="text-xs text-slate-500">Product + Packing Cost</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{formatINR(totals.cogs)}</p>
            </div>
            <div className={`rounded-2xl border p-4 ${totals.profit >= 0 ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"}`}>
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" /> True Net Profit
              </p>
              <p className={`text-2xl font-extrabold mt-1 ${totals.profit >= 0 ? "text-emerald-800" : "text-rose-800"}`}>
                {formatINR(totals.profit)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 card-surface">
              <p className="text-xs text-slate-500">Delivered vs Returns/RTO</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {totals.delivered} <span className="text-sm font-semibold text-rose-700">/ {totals.returns} ret</span>
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="reco-sku-caption" className="text-base font-bold text-slate-900">
                SKU-Wise Profit &amp; Cost Sheet (Edit Purchase &amp; Packing Costs)
              </h2>
              <button
                type="button"
                onClick={exportExcel}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f1e26] px-4 py-2 text-xs font-bold text-white hover:bg-[#182c37] cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                Export Reconciliation Excel
              </button>
            </div>

            <div tabIndex={0} role="region" aria-labelledby="reco-sku-caption" className="table-region rounded-xl border border-slate-200">
              <table className="text-left text-xs sm:text-sm">
                <thead className="bg-slate-100 text-slate-800 font-bold">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">SKU</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Delivered</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Ret / RTO</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Bank Payout</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Unit Cost ₹</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Packing ₹</th>
                    <th scope="col" className="px-3 py-2.5 border-b border-slate-200">Net Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {skuBreakdown.map((row) => (
                    <tr key={row.sku}>
                      <th scope="row" className="px-3 py-2.5 font-mono font-bold text-slate-900">
                        {row.sku}
                        {row.returnRate > 20 && (
                          <span className="ml-2 inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            {row.returnRate.toFixed(0)}% ret
                          </span>
                        )}
                      </th>
                      <td className="px-3 py-2.5">{row.delivered}</td>
                      <td className="px-3 py-2.5 text-rose-700">{row.returns} / {row.rto}</td>
                      <td className="px-3 py-2.5 font-mono">{formatINR(row.payout)}</td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Purchase cost for ${row.sku}`}
                          value={row.cost.cogs}
                          onChange={(e) => updateCost(row.sku, "cogs", Number(e.target.value) || 0)}
                          className="w-20 rounded-lg border border-slate-300 px-2 py-1 font-mono text-xs"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={0}
                          aria-label={`Packing cost for ${row.sku}`}
                          value={row.cost.packing}
                          onChange={(e) => updateCost(row.sku, "packing", Number(e.target.value) || 0)}
                          className="w-16 rounded-lg border border-slate-300 px-2 py-1 font-mono text-xs"
                        />
                      </td>
                      <td className={`px-3 py-2.5 font-extrabold font-mono ${row.netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                        {formatINR(row.netProfit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#c2410c] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-bold text-slate-900">Instant Reconciliation Insights</p>
                <p className="mt-0.5">
                  {skuBreakdown.some((s) => s.netProfit < 0)
                    ? `Alert: ${skuBreakdown.filter((s) => s.netProfit < 0).map((s) => s.sku).join(", ")} currently show negative profit after COGS and returns. Increase price or reduce return rate.`
                    : "All reconciled SKUs are profitable after entered unit costs and packaging!"}
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
