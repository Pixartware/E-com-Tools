"use client";

import { useEffect, useMemo, useState } from "react";
import { Percent, Copy, Check } from "lucide-react";
import { formatINR } from "@/lib/format";

const SLABS = [0, 0.25, 3, 5, 12, 18, 28, 40];

export function GstCalculatorTool() {
  const [amount, setAmount] = useState(1000);
  const [mode, setMode] = useState<"exclusive" | "inclusive">("exclusive");
  const [gstRate, setGstRate] = useState(18);
  const [supplyType, setSupplyType] = useState<"intra" | "inter">("intra");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const sp = new URLSearchParams(window.location.search);
        const qRate = parseFloat(sp.get("rate") || "");
        if (Number.isFinite(qRate) && qRate >= 0) setGstRate(qRate);
      } catch {
        // Ignore query parse error
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const calc = useMemo(() => {
    const safeAmt = Math.max(0, amount);
    const rate = Math.max(0, gstRate);
    const base = mode === "exclusive" ? safeAmt : safeAmt / (1 + rate / 100);
    const gstAmt = base * (rate / 100);
    const total = base + gstAmt;
    return {
      base,
      gstAmt,
      total,
      cgst: supplyType === "intra" ? gstAmt / 2 : 0,
      sgst: supplyType === "intra" ? gstAmt / 2 : 0,
      igst: supplyType === "inter" ? gstAmt : 0,
    };
  }, [amount, mode, gstRate, supplyType]);

  const copySummary = async () => {
    const lines = [
      `Base Amount: ${formatINR(calc.base)}`,
      supplyType === "intra"
        ? `CGST (${gstRate / 2}%): ${formatINR(calc.cgst)} | SGST (${gstRate / 2}%): ${formatINR(calc.sgst)}`
        : `IGST (${gstRate}%): ${formatINR(calc.igst)}`,
      `Total GST: ${formatINR(calc.gstAmt)}`,
      `Gross Total: ${formatINR(calc.total)}`,
    ].join("\n");
    await navigator.clipboard.writeText(lines);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <div>
            <label htmlFor="gst-amt" className="block text-sm font-bold text-slate-900 mb-1">
              Price / Amount (₹)
            </label>
            <input
              id="gst-amt"
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-mono font-bold"
            />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Calculation Mode</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode("exclusive")}
                aria-pressed={mode === "exclusive"}
                className={`rounded-xl border py-2.5 text-sm font-bold cursor-pointer ${
                  mode === "exclusive" ? "border-[#0f1e26] bg-[#0f1e26] text-white" : "border-slate-300 text-slate-700"
                }`}
              >
                GST Exclusive (+ Add GST)
              </button>
              <button
                type="button"
                onClick={() => setMode("inclusive")}
                aria-pressed={mode === "inclusive"}
                className={`rounded-xl border py-2.5 text-sm font-bold cursor-pointer ${
                  mode === "inclusive" ? "border-[#0f1e26] bg-[#0f1e26] text-white" : "border-slate-300 text-slate-700"
                }`}
              >
                GST Inclusive (Remove GST)
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">GST Rate Slab</p>
            <div className="flex flex-wrap gap-2">
              {SLABS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setGstRate(s)}
                  aria-pressed={gstRate === s}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    gstRate === s ? "border-[#f26430] bg-[#f26430] text-white" : "border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {s}%
                </button>
              ))}
              <input
                type="number"
                step="0.25"
                min={0}
                max={100}
                aria-label="Custom GST %"
                value={gstRate}
                onChange={(e) => setGstRate(Math.max(0, Number(e.target.value) || 0))}
                className="w-20 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Supply Type</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSupplyType("intra")}
                aria-pressed={supplyType === "intra"}
                className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                  supplyType === "intra" ? "border-[#f26430] bg-orange-50 text-[#c2410c]" : "border-slate-300 text-slate-700"
                }`}
              >
                Within same state (CGST + SGST)
              </button>
              <button
                type="button"
                onClick={() => setSupplyType("inter")}
                aria-pressed={supplyType === "inter"}
                className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${
                  supplyType === "inter" ? "border-[#f26430] bg-orange-50 text-[#c2410c]" : "border-slate-300 text-slate-700"
                }`}
              >
                To another state (IGST)
              </button>
            </div>
          </div>
        </section>
      </div>

      <div className="lg:col-span-6 space-y-5">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Percent className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              GST Tax Breakdown ({gstRate}%)
            </h2>
            <button
              type="button"
              onClick={copySummary}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              {copied ? "Copied!" : "Copy result"}
            </button>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/10 p-4">
              <dt className="text-xs text-slate-300">Actual / Base Amount</dt>
              <dd className="text-2xl font-extrabold mt-0.5">{formatINR(calc.base)}</dd>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <dt className="text-xs text-slate-300">Gross Total Amount</dt>
              <dd className="text-2xl font-extrabold text-[#ff8559] mt-0.5">{formatINR(calc.total)}</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Total GST Amount</dt>
              <dd className="text-lg font-bold mt-0.5">{formatINR(calc.gstAmt)}</dd>
            </div>
            {supplyType === "intra" ? (
              <div className="rounded-xl bg-white/5 p-3">
                <dt className="text-xs text-slate-400">CGST ({gstRate / 2}%) + SGST ({gstRate / 2}%)</dt>
                <dd className="text-base font-bold mt-0.5">
                  {formatINR(calc.cgst)} + {formatINR(calc.sgst)}
                </dd>
              </div>
            ) : (
              <div className="rounded-xl bg-white/5 p-3">
                <dt className="text-xs text-slate-400">IGST ({gstRate}%)</dt>
                <dd className="text-lg font-bold mt-0.5">{formatINR(calc.igst)}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 card-surface">
          <h3 id="slab-comp-caption" className="text-sm font-bold text-slate-900 mb-2">
            All-Slab Comparison (click any row to apply)
          </h3>
          <div tabIndex={0} role="region" aria-labelledby="slab-comp-caption" className="table-region rounded-xl border border-slate-200">
            <table className="text-left text-xs">
              <thead className="bg-slate-100 text-slate-800 font-bold">
                <tr>
                  <th scope="col" className="px-3 py-2 border-b border-slate-200">Slab</th>
                  <th scope="col" className="px-3 py-2 border-b border-slate-200">Base ₹</th>
                  <th scope="col" className="px-3 py-2 border-b border-slate-200">GST ₹</th>
                  <th scope="col" className="px-3 py-2 border-b border-slate-200">Total ₹</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[5, 12, 18, 28, 40].map((r) => {
                  const b = mode === "exclusive" ? amount : amount / (1 + r / 100);
                  const g = b * (r / 100);
                  return (
                    <tr
                      key={r}
                      onClick={() => setGstRate(r)}
                      className="cursor-pointer hover:bg-orange-50/60"
                    >
                      <th scope="row" className="px-3 py-2 font-bold text-[#c2410c]">{r}%</th>
                      <td className="px-3 py-2 font-mono">{formatINR(b)}</td>
                      <td className="px-3 py-2 font-mono">{formatINR(g)}</td>
                      <td className="px-3 py-2 font-mono font-bold">{formatINR(b + g)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
