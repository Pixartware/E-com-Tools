"use client";

import { useMemo, useState } from "react";
import { ShieldCheck, CheckCircle2, AlertCircle, ExternalLink, Copy, Check } from "lucide-react";
import { decodeAndValidateGstin } from "@/lib/indian-states";

export function GstVerificationTool() {
  const [gstinInput, setGstinInput] = useState("29AABCA4449F1ZP");
  const [copied, setCopied] = useState(false);

  const decoded = useMemo(() => decodeAndValidateGstin(gstinInput), [gstinInput]);

  const copyGstin = async () => {
    await navigator.clipboard.writeText(decoded.gstin);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div>
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="gstin-verify-input" className="text-sm font-bold text-slate-900">
              15-Character GST Number (GSTIN)
            </label>
            <span className="font-mono text-xs text-slate-500">{gstinInput.trim().length}/15</span>
          </div>
          <input
            id="gstin-verify-input"
            type="text"
            maxLength={15}
            value={gstinInput}
            onChange={(e) => setGstinInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            placeholder="e.g. 24ABCDE1234F1Z5"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-mono font-bold uppercase tracking-wider"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="text-xs font-semibold text-slate-500 self-center mr-1">Test examples:</span>
          {[
            ["Amazon Seller Services", "29AABCA4449F1ZP"],
            ["Flipkart Internet", "29AAHCF7994K1Z6"],
            ["Meesho (Fashnear)", "29AAECF4689L1Z5"],
            ["Typo Test (Bad Checksum)", "29AABCA4449F1Z9"],
          ].map(([label, val]) => (
            <button
              key={label}
              type="button"
              onClick={() => setGstinInput(val)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
          <p className="font-bold text-slate-800">How GSTIN validation works locally:</p>
          <p>
            Every valid Indian GSTIN follows a strict 15-character structure with a mathematical Luhn Mod-36 checksum at character 15. Any mistyped digit or fake number is caught instantly without needing paid APIs.
          </p>
        </div>
      </div>

      <div className="lg:col-span-6">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              GSTIN Checksum &amp; Entity Decoder
            </h2>
            {decoded.validFormat && decoded.checksumValid ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Valid Structure &amp; Checksum
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-200">
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" /> Invalid GSTIN
              </span>
            )}
          </div>

          {decoded.error ? (
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-4 text-xs text-rose-100">
              {decoded.error}
            </div>
          ) : (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-white/10 p-3">
                <dt className="text-xs text-slate-400">State / UT</dt>
                <dd className="font-bold mt-0.5">{decoded.stateCode} — {decoded.stateName}</dd>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <dt className="text-xs text-slate-400">Embedded PAN</dt>
                <dd className="font-mono font-bold mt-0.5">{decoded.pan}</dd>
              </div>
              <div className="rounded-xl bg-white/10 p-3 col-span-2">
                <dt className="text-xs text-slate-400">Legal Entity Constitution (4th PAN char: {decoded.entityTypeCode})</dt>
                <dd className="font-bold mt-0.5 text-[#ff8559]">{decoded.entityTypeLabel}</dd>
              </div>
              <div className="rounded-xl bg-white/5 p-3">
                <dt className="text-xs text-slate-400">Entity Reg. Count in State</dt>
                <dd className="font-mono font-bold mt-0.5">#{decoded.registrationNumber}</dd>
              </div>
              <div className="rounded-xl bg-white/5 p-3">
                <dt className="text-xs text-slate-400">Mod-36 Check Digit</dt>
                <dd className="font-mono font-bold mt-0.5 text-emerald-300">{decoded.expectedChecksum} (Verified)</dd>
              </div>
            </dl>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={copyGstin}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              {copied ? "Copied GSTIN" : "Copy GSTIN"}
            </button>
            <a
              href="https://services.gst.gov.in/services/searchtp"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f26430] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#d95322]"
            >
              Verify Active Status on Official GST Portal
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
