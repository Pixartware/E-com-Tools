"use client";

import { useState } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { HeartHandshake, Download, Upload } from "lucide-react";
import { extractPdfPagesInfo, renderQrPngBytes } from "@/lib/pdf-client";
import { downloadBlob } from "@/lib/format";

interface CardTheme {
  id: string;
  name: string;
  bg: [number, number, number];
  accent: [number, number, number];
  text: [number, number, number];
  cssBg: string;
  cssAccent: string;
  cssText: string;
}

const THEMES: CardTheme[] = [
  { id: "blush", name: "Blush Floral", bg: [1, 0.95, 0.96], accent: [0.85, 0.35, 0.48], text: [0.22, 0.12, 0.16], cssBg: "#fff2f5", cssAccent: "#d9597a", cssText: "#381f29" },
  { id: "kraft", name: "Kraft Minimal", bg: [0.94, 0.89, 0.81], accent: [0.35, 0.24, 0.15], text: [0.2, 0.14, 0.09], cssBg: "#efe3cf", cssAccent: "#593d26", cssText: "#332417" },
  { id: "bold", name: "Bold Pop", bg: [1, 0.97, 0.92], accent: [0.95, 0.39, 0.19], text: [0.06, 0.12, 0.16], cssBg: "#fff7eb", cssAccent: "#f26430", cssText: "#0f1e26" },
  { id: "sage", name: "Sage Botanical", bg: [0.93, 0.97, 0.94], accent: [0.22, 0.49, 0.35], text: [0.1, 0.22, 0.16], cssBg: "#edf7f0", cssAccent: "#387d59", cssText: "#1a3829" },
  { id: "navy", name: "Navy & Gold", bg: [0.07, 0.12, 0.2], accent: [0.85, 0.67, 0.26], text: [0.97, 0.98, 1], cssBg: "#121f33", cssAccent: "#d9ab42", cssText: "#f8fafc" },
  { id: "mandala", name: "Festive Mandala", bg: [0.99, 0.93, 0.87], accent: [0.76, 0.22, 0.15], text: [0.25, 0.08, 0.05], cssBg: "#fdedde", cssAccent: "#c23826", cssText: "#40140d" },
  { id: "rosegold", name: "Rose Gold Marble", bg: [0.98, 0.94, 0.93], accent: [0.72, 0.45, 0.42], text: [0.24, 0.14, 0.14], cssBg: "#faf0ed", cssAccent: "#b8736b", cssText: "#3d2424" },
  { id: "polka", name: "Pink Polka", bg: [1, 0.93, 0.97], accent: [0.88, 0.28, 0.56], text: [0.25, 0.08, 0.16], cssBg: "#ffedf7", cssAccent: "#e0478f", cssText: "#401429" },
  { id: "ocean", name: "Ocean Breeze", bg: [0.92, 0.97, 1], accent: [0.06, 0.45, 0.68], text: [0.07, 0.19, 0.29], cssBg: "#ebf7ff", cssAccent: "#0f73ad", cssText: "#12304a" },
  { id: "pastel", name: "Pastel Rainbow", bg: [0.97, 0.96, 1], accent: [0.49, 0.34, 0.78], text: [0.16, 0.13, 0.28], cssBg: "#f7f5ff", cssAccent: "#7d57c7", cssText: "#292147" },
  { id: "diya", name: "Diya Lights", bg: [0.19, 0.09, 0.07], accent: [0.98, 0.72, 0.22], text: [1, 0.96, 0.9], cssBg: "#301712", cssAccent: "#fab838", cssText: "#fff5e6" },
  { id: "black", name: "Black Elegant", bg: [0.08, 0.08, 0.1], accent: [0.83, 0.83, 0.86], text: [0.98, 0.98, 0.99], cssBg: "#14141a", cssAccent: "#d4d4db", cssText: "#fafafa" },
];

export function ThankYouCardMakerTool() {
  const [namesText, setNamesText] = useState("Aarav Patel\nPriya Sharma\nSneha Verma\nRohan Deshmukh");
  const [fallbackCount, setFallbackCount] = useState(4);
  const [themeId, setThemeId] = useState("bold");
  const [shopName, setShopName] = useState("My Brand Store");
  const [greeting, setGreeting] = useState("Dear");
  const [firstNameOnly, setFirstNameOnly] = useState(false);
  const [message, setMessage] = useState("Thank you so much for supporting our small business! We packed your order with extra care.");
  const [reviewText, setReviewText] = useState("Loved your item? Scan to share a 5-star review!");
  const [qrLink, setQrLink] = useState("https://wa.me/919876543210");
  const [cardsPerA4, setCardsPerA4] = useState<4 | 6 | 9>(6);
  const [drawBorder, setDrawBorder] = useState(true);
  const [pdfNotice, setPdfNotice] = useState("");

  const activeTheme = THEMES.find((t) => t.id === themeId) || THEMES[0];

  const cardNames = (() => {
    const raw = namesText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const formatted = raw.map((n) => (firstNameOnly ? n.split(/\s+/)[0] : n));
    if (formatted.length > 0) return formatted;
    return Array.from({ length: Math.max(1, fallbackCount) }, () => "Customer");
  })();

  const extractBuyerNamesFromPdf = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setPdfNotice("Extracting customer names from PDF…");
    const extracted: string[] = [];
    for (const file of Array.from(fileList)) {
      const buf = await file.arrayBuffer();
      const pages = await extractPdfPagesInfo(buf);
      for (const p of pages) {
        const m =
          p.fullText.match(/(?:Ship\s*To|Deliver\s*To|Customer\s*Address|Buyer)\s*[:\-]?\s*([A-Z][A-Za-z.\s]{2,32})/i) ||
          p.fullText.match(/Billing\s*Address\s*[:\-]?\s*([A-Z][A-Za-z.\s]{2,32})/i);
        if (m?.[1]) {
          extracted.push(m[1].replace(/\b(India|Address|Phone|Mobile|PIN)\b/gi, "").trim());
        }
      }
    }
    if (extracted.length > 0) {
      setNamesText(extracted.join("\n"));
      setPdfNotice(`Extracted ${extracted.length} buyer name(s) from label PDF(s).`);
    } else {
      setPdfNotice("No clear buyer names detected — paste customer names manually below.");
    }
  };

  const generatePdf = async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const qrImg = qrLink.trim() ? await doc.embedPng(await renderQrPngBytes(qrLink.trim(), 180)) : null;

    const cols = cardsPerA4 === 4 ? 2 : cardsPerA4 === 6 ? 2 : 3;
    const rows = cardsPerA4 === 4 ? 2 : 3;
    const pageW = 595.28;
    const pageH = 841.89;
    const margin = 16;
    const cw = (pageW - margin * 2) / cols;
    const ch = (pageH - margin * 2) / rows;

    let idx = 0;
    while (idx < cardNames.length) {
      const page = doc.addPage([pageW, pageH]);
      for (let r = 0; r < rows && idx < cardNames.length; r++) {
        for (let c = 0; c < cols && idx < cardNames.length; c++) {
          const buyer = cardNames[idx++];
          const x = margin + c * cw + 4;
          const y = pageH - margin - (r + 1) * ch + 4;
          const w = cw - 8;
          const h = ch - 8;

          const [bgr, bgg, bgb] = activeTheme.bg;
          const [acr, acg, acb] = activeTheme.accent;
          const [txr, txg, txb] = activeTheme.text;

          page.drawRectangle({
            x,
            y,
            width: w,
            height: h,
            color: rgb(bgr, bgg, bgb),
            borderWidth: drawBorder ? 1.5 : 0,
            borderColor: rgb(acr, acg, acb),
          });

          // Top accent bar
          page.drawRectangle({ x, y: y + h - 22, width: w, height: 22, color: rgb(acr, acg, acb) });
          page.drawText(shopName.slice(0, 30), {
            x: x + 10,
            y: y + h - 15,
            size: 9.5,
            font: fontBold,
            color: rgb(1, 1, 1),
          });

          page.drawText(`${greeting} ${buyer},`, {
            x: x + 10,
            y: y + h - 42,
            size: 11,
            font: fontBold,
            color: rgb(txr, txg, txb),
          });

          // Wrap message simply
          const words = message.split(/\s+/);
          let line = "";
          let ly = y + h - 62;
          for (const word of words) {
            const next = line ? `${line} ${word}` : word;
            if (next.length > (cols === 3 ? 28 : 42)) {
              page.drawText(line, { x: x + 10, y: ly, size: 8, font, color: rgb(txr, txg, txb) });
              line = word;
              ly -= 11;
            } else {
              line = next;
            }
          }
          if (line) page.drawText(line, { x: x + 10, y: ly, size: 8, font, color: rgb(txr, txg, txb) });

          if (qrImg) {
            const qSize = Math.min(48, h * 0.28);
            page.drawImage(qrImg, { x: x + w - qSize - 10, y: y + 10, width: qSize, height: qSize });
            page.drawText(reviewText.slice(0, 32), {
              x: x + 10,
              y: y + 18,
              size: 7.5,
              font: fontBold,
              color: rgb(acr, acg, acb),
            });
          }
        }
      }
    }

    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), "thank-you-cards-a4.pdf");
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-3.5 px-4 text-xs font-bold text-slate-800 hover:border-[#f26430] cursor-pointer">
            <Upload className="w-4 h-4 text-[#c2410c]" aria-hidden="true" />
            Extract Buyer Names from Label PDFs (optional)
            <input type="file" accept="application/pdf" multiple onChange={(e) => extractBuyerNamesFromPdf(e.target.files)} className="visually-hidden" />
          </label>
          {pdfNotice && <p className="text-xs text-slate-600">{pdfNotice}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ty-names" className="block text-xs font-semibold text-slate-700 mb-1">Customer Names (one per line)</label>
              <textarea id="ty-names" rows={4} value={namesText} onChange={(e) => setNamesText(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-sm" />
            </div>
            <div className="space-y-3">
              <div>
                <label htmlFor="ty-shop" className="block text-xs font-semibold text-slate-700 mb-1">Shop / Brand Name</label>
                <input id="ty-shop" type="text" value={shopName} onChange={(e) => setShopName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="ty-greet" className="block text-xs font-semibold text-slate-700 mb-1">Greeting</label>
                  <select id="ty-greet" value={greeting} onChange={(e) => setGreeting(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm">
                    {["Dear", "Hi", "Hello", "Namaste"].map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ty-per" className="block text-xs font-semibold text-slate-700 mb-1">Cards / A4</label>
                  <select id="ty-per" value={cardsPerA4} onChange={(e) => setCardsPerA4(Number(e.target.value) as 4 | 6 | 9)} className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm">
                    <option value={4}>4 cards</option>
                    <option value={6}>6 cards</option>
                    <option value={9}>9 cards</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={firstNameOnly} onChange={(e) => setFirstNameOnly(e.target.checked)} className="accent-[#f26430]" />
                  First name only
                </label>
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={drawBorder} onChange={(e) => setDrawBorder(e.target.checked)} className="accent-[#f26430]" />
                  Border round card
                </label>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">12 Design Themes</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  aria-pressed={themeId === t.id}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold text-left cursor-pointer ${
                    themeId === t.id ? "ring-2 ring-[#f26430] border-[#f26430]" : "border-slate-200"
                  }`}
                  style={{ backgroundColor: t.cssBg, color: t.cssText }}
                >
                  <span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ backgroundColor: t.cssAccent }} />
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ty-msg" className="block text-xs font-semibold text-slate-700 mb-1">Thank You Message</label>
              <textarea id="ty-msg" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-xs" />
            </div>
            <div>
              <label htmlFor="ty-qr" className="block text-xs font-semibold text-slate-700 mb-1">Review / WhatsApp Link for QR (optional)</label>
              <input id="ty-qr" type="url" value={qrLink} onChange={(e) => setQrLink(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono mb-1.5" />
              <input type="text" value={reviewText} onChange={(e) => setReviewText(e.target.value)} aria-label="Review callout line" className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
            </div>
          </div>

          {!namesText.trim() && (
            <div>
              <label htmlFor="ty-fb" className="block text-xs font-semibold text-slate-700 mb-1">Fallback &ldquo;Dear Customer&rdquo; cards count</label>
              <input id="ty-fb" type="number" min={1} max={100} value={fallbackCount} onChange={(e) => setFallbackCount(Math.max(1, Number(e.target.value) || 1))} className="w-28 rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-mono" />
            </div>
          )}
        </section>
      </div>

      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            Card Preview ({activeTheme.name})
          </h2>

          <div
            className="rounded-xl overflow-hidden shadow-lg"
            style={{
              backgroundColor: activeTheme.cssBg,
              color: activeTheme.cssText,
              border: drawBorder ? `2px solid ${activeTheme.cssAccent}` : "none",
            }}
          >
            <div className="px-4 py-2 text-xs font-extrabold text-white" style={{ backgroundColor: activeTheme.cssAccent }}>
              {shopName || "My Brand Store"}
            </div>
            <div className="p-4 space-y-2">
              <p className="text-sm font-extrabold">{greeting} {cardNames[0]},</p>
              <p className="text-xs leading-relaxed opacity-90">{message}</p>
              {qrLink.trim() && (
                <p className="text-[11px] font-bold pt-2" style={{ color: activeTheme.cssAccent }}>
                  [QR Code] {reviewText}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={generatePdf}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-5 py-3.5 text-sm font-extrabold text-white hover:bg-[#d95322] cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Download A4 PDF ({cardNames.length} cards)
          </button>
        </div>
      </div>
    </div>
  );
}
