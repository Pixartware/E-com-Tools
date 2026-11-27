"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { MessageCircle, Copy, Check, Download, ExternalLink } from "lucide-react";

const PRESETS = [
  { label: "Order enquiry", text: "Hi! I want to enquire about your product." },
  { label: "Bulk / wholesale", text: "Hello, please share wholesale rates and MOQ for bulk orders." },
  { label: "Order status", text: "Hi, I would like an update on my order ID: " },
  { label: "Return / exchange", text: "Hello, I need help with a size exchange or return for my order." },
];

export function WhatsappLinkGeneratorTool() {
  const [countryCode, setCountryCode] = useState("91");
  const [phone, setPhone] = useState("9876543210");
  const [message, setMessage] = useState("Hi! I want to enquire about your product.");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);

  const waUrl = useMemo(() => {
    const cleanNum = `${countryCode}${phone}`.replace(/\D/g, "");
    const base = `https://wa.me/${cleanNum}`;
    return message.trim() ? `${base}?text=${encodeURIComponent(message.trim())}` : base;
  }, [countryCode, phone, message]);

  useEffect(() => {
    QRCode.toDataURL(waUrl, { width: 260, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [waUrl]);

  const htmlWidget = `<a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="position:fixed;right:20px;bottom:20px;z-index:999;background:#25D366;color:#fff;padding:12px 18px;border-radius:999px;font-family:sans-serif;font-weight:700;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,0.18);">Chat on WhatsApp</a>`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="wa-cc" className="block text-xs font-semibold text-slate-700 mb-1">Country Code</label>
            <input id="wa-cc" type="text" value={countryCode} onChange={(e) => setCountryCode(e.target.value.replace(/\D/g, ""))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm" />
          </div>
          <div className="col-span-2">
            <label htmlFor="wa-num" className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
            <input id="wa-num" type="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm" />
          </div>
        </div>

        <div>
          <label htmlFor="wa-msg" className="block text-xs font-semibold text-slate-700 mb-1">Pre-filled Greeting (optional)</label>
          <textarea id="wa-msg" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border border-slate-300 p-3 text-sm" />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button key={p.label} type="button" onClick={() => setMessage(p.text)} className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                + {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-800">Website Floating Button HTML</p>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(htmlWidget);
                setCopiedHtml(true);
                setTimeout(() => setCopiedHtml(false), 1800);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#c2410c] cursor-pointer"
            >
              {copiedHtml ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              {copiedHtml ? "Copied HTML" : "Copy Snippet"}
            </button>
          </div>
          <pre role="region" aria-label="WhatsApp HTML embed snippet" tabIndex={0} className="overflow-x-auto text-[11px] font-mono text-slate-700 p-2 bg-white rounded border border-slate-200">
            <code>{htmlWidget}</code>
          </pre>
        </div>
      </div>

      <div className="lg:col-span-6">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-400" aria-hidden="true" />
            Your WhatsApp Link &amp; QR Code
          </h2>

          <div className="rounded-xl bg-white/10 p-3.5 space-y-2">
            <p className="font-mono text-xs text-emerald-300 break-all">{waUrl}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(waUrl);
                  setCopiedUrl(true);
                  setTimeout(() => setCopiedUrl(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#f26430] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                {copiedUrl ? "Copied URL" : "Copy wa.me Link"}
              </button>
              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25">
                Test Chat <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {qrDataUrl && (
            <div className="rounded-xl bg-white p-4 text-center text-slate-900 space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="WhatsApp QR Code" className="mx-auto h-44 w-44" />
              <a
                href={qrDataUrl}
                download="whatsapp-qr.png"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f1e26] px-4 py-2 text-xs font-bold text-white"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" /> Download QR PNG
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
