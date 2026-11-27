"use client";

import { useMemo, useState } from "react";
import { MessageSquarePlus, Copy, Check, Sparkles } from "lucide-react";
import { generateWithGemini, getSavedGeminiKey } from "@/lib/ai-byok";

type IssueType =
  | "wrong_return"
  | "lost_shipment"
  | "short_payout"
  | "weight_dispute"
  | "account_appeal"
  | "pickup_delay";

const ISSUE_TEMPLATES: Record<
  IssueType,
  {
    label: string;
    subject: (mp: string, orderId: string) => string;
    proofs: string[];
    body: (p: { mp: string; orderId: string; awb: string; amount: string; notes: string }) => string;
  }
> = {
  wrong_return: {
    label: "Wrong / Used / Damaged Return Claim (Safe-T / SPF)",
    subject: (mp, id) => `[${mp} Claim] Wrong / Damaged Return Received for Order ID: ${id}`,
    proofs: [
      "360-degree continuous unboxing video showing shipping label & AWB clearly",
      "Photo of the returned item next to the outer polybag/box",
      "Photo of the wrong/damaged item or missing accessories",
      "Original seller invoice copy",
    ],
    body: ({ mp, orderId, awb, amount, notes }) =>
      `Dear ${mp} Seller Support Team,\n\nI am raising a reimbursement claim regarding a wrong/damaged customer return received for Order ID: ${orderId} (Return AWB: ${awb || "Attached"}).\n\nIssue Summary:\nUpon receiving and opening the return parcel under continuous CCTV/unboxing recording, we found that the returned product does not match the original item dispatched by us (${notes || "wrong/damaged/used product returned"}).\n\nRequested Claim Amount: Rs. ${amount || "As per policy"}\n\nWe have attached clear unboxing video evidence, outer shipping label photo, and product photos clearly showing the AWB number. Kindly verify and approve full claim reimbursement at the earliest.\n\nRegards,\nSeller Operations Team`,
  },
  lost_shipment: {
    label: "Lost in Transit / Missing Return Shipment",
    subject: (mp, id) => `Escalation: Shipment Lost / Not Delivered Back — Order ${id}`,
    proofs: [
      "Signed courier pickup / manifest handover sheet",
      "Tracking screenshot showing stuck status beyond SLA",
    ],
    body: ({ mp, orderId, awb, amount, notes }) =>
      `Dear ${mp} Logistics & Support Team,\n\nOrder ID ${orderId} (AWB: ${awb || "N/A"}) was handed over to the pickup partner on schedule, however the shipment has been stuck/lost in transit and neither delivered nor returned to our warehouse.\n\nDetails: ${notes || "Tracking has shown no movement beyond standard RTO timeline."}\nClaim Value: Rs. ${amount || "Order Value"}\n\nKindly investigate with the courier hub and credit the lost-shipment reimbursement to our settlement account.\n\nThank you,\nSeller Operations`,
  },
  short_payout: {
    label: "Payment Hold / Short Settlement Dispute",
    subject: (mp, id) => `Settlement Discrepancy / Payment Hold Inquiry — Order ${id}`,
    proofs: [
      "Order Invoice & Settlement Excel export screenshot",
      "Tax & commission rate card screenshot",
    ],
    body: ({ mp, orderId, awb, amount, notes }) =>
      `Dear ${mp} Finance & Settlement Team,\n\nWe noticed a payment discrepancy / unexpected deduction for Order ID ${orderId} (Tracking: ${awb || "N/A"}).\n\nExpected / Disputed Amount: Rs. ${amount || "N/A"}\nSeller Remarks: ${notes || "Deduction does not match applicable category commission and shipping weight slab."}\n\nPlease share the line-item calculation breakdown and release the pending balance in the upcoming payout cycle.\n\nRegards,\nAccounts Team`,
  },
  weight_dispute: {
    label: "Wrong Weight / Volumetric Charge Dispute",
    subject: (mp, id) => `Weight Discrepancy Challenge — Order ${id}`,
    proofs: [
      "Photo of packed product on digital weighing scale showing exact grams/kg",
      "Photo with measuring tape showing Length × Width × Height in cm",
      "Original shipping label clearly visible in the same frame",
    ],
    body: ({ mp, orderId, awb, amount, notes }) =>
      `Dear ${mp} Seller Support,\n\nWe are challenging the overcharged shipping weight slab applied on Order ID ${orderId} (AWB: ${awb || "N/A"}).\n\nActual Packed Dimensions & Weight: ${notes || "Packed weight is strictly within the lower 500g slab."}\nExcess Fee Charged: Rs. ${amount || "Difference"}\n\nAttached are clear photos of the sealed SKU on a calibrated weighing scale and ruler measurements. Kindly revise the chargeable weight and refund the excess shipping fee.\n\nRegards,\nDispatch Team`,
  },
  account_appeal: {
    label: "Listing Suppression / Account Health Appeal (POA)",
    subject: (mp, id) => `Plan of Action (POA) for Reinstatement — Reference ${id}`,
    proofs: [
      "Supplier GST Tax Invoices (last 90 days)",
      "Brand Authorization Letter / Trademark Certificate (if applicable)",
      "SOP update & QC checklist photo",
    ],
    body: ({ mp, orderId, notes }) =>
      `Dear ${mp} Seller Performance Team,\n\nWe respectfully submit our Plan of Action regarding Reference/SKU: ${orderId}.\n\n1. Root Cause:\n${notes || "A temporary packaging/listing attribute mismatch caused customer dissatisfaction or compliance alert."}\n\n2. Immediate Corrective Actions Taken:\n- Audited 100% of active inventory and removed affected units for re-inspection.\n- Updated listing title, images, and specifications to accurately reflect the product.\n\n3. Preventive Measures:\n- Implemented mandatory two-step pre-dispatch QC & photo logging before sealing.\n- Verified supplier invoices and compliance documentation.\n\nWe kindly request reinstatement of our listing/account privileges.\n\nSincerely,\nStore Management`,
  },
  pickup_delay: {
    label: "Courier Not Coming / Repeated Pickup Failure",
    subject: (mp, id) => `Urgent: Courier Pickup Not Attempted — Order ${id}`,
    proofs: [
      "Warehouse CCTV screenshot showing no pickup rider arrived",
      "Ready-to-ship manifest count",
    ],
    body: ({ mp, orderId, awb, notes }) =>
      `Dear ${mp} Operations Team,\n\nOur ready-to-dispatch parcels including Order ID ${orderId} (AWB: ${awb || "N/A"}) have been packed since morning, yet the pickup executive did not visit our pickup address and marked a false pickup attempt.\n\nNotes: ${notes || "Please assign pickup immediately and waive any late-dispatch penalty."}\n\nRegards,\nDispatch Desk`,
  },
};

export function TicketWriterTool() {
  const [marketplace, setMarketplace] = useState("Amazon");
  const [issueType, setIssueType] = useState<IssueType>("wrong_return");
  const [orderId, setOrderId] = useState("403-8829104-1120394");
  const [awb, setAwb] = useState("AWB89340192");
  const [amount, setAmount] = useState("499");
  const [notes, setNotes] = useState("Customer ne purana used item wapas bheja hai, tag bhi kata hua hai.");
  const [aiPolished, setAiPolished] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const tpl = ISSUE_TEMPLATES[issueType];
  const generatedSubject = useMemo(() => tpl.subject(marketplace, orderId), [tpl, marketplace, orderId]);
  const generatedBody = useMemo(
    () => tpl.body({ mp: marketplace, orderId, awb, amount, notes }),
    [tpl, marketplace, orderId, awb, amount, notes]
  );

  const displayedBody = aiPolished || generatedBody;

  const copyTicket = async () => {
    await navigator.clipboard.writeText(`Subject: ${generatedSubject}\n\n${displayedBody}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const polishWithGemini = async () => {
    setAiNotice("");
    if (!getSavedGeminiKey()) {
      setAiNotice("Optional: Add a free Gemini key in 'Free AI Key' (top bar) for custom Hinglish-to-English AI polishing. The structured ticket on the right works 100% offline!");
      return;
    }
    setAiLoading(true);
    try {
      const out = await generateWithGemini(
        `Rewrite this ${marketplace} India seller support ticket professionally in crisp English. Keep all IDs and facts accurate, translating any Hindi/Hinglish notes naturally:\n\nOrder ID: ${orderId}\nAWB: ${awb}\nClaim Amount: Rs ${amount}\nNotes: ${notes}\nDraft:\n${generatedBody}`
      );
      setAiPolished(out);
    } catch (err) {
      setAiNotice(err instanceof Error ? err.message : "Failed to polish with Gemini.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div>
          <label htmlFor="tw-mp" className="block text-xs font-semibold text-slate-700 mb-1">Marketplace</label>
          <select id="tw-mp" value={marketplace} onChange={(e) => { setMarketplace(e.target.value); setAiPolished(""); }} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="Amazon">Amazon Seller Support</option>
            <option value="Flipkart">Flipkart Seller Hub</option>
            <option value="Meesho">Meesho Supplier Panel</option>
          </select>
        </div>

        <div>
          <label htmlFor="tw-issue" className="block text-xs font-semibold text-slate-700 mb-1">Issue Category</label>
          <select id="tw-issue" value={issueType} onChange={(e) => { setIssueType(e.target.value as IssueType); setAiPolished(""); }} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
            {Object.entries(ISSUE_TEMPLATES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="tw-oid" className="block text-xs font-semibold text-slate-700 mb-1">Order / Case ID</label>
            <input id="tw-oid" type="text" value={orderId} onChange={(e) => { setOrderId(e.target.value); setAiPolished(""); }} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono" />
          </div>
          <div>
            <label htmlFor="tw-awb" className="block text-xs font-semibold text-slate-700 mb-1">AWB / Tracking ID</label>
            <input id="tw-awb" type="text" value={awb} onChange={(e) => { setAwb(e.target.value); setAiPolished(""); }} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono" />
          </div>
        </div>

        <div>
          <label htmlFor="tw-amt" className="block text-xs font-semibold text-slate-700 mb-1">Claim / Disputed Amount (₹)</label>
          <input id="tw-amt" type="text" value={amount} onChange={(e) => { setAmount(e.target.value); setAiPolished(""); }} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
        </div>

        <div>
          <label htmlFor="tw-notes" className="block text-xs font-semibold text-slate-700 mb-1">Your Notes (English, Hindi or Hinglish)</label>
          <textarea id="tw-notes" rows={3} value={notes} onChange={(e) => { setNotes(e.target.value); setAiPolished(""); }} className="w-full rounded-xl border border-slate-300 p-3 text-sm" />
        </div>

        <button
          type="button"
          onClick={polishWithGemini}
          disabled={aiLoading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-200 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#c2410c]" aria-hidden="true" />
          {aiLoading ? "Polishing…" : "Optional: Polish Hinglish with Free Gemini Key"}
        </button>
        {aiNotice && <p className="text-xs text-amber-800">{aiNotice}</p>}
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              Ready-to-Send Ticket
            </h2>
            <button
              type="button"
              onClick={copyTicket}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f26430] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              {copied ? "Copied!" : "Copy Full Ticket"}
            </button>
          </div>

          <div className="rounded-xl bg-white/10 p-3 text-xs">
            <span className="text-slate-400 font-bold">Subject: </span>
            <span className="font-semibold text-white">{generatedSubject}</span>
          </div>

          <div className="rounded-xl bg-white p-4 text-slate-900 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed font-sans">
            {displayedBody}
          </div>

          <div className="rounded-xl border border-amber-400/30 bg-amber-500/15 p-4 text-xs text-amber-100">
            <p className="font-bold mb-1.5">Attach These Proofs Before Submitting:</p>
            <ul className="list-disc pl-5 space-y-1">
              {tpl.proofs.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
