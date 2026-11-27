"use client";

import { useMemo, useState } from "react";
import { Building2, ExternalLink, CheckSquare } from "lucide-react";
import { INDIAN_STATES } from "@/lib/indian-states";

type BizType = "Proprietorship" | "Partnership Firm" | "LLP" | "Private Limited";
type RegType = "gst" | "trademark" | "udyam" | "iec" | "fssai" | "shop";

const REG_DATA: Record<
  RegType,
  {
    name: string;
    portal: string;
    portalLabel: string;
    govtFee: (b: BizType) => string;
    marketFee: string;
    baseDocs: string[];
    entityDocs: Record<BizType, string[]>;
  }
> = {
  gst: {
    name: "GST Registration (Regular / Composition)",
    portal: "https://www.gst.gov.in/",
    portalLabel: "gst.gov.in",
    govtFee: () => "₹0 (100% Free on GST Portal)",
    marketFee: "₹1,000 – ₹2,500 (via CA/consultant)",
    baseDocs: [
      "Passport-size photo of Proprietor / Partners / Directors",
      "Electricity / Property Tax / Municipal Khata Bill of business premises (not older than 2 months)",
      "Rent Agreement + Landlord NOC (if rented) OR Self-Consent Letter (if family-owned)",
      "Cancelled Cheque / Bank Passbook front page / Bank Statement",
    ],
    entityDocs: {
      Proprietorship: ["Proprietor PAN Card & Aadhaar Card (mobile linked for OTP)"],
      "Partnership Firm": ["Partnership Deed", "Firm PAN Card", "PAN & Aadhaar of all Partners", "Authorization Letter"],
      LLP: ["Certificate of Incorporation (MCA)", "LLP Agreement", "PAN & Aadhaar of Designated Partners", "Board/Partner Resolution"],
      "Private Limited": ["Certificate of Incorporation (COI)", "MOA & AOA", "Company PAN Card", "Board Resolution & Director PAN/Aadhaar"],
    },
  },
  trademark: {
    name: "Trademark Registration (Brand Name / Logo)",
    portal: "https://ipindiaonline.gov.in/",
    portalLabel: "ipindiaonline.gov.in",
    govtFee: (b) =>
      b === "Proprietorship" || b === "Partnership Firm"
        ? "₹4,500 per class (Individual / MSME Udyam rate)"
        : "₹4,500 (with MSME Udyam) or ₹9,000 (standard company)",
    marketFee: "₹1,500 – ₹3,500 filing professional fee + Govt fee",
    baseDocs: [
      "Brand Name & High-res Logo image (if registering device mark)",
      "Signed Power of Attorney (Form TM-48)",
      "MSME / Udyam Certificate (reduces Govt fee by 50% for Companies/LLPs!)",
      "User Affidavit + Invoice/Website proof (only if claiming prior usage date)",
    ],
    entityDocs: {
      Proprietorship: ["Applicant PAN & Aadhaar"],
      "Partnership Firm": ["Partnership Deed + Partners ID proof"],
      LLP: ["LLP Incorporation Certificate + Udyam Certificate"],
      "Private Limited": ["COI + Udyam Certificate (for ₹4,500 fee) + Authorized Signatory ID"],
    },
  },
  udyam: {
    name: "Udyam (MSME) Registration",
    portal: "https://udyamregistration.gov.in/",
    portalLabel: "udyamregistration.gov.in",
    govtFee: () => "₹0 (Free on Official Portal)",
    marketFee: "₹0 – ₹500 (Self-service takes 5 mins)",
    baseDocs: [
      "Aadhaar Number (linked with mobile number for OTP)",
      "PAN Card & GSTIN (if registered)",
      "Bank Account Number & IFSC Code",
      "NIC Activity Code for E-commerce / Manufacturing / Trading",
    ],
    entityDocs: {
      Proprietorship: ["Proprietor PAN & Aadhaar"],
      "Partnership Firm": ["Firm PAN & Managing Partner Aadhaar"],
      LLP: ["LLP PAN & Designated Partner Aadhaar"],
      "Private Limited": ["Company PAN & Director Aadhaar"],
    },
  },
  iec: {
    name: "IEC — Import Export Code (DGFT)",
    portal: "https://www.dgft.gov.in/",
    portalLabel: "dgft.gov.in",
    govtFee: () => "₹500 (Paid online to DGFT)",
    marketFee: "₹500 Govt fee + ₹1,000 – ₹2,000 agent fee",
    baseDocs: [
      "Business PAN Card",
      "Cancelled Cheque of Current Bank Account",
      "Address Proof of Business (Electricity Bill / Rent Agreement + NOC)",
      "Active Digital Signature (DSC) or Aadhaar e-Sign",
    ],
    entityDocs: {
      Proprietorship: ["Proprietor PAN & Aadhaar"],
      "Partnership Firm": ["Partnership Deed & Partner IDs"],
      LLP: ["COI & LLP Agreement"],
      "Private Limited": ["COI, MOA/AOA & Director DSC"],
    },
  },
  fssai: {
    name: "FSSAI Food Licence / Registration",
    portal: "https://foscos.fssai.gov.in/",
    portalLabel: "foscos.fssai.gov.in",
    govtFee: () => "₹100/yr (Basic <₹12L turnover) | ₹2,000–₹5,000/yr (State/Central)",
    marketFee: "₹500 – ₹3,000 + Govt fee",
    baseDocs: [
      "Passport photo & ID of Proprietor/Authorized Signatory",
      "Food Product Category list (Kind of Business: E-commerce / Repacker / Manufacturer)",
      "Premises Ownership / Rent Agreement + NOC",
      "Recall Plan & FSMS Declaration (for State/Central License)",
    ],
    entityDocs: {
      Proprietorship: ["Proprietor Aadhaar & PAN"],
      "Partnership Firm": ["Partnership Deed + Form IX nomination"],
      LLP: ["LLP Incorporation + Board Resolution"],
      "Private Limited": ["COI, List of Directors & Form IX"],
    },
  },
  shop: {
    name: "Shop & Establishment Registration (Gumasta / Labour Act)",
    portal: "https://labour.gov.in/",
    portalLabel: "State Labour Portal",
    govtFee: () => "₹0 – ₹1,500 (varies by state & employee count)",
    marketFee: "₹1,000 – ₹2,500",
    baseDocs: [
      "Photo of Shop/Office front signage (in local language + English as required by state)",
      "Rent Agreement / Property Ownership Proof + Electricity Bill",
      "PAN & Aadhaar of Owner / Directors",
    ],
    entityDocs: {
      Proprietorship: ["Proprietor ID & Address proof"],
      "Partnership Firm": ["Partnership Deed"],
      LLP: ["COI & LLP Agreement"],
      "Private Limited": ["COI & Board Resolution"],
    },
  },
};

export function BusinessRegistrationDocsTool() {
  const [stateCode, setStateCode] = useState("24");
  const [bizType, setBizType] = useState<BizType>("Proprietorship");
  const [regType, setRegType] = useState<RegType>("gst");
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const selectedState = INDIAN_STATES.find((s) => s.code === stateCode)!;
  const reg = REG_DATA[regType];
  const docs = useMemo(
    () => [...reg.entityDocs[bizType], ...reg.baseDocs],
    [reg, bizType]
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div>
          <label htmlFor="reg-state" className="block text-xs font-semibold text-slate-700 mb-1">Your State / UT</label>
          <select id="reg-state" value={stateCode} onChange={(e) => setStateCode(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
            {INDIAN_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Business Entity Type</p>
          <div className="grid grid-cols-2 gap-2">
            {(["Proprietorship", "Partnership Firm", "LLP", "Private Limited"] as const).map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBizType(b)}
                aria-pressed={bizType === b}
                className={`rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                  bizType === b ? "border-[#0f1e26] bg-[#0f1e26] text-white" : "border-slate-300 text-slate-700"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Select Registration</p>
          <div className="space-y-1.5">
            {(Object.entries(REG_DATA) as Array<[RegType, typeof reg]>).map(([k, v]) => (
              <button
                key={k}
                type="button"
                onClick={() => setRegType(k)}
                aria-pressed={regType === k}
                className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs font-bold cursor-pointer ${
                  regType === k ? "border-[#f26430] bg-orange-50 text-[#c2410c]" : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#ff8559]">
                {selectedState.name} · {bizType}
              </p>
              <h2 className="text-lg font-extrabold flex items-center gap-2 mt-0.5">
                <Building2 className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
                {reg.name}
              </h2>
            </div>
            <a href={reg.portal} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20">
              {reg.portalLabel} <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-white/10 p-3.5">
              <dt className="text-slate-300">Official Government Fee</dt>
              <dd className="text-sm font-extrabold text-emerald-300 mt-0.5">{reg.govtFee(bizType)}</dd>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <dt className="text-slate-300">Typical CA / Agent Market Range</dt>
              <dd className="text-sm font-bold mt-0.5">{reg.marketFee}</dd>
            </div>
          </dl>

          <div className="rounded-xl bg-white p-4 text-slate-900 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-[#c2410c]" aria-hidden="true" />
              Required Documents Checklist
            </p>
            <ul className="space-y-2 text-sm">
              {docs.map((doc) => {
                const key = `${regType}-${bizType}-${doc}`;
                return (
                  <li key={doc}>
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(checked[key])}
                        onChange={(e) => setChecked((p) => ({ ...p, [key]: e.target.checked }))}
                        className="mt-1 h-4 w-4 accent-[#f26430]"
                      />
                      <span className={checked[key] ? "line-through text-slate-400" : "text-slate-800"}>
                        {doc}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
