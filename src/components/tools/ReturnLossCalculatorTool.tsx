"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RotateCcw, ArrowRight } from "lucide-react";
import { formatINR } from "@/lib/format";

export function ReturnLossCalculatorTool() {
  const [customerReturnPct, setCustomerReturnPct] = useState(15);
  const [rtoPct, setRtoPct] = useState(5);
  const [costPerReturn, setCostPerReturn] = useState(150);
  const [costPerRto, setCostPerRto] = useState(0);
  const [forwardPackaging, setForwardPackaging] = useState(10);

  const stats = useMemo(() => {
    const safeRet = Math.max(0, Math.min(90, customerReturnPct));
    const safeRto = Math.max(0, Math.min(90 - safeRet, rtoPct));
    const deliveredPct = Math.max(1, 100 - safeRet - safeRto);

    const totalCustomerReturnLoss100 = safeRet * (costPerReturn + forwardPackaging);
    const totalRtoLoss100 = safeRto * (costPerRto + forwardPackaging);
    const totalLoss100 = totalCustomerReturnLoss100 + totalRtoLoss100;

    return {
      deliveredOrders: deliveredPct,
      returnedOrders: safeRet + safeRto,
      customerLossPerDelivered: totalCustomerReturnLoss100 / deliveredPct,
      rtoLossPerDelivered: totalRtoLoss100 / deliveredPct,
      totalLossPerDelivered: totalLoss100 / deliveredPct,
    };
  }, [customerReturnPct, rtoPct, costPerReturn, costPerRto, forwardPackaging]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="rl-cust" className="block text-sm font-semibold text-slate-800 mb-1">Customer return %</label>
            <input id="rl-cust" type="number" min={0} max={85} value={customerReturnPct} onChange={(e) => setCustomerReturnPct(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="rl-rto" className="block text-sm font-semibold text-slate-800 mb-1">Courier return (RTO) %</label>
            <input id="rl-rto" type="number" min={0} max={85} value={rtoPct} onChange={(e) => setRtoPct(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="rl-cret" className="block text-xs font-semibold text-slate-700 mb-1">Cost per customer return ₹</label>
            <input id="rl-cret" type="number" min={0} value={costPerReturn} onChange={(e) => setCostPerReturn(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="rl-crto" className="block text-xs font-semibold text-slate-700 mb-1">Cost per RTO ₹</label>
            <input id="rl-crto" type="number" min={0} value={costPerRto} onChange={(e) => setCostPerRto(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="rl-pack" className="block text-xs font-semibold text-slate-700 mb-1">Forward packing cost ₹</label>
            <input id="rl-pack" type="number" min={0} value={forwardPackaging} onChange={(e) => setForwardPackaging(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
        </div>

        <p className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
          On Meesho, RTO shipping is usually ₹0 for sellers (only packaging is lost), while customer returns cost ₹115–₹160+ reverse logistics.
        </p>
      </div>

      <div className="lg:col-span-6">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            Hidden Return Loss Per Delivered Order
          </h2>

          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-xs text-slate-300">Add this cost to every successful sale:</p>
            <p className="text-4xl font-extrabold text-[#ff8559] mt-1">
              {formatINR(stats.totalLossPerDelivered)}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Customer Return Loss / Order</dt>
              <dd className="text-lg font-bold mt-0.5">{formatINR(stats.customerLossPerDelivered)}</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">RTO Loss / Order</dt>
              <dd className="text-lg font-bold mt-0.5">{formatINR(stats.rtoLossPerDelivered)}</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Delivered (out of 100)</dt>
              <dd className="text-lg font-bold text-emerald-300 mt-0.5">{stats.deliveredOrders} orders</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-xs text-slate-400">Returned + RTO (out of 100)</dt>
              <dd className="text-lg font-bold text-rose-300 mt-0.5">{stats.returnedOrders} orders</dd>
            </div>
          </dl>

          <Link
            href={`/tools/price-calculator?returnLoss=${Math.round(stats.totalLossPerDelivered)}`}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#d95322]"
          >
            Add {formatINR(stats.totalLossPerDelivered, 0)} to Price Calculator
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
