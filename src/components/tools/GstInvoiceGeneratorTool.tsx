"use client";

import { useEffect, useMemo, useState } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Plus, Trash2, Download, FileText, Upload } from "lucide-react";
import { INDIAN_STATES, decodeAndValidateGstin } from "@/lib/indian-states";
import { amountInWordsINR, downloadBlob, formatINR } from "@/lib/format";

interface InvoiceItem {
  id: number;
  description: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  gstRate: number;
}

const PROFILE_KEY = "ecom_tools_invoice_business_profile_v1";

export function GstInvoiceGeneratorTool() {
  const [logoDataUrl, setLogoDataUrl] = useState("");
  const [bizName, setBizName] = useState("Your Business Name");
  const [bizAddress, setBizAddress] = useState("123 Market Street, Surat, Gujarat - 395002");
  const [bizGstin, setBizGstin] = useState("");
  const [bizState, setBizState] = useState("24");
  const [bizPhone, setBizPhone] = useState("");
  const [bizEmail, setBizEmail] = useState("");

  const [custName, setCustName] = useState("Customer / Company Name");
  const [custAddress, setCustAddress] = useState("Customer Address");
  const [custGstin, setCustGstin] = useState("");
  const [placeOfSupply, setPlaceOfSupply] = useState("24");

  const [invoiceNo, setInvoiceNo] = useState("INV-001");
  const [invoiceDate, setInvoiceDate] = useState("2026-01-01");
  const [reverseCharge, setReverseCharge] = useState(false);
  const [ratesIncludeGst, setRatesIncludeGst] = useState(true);
  const [bankDetails, setBankDetails] = useState("Bank: HDFC Bank | A/C: XXXXXXXX | IFSC: HDFC0000123");
  const [notes, setNotes] = useState("Thank you for your business! Subject to local jurisdiction.");

  const [items, setItems] = useState<InvoiceItem[]>([
    { id: 1, description: "Cotton Printed Kurti", hsn: "6204", qty: 2, unit: "Pcs", rate: 599, gstRate: 5 },
  ]);

  useEffect(() => {
    const id = setTimeout(() => {
      setInvoiceDate(new Date().toISOString().slice(0, 10));
      try {
        const saved = window.localStorage.getItem(PROFILE_KEY);
        if (saved) {
          const p = JSON.parse(saved);
          if (p.bizName) setBizName(p.bizName);
          if (p.bizAddress) setBizAddress(p.bizAddress);
          if (p.bizGstin) setBizGstin(p.bizGstin);
          if (p.bizState) setBizState(p.bizState);
          if (p.bizPhone) setBizPhone(p.bizPhone);
          if (p.bizEmail) setBizEmail(p.bizEmail);
          if (p.bankDetails) setBankDetails(p.bankDetails);
          if (p.logoDataUrl) setLogoDataUrl(p.logoDataUrl);
        }
        const sp = new URLSearchParams(window.location.search);
        const qHsn = sp.get("hsn");
        const qRate = sp.get("rate");
        if (qHsn || qRate) {
          setItems((prev) => [
            {
              ...prev[0],
              hsn: qHsn || prev[0].hsn,
              gstRate: qRate ? Number(qRate) || prev[0].gstRate : prev[0].gstRate,
            },
            ...prev.slice(1),
          ]);
        }
      } catch {
        // Ignore storage/query errors
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({ bizName, bizAddress, bizGstin, bizState, bizPhone, bizEmail, bankDetails, logoDataUrl })
      );
    } catch {
      // Ignore quota errors
    }
  }, [bizName, bizAddress, bizGstin, bizState, bizPhone, bizEmail, bankDetails, logoDataUrl]);

  const handleGstinStateAuto = (val: string, setter: (s: string) => void, stateSetter: (st: string) => void) => {
    const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15);
    setter(clean);
    if (clean.length >= 2) {
      const code = clean.slice(0, 2);
      if (INDIAN_STATES.some((s) => s.code === code)) {
        stateSetter(code);
      }
    }
  };

  const isInterState = bizState !== placeOfSupply;

  const totals = useMemo(() => {
    const computedItems = items.map((item) => {
      const lineGross = item.qty * item.rate;
      const lineTaxable = ratesIncludeGst ? lineGross / (1 + item.gstRate / 100) : lineGross;
      const lineTax = lineTaxable * (item.gstRate / 100);
      return { ...item, lineTaxable, lineTax, lineTotal: lineTaxable + lineTax };
    });
    const taxable = computedItems.reduce((sum, item) => sum + item.lineTaxable, 0);
    const totalTax = computedItems.reduce((sum, item) => sum + item.lineTax, 0);
    const exactGrand = taxable + totalTax;
    const roundedGrand = Math.round(exactGrand);
    const roundOff = roundedGrand - exactGrand;
    return {
      computedItems,
      taxable,
      totalTax,
      cgst: isInterState ? 0 : totalTax / 2,
      sgst: isInterState ? 0 : totalTax / 2,
      igst: isInterState ? totalTax : 0,
      roundOff,
      grandTotal: roundedGrand,
    };
  }, [items, ratesIncludeGst, isInterState]);

  const exportPdf = async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const page = doc.addPage([595.28, 841.89]);
    const w = 595.28;
    let y = 805;

    // Header bar
    page.drawText("TAX INVOICE", { x: 36, y, size: 18, font: fontBold, color: rgb(0.06, 0.12, 0.16) });
    page.drawText(`Invoice #: ${invoiceNo}   |   Date: ${invoiceDate}`, {
      x: 340,
      y: y + 3,
      size: 9.5,
      font: fontBold,
      color: rgb(0.2, 0.25, 0.3),
    });
    y -= 18;
    page.drawLine({ start: { x: 36, y }, end: { x: w - 36, y }, thickness: 1, color: rgb(0.85, 0.88, 0.91) });
    y -= 18;

    // Business & Customer Columns
    const sellerStateName = INDIAN_STATES.find((s) => s.code === bizState)?.name || "";
    const posStateName = INDIAN_STATES.find((s) => s.code === placeOfSupply)?.name || "";

    page.drawText("FROM (SELLER):", { x: 36, y, size: 8, font: fontBold, color: rgb(0.45, 0.5, 0.56) });
    page.drawText("BILL TO (CUSTOMER):", { x: 310, y, size: 8, font: fontBold, color: rgb(0.45, 0.5, 0.56) });
    y -= 14;
    page.drawText(bizName.slice(0, 40), { x: 36, y, size: 11, font: fontBold, color: rgb(0.06, 0.1, 0.14) });
    page.drawText(custName.slice(0, 40), { x: 310, y, size: 11, font: fontBold, color: rgb(0.06, 0.1, 0.14) });
    y -= 14;
    page.drawText(bizAddress.slice(0, 48), { x: 36, y, size: 8.5, font, color: rgb(0.25, 0.3, 0.36) });
    page.drawText(custAddress.slice(0, 48), { x: 310, y, size: 8.5, font, color: rgb(0.25, 0.3, 0.36) });
    y -= 13;
    page.drawText(`GSTIN: ${bizGstin || "Unregistered"} | State: ${sellerStateName} (${bizState})`, {
      x: 36,
      y,
      size: 8.5,
      font,
      color: rgb(0.2, 0.25, 0.3),
    });
    page.drawText(`GSTIN: ${custGstin || "Unregistered"} | POS: ${posStateName} (${placeOfSupply})`, {
      x: 310,
      y,
      size: 8.5,
      font,
      color: rgb(0.2, 0.25, 0.3),
    });
    y -= 26;

    // Table header
    page.drawRectangle({ x: 36, y: y - 4, width: w - 72, height: 20, color: rgb(0.06, 0.12, 0.16) });
    page.drawText("#   Item Description                  HSN       Qty     Taxable      GST%     Total", {
      x: 42,
      y: y + 2,
      size: 8.5,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    y -= 22;

    totals.computedItems.forEach((item, idx) => {
      page.drawText(
        `${String(idx + 1).padEnd(4)}${item.description.slice(0, 28).padEnd(30)}${(item.hsn || "-").padEnd(10)}${`${item.qty} ${item.unit}`.padEnd(8)}${item.lineTaxable.toFixed(2).padStart(9)}   ${String(item.gstRate + "%").padEnd(7)}${item.lineTotal.toFixed(2).padStart(9)}`,
        { x: 42, y, size: 8.5, font, color: rgb(0.1, 0.14, 0.2) }
      );
      y -= 16;
    });

    y -= 8;
    page.drawLine({ start: { x: 36, y }, end: { x: w - 36, y }, thickness: 0.7, color: rgb(0.85, 0.88, 0.91) });
    y -= 18;

    const summaryX = 350;
    const drawSumRow = (lbl: string, val: string, bold = false) => {
      page.drawText(lbl, { x: summaryX, y, size: 9, font: bold ? fontBold : font, color: rgb(0.15, 0.2, 0.25) });
      page.drawText(val, { x: 495, y, size: 9, font: bold ? fontBold : font, color: rgb(0.06, 0.1, 0.14) });
      y -= 14;
    };

    drawSumRow("Taxable Value:", `Rs. ${totals.taxable.toFixed(2)}`);
    if (isInterState) {
      drawSumRow("IGST:", `Rs. ${totals.igst.toFixed(2)}`);
    } else {
      drawSumRow("CGST:", `Rs. ${totals.cgst.toFixed(2)}`);
      drawSumRow("SGST:", `Rs. ${totals.sgst.toFixed(2)}`);
    }
    drawSumRow("Round Off:", `Rs. ${totals.roundOff.toFixed(2)}`);
    drawSumRow("INVOICE TOTAL:", `Rs. ${totals.grandTotal.toFixed(2)}`, true);

    y -= 10;
    page.drawText(`Amount in words: ${amountInWordsINR(totals.grandTotal)}`, {
      x: 36,
      y,
      size: 8.5,
      font: fontBold,
      color: rgb(0.1, 0.14, 0.2),
    });
    y -= 16;
    page.drawText(`Reverse Charge: ${reverseCharge ? "Yes" : "No"}`, { x: 36, y, size: 8, font, color: rgb(0.3, 0.35, 0.4) });
    y -= 18;
    page.drawText(`Bank Details: ${bankDetails.slice(0, 90)}`, { x: 36, y, size: 8, font, color: rgb(0.25, 0.3, 0.35) });
    y -= 14;
    page.drawText(`Terms: ${notes.slice(0, 95)}`, { x: 36, y, size: 8, font, color: rgb(0.35, 0.4, 0.45) });

    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), `${invoiceNo}.pdf`);
  };

  const custCheck = custGstin ? decodeAndValidateGstin(custGstin) : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">1. Your Business (Auto-Saved Locally)</h2>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold cursor-pointer hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              {logoDataUrl ? "Change Logo" : "Upload Logo"}
              <input
                type="file"
                accept="image/*"
                className="visually-hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const r = new FileReader();
                  r.onload = () => setLogoDataUrl(String(r.result || ""));
                  r.readAsDataURL(file);
                }}
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="inv-biz-name" className="block text-xs font-semibold text-slate-700 mb-1">Business name</label>
              <input id="inv-biz-name" type="text" value={bizName} onChange={(e) => setBizName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="inv-biz-gstin" className="block text-xs font-semibold text-slate-700 mb-1">Seller GSTIN</label>
              <input id="inv-biz-gstin" type="text" value={bizGstin} onChange={(e) => handleGstinStateAuto(e.target.value, setBizGstin, setBizState)} placeholder="24ABCDE1234F1Z5" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="inv-biz-addr" className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
              <input id="inv-biz-addr" type="text" value={bizAddress} onChange={(e) => setBizAddress(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="inv-biz-state" className="block text-xs font-semibold text-slate-700 mb-1">Seller state</label>
              <select id="inv-biz-state" value={bizState} onChange={(e) => setBizState(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.code}>{s.code} — {s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="inv-biz-phone" className="block text-xs font-semibold text-slate-700 mb-1">Phone / Email</label>
              <input id="inv-biz-phone" type="text" value={bizPhone} onChange={(e) => setBizPhone(e.target.value)} placeholder="+91 98XXXXXXXX" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-3">
          <h2 className="text-base font-bold text-slate-900">2. Customer &amp; Invoice Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="inv-cust-name" className="block text-xs font-semibold text-slate-700 mb-1">Customer / Buyer name</label>
              <input id="inv-cust-name" type="text" value={custName} onChange={(e) => setCustName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="inv-cust-gstin" className="block text-xs font-semibold text-slate-700 mb-1">Customer GSTIN (optional)</label>
              <input id="inv-cust-gstin" type="text" value={custGstin} onChange={(e) => handleGstinStateAuto(e.target.value, setCustGstin, setPlaceOfSupply)} placeholder="15-char GSTIN" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase" />
              {custCheck && custGstin.length === 15 && (
                <span className={`text-[11px] font-semibold ${custCheck.checksumValid ? "text-emerald-700" : "text-rose-700"}`}>
                  {custCheck.checksumValid ? `Valid · ${custCheck.stateName}` : custCheck.error}
                </span>
              )}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="inv-cust-addr" className="block text-xs font-semibold text-slate-700 mb-1">Customer billing address</label>
              <input id="inv-cust-addr" type="text" value={custAddress} onChange={(e) => setCustAddress(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label htmlFor="inv-no" className="block text-xs font-semibold text-slate-700 mb-1">Invoice No.</label>
              <input id="inv-no" type="text" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label htmlFor="inv-pos" className="block text-xs font-semibold text-slate-700 mb-1">Place of supply</label>
              <select id="inv-pos" value={placeOfSupply} onChange={(e) => setPlaceOfSupply(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.code}>{s.code} — {s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="inv-date" className="block text-xs font-semibold text-slate-700 mb-1">Invoice date</label>
              <input id="inv-date" type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div className="flex items-end gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer pb-2">
                <input type="checkbox" checked={ratesIncludeGst} onChange={(e) => setRatesIncludeGst(e.target.checked)} className="h-4 w-4 accent-[#f26430]" />
                Rates include GST
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer pb-2">
                <input type="checkbox" checked={reverseCharge} onChange={(e) => setReverseCharge(e.target.checked)} className="h-4 w-4 accent-[#f26430]" />
                Reverse charge
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">3. Line Items</h2>
            <button
              type="button"
              onClick={() =>
                setItems((p) => [
                  ...p,
                  { id: Date.now(), description: "Product item", hsn: "6204", qty: 1, unit: "Pcs", rate: 499, gstRate: 5 },
                ])
              }
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add item
            </button>
          </div>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
                  <div className="sm:col-span-3">
                    <label htmlFor={`it-d-${item.id}`} className="block text-[11px] font-semibold text-slate-600">Description</label>
                    <input id={`it-d-${item.id}`} type="text" value={item.description} onChange={(e) => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, description: e.target.value } : x)))} className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" />
                  </div>
                  <div>
                    <label htmlFor={`it-h-${item.id}`} className="block text-[11px] font-semibold text-slate-600">HSN</label>
                    <input id={`it-h-${item.id}`} type="text" value={item.hsn} onChange={(e) => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, hsn: e.target.value } : x)))} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono" />
                  </div>
                  <div>
                    <label htmlFor={`it-q-${item.id}`} className="block text-[11px] font-semibold text-slate-600">Qty</label>
                    <input id={`it-q-${item.id}`} type="number" min={1} value={item.qty} onChange={(e) => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x)))} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono" />
                  </div>
                  <div>
                    <label htmlFor={`it-r-${item.id}`} className="block text-[11px] font-semibold text-slate-600">Rate ₹</label>
                    <input id={`it-r-${item.id}`} type="number" min={0} value={item.rate} onChange={(e) => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, rate: Math.max(0, Number(e.target.value) || 0) } : x)))} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono" />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <label htmlFor={`it-gst-${item.id}`} className="text-[11px] font-semibold text-slate-600">GST %:</label>
                    <select id={`it-gst-${item.id}`} value={item.gstRate} onChange={(e) => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, gstRate: Number(e.target.value) } : x)))} className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs">
                      {[0, 0.25, 3, 5, 12, 18, 28].map((g) => (
                        <option key={g} value={g}>{g}%</option>
                      ))}
                    </select>
                  </div>
                  {items.length > 1 && (
                    <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== item.id))} className="text-rose-700 text-xs inline-flex items-center gap-1 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div>
              <label htmlFor="inv-bank" className="block text-xs font-semibold text-slate-700 mb-1">Bank details</label>
              <input id="inv-bank" type="text" value={bankDetails} onChange={(e) => setBankDetails(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <div>
              <label htmlFor="inv-notes" className="block text-xs font-semibold text-slate-700 mb-1">Terms / notes</label>
              <input id="inv-notes" type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            </div>
          </div>
        </section>
      </div>

      {/* Live A4 Invoice Preview */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 space-y-4">
          <div className="rounded-2xl bg-[#0f1e26] p-5 text-white shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#f26430]" aria-hidden="true" />
                Live Invoice Summary
              </h2>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold">
                {isInterState ? "Inter-state (IGST)" : "Intra-state (CGST+SGST)"}
              </span>
            </div>

            <div className="rounded-xl bg-white p-4 text-slate-900 text-xs space-y-3 shadow-inner">
              <div className="flex items-start justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  {logoDataUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={logoDataUrl} alt="Business logo" className="h-8 w-8 object-contain rounded" />
                  )}
                  <div>
                    <p className="font-extrabold text-sm">{bizName}</p>
                    <p className="text-[10px] text-slate-500">{bizGstin || "No GSTIN"}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#c2410c]">TAX INVOICE</p>
                  <p className="font-mono text-[11px]">{invoiceNo}</p>
                </div>
              </div>

              <div className="space-y-1">
                {totals.computedItems.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span className="truncate pr-2">{it.description} × {it.qty}</span>
                    <span className="font-mono font-semibold">{formatINR(it.lineTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-2 space-y-1">
                <div className="flex justify-between text-slate-600"><span>Taxable value</span><span className="font-mono">{formatINR(totals.taxable)}</span></div>
                {isInterState ? (
                  <div className="flex justify-between text-slate-600"><span>IGST</span><span className="font-mono">{formatINR(totals.igst)}</span></div>
                ) : (
                  <>
                    <div className="flex justify-between text-slate-600"><span>CGST</span><span className="font-mono">{formatINR(totals.cgst)}</span></div>
                    <div className="flex justify-between text-slate-600"><span>SGST</span><span className="font-mono">{formatINR(totals.sgst)}</span></div>
                  </>
                )}
                <div className="flex justify-between font-extrabold text-sm text-slate-900 pt-1 border-t border-slate-200">
                  <span>Grand Total</span>
                  <span>{formatINR(totals.grandTotal)}</span>
                </div>
                <p className="text-[10px] text-slate-500 italic">{amountInWordsINR(totals.grandTotal)}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={exportPdf}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#d95322] cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download Tax Invoice PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
