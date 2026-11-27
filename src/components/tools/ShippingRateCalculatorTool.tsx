"use client";

import { useMemo, useState } from "react";
import { Truck } from "lucide-react";
import { formatINR } from "@/lib/format";

function getPinRegion(pin: string): { region: string; zone: string; special: boolean } {
  const p2 = parseInt(pin.slice(0, 2), 10);
  if (isNaN(p2)) return { region: "India", zone: "ROI", special: false };
  if (p2 === 11) return { region: "Delhi NCR", zone: "North", special: false };
  if (p2 >= 12 && p2 <= 17) return { region: "Punjab / Haryana / HP", zone: "North", special: false };
  if (p2 === 18 || p2 === 19) return { region: "J&K / Ladakh", zone: "Special", special: true };
  if (p2 >= 20 && p2 <= 28) return { region: "UP / Uttarakhand", zone: "North", special: false };
  if (p2 >= 30 && p2 <= 34) return { region: "Rajasthan", zone: "North", special: false };
  if (p2 >= 36 && p2 <= 39) return { region: "Gujarat", zone: "West", special: false };
  if (p2 >= 40 && p2 <= 44) return { region: "Maharashtra / Goa", zone: "West", special: false };
  if (p2 >= 45 && p2 <= 49) return { region: "MP / Chhattisgarh", zone: "Central", special: false };
  if (p2 >= 50 && p2 <= 53) return { region: "Telangana / AP", zone: "South", special: false };
  if (p2 >= 56 && p2 <= 59) return { region: "Karnataka", zone: "South", special: false };
  if (p2 >= 60 && p2 <= 69) return { region: "TN / Kerala / PY", zone: "South", special: false };
  if (p2 >= 70 && p2 <= 74) return { region: "West Bengal", zone: "East", special: false };
  if (p2 >= 75 && p2 <= 77) return { region: "Odisha", zone: "East", special: false };
  if (p2 === 78 || p2 === 79) return { region: "Assam & North East", zone: "Special", special: true };
  if (p2 >= 80 && p2 <= 85) return { region: "Bihar / Jharkhand", zone: "East", special: false };
  return { region: "Rest of India", zone: "ROI", special: false };
}

const METRO_PREFIXES = ["110", "400", "560", "600", "700", "500", "380", "411"];

export function ShippingRateCalculatorTool() {
  const [pickupPin, setPickupPin] = useState("400001");
  const [deliveryPin, setDeliveryPin] = useState("110001");
  const [weightGrams, setWeightGrams] = useState(500);
  const [orderValue, setOrderValue] = useState(500);
  const [length, setLength] = useState(20);
  const [width, setWidth] = useState(15);
  const [height, setHeight] = useState(10);
  const [paymentMode, setPaymentMode] = useState<"prepaid" | "cod">("cod");

  const analysis = useMemo(() => {
    const volGrams = Math.round(((length * width * height) / 5000) * 1000);
    const chargeableGrams = Math.max(weightGrams, volGrams, 1);
    const slabs500 = Math.max(1, Math.ceil(chargeableGrams / 500));

    const from = getPinRegion(pickupPin);
    const to = getPinRegion(deliveryPin);

    let lane: "Local / City" | "Regional / Intra-Zone" | "Metro to Metro" | "Rest of India" | "NE / J&K Special";
    let laneFactor = 1;
    if (from.special || to.special) {
      lane = "NE / J&K Special";
      laneFactor = 1.42;
    } else if (pickupPin.slice(0, 3) === deliveryPin.slice(0, 3)) {
      lane = "Local / City";
      laneFactor = 0.78;
    } else if (from.zone === to.zone) {
      lane = "Regional / Intra-Zone";
      laneFactor = 0.92;
    } else if (
      METRO_PREFIXES.includes(pickupPin.slice(0, 3)) &&
      METRO_PREFIXES.includes(deliveryPin.slice(0, 3))
    ) {
      lane = "Metro to Metro";
      laneFactor = 1.05;
    } else {
      lane = "Rest of India";
      laneFactor = 1.18;
    }

    const couriers = [
      { name: "XpressBees Surface", base500: 36, extra500: 26, codMin: 30, codPct: 0.015, eta: lane === "Local / City" ? "1–2 days" : "3–5 days" },
      { name: "Shadowfax Surface", base500: 38, extra500: 28, codMin: 32, codPct: 0.015, eta: lane === "Local / City" ? "1–2 days" : "3–5 days" },
      { name: "Ekart Logistics", base500: 41, extra500: 29, codMin: 35, codPct: 0.018, eta: lane === "Local / City" ? "1–2 days" : "3–4 days" },
      { name: "Delhivery Surface", base500: 43, extra500: 32, codMin: 35, codPct: 0.018, eta: lane === "Local / City" ? "1–2 days" : "3–5 days" },
      { name: "BlueDart Air", base500: 62, extra500: 44, codMin: 45, codPct: 0.02, eta: lane === "Local / City" ? "1 day" : "2–3 days" },
    ].map((c) => {
      const freight = Math.round((c.base500 + (slabs500 - 1) * c.extra500) * laneFactor);
      const codCharge = paymentMode === "cod" ? Math.round(Math.max(c.codMin, orderValue * c.codPct)) : 0;
      const preGst = freight + codCharge;
      const totalWithGst = Math.round(preGst * 1.18);
      const rtoEstimate = Math.round(freight * 0.9 * 1.18);
      return { ...c, freight, codCharge, totalWithGst, rtoEstimate };
    });

    // Marketplace Shipping Estimates (Incl. 18% GST)
    const mpZone =
      lane === "Local / City" ? "Local" : lane === "Regional / Intra-Zone" ? "Regional" : "National";
    const marketplaceComparison = [
      {
        name: "Amazon Easy Ship",
        shipping:
          Math.round(
            ((mpZone === "Local" ? 44 : mpZone === "Regional" ? 55 : 74) +
              (slabs500 - 1) * (mpZone === "Local" ? 13 : mpZone === "Regional" ? 21 : 33)) *
              1.18
          ),
        rtoNote: "Easy Ship RTO fee waived on select categories; Seller-fulfilled charges apply.",
      },
      {
        name: "Flipkart Assured",
        shipping:
          Math.round(
            ((mpZone === "Local" ? 43 : mpZone === "Regional" ? 54 : 72) +
              (slabs500 - 1) * (mpZone === "Local" ? 15 : mpZone === "Regional" ? 24 : 35)) *
              1.18
          ),
        rtoNote: "Forward shipping only on delivered; reverse fee applies on customer return.",
      },
      {
        name: "Meesho Shipping",
        shipping:
          Math.round(
            ((mpZone === "Local" ? 48 : mpZone === "Regional" ? 60 : 75) + (slabs500 - 1) * 28) * 1.18
          ),
        rtoNote: "0% commission; Courier RTO ₹0 for supplier (customer returns charged reverse fee).",
      },
    ];

    return {
      from,
      to,
      lane,
      volGrams,
      chargeableGrams,
      slabs500,
      couriers,
      marketplaceComparison,
    };
  }, [pickupPin, deliveryPin, weightGrams, orderValue, length, width, height, paymentMode]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="src-pin" className="block text-sm font-semibold text-slate-800 mb-1">
              Pickup pincode
            </label>
            <input
              id="src-pin"
              type="text"
              inputMode="numeric"
              maxLength={6}
              pattern="\d{6}"
              value={pickupPin}
              onChange={(e) => setPickupPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">{analysis.from.region}</span>
          </div>
          <div>
            <label htmlFor="dst-pin" className="block text-sm font-semibold text-slate-800 mb-1">
              Delivery pincode
            </label>
            <input
              id="dst-pin"
              type="text"
              inputMode="numeric"
              maxLength={6}
              pattern="\d{6}"
              value={deliveryPin}
              onChange={(e) => setDeliveryPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">{analysis.to.region}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="rate-weight" className="block text-sm font-semibold text-slate-800 mb-1">
              Weight (grams)
            </label>
            <input
              id="rate-weight"
              type="number"
              min={10}
              value={weightGrams}
              onChange={(e) => setWeightGrams(Math.max(10, Number(e.target.value) || 0))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono"
            />
          </div>
          <div>
            <label htmlFor="rate-val" className="block text-sm font-semibold text-slate-800 mb-1">
              Order value (₹)
            </label>
            <input
              id="rate-val"
              type="number"
              min={0}
              value={orderValue}
              onChange={(e) => setOrderValue(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="dim-l" className="block text-xs font-semibold text-slate-700 mb-1">Length (cm)</label>
            <input id="dim-l" type="number" min={1} value={length} onChange={(e) => setLength(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="dim-w" className="block text-xs font-semibold text-slate-700 mb-1">Width (cm)</label>
            <input id="dim-w" type="number" min={1} value={width} onChange={(e) => setWidth(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="dim-h" className="block text-xs font-semibold text-slate-700 mb-1">Height (cm)</label>
            <input id="dim-h" type="number" min={1} value={height} onChange={(e) => setHeight(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono" />
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Payment mode</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMode("prepaid")}
              aria-pressed={paymentMode === "prepaid"}
              className={`rounded-xl border py-2.5 text-sm font-bold cursor-pointer ${
                paymentMode === "prepaid"
                  ? "border-[#0f1e26] bg-[#0f1e26] text-white"
                  : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              Prepaid
            </button>
            <button
              type="button"
              onClick={() => setPaymentMode("cod")}
              aria-pressed={paymentMode === "cod"}
              className={`rounded-xl border py-2.5 text-sm font-bold cursor-pointer ${
                paymentMode === "cod"
                  ? "border-[#f26430] bg-[#f26430] text-white"
                  : "border-slate-300 bg-white text-slate-700"
              }`}
            >
              Cash on Delivery (COD)
            </button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-5">
        <div className="rounded-2xl bg-[#0f1e26] p-5 text-white grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-slate-400">Zone / Lane</p>
            <p className="text-sm font-bold text-[#ff8559] mt-0.5">{analysis.lane}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Volumetric Wt</p>
            <p className="text-base font-bold mt-0.5">{analysis.volGrams} g</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Chargeable Wt</p>
            <p className="text-base font-bold mt-0.5">{analysis.chargeableGrams} g</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Billing Slab</p>
            <p className="text-base font-bold mt-0.5">{(analysis.slabs500 * 0.5).toFixed(1)} kg</p>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface">
          <h2 id="courier-rates-caption" className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#c2410c]" aria-hidden="true" />
            Estimated D2C Aggregator Courier Rates (incl. 18% GST)
          </h2>
          <div tabIndex={0} role="region" aria-labelledby="courier-rates-caption" className="table-region rounded-xl border border-slate-200">
            <table className="text-left text-sm">
              <thead className="bg-slate-100 text-slate-800 font-bold">
                <tr>
                  <th scope="col" className="px-3.5 py-2.5 border-b border-slate-200">Courier</th>
                  <th scope="col" className="px-3.5 py-2.5 border-b border-slate-200">ETA</th>
                  <th scope="col" className="px-3.5 py-2.5 border-b border-slate-200">Freight</th>
                  <th scope="col" className="px-3.5 py-2.5 border-b border-slate-200">COD Fee</th>
                  <th scope="col" className="px-3.5 py-2.5 border-b border-slate-200">Est. RTO</th>
                  <th scope="col" className="px-3.5 py-2.5 border-b border-slate-200">Total (incl. GST)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysis.couriers.map((c) => (
                  <tr key={c.name}>
                    <th scope="row" className="px-3.5 py-2.5 font-bold text-slate-900">{c.name}</th>
                    <td className="px-3.5 py-2.5 text-slate-600">{c.eta}</td>
                    <td className="px-3.5 py-2.5 font-mono">{formatINR(c.freight, 0)}</td>
                    <td className="px-3.5 py-2.5 font-mono">{formatINR(c.codCharge, 0)}</td>
                    <td className="px-3.5 py-2.5 font-mono text-rose-700">{formatINR(c.rtoEstimate, 0)}</td>
                    <td className="px-3.5 py-2.5 font-extrabold text-emerald-700">{formatINR(c.totalWithGst, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {analysis.marketplaceComparison.map((m) => (
            <div key={m.name} className="rounded-2xl border border-slate-200 bg-white p-4 card-surface">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{m.name}</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{formatINR(m.shipping, 0)}</p>
              <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">{m.rtoNote}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
