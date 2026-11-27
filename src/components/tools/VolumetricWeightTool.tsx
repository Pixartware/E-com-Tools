"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, AlertTriangle, Scale } from "lucide-react";

interface BoxEntry {
  id: number;
  l: number;
  b: number;
  h: number;
  actualKg: number;
  count: number;
}

export function VolumetricWeightTool() {
  const [mode, setMode] = useState<"courier" | "transport">("courier");
  const [unit, setUnit] = useState<"cm" | "inch">("cm");
  const [divisor, setDivisor] = useState<number>(5000);
  const [cftFactor, setCftFactor] = useState<number>(8);
  const [boxes, setBoxes] = useState<BoxEntry[]>([
    { id: 1, l: 30, b: 25, h: 15, actualKg: 1.2, count: 1 },
  ]);

  const summary = useMemo(() => {
    let totalActual = 0;
    let totalVolumetric = 0;
    let totalChargeable = 0;
    let totalBoxes = 0;
    let totalCft = 0;

    for (const box of boxes) {
      const mul = unit === "inch" ? 2.54 : 1;
      const lCm = box.l * mul;
      const bCm = box.b * mul;
      const hCm = box.h * mul;

      const cftSingle = (lCm * bCm * hCm) / 28316.8466;
      const volSingle =
        mode === "courier" ? (lCm * bCm * hCm) / Math.max(1000, divisor) : cftSingle * cftFactor;

      const rawMax = Math.max(box.actualKg, volSingle);
      const slabSingle =
        mode === "courier" ? Math.ceil(rawMax * 2) / 2 : Math.ceil(rawMax);

      totalBoxes += box.count;
      totalActual += box.actualKg * box.count;
      totalVolumetric += volSingle * box.count;
      totalChargeable += slabSingle * box.count;
      totalCft += cftSingle * box.count;
    }

    return {
      totalBoxes,
      totalActual,
      totalVolumetric,
      totalChargeable,
      totalCft,
      isBulky: totalVolumetric > totalActual * 1.05,
    };
  }, [boxes, mode, unit, divisor, cftFactor]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode("courier")}
                aria-pressed={mode === "courier"}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                  mode === "courier" ? "border-[#0f1e26] bg-[#0f1e26] text-white" : "border-slate-300 text-slate-700"
                }`}
              >
                Courier Parcel
              </button>
              <button
                type="button"
                onClick={() => setMode("transport")}
                aria-pressed={mode === "transport"}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                  mode === "transport" ? "border-[#0f1e26] bg-[#0f1e26] text-white" : "border-slate-300 text-slate-700"
                }`}
              >
                Transport / PTL (by CFT)
              </button>
            </div>

            <div className="flex gap-1.5">
              {(["cm", "inch"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  aria-pressed={unit === u}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold uppercase cursor-pointer ${
                    unit === u ? "border-[#f26430] bg-[#f26430] text-white" : "border-slate-300 text-slate-700"
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {mode === "courier" ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-600 mr-1">Divisor:</span>
              {[5000, 4000, 6000].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDivisor(d)}
                  aria-pressed={divisor === d}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-mono font-bold cursor-pointer ${
                    divisor === d ? "border-[#f26430] bg-orange-50 text-[#c2410c]" : "border-slate-300 text-slate-700"
                  }`}
                >
                  ÷ {d}
                </button>
              ))}
              <label htmlFor="custom-div" className="visually-hidden">Custom divisor</label>
              <input
                id="custom-div"
                type="number"
                min={1000}
                value={divisor}
                onChange={(e) => setDivisor(Math.max(1000, Number(e.target.value) || 5000))}
                className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
              />
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="cft-factor" className="text-xs font-bold text-slate-700">
                CFT Conversion (kg per cubic ft):
              </label>
              {[6, 8, 10].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setCftFactor(f)}
                  aria-pressed={cftFactor === f}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    cftFactor === f ? "border-[#f26430] bg-orange-50 text-[#c2410c]" : "border-slate-300 text-slate-700"
                  }`}
                >
                  {f} kg/CFT
                </button>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {boxes.map((box, idx) => (
              <div key={box.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-700">Box #{idx + 1}</span>
                  {boxes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setBoxes((prev) => prev.filter((b) => b.id !== box.id))}
                      className="text-rose-700 hover:underline text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {(
                    [
                      ["l", `Length (${unit})`],
                      ["b", `Breadth (${unit})`],
                      ["h", `Height (${unit})`],
                      ["actualKg", "Actual (kg)"],
                      ["count", "Boxes"],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label htmlFor={`box-${box.id}-${field}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {label}
                      </label>
                      <input
                        id={`box-${box.id}-${field}`}
                        type="number"
                        step={field === "count" ? 1 : 0.1}
                        min={field === "count" ? 1 : 0}
                        value={box[field]}
                        onChange={(e) => {
                          const val = Math.max(field === "count" ? 1 : 0, Number(e.target.value) || 0);
                          setBoxes((prev) =>
                            prev.map((item) => (item.id === box.id ? { ...item, [field]: val } : item))
                          );
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-mono"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setBoxes((prev) => [
                ...prev,
                { id: Date.now(), l: 25, b: 20, h: 12, actualKg: 0.8, count: 1 },
              ])
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" /> Add another box size
          </button>
        </section>
      </div>

      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            Chargeable Weight Summary
          </h2>

          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-xs text-slate-300 uppercase tracking-wider font-bold">
              Final Billed Chargeable Weight
            </p>
            <p className="text-4xl font-extrabold text-[#ff8559] mt-1">
              {summary.totalChargeable.toFixed(2)} kg
            </p>
            <p className="text-xs text-slate-300 mt-1">
              {mode === "courier"
                ? "Rounded up per 0.5 kg slab per box"
                : `Total volume: ${summary.totalCft.toFixed(2)} CFT @ ${cftFactor} kg/CFT`}
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Volumetric</dt>
              <dd className="text-base font-bold mt-0.5">{summary.totalVolumetric.toFixed(2)} kg</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Actual</dt>
              <dd className="text-base font-bold mt-0.5">{summary.totalActual.toFixed(2)} kg</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Boxes</dt>
              <dd className="text-base font-bold mt-0.5">{summary.totalBoxes}</dd>
            </div>
          </dl>

          {summary.isBulky && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-500/15 p-3.5 text-xs text-amber-100">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <strong>Bulky parcel alert:</strong> Your volumetric weight is higher than dead weight. Reducing box height by 2–3 cm or switching to a tight polybag can drop your shipping slab!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
