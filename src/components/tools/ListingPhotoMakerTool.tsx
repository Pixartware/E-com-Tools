"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, Download, ImagePlus } from "lucide-react";

type CanvasPreset = "amazon_1600" | "flipkart_1000x1200" | "meesho_1000" | "square_1200";

const PRESET_DIMS: Record<CanvasPreset, { w: number; h: number; label: string }> = {
  amazon_1600: { w: 1600, h: 1600, label: "Amazon Main (1600×1600)" },
  flipkart_1000x1200: { w: 1000, h: 1200, label: "Flipkart Vertical (1000×1200)" },
  meesho_1000: { w: 1000, h: 1000, label: "Meesho Square (1000×1000)" },
  square_1200: { w: 1200, h: 1200, label: "Store HD (1200×1200)" },
};

export function ListingPhotoMakerTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [preset, setPreset] = useState<CanvasPreset>("amazon_1600");
  const [fillPct, setFillPct] = useState(84);
  const [whiteCleanse, setWhiteCleanse] = useState(228);
  const [keyCornerBg, setKeyCornerBg] = useState(false);
  const [tolerance, setTolerance] = useState(32);
  const [brightness, setBrightness] = useState(104);
  const [contrast, setContrast] = useState(106);
  const [dropShadow, setDropShadow] = useState(true);
  const [headlineBadge, setHeadlineBadge] = useState("");
  const [featureTag1, setFeatureTag1] = useState("");
  const [featureTag2, setFeatureTag2] = useState("");
  const [badgeColor, setBadgeColor] = useState("#0f1e26");

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => setImgEl(img);
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w, h } = PRESET_DIMS[preset];
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Pure white studio canvas
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    if (imgEl) {
      // Offscreen processing canvas for white cleanse / corner chroma removal
      const proc = document.createElement("canvas");
      proc.width = imgEl.naturalWidth;
      proc.height = imgEl.naturalHeight;
      const pctx = proc.getContext("2d");
      if (pctx) {
        pctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
        pctx.drawImage(imgEl, 0, 0);

        const imgData = pctx.getImageData(0, 0, proc.width, proc.height);
        const d = imgData.data;

        const r0 = d[0];
        const g0 = d[1];
        const b0 = d[2];

        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];

          if (keyCornerBg) {
            const dist = Math.sqrt((r - r0) ** 2 + (g - g0) ** 2 + (b - b0) ** 2);
            if (dist <= tolerance) {
              d[i + 3] = 0;
              continue;
            }
          }

          if (whiteCleanse < 255 && r >= whiteCleanse && g >= whiteCleanse && b >= whiteCleanse) {
            d[i] = 255;
            d[i + 1] = 255;
            d[i + 2] = 255;
          }
        }
        pctx.putImageData(imgData, 0, 0);

        const maxW = w * (fillPct / 100);
        const maxH = h * (fillPct / 100);
        const scale = Math.min(maxW / proc.width, maxH / proc.height);
        const dw = proc.width * scale;
        const dh = proc.height * scale;
        const dx = (w - dw) / 2;
        const dy = (h - dh) / 2 + (headlineBadge.trim() ? h * 0.04 : 0);

        ctx.save();
        if (dropShadow) {
          ctx.shadowColor = "rgba(15, 23, 42, 0.16)";
          ctx.shadowBlur = Math.round(w * 0.025);
          ctx.shadowOffsetY = Math.round(h * 0.014);
        }
        ctx.drawImage(proc, dx, dy, dw, dh);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(w * 0.12, h * 0.14, w * 0.76, h * 0.72);
      ctx.fillStyle = "#64748b";
      ctx.font = `bold ${Math.round(w * 0.032)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Upload Product Photo to Preview Studio", w / 2, h / 2);
    }

    // Infographic Headline Badge
    if (headlineBadge.trim()) {
      const barH = Math.round(h * 0.09);
      ctx.fillStyle = badgeColor;
      ctx.fillRect(0, 0, w, barH);
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${Math.round(w * 0.038)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(headlineBadge.trim().toUpperCase(), w / 2, barH / 2);
    }

    // Bottom Feature Callout Pills
    const tags = [featureTag1.trim(), featureTag2.trim()].filter(Boolean);
    if (tags.length > 0) {
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.font = `bold ${Math.round(w * 0.028)}px sans-serif`;
      const pillH = Math.round(h * 0.065);
      const y = h - pillH - Math.round(h * 0.035);
      const pillW = Math.round(w * 0.38);
      const gap = Math.round(w * 0.04);
      const totalW = tags.length * pillW + (tags.length - 1) * gap;
      let startX = (w - totalW) / 2;

      for (const tag of tags) {
        ctx.fillStyle = "#f26430";
        ctx.beginPath();
        ctx.roundRect(startX, y, pillW, pillH, 16);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(tag, startX + pillW / 2, y + pillH / 2);
        startX += pillW + gap;
      }
    }
  }, [imgEl, preset, fillPct, whiteCleanse, keyCornerBg, tolerance, brightness, contrast, dropShadow, headlineBadge, featureTag1, featureTag2, badgeColor]);

  const exportImage = (mime: "image/jpeg" | "image/png") => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL(mime, 0.94);
    const a = document.createElement("a");
    a.href = url;
    a.download = `listing-photo-${preset}.${mime === "image/png" ? "png" : "jpg"}`;
    a.click();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <label
            htmlFor="photo-upload"
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-6 text-center hover:border-[#f26430] cursor-pointer"
          >
            <Upload className="w-7 h-7 text-[#c2410c] mb-1.5" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900">Upload Raw Product Photo (JPG / PNG / WebP)</span>
            <input id="photo-upload" type="file" accept="image/*" onChange={(e) => handleFile(e.target.files?.[0])} className="visually-hidden" />
          </label>

          <div>
            <label htmlFor="pm-preset" className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
              Marketplace Dimension Standard
            </label>
            <select id="pm-preset" value={preset} onChange={(e) => setPreset(e.target.value as CanvasPreset)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
              {Object.entries(PRESET_DIMS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="pm-fill" className="flex justify-between font-semibold text-slate-700">
                <span>Product Frame Fill</span>
                <span>{fillPct}%</span>
              </label>
              <input id="pm-fill" type="range" min={55} max={96} value={fillPct} onChange={(e) => setFillPct(Number(e.target.value))} className="w-full accent-[#f26430]" />
            </div>
            <div>
              <label htmlFor="pm-wc" className="flex justify-between font-semibold text-slate-700">
                <span>Pure White Cleanup</span>
                <span>{whiteCleanse === 255 ? "Off" : whiteCleanse}</span>
              </label>
              <input id="pm-wc" type="range" min={195} max={255} value={whiteCleanse} onChange={(e) => setWhiteCleanse(Number(e.target.value))} className="w-full accent-[#f26430]" />
            </div>
            <div>
              <label htmlFor="pm-br" className="flex justify-between font-semibold text-slate-700">
                <span>Brightness</span>
                <span>{brightness}%</span>
              </label>
              <input id="pm-br" type="range" min={75} max={140} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-[#f26430]" />
            </div>
            <div>
              <label htmlFor="pm-ct" className="flex justify-between font-semibold text-slate-700">
                <span>Contrast</span>
                <span>{contrast}%</span>
              </label>
              <input id="pm-ct" type="range" min={75} max={145} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-[#f26430]" />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-800">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={dropShadow} onChange={(e) => setDropShadow(e.target.checked)} className="h-4 w-4 accent-[#f26430]" />
              Studio drop shadow
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={keyCornerBg} onChange={(e) => setKeyCornerBg(e.target.checked)} className="h-4 w-4 accent-[#f26430]" />
              Remove uniform backdrop (sampled from corner)
            </label>
          </div>

          {keyCornerBg && (
            <div>
              <label htmlFor="pm-tol" className="flex justify-between text-xs font-semibold text-slate-700">
                <span>Background Key Tolerance</span>
                <span>{tolerance}</span>
              </label>
              <input id="pm-tol" type="range" min={10} max={90} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full accent-[#f26430]" />
            </div>
          )}

          <div className="border-t border-slate-200 pt-3 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Optional Infographic Callouts (Leave blank for clean Amazon Main Image)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input type="text" value={headlineBadge} onChange={(e) => setHeadlineBadge(e.target.value)} placeholder="Top banner (e.g. PACK OF 2)" aria-label="Top infographic banner" className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
              <input type="text" value={featureTag1} onChange={(e) => setFeatureTag1(e.target.value)} placeholder="Pill 1 (e.g. 100% Cotton)" aria-label="Feature callout pill 1" className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
              <input type="text" value={featureTag2} onChange={(e) => setFeatureTag2(e.target.value)} placeholder="Pill 2 (e.g. Washable)" aria-label="Feature callout pill 2" className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs" />
            </div>
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="pm-color" className="font-semibold text-slate-700">Banner color:</label>
              <input id="pm-color" type="color" value={badgeColor} onChange={(e) => setBadgeColor(e.target.value)} className="h-7 w-10 cursor-pointer rounded border border-slate-300" />
            </div>
          </div>
        </section>
      </div>

      <div className="lg:col-span-6">
        <div className="sticky top-24 rounded-2xl bg-[#0f1e26] p-5 text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              Studio Preview ({PRESET_DIMS[preset].w}×{PRESET_DIMS[preset].h}px)
            </h2>
          </div>

          <div className="rounded-xl bg-white p-2 flex justify-center">
            <canvas ref={canvasRef} className="max-h-[420px] w-auto max-w-full rounded-lg border border-slate-200" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => exportImage("image/jpeg")} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#d95322] cursor-pointer">
              <Download className="w-4 h-4" aria-hidden="true" /> Download JPG
            </button>
            <button type="button" onClick={() => exportImage("image/png")} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/15 cursor-pointer">
              <Download className="w-4 h-4" aria-hidden="true" /> Download PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
