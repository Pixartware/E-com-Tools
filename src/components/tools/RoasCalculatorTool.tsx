"use client";

import { useMemo, useState } from "react";
import { TrendingUp, CheckCircle2, AlertCircle } from "lucide-react";
import { formatINR } from "@/lib/format";

export function RoasCalculatorTool() {
  const [adSpend, setAdSpend] = useState(1000);
  const [adSales, setAdSales] = useState(6000);
  const [sellingPrice, setSellingPrice] = useState(500);
  const [costPerOrder, setCostPerOrder] = useState(380);

  const metrics = useMemo(() => {
    const safeSpend = Math.max(1, adSpend);
    const safePrice = Math.max(1, sellingPrice);
    const roas = adSales / safeSpend;
    const marginPerOrder = safePrice - costPerOrder;
    const marginPct = (marginPerOrder / safePrice) * 100;
    const breakEvenRoas = marginPct > 0 ? 100 / marginPct : Infinity;
    const acos = adSales > 0 ? (safeSpend / adSales) * 100 : 100;
    const breakEvenAcos = marginPct;
    const estimatedOrders = adSales / safePrice;
    const netProfitFromAds = estimatedOrders * marginPerOrder - safeSpend;
    const maxAdSpendToBreakEven = Math.max(0, estimatedOrders * marginPerOrder);

    return {
      roas,
      breakEvenRoas,
      marginPct,
      acos,
      breakEvenAcos,
      netProfitFromAds,
      maxAdSpendToBreakEven,
      profitable: netProfitFromAds >= 0,
    };
  }, [adSpend, adSales, sellingPrice, costPerOrder]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="roas-spend" className="block text-sm font-semibold text-slate-800 mb-1">Ad spend ₹</label>
            <input id="roas-spend" type="number" min={1} value={adSpend} onChange={(e) => setAdSpend(Math.max(1, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="roas-sales" className="block text-sm font-semibold text-slate-800 mb-1">Sales from ads ₹</label>
            <input id="roas-sales" type="number" min={0} value={adSales} onChange={(e) => setAdSales(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="roas-sp" className="block text-sm font-semibold text-slate-800 mb-1">Selling price ₹</label>
            <input id="roas-sp" type="number" min={1} value={sellingPrice} onChange={(e) => setSellingPrice(Math.max(1, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="roas-cpo" className="block text-sm font-semibold text-slate-800 mb-1">Total cost / order ₹</label>
            <input id="roas-cpo" type="number" min={0} value={costPerOrder} onChange={(e) => setCostPerOrder(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono" />
          </div>
        </div>
        <p className="text-xs text-slate-600">
          Include COGS, marketplace commission, shipping, GST &amp; return buffer inside &ldquo;Total cost / order&rdquo;.
        </p>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              Ad Profitability Verdict
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                metrics.profitable ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-200"
              }`}
            >
              {metrics.profitable ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Profitable Campaigns
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" /> Losing Money on Ads
                </>
              )}
            </span>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            <div className="rounded-xl bg-white/10 p-3.5">
              <dt className="text-xs text-slate-300">Your ROAS</dt>
              <dd className="text-2xl font-extrabold text-[#ff8559] mt-0.5">{metrics.roas.toFixed(2)}×</dd>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <dt className="text-xs text-slate-300">Break-even ROAS</dt>
              <dd className="text-2xl font-extrabold mt-0.5">
                {Number.isFinite(metrics.breakEvenRoas) ? `${metrics.breakEvenRoas.toFixed(2)}×` : "∞"}
              </dd>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <dt className="text-xs text-slate-300">Net Profit from Ads</dt>
              <dd className={`text-2xl font-extrabold mt-0.5 ${metrics.netProfitFromAds >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                {formatINR(metrics.netProfitFromAds, 0)}
              </dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Profit Margin (Pre-ad)</dt>
              <dd className="text-base font-bold mt-0.5">{metrics.marginPct.toFixed(1)}%</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Amazon ACoS / Break-even</dt>
              <dd className="text-base font-bold mt-0.5">{metrics.acos.toFixed(1)}% / {metrics.breakEvenAcos.toFixed(1)}%</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Max Safe Ad Spend</dt>
              <dd className="text-base font-bold mt-0.5">{formatINR(metrics.maxAdSpendToBreakEven, 0)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
