"use client";

import { useEffect, useMemo, useState } from "react";
import { Route, CheckCircle2, AlertTriangle } from "lucide-react";
import { INDIAN_STATES, estimateRoadDistanceKm } from "@/lib/indian-states";
import { formatINR } from "@/lib/format";

export function EwayBillCheckerTool() {
  const [fromState, setFromState] = useState("24");
  const [toState, setToState] = useState("27");
  const [consignmentValue, setConsignmentValue] = useState(75000);
  const [distanceKm, setDistanceKm] = useState(() => estimateRoadDistanceKm("24", "27"));
  const [isOdc, setIsOdc] = useState(false);
  const [generatedAt, setGeneratedAt] = useState("2026-01-01T10:00");
  useEffect(() => {
    const id = setTimeout(() => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      setGeneratedAt(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const handleStateChange = (which: "from" | "to", code: string) => {
    const nextFrom = which === "from" ? code : fromState;
    const nextTo = which === "to" ? code : toState;
    if (which === "from") setFromState(code);
    else setToState(code);
    setDistanceKm(estimateRoadDistanceKm(nextFrom, nextTo));
  };

  const result = useMemo(() => {
    const fromInfo = INDIAN_STATES.find((s) => s.code === fromState)!;
    const isIntra = fromState === toState;
    const threshold = isIntra ? fromInfo.ewayIntraThreshold : 50000;
    const needed = consignmentValue > threshold;

    const kmPerDay = isOdc ? 20 : 200;
    const validityDays = Math.max(1, Math.ceil(Math.max(1, distanceKm) / kmPerDay));

    const start = new Date(generatedAt);
    const validBase = isNaN(start.getTime()) ? new Date() : start;
    // Per GST Rule 138(10): 1 day expires at midnight (11:59 PM) of the day following generation day
    const expiry = new Date(validBase);
    expiry.setDate(expiry.getDate() + validityDays);
    expiry.setHours(23, 59, 0, 0);

    return {
      isIntra,
      threshold,
      needed,
      kmPerDay,
      validityDays,
      expiryFormatted: expiry.toLocaleString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      fromInfo,
    };
  }, [fromState, toState, consignmentValue, distanceKm, isOdc, generatedAt]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="ew-from" className="block text-xs font-semibold text-slate-700 mb-1">From state</label>
            <select id="ew-from" value={fromState} onChange={(e) => handleStateChange("from", e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
              {INDIAN_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ew-to" className="block text-xs font-semibold text-slate-700 mb-1">To state</label>
            <select id="ew-to" value={toState} onChange={(e) => handleStateChange("to", e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
              {INDIAN_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleStateChange("to", fromState)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          Within the same state ({result.fromInfo.name})
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="ew-val" className="block text-xs font-semibold text-slate-700 mb-1">Consignment value (incl. GST) ₹</label>
            <input id="ew-val" type="number" min={0} value={consignmentValue} onChange={(e) => setConsignmentValue(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="ew-km" className="block text-xs font-semibold text-slate-700 mb-1">Distance (km)</label>
            <input id="ew-km" type="number" min={1} value={distanceKm} onChange={(e) => setDistanceKm(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div>
            <label htmlFor="ew-dt" className="block text-xs font-semibold text-slate-700 mb-1">E-way bill generated on</label>
            <input id="ew-dt" type="datetime-local" value={generatedAt} onChange={(e) => setGeneratedAt(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer">
            <input type="checkbox" checked={isOdc} onChange={(e) => setIsOdc(e.target.checked)} className="h-4 w-4 accent-[#f26430]" />
            Over-dimensional cargo (20 km/day)
          </label>
        </div>
      </div>

      <div className="lg:col-span-6">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Route className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              E-way Bill Requirement &amp; Validity
            </h2>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">
              {result.isIntra ? "Intra-state" : "Inter-state"}
            </span>
          </div>

          <div className={`rounded-xl border p-4 flex items-start gap-3 ${result.needed ? "border-amber-400/40 bg-amber-500/15" : "border-emerald-400/40 bg-emerald-500/15"}`}>
            {result.needed ? (
              <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div>
              <p className="font-extrabold text-base">
                {result.needed ? "E-way Bill REQUIRED" : "E-way Bill NOT Required"}
              </p>
              <p className="text-xs text-slate-200 mt-0.5">
                Applicable threshold for this route: {formatINR(result.threshold, 0)} (Consignment is {formatINR(consignmentValue, 0)}).
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/10 p-3.5">
              <dt className="text-xs text-slate-400">Validity Period</dt>
              <dd className="text-xl font-extrabold text-[#ff8559] mt-0.5">{result.validityDays} day(s)</dd>
              <dd className="text-[11px] text-slate-300">Rate: {result.kmPerDay} km/day</dd>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <dt className="text-xs text-slate-400">Valid Until (Rule 138)</dt>
              <dd className="text-sm font-bold mt-1">{result.expiryFormatted}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
