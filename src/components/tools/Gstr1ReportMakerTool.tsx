"use client";

import { useEffect, useMemo, useState } from "react";
import JSZip from "jszip";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Upload, Table2, Download, AlertTriangle, Trash2 } from "lucide-react";
import { downloadTextFile, formatINR } from "@/lib/format";
import { getStateByName } from "@/lib/indian-states";

interface GstrLine {
  invoiceNo: string;
  buyerGstin: string;
  stateCode: string;
  stateName: string;
  hsn: string;
  qty: number;
  taxableValue: number;
  gstRate: number;
  igst: number;
  cgst: number;
  sgst: number;
  ecoGstin: string;
  ecoName: string;
}

const DEFAULT_ECO_GSTINS = {
  amazon: "29AABCA4449F1ZP",
  flipkart: "29AAHCF7994K1Z6",
  meesho: "29AAECF4689L1Z5",
};

function num(v: unknown): number {
  const n = parseFloat(String(v ?? "").replace(/[₹,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function find(row: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const found = Object.entries(row).find(([col]) =>
      col.toLowerCase().replace(/[^a-z0-9]/g, "").includes(k)
    );
    if (found && found[1] !== undefined && found[1] !== "") return String(found[1]).trim();
  }
  return "";
}

function mapRawRow(row: Record<string, unknown>, fileName: string, sellerStateCode: string): GstrLine | null {
  const taxable = num(
    find(row, ["taxexclusivegross", "taxablevalue", "taxableamount", "baseamount", "netamount"])
  );
  const total = num(find(row, ["invoiceamount", "totalamount", "gross", "ordervalue"]));
  const rate = num(find(row, ["gstrate", "taxrate", "igstrate", "rate"])) || 5;
  const computedTaxable = taxable || (total ? total / (1 + rate / 100) : 0);
  if (computedTaxable === 0) return null;

  const stateRaw = find(row, ["shiptostate", "customerstate", "placeofsupply", "state"]);
  const st = getStateByName(stateRaw);
  const stateCode = st?.code || sellerStateCode;
  const stateName = st?.name || stateRaw || "Same State";
  const isInter = stateCode !== sellerStateCode;

  const igst = num(find(row, ["igstamount", "igst"])) || (isInter ? computedTaxable * (rate / 100) : 0);
  const cgst = num(find(row, ["cgstamount", "cgst"])) || (!isInter ? (computedTaxable * (rate / 100)) / 2 : 0);
  const sgst = num(find(row, ["sgstamount", "sgst"])) || (!isInter ? (computedTaxable * (rate / 100)) / 2 : 0);

  const lower = fileName.toLowerCase();
  const ecoName = lower.includes("meesho")
    ? "Meesho"
    : lower.includes("flipkart")
      ? "Flipkart"
      : "Amazon";
  const ecoGstin =
    ecoName === "Meesho"
      ? DEFAULT_ECO_GSTINS.meesho
      : ecoName === "Flipkart"
        ? DEFAULT_ECO_GSTINS.flipkart
        : DEFAULT_ECO_GSTINS.amazon;

  return {
    invoiceNo: find(row, ["invoicenumber", "invoiceno", "orderid", "suborder"]) || "INV-NA",
    buyerGstin: find(row, ["buyergstin", "customergstin", "gstin"]),
    stateCode,
    stateName,
    hsn: find(row, ["hsncode", "hsn", "sac"]).replace(/\D/g, ""),
    qty: Math.max(1, num(find(row, ["quantity", "qty"])) || 1),
    taxableValue: computedTaxable,
    gstRate: rate,
    igst,
    cgst,
    sgst,
    ecoGstin,
    ecoName,
  };
}

export function Gstr1ReportMakerTool() {
  const [returnMonth, setReturnMonth] = useState("2026-01");
  useEffect(() => {
    const id = setTimeout(() => {
      setReturnMonth(new Date().toISOString().slice(0, 7));
    }, 0);
    return () => clearTimeout(id);
  }, []);
  const [sellerGstin, setSellerGstin] = useState("24ABCDE1234F1Z5");
  const [lines, setLines] = useState<GstrLine[]>([]);
  const [files, setFiles] = useState<string[]>([]);

  const sellerStateCode = sellerGstin.slice(0, 2) || "24";

  const parseFileBuffer = async (name: string, buf: ArrayBuffer): Promise<GstrLine[]> => {
    const lower = name.toLowerCase();
    const out: GstrLine[] = [];
    if (lower.endsWith(".zip")) {
      const zip = await JSZip.loadAsync(buf);
      for (const [entryName, entry] of Object.entries(zip.files)) {
        if (!entry.dir && /\.(csv|xlsx|xls)$/i.test(entryName)) {
          out.push(...(await parseFileBuffer(entryName, await entry.async("arraybuffer"))));
        }
      }
      return out;
    }
    if (lower.endsWith(".csv") || lower.endsWith(".tsv")) {
      const parsed = Papa.parse<Record<string, unknown>>(new TextDecoder("utf-8").decode(buf), {
        header: true,
        skipEmptyLines: true,
      });
      for (const row of parsed.data) {
        const mapped = mapRawRow(row, name, sellerStateCode);
        if (mapped) out.push(mapped);
      }
    } else if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
      const wb = XLSX.read(buf, { type: "array" });
      for (const s of wb.SheetNames) {
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[s]);
        for (const row of json) {
          const mapped = mapRawRow(row, `${name}:${s}`, sellerStateCode);
          if (mapped) out.push(mapped);
        }
      }
    }
    return out;
  };

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList) return;
    const added: GstrLine[] = [];
    const names: string[] = [];
    for (const file of Array.from(fileList)) {
      names.push(file.name);
      added.push(...(await parseFileBuffer(file.name, await file.arrayBuffer())));
    }
    setLines((prev) => [...prev, ...added]);
    setFiles((prev) => [...prev, ...names]);
  };

  const loadSampleGstr = () => {
    setFiles(["Amazon_MTR_Sample.csv", "Meesho_GST_Sample.xlsx"]);
    setLines([
      { invoiceNo: "AMZ-101", buyerGstin: "", stateCode: "27", stateName: "Maharashtra", hsn: "6204", qty: 2, taxableValue: 1140, gstRate: 5, igst: 57, cgst: 0, sgst: 0, ecoGstin: DEFAULT_ECO_GSTINS.amazon, ecoName: "Amazon" },
      { invoiceNo: "AMZ-102", buyerGstin: "24AAACB1234F1Z2", stateCode: "24", stateName: "Gujarat", hsn: "6204", qty: 5, taxableValue: 2850, gstRate: 5, igst: 0, cgst: 71.25, sgst: 71.25, ecoGstin: DEFAULT_ECO_GSTINS.amazon, ecoName: "Amazon" },
      { invoiceNo: "MSH-201", buyerGstin: "", stateCode: "07", stateName: "Delhi", hsn: "6204", qty: 3, taxableValue: 1350, gstRate: 5, igst: 67.5, cgst: 0, sgst: 0, ecoGstin: DEFAULT_ECO_GSTINS.meesho, ecoName: "Meesho" },
      { invoiceNo: "FK-301", buyerGstin: "", stateCode: "29", stateName: "Karnataka", hsn: "851830", qty: 1, taxableValue: 1000, gstRate: 18, igst: 180, cgst: 0, sgst: 0, ecoGstin: DEFAULT_ECO_GSTINS.flipkart, ecoName: "Flipkart" },
      { invoiceNo: "BK-401", buyerGstin: "", stateCode: "24", stateName: "Gujarat", hsn: "4901", qty: 4, taxableValue: 800, gstRate: 0, igst: 0, cgst: 0, sgst: 0, ecoGstin: DEFAULT_ECO_GSTINS.amazon, ecoName: "Amazon" },
    ]);
  };

  const summary = useMemo(() => {
    const b2b = lines.filter((l) => l.buyerGstin.length === 15);
    const exempt = lines.filter((l) => l.gstRate === 0 && l.buyerGstin.length !== 15);
    const b2csRaw = lines.filter((l) => l.gstRate > 0 && l.buyerGstin.length !== 15);

    // Table 7 B2CS grouped by state + rate
    const b2csMap = new Map<string, { stateCode: string; stateName: string; rate: number; taxable: number; igst: number; cgst: number; sgst: number }>();
    for (const l of b2csRaw) {
      const key = `${l.stateCode}-${l.gstRate}`;
      const cur = b2csMap.get(key) || { stateCode: l.stateCode, stateName: l.stateName, rate: l.gstRate, taxable: 0, igst: 0, cgst: 0, sgst: 0 };
      cur.taxable += l.taxableValue;
      cur.igst += l.igst;
      cur.cgst += l.cgst;
      cur.sgst += l.sgst;
      b2csMap.set(key, cur);
    }

    // Table 12 HSN Summary
    const hsnMap = new Map<string, { hsn: string; qty: number; taxable: number; tax: number; rates: Set<number> }>();
    for (const l of lines) {
      const h = l.hsn || "MISSING";
      const cur = hsnMap.get(h) || { hsn: h, qty: 0, taxable: 0, tax: 0, rates: new Set() };
      cur.qty += l.qty;
      cur.taxable += l.taxableValue;
      cur.tax += l.igst + l.cgst + l.sgst;
      cur.rates.add(l.gstRate);
      hsnMap.set(h, cur);
    }

    // Table 14 ECO Summary
    const ecoMap = new Map<string, { ecoName: string; ecoGstin: string; taxable: number; igst: number; cgst: number; sgst: number }>();
    for (const l of lines) {
      const cur = ecoMap.get(l.ecoGstin) || { ecoName: l.ecoName, ecoGstin: l.ecoGstin, taxable: 0, igst: 0, cgst: 0, sgst: 0 };
      cur.taxable += l.taxableValue;
      cur.igst += l.igst;
      cur.cgst += l.cgst;
      cur.sgst += l.sgst;
      ecoMap.set(l.ecoGstin, cur);
    }

    const errors: string[] = [];
    for (const h of hsnMap.values()) {
      if (h.hsn === "MISSING" || h.hsn.length < 4) errors.push(`Short/Missing HSN "${h.hsn}" (minimum 4 digits required for GSTR-1 Table 12).`);
      if (h.rates.size > 1) errors.push(`Mixed GST rates (${Array.from(h.rates).join("%, ")}%) found under HSN ${h.hsn}.`);
    }

    return {
      b2b,
      b2cs: Array.from(b2csMap.values()),
      exempt,
      hsnList: Array.from(hsnMap.values()),
      ecoList: Array.from(ecoMap.values()),
      errors,
      totalTaxable: lines.reduce((s, l) => s + l.taxableValue, 0),
      totalTax: lines.reduce((s, l) => s + l.igst + l.cgst + l.sgst, 0),
    };
  }, [lines]);

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary.b2cs), "Table 7 B2CS");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary.b2b), "Table 4 B2B");
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        summary.hsnList.map((h) => ({ HSN: h.hsn, Qty: h.qty, Taxable: h.taxable, TotalTax: h.tax }))
      ),
      "Table 12 HSN"
    );
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary.ecoList), "Table 14 ECO");
    XLSX.writeFile(wb, `GSTR1-${returnMonth}.xlsx`);
  };

  const exportPortalJson = () => {
    const fp = `${returnMonth.slice(5, 7)}${returnMonth.slice(0, 4)}`;
    const payload = {
      gstin: sellerGstin,
      fp,
      b2cs: summary.b2cs.map((r) => ({
        sply_ty: r.stateCode === sellerStateCode ? "INTRA" : "INTER",
        rt: r.rate,
        typ: "OE",
        pos: r.stateCode,
        txval: Number(r.taxable.toFixed(2)),
        iamt: Number(r.igst.toFixed(2)),
        camt: Number(r.cgst.toFixed(2)),
        samt: Number(r.sgst.toFixed(2)),
      })),
      hsn: {
        data: summary.hsnList.map((h, i) => ({
          num: i + 1,
          hsn_sc: h.hsn,
          uqc: "PCS",
          qty: h.qty,
          txval: Number(h.taxable.toFixed(2)),
        })),
      },
      supeco: {
        clttx: summary.ecoList.map((e) => ({
          etin: e.ecoGstin,
          suppval: Number(e.taxable.toFixed(2)),
          igst: Number(e.igst.toFixed(2)),
          cgst: Number(e.cgst.toFixed(2)),
          sgst: Number(e.sgst.toFixed(2)),
        })),
      },
    };
    downloadTextFile(JSON.stringify(payload, null, 2), `GSTR1-${returnMonth}.json`, "application/json");
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="g1-gstin" className="block text-xs font-semibold text-slate-700 mb-1">Your Seller GSTIN</label>
            <input id="g1-gstin" type="text" value={sellerGstin} onChange={(e) => setSellerGstin(e.target.value.toUpperCase().slice(0, 15))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase" />
          </div>
          <div>
            <label htmlFor="g1-month" className="block text-xs font-semibold text-slate-700 mb-1">Return Month</label>
            <input id="g1-month" type="month" value={returnMonth} onChange={(e) => setReturnMonth(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={loadSampleGstr} className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer">
              Load Sample Reports
            </button>
            {lines.length > 0 && (
              <button type="button" onClick={() => { setLines([]); setFiles([]); }} className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 cursor-pointer">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <label
          htmlFor="g1-upload"
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-[#f26430] cursor-pointer"
        >
          <Upload className="w-8 h-8 text-[#c2410c] mb-2" aria-hidden="true" />
          <span className="text-sm font-bold text-slate-900">
            Drop Amazon MTR (CSV/ZIP), Flipkart GSTR XLSX, or Meesho GST ZIP
          </span>
          <span className="text-xs text-slate-600 mt-1">
            {files.length > 0 ? `Loaded: ${files.join(", ")}` : "Consolidates Tables 4, 7, 8, 12, 13 & 14 automatically"}
          </span>
          <input id="g1-upload" type="file" multiple accept=".zip,.csv,.xlsx,.xls,.tsv" onChange={(e) => handleUpload(e.target.files)} className="visually-hidden" />
        </label>
      </section>

      {lines.length > 0 && (
        <>
          {summary.errors.length > 0 && (
            <div role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" /> Validation Flags Found
              </p>
              <ul className="list-disc pl-5 space-y-0.5">
                {summary.errors.map((err) => <li key={err}>{err}</li>)}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#0f1e26] p-4 text-white">
              <p className="text-xs text-slate-400">Total Taxable Sales</p>
              <p className="text-xl font-extrabold mt-1">{formatINR(summary.totalTaxable)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 card-surface">
              <p className="text-xs text-slate-500">Total Output GST</p>
              <p className="text-xl font-extrabold text-slate-900 mt-1">{formatINR(summary.totalTax)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 card-surface">
              <p className="text-xs text-slate-500">B2B / B2CS / Exempt</p>
              <p className="text-base font-extrabold text-slate-900 mt-1">
                {summary.b2b.length} / {summary.b2cs.length} rows / {summary.exempt.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 card-surface flex flex-col justify-center gap-2">
              <button type="button" onClick={exportExcel} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#f26430] px-3 py-1.5 text-xs font-bold text-white cursor-pointer">
                <Download className="w-3.5 h-3.5" aria-hidden="true" /> Download Excel
              </button>
              <button type="button" onClick={exportPortalJson} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0f1e26] px-3 py-1.5 text-xs font-bold text-white cursor-pointer">
                <Table2 className="w-3.5 h-3.5" aria-hidden="true" /> Portal JSON
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
              <h2 id="t7-caption" className="text-sm font-bold text-slate-900 mb-3">Table 7 — B2CS (State &amp; Rate-wise)</h2>
              <div tabIndex={0} role="region" aria-labelledby="t7-caption" className="table-region rounded-xl border border-slate-200">
                <table className="text-left text-xs">
                  <thead className="bg-slate-100 font-bold text-slate-800">
                    <tr>
                      <th scope="col" className="px-3 py-2 border-b">POS</th>
                      <th scope="col" className="px-3 py-2 border-b">Rate</th>
                      <th scope="col" className="px-3 py-2 border-b">Taxable</th>
                      <th scope="col" className="px-3 py-2 border-b">IGST</th>
                      <th scope="col" className="px-3 py-2 border-b">CGST+SGST</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.b2cs.map((r) => (
                      <tr key={`${r.stateCode}-${r.rate}`}>
                        <th scope="row" className="px-3 py-2 font-medium">{r.stateCode}-{r.stateName}</th>
                        <td className="px-3 py-2">{r.rate}%</td>
                        <td className="px-3 py-2 font-mono">{formatINR(r.taxable)}</td>
                        <td className="px-3 py-2 font-mono">{formatINR(r.igst)}</td>
                        <td className="px-3 py-2 font-mono">{formatINR(r.cgst + r.sgst)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
              <h2 id="t14-caption" className="text-sm font-bold text-slate-900 mb-3">Table 14 — E-Commerce Operators (ECO)</h2>
              <div tabIndex={0} role="region" aria-labelledby="t14-caption" className="table-region rounded-xl border border-slate-200">
                <table className="text-left text-xs">
                  <thead className="bg-slate-100 font-bold text-slate-800">
                    <tr>
                      <th scope="col" className="px-3 py-2 border-b">Marketplace</th>
                      <th scope="col" className="px-3 py-2 border-b">ECO GSTIN</th>
                      <th scope="col" className="px-3 py-2 border-b">Net Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.ecoList.map((e) => (
                      <tr key={e.ecoGstin}>
                        <th scope="row" className="px-3 py-2 font-bold">{e.ecoName}</th>
                        <td className="px-3 py-2 font-mono">{e.ecoGstin}</td>
                        <td className="px-3 py-2 font-mono font-bold">{formatINR(e.taxable)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
