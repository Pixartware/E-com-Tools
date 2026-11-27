"use client";

import { useEffect, useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import { formatINR } from "@/lib/format";

interface MarketplaceConfig {
  id: "amazon" | "flipkart" | "meesho";
  name: string;
  accent: string;
  commissionPct: number;
  fixedFee: number;
  shipFirst500: number;
  shipExtra500: number;
  returnPct: number;
  returnCharge: number;
}

const DEFAULT_CONFIGS: MarketplaceConfig[] = [
  {
    id: "amazon",
    name: "Amazon India",
    accent: "border-amber-300 bg-amber-50/40",
    commissionPct: 12,
    fixedFee: 20,
    shipFirst500: 74,
    shipExtra500: 33,
    returnPct: 12,
    returnCharge: 85,
  },
  {
    id: "flipkart",
    name: "Flipkart",
    accent: "border-blue-300 bg-blue-50/40",
    commissionPct: 14,
    fixedFee: 18,
    shipFirst500: 72,
    shipExtra500: 35,
    returnPct: 14,
    returnCharge: 95,
  },
  {
    id: "meesho",
    name: "Meesho",
    accent: "border-pink-300 bg-pink-50/40",
    commissionPct: 0,
    fixedFee: 0,
    shipFirst500: 75,
    shipExtra500: 28,
    returnPct: 16,
    returnCharge: 135,
  },
];

function solveMarketplace(
  cfg: MarketplaceConfig,
  params: {
    purchaseCostInclGst: number;
    productGstPct: number;
    weightGrams: number;
    packagingCost: number;
    targetProfitPct: number;
    adsPct: number;
    discountPct: number;
    damagedReturnPct: number;
    gstOnFees: boolean;
  }
) {
  const {
    purchaseCostInclGst,
    productGstPct,
    weightGrams,
    packagingCost,
    targetProfitPct,
    adsPct,
    discountPct,
    damagedReturnPct,
    gstOnFees,
  } = params;

  const extraSlabs = Math.max(0, Math.ceil(weightGrams / 500) - 1);
  const shippingCost = cfg.shipFirst500 + extraSlabs * cfg.shipExtra500;
  const feeTaxMult = gstOnFees ? 1.18 : 1;

  // Input GST credit already embedded in purchase cost vs output GST collected on selling price
  const baseCostExclGst = purchaseCostInclGst / (1 + productGstPct / 100);
  const inputGstCredit = purchaseCostInclGst - baseCostExclGst;

  // Expected return penalty borne per delivered order
  const retRatio = Math.min(0.85, cfg.returnPct / 100);
  const deliveryRatio = 1 - retRatio;
  const returnLogisticsPerDelivered = (retRatio * (cfg.returnCharge + packagingCost)) / deliveryRatio;
  const damagedLossPerDelivered =
    ((retRatio * (damagedReturnPct / 100)) * baseCostExclGst) / deliveryRatio;

  const targetProfit = purchaseCostInclGst * (targetProfitPct / 100);

  // Algebraic solve on Selling Price S:
  // S - OutputGST(S) - CommAndAds(S) - FixedFees - Ship - Pack - CostExcl - ReturnLoss = TargetProfit
  // where OutputGST(S) = S * (r / (1 + r)), and Net GST payable = OutputGST - InputCredit
  // So total fixed outgo before S-proportional deductions:
  const fixedOutgo =
    baseCostExclGst +
    packagingCost +
    (shippingCost + cfg.fixedFee) * feeTaxMult +
    returnLogisticsPerDelivered +
    damagedLossPerDelivered;

  const gstShare = productGstPct / (100 + productGstPct);
  const commShare = (cfg.commissionPct / 100) * feeTaxMult;
  const adsShare = (adsPct / 100) * feeTaxMult;
  const netMarginFactor = Math.max(0.12, 1 - gstShare - commShare - adsShare);

  const breakEvenPrice = fixedOutgo / netMarginFactor;
  const suggestedPrice = (fixedOutgo + targetProfit) / netMarginFactor;
  const listPrice =
    discountPct > 0 && discountPct < 90
      ? suggestedPrice / (1 - discountPct / 100)
      : suggestedPrice;

  const outputGst = suggestedPrice * gstShare;
  const netGstPayable = Math.max(0, outputGst - inputGstCredit);
  const commissionAmt = suggestedPrice * (cfg.commissionPct / 100);
  const adsAmt = suggestedPrice * (adsPct / 100);
  const totalFeeGst = gstOnFees ? (commissionAmt + cfg.fixedFee + shippingCost + adsAmt) * 0.18 : 0;

  // Psychological pricing rounded to *49 or *99
  const psych99 = Math.max(99, Math.ceil(suggestedPrice / 100) * 100 - 1);

  return {
    suggestedPrice,
    listPrice,
    breakEvenPrice,
    psych99,
    shippingCost,
    commissionAmt,
    adsAmt,
    totalFeeGst,
    netGstPayable,
    returnLoss: returnLogisticsPerDelivered + damagedLossPerDelivered,
    profitPerDelivered: targetProfit,
  };
}

export function PriceCalculatorTool() {
  const [purchaseCost, setPurchaseCost] = useState(250);
  const [productGst, setProductGst] = useState(5);
  const [weightGrams, setWeightGrams] = useState(350);
  const [packaging, setPackaging] = useState(12);
  const [profitPct, setProfitPct] = useState(25);
  const [adsPct, setAdsPct] = useState(5);
  const [discountPct, setDiscountPct] = useState(10);
  const [damagedReturnPct, setDamagedReturnPct] = useState(10);
  const [gstOnFees, setGstOnFees] = useState(true);
  const [configs, setConfigs] = useState<MarketplaceConfig[]>(DEFAULT_CONFIGS);

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const sp = new URLSearchParams(window.location.search);
        const rl = parseFloat(sp.get("returnLoss") || "");
        if (Number.isFinite(rl) && rl > 0) {
          setConfigs((prev) =>
            prev.map((c) => ({ ...c, returnCharge: Math.round(rl) }))
          );
        }
      } catch {
        // Ignore query parse error
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const results = useMemo(() => {
    return configs.map((cfg) => ({
      cfg,
      calc: solveMarketplace(cfg, {
        purchaseCostInclGst: purchaseCost,
        productGstPct: productGst,
        weightGrams,
        packagingCost: packaging,
        targetProfitPct: profitPct,
        adsPct,
        discountPct,
        damagedReturnPct,
        gstOnFees,
      }),
    }));
  }, [configs, purchaseCost, productGst, weightGrams, packaging, profitPct, adsPct, discountPct, damagedReturnPct, gstOnFees]);

  const updateCfg = (id: MarketplaceConfig["id"], field: keyof MarketplaceConfig, val: number) => {
    setConfigs((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: Math.max(0, val) } : c))
    );
  };

  return (
    <div className="space-y-6">
      {/* Global Product Inputs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#c2410c]" aria-hidden="true" />
            1. Product Cost &amp; Target Margin
          </h2>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={gstOnFees}
              onChange={(e) => setGstOnFees(e.target.checked)}
              className="h-4 w-4 accent-[#f26430]"
            />
            Add 18% GST on marketplace fees
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label htmlFor="pc-cost" className="block text-xs font-semibold text-slate-700 mb-1">
              Purchase cost (incl. GST) ₹
            </label>
            <input id="pc-cost" type="number" min={1} value={purchaseCost} onChange={(e) => setPurchaseCost(Math.max(1, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="pc-gst" className="block text-xs font-semibold text-slate-700 mb-1">
              Product GST slab
            </label>
            <select id="pc-gst" value={productGst} onChange={(e) => setProductGst(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
              {[0, 5, 12, 18, 28].map((g) => (
                <option key={g} value={g}>{g}% GST</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pc-wt" className="block text-xs font-semibold text-slate-700 mb-1">
              Packed weight (g)
            </label>
            <input id="pc-wt" type="number" min={10} value={weightGrams} onChange={(e) => setWeightGrams(Math.max(10, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="pc-pack" className="block text-xs font-semibold text-slate-700 mb-1">
              Packaging cost ₹
            </label>
            <input id="pc-pack" type="number" min={0} value={packaging} onChange={(e) => setPackaging(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="pc-profit" className="block text-xs font-semibold text-slate-700 mb-1">
              Profit you want (% of cost)
            </label>
            <input id="pc-profit" type="number" min={0} value={profitPct} onChange={(e) => setProfitPct(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="pc-ads" className="block text-xs font-semibold text-slate-700 mb-1">
              Ads cost (% of selling price)
            </label>
            <input id="pc-ads" type="number" min={0} max={50} value={adsPct} onChange={(e) => setAdsPct(Math.max(0, Number(e.target.value) || 0))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="pc-disc" className="block text-xs font-semibold text-slate-700 mb-1">
              Sale / coupon discount (%)
            </label>
            <input id="pc-disc" type="number" min={0} max={80} value={discountPct} onChange={(e) => setDiscountPct(Math.max(0, Math.min(80, Number(e.target.value) || 0)))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label htmlFor="pc-dmg" className="block text-xs font-semibold text-slate-700 mb-1">
              Damaged returns (% of ret)
            </label>
            <input id="pc-dmg" type="number" min={0} max={100} value={damagedReturnPct} onChange={(e) => setDamagedReturnPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
        </div>
      </section>

      {/* 3 Marketplace Comparison Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {results.map(({ cfg, calc }) => (
          <div key={cfg.id} className={`rounded-2xl border p-5 space-y-4 ${cfg.accent}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">{cfg.name}</h3>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 border border-slate-200">
                Charm price: {formatINR(calc.psych99, 0)}
              </span>
            </div>

            <div className="rounded-xl bg-[#0f1e26] p-4 text-white">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-300">Suggested Selling Price</span>
                <span className="text-2xl font-extrabold text-[#ff8559]">
                  {formatINR(calc.suggestedPrice, 0)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-300 border-t border-slate-700 pt-2">
                <span>List at (before {discountPct}% off):</span>
                <span className="font-bold text-white">{formatINR(calc.listPrice, 0)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-300">
                <span>Break-even price:</span>
                <span className="font-bold text-amber-300">{formatINR(calc.breakEvenPrice, 0)}</span>
              </div>
            </div>

            {/* Editable Marketplace Fee Overrides */}
            <div className="grid grid-cols-2 gap-2 text-xs bg-white/80 rounded-xl p-3 border border-slate-200/80">
              <div>
                <label htmlFor={`${cfg.id}-comm`} className="block text-[11px] font-semibold text-slate-600">Commission %</label>
                <input id={`${cfg.id}-comm`} type="number" step="0.5" value={cfg.commissionPct} onChange={(e) => updateCfg(cfg.id, "commissionPct", Number(e.target.value))} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono" />
              </div>
              <div>
                <label htmlFor={`${cfg.id}-ship`} className="block text-[11px] font-semibold text-slate-600">Ship 1st 500g ₹</label>
                <input id={`${cfg.id}-ship`} type="number" value={cfg.shipFirst500} onChange={(e) => updateCfg(cfg.id, "shipFirst500", Number(e.target.value))} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono" />
              </div>
              <div>
                <label htmlFor={`${cfg.id}-retp`} className="block text-[11px] font-semibold text-slate-600">Return+RTO %</label>
                <input id={`${cfg.id}-retp`} type="number" value={cfg.returnPct} onChange={(e) => updateCfg(cfg.id, "returnPct", Number(e.target.value))} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono" />
              </div>
              <div>
                <label htmlFor={`${cfg.id}-retc`} className="block text-[11px] font-semibold text-slate-600">Return fee ₹</label>
                <input id={`${cfg.id}-retc`} type="number" value={cfg.returnCharge} onChange={(e) => updateCfg(cfg.id, "returnCharge", Number(e.target.value))} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono" />
              </div>
            </div>

            <dl className="space-y-1.5 text-xs text-slate-700 bg-white rounded-xl p-3.5 border border-slate-200/80">
              <div className="flex justify-between"><dt>Commission + Fixed Fee</dt><dd className="font-mono">{formatINR(calc.commissionAmt + cfg.fixedFee)}</dd></div>
              <div className="flex justify-between"><dt>Shipping + Packaging</dt><dd className="font-mono">{formatINR(calc.shippingCost + packaging)}</dd></div>
              <div className="flex justify-between"><dt>18% GST on Marketplace Fees</dt><dd className="font-mono">{formatINR(calc.totalFeeGst)}</dd></div>
              <div className="flex justify-between"><dt>Net Product GST Payable</dt><dd className="font-mono">{formatINR(calc.netGstPayable)}</dd></div>
              <div className="flex justify-between"><dt>Return &amp; Damage Buffer</dt><dd className="font-mono text-rose-700">{formatINR(calc.returnLoss)}</dd></div>
              <div className="flex justify-between"><dt>Ads Budget</dt><dd className="font-mono">{formatINR(calc.adsAmt)}</dd></div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 font-extrabold text-emerald-700 text-sm">
                <dt>Net Profit / Delivered</dt>
                <dd>{formatINR(calc.profitPerDelivered)}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}
