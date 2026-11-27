"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import JSZip from "jszip";
import { Upload, Download, ImagePlus, Shuffle, Archive, Sparkles } from "lucide-react";
import { downloadBlob } from "@/lib/format";

type CanvasPreset = "amazon_1600" | "flipkart_1000x1200" | "meesho_1000" | "square_1200";

const PRESET_DIMS: Record<CanvasPreset, { w: number; h: number; label: string }> = {
  amazon_1600: { w: 1600, h: 1600, label: "Amazon Main (1600×1600)" },
  flipkart_1000x1200: { w: 1000, h: 1200, label: "Flipkart Vertical (1000×1200)" },
  meesho_1000: { w: 1000, h: 1000, label: "Meesho Square (1000×1000)" },
  square_1200: { w: 1200, h: 1200, label: "Store HD (1200×1200)" },
};

/** 36 distinct curated pastel hex colors spanning all hues (guarantees 1–30 zero-duplicate borders). */
const PASTEL_PALETTE: { hex: string; name: string }[] = [
  { hex: "#FFD6E0", name: "Blossom Rose" },
  { hex: "#FFE0B8", name: "Soft Apricot" },
  { hex: "#FFF1B8", name: "Buttercream" },
  { hex: "#DDF5C4", name: "Pistachio" },
  { hex: "#C8F5DD", name: "Fresh Mint" },
  { hex: "#C6F0EE", name: "Aqua Breeze" },
  { hex: "#CFE3FB", name: "Baby Blue" },
  { hex: "#DBE0FF", name: "Periwinkle" },
  { hex: "#E6D8FC", name: "Soft Lavender" },
  { hex: "#F7D6F4", name: "Orchid Pink" },
  { hex: "#FFD9CE", name: "Coral Blush" },
  { hex: "#FFEAD2", name: "Peach Cream" },
  { hex: "#FBF4C8", name: "Lemon chiffon" },
  { hex: "#E3F6D3", name: "Honeydew" },
  { hex: "#D1F7EA", name: "Seafoam" },
  { hex: "#D4EFFC", name: "Sky Mist" },
  { hex: "#D9E4FF", name: "Powder Blue" },
  { hex: "#ECE0FF", name: "Lilac Mist" },
  { hex: "#FADCE8", name: "Cotton Candy" },
  { hex: "#FFE3DC", name: "Salmon Blush" },
  { hex: "#FDE7C4", name: "Warm Sand" },
  { hex: "#F4F6C8", name: "Pear Pastel" },
  { hex: "#D2EED9", name: "Pale Sage" },
  { hex: "#CDEAE6", name: "Sage Aqua" },
  { hex: "#D8EBFB", name: "Glacier" },
  { hex: "#E2E6FA", name: "Ice Indigo" },
  { hex: "#F0DCF8", name: "Wisteria" },
  { hex: "#FFD8EB", name: "Bubblegum" },
  { hex: "#FFE5C8", name: "Cantaloupe" },
  { hex: "#FFF6CC", name: "Vanilla Glow" },
  { hex: "#DCF4DF", name: "Meadow" },
  { hex: "#D6F4F7", name: "Frost Blue" },
  { hex: "#DFDDFF", name: "Iris Cloud" },
  { hex: "#F5DAEE", name: "Mauve Silk" },
  { hex: "#FFDDD2", name: "Melon Soft" },
  { hex: "#E8EED6", name: "Almond Moss" },
];

function shuffleUniquePastels(): { hex: string; name: string }[] {
  const arr = [...PASTEL_PALETTE];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface StudioRenderOptions {
  w: number;
  h: number;
  fillPct: number;
  dropShadow: boolean;
  headlineBadge: string;
  featureTag1: string;
  featureTag2: string;
  badgeColor: string;
  borderPx: number;
  borderHex: string;
}

function buildProcessedProduct(
  imgEl: HTMLImageElement,
  brightness: number,
  contrast: number,
  keyCornerBg: boolean,
  tolerance: number,
  whiteCleanse: number
): HTMLCanvasElement | null {
  const proc = document.createElement("canvas");
  proc.width = imgEl.naturalWidth;
  proc.height = imgEl.naturalHeight;
  const pctx = proc.getContext("2d");
  if (!pctx) return null;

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
  return proc;
}

function renderComposition(
  ctx: CanvasRenderingContext2D,
  proc: HTMLCanvasElement | null,
  opts: StudioRenderOptions
) {
  const { w, h, fillPct, dropShadow, headlineBadge, featureTag1, featureTag2, badgeColor, borderPx, borderHex } =
    opts;

  const b = Math.max(0, Math.min(borderPx, Math.floor(Math.min(w, h) * 0.25)));

  // Background / pastel border outer fill
  if (b > 0) {
    ctx.fillStyle = borderHex;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(b, b, w - b * 2, h - b * 2);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }

  const innerW = w - b * 2;
  const innerH = h - b * 2;

  if (proc) {
    const maxW = innerW * (fillPct / 100);
    const maxH = innerH * (fillPct / 100);
    const scale = Math.min(maxW / proc.width, maxH / proc.height);
    const dw = proc.width * scale;
    const dh = proc.height * scale;
    const dx = b + (innerW - dw) / 2;
    const dy = b + (innerH - dh) / 2 + (headlineBadge.trim() ? innerH * 0.04 : 0);

    ctx.save();
    if (dropShadow) {
      ctx.shadowColor = "rgba(15, 23, 42, 0.16)";
      ctx.shadowBlur = Math.round(innerW * 0.025);
      ctx.shadowOffsetY = Math.round(innerH * 0.014);
    }
    ctx.drawImage(proc, dx, dy, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(b + innerW * 0.08, b + innerH * 0.1, innerW * 0.84, innerH * 0.8);
    ctx.fillStyle = "#64748b";
    ctx.font = `bold ${Math.round(innerW * 0.032)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Upload Product Photo to Preview Studio", w / 2, h / 2);
  }

  // Infographic Headline Badge (fits inside border frame cleanly)
  if (headlineBadge.trim()) {
    const barH = Math.round(innerH * 0.09);
    ctx.fillStyle = badgeColor;
    ctx.fillRect(b, b, innerW, barH);
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.round(innerW * 0.038)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(headlineBadge.trim().toUpperCase(), w / 2, b + barH / 2);
  }

  // Bottom Feature Callout Pills
  const tags = [featureTag1.trim(), featureTag2.trim()].filter(Boolean);
  if (tags.length > 0) {
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = `bold ${Math.round(innerW * 0.028)}px sans-serif`;
    const pillH = Math.round(innerH * 0.065);
    const y = h - b - pillH - Math.round(innerH * 0.035);
    const pillW = Math.round(innerW * 0.38);
    const gap = Math.round(innerW * 0.04);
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
}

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

  // Pastel Border & Batch ZIP states (default 20 px border)
  const [borderWidthPx, setBorderWidthPx] = useState(20);
  const [showBorderPreview, setShowBorderPreview] = useState(true);
  const [batchCount, setBatchCount] = useState(10);
  const [zipFormat, setZipFormat] = useState<"image/jpeg" | "image/png">("image/jpeg");
  const [palettePool, setPalettePool] = useState(PASTEL_PALETTE);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [zipBusy, setZipBusy] = useState(false);
  const [zipProgress, setZipProgress] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadedName, setUploadedName] = useState("");
  const [uploadError, setUploadError] = useState("");

  const activeBatchColors = useMemo(
    () => palettePool.slice(0, Math.max(1, Math.min(30, batchCount))),
    [palettePool, batchCount]
  );

  const previewBorderColor =
    activeBatchColors[activePreviewIdx % activeBatchColors.length]?.hex || PASTEL_PALETTE[0].hex;

  const processedProduct = useMemo(() => {
    if (!imgEl || typeof document === "undefined") return null;
    return buildProcessedProduct(imgEl, brightness, contrast, keyCornerBg, tolerance, whiteCleanse);
  }, [imgEl, brightness, contrast, keyCornerBg, tolerance, whiteCleanse]);

  useEffect(() => {
    const id = setTimeout(() => {
      setPalettePool(shuffleUniquePastels());
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const isImageMime = file.type.startsWith("image/");
    const isImageExt = /\.(jpe?g|png|webp|gif|bmp|avif|svg)$/i.test(file.name);
    if (!isImageMime && !isImageExt) {
      setUploadError("Please drop an image file (JPG, PNG, or WebP).");
      return;
    }
    setUploadError("");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setImgEl(img);
        setUploadedName(file.name);
      };
      img.onerror = () => setUploadError("Could not read this image file. Try JPG or PNG.");
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    // Prevent accidental full-tab navigation if dropped slightly outside the dropzone
    const preventWindowDrop = (e: DragEvent) => {
      e.preventDefault();
    };
    const handlePaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files || []).find((f) => f.type.startsWith("image/"));
      if (file) handleFile(file);
    };
    window.addEventListener("dragover", preventWindowDrop);
    window.addEventListener("drop", preventWindowDrop);
    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("dragover", preventWindowDrop);
      window.removeEventListener("drop", preventWindowDrop);
      window.removeEventListener("paste", handlePaste);
    };
  }, []);

  const onDragOverZone = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    if (!isDragOver) setIsDragOver(true);
  };

  const onDragLeaveZone = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = e.relatedTarget as Node | null;
    if (!next || !e.currentTarget.contains(next)) {
      setIsDragOver(false);
    }
  };

  const onDropZone = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const dt = e.dataTransfer;
    let file = dt?.files?.[0];
    if (!file && dt?.items) {
      for (const item of Array.from(dt.items)) {
        if (item.kind === "file") {
          const candidate = item.getAsFile();
          if (candidate) {
            file = candidate;
            break;
          }
        }
      }
    }
    handleFile(file);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w, h } = PRESET_DIMS[preset];
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    renderComposition(ctx, processedProduct, {
      w,
      h,
      fillPct,
      dropShadow,
      headlineBadge,
      featureTag1,
      featureTag2,
      badgeColor,
      borderPx: showBorderPreview ? borderWidthPx : 0,
      borderHex: previewBorderColor,
    });
  }, [
    processedProduct,
    preset,
    fillPct,
    dropShadow,
    headlineBadge,
    featureTag1,
    featureTag2,
    badgeColor,
    borderWidthPx,
    showBorderPreview,
    previewBorderColor,
  ]);

  const exportImage = (mime: "image/jpeg" | "image/png") => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL(mime, 0.94);
    const a = document.createElement("a");
    a.href = url;
    a.download = `listing-photo-${preset}.${mime === "image/png" ? "png" : "jpg"}`;
    a.click();
  };

  const handleShuffleColors = () => {
    setPalettePool(shuffleUniquePastels());
    setActivePreviewIdx(0);
    setZipProgress("");
  };

  const exportPastelBatchZip = async () => {
    if (zipBusy) return;
    setZipBusy(true);
    setZipProgress("");
    try {
      const count = Math.max(1, Math.min(30, batchCount));
      // Guarantee fresh random non-duplicate palette slice for batch
      const chosen = activeBatchColors.slice(0, count);
      const { w, h } = PRESET_DIMS[preset];
      const ext = zipFormat === "image/png" ? "png" : "jpg";

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const ctx = off.getContext("2d");
      if (!ctx) return;

      const zip = new JSZip();

      for (let i = 0; i < chosen.length; i++) {
        const swatch = chosen[i];
        setZipProgress(`Generating ${i + 1} / ${chosen.length} (${swatch.name})…`);
        renderComposition(ctx, processedProduct, {
          w,
          h,
          fillPct,
          dropShadow,
          headlineBadge,
          featureTag1,
          featureTag2,
          badgeColor,
          borderPx: borderWidthPx,
          borderHex: swatch.hex,
        });

        const blob = await new Promise<Blob | null>((resolve) =>
          off.toBlob(resolve, zipFormat, 0.93)
        );
        if (blob) {
          const slugName = swatch.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
          const num = String(i + 1).padStart(2, "0");
          zip.file(`listing-${num}-${preset}-${borderWidthPx}px-${slugName}.${ext}`, blob);
        }

        // Yield cleanly to keep browser UI responsive
        await new Promise((r) => setTimeout(r, 0));
      }

      setZipProgress("Packing ZIP archive…");
      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, `listing-photos-${chosen.length}-pastel-borders-${borderWidthPx}px.zip`);
      setZipProgress(`Downloaded ${chosen.length} unique ${borderWidthPx}px pastel-border photos (.zip)!`);
    } finally {
      setZipBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <label
            htmlFor="photo-upload"
            onDragEnter={onDragOverZone}
            onDragOver={onDragOverZone}
            onDragLeave={onDragLeaveZone}
            onDrop={onDropZone}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-6 text-center transition-colors cursor-pointer ${
              isDragOver
                ? "border-[#f26430] bg-orange-50/80 ring-2 ring-[#f26430]/30"
                : "border-slate-300 bg-slate-50 hover:border-[#f26430]"
            }`}
          >
            <Upload className="w-7 h-7 text-[#c2410c] mb-1.5" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900">
              {isDragOver
                ? "Drop your product photo here!"
                : "Drag & Drop Product Photo or Click to Upload"}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              {uploadedName
                ? `Loaded: ${uploadedName} (drop another or paste Ctrl+V to replace)`
                : "Supports JPG, PNG, WebP · You can also drop directly onto the preview or paste (⌘V)"}
            </span>
            {uploadError && (
              <span className="mt-1.5 text-xs font-semibold text-rose-700" role="alert">
                {uploadError}
              </span>
            )}
            <input
              id="photo-upload"
              type="file"
              accept="image/*"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.currentTarget.value = "";
              }}
              className="visually-hidden"
            />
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

          {/* Pastel Border & 1-to-30 Batch ZIP Generator */}
          <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#f26430]" aria-hidden="true" />
                  Random Pastel Borders (1–30 Unique ZIP Batch)
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Generate up to 30 unique non-duplicate pastel bordered variations for Meesho/Flipkart CTR testing.
                </p>
              </div>
              <button
                type="button"
                onClick={handleShuffleColors}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:border-[#f26430] hover:text-[#c2410c] cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                Shuffle Colors
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                  <label htmlFor="pm-border-px">Border Thickness (Default 20 px)</label>
                  <span className="font-mono font-bold text-[#c2410c]">{borderWidthPx} px</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="pm-border-px"
                    type="range"
                    min={0}
                    max={80}
                    value={borderWidthPx}
                    onChange={(e) => setBorderWidthPx(Number(e.target.value))}
                    className="flex-1 accent-[#f26430]"
                  />
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={borderWidthPx}
                    onChange={(e) => setBorderWidthPx(Math.max(0, Math.min(120, Number(e.target.value) || 0)))}
                    aria-label="Border width in pixels"
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-mono text-center"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between font-semibold text-slate-700 mb-1">
                  <label htmlFor="pm-batch-count">Unique Images to Generate (1–30)</label>
                  <span className="font-mono font-bold text-[#c2410c]">{batchCount} files</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="pm-batch-count"
                    type="range"
                    min={1}
                    max={30}
                    value={batchCount}
                    onChange={(e) => setBatchCount(Number(e.target.value))}
                    className="flex-1 accent-[#f26430]"
                  />
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={batchCount}
                    onChange={(e) => setBatchCount(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                    aria-label="Number of unique pastel variations"
                    className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-mono text-center"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="inline-flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showBorderPreview}
                  onChange={(e) => setShowBorderPreview(e.target.checked)}
                  className="h-4 w-4 accent-[#f26430]"
                />
                Show border in live preview
              </label>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-600">Quick count:</span>
                {[5, 10, 20, 30].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setBatchCount(n)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold cursor-pointer border ${
                      batchCount === n
                        ? "border-[#f26430] bg-[#f26430] text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <select
                  value={zipFormat}
                  onChange={(e) => setZipFormat(e.target.value as "image/jpeg" | "image/png")}
                  aria-label="ZIP output image format"
                  className="ml-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-700"
                >
                  <option value="image/jpeg">JPG</option>
                  <option value="image/png">PNG</option>
                </select>
              </div>
            </div>

            {/* Unique Non-Duplicate Pastel Swatches Preview */}
            <div>
              <p className="text-[11px] font-semibold text-slate-600 mb-1.5">
                {activeBatchColors.length} Unique Selected Pastel Borders (click any swatch to preview):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeBatchColors.map((sw, idx) => {
                  const selected = idx === activePreviewIdx % activeBatchColors.length;
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => {
                        setActivePreviewIdx(idx);
                        setShowBorderPreview(true);
                      }}
                      title={`#${idx + 1}: ${sw.name} (${sw.hex})`}
                      aria-label={`Preview border #${idx + 1} ${sw.name}`}
                      className={`h-6 w-6 rounded-md border text-[9px] font-mono font-bold transition-transform cursor-pointer ${
                        selected
                          ? "border-slate-900 scale-110 ring-2 ring-[#f26430]"
                          : "border-slate-300/80 hover:scale-105"
                      }`}
                      style={{ backgroundColor: sw.hex, color: "#1e293b" }}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={exportPastelBatchZip}
              disabled={zipBusy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f1e26] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white hover:bg-[#1a3340] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Archive className="w-4 h-4 text-[#ff8559]" aria-hidden="true" />
              {zipBusy
                ? zipProgress || "Generating ZIP…"
                : `Download ${batchCount} Unique ${borderWidthPx}px Pastel Border Photos (.zip)`}
            </button>
            {zipProgress && !zipBusy && (
              <p className="text-xs font-semibold text-emerald-700" role="status">
                {zipProgress}
              </p>
            )}
          </div>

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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              Studio Preview ({PRESET_DIMS[preset].w}×{PRESET_DIMS[preset].h}px)
            </h2>
            {showBorderPreview && borderWidthPx > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
                <span
                  className="h-3 w-3 rounded-sm border border-white/40"
                  style={{ backgroundColor: previewBorderColor }}
                  aria-hidden="true"
                />
                {borderWidthPx}px Pastel Border
              </span>
            )}
          </div>

          <div
            onDragEnter={onDragOverZone}
            onDragOver={onDragOverZone}
            onDragLeave={onDragLeaveZone}
            onDrop={onDropZone}
            className={`rounded-xl bg-white p-2 flex justify-center transition-all ${
              isDragOver ? "ring-4 ring-[#f26430] bg-orange-50" : ""
            }`}
          >
            <canvas ref={canvasRef} className="max-h-[420px] w-auto max-w-full rounded-lg border border-slate-200" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => exportImage("image/jpeg")} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#d95322] cursor-pointer">
              <Download className="w-4 h-4" aria-hidden="true" /> Single JPG
            </button>
            <button type="button" onClick={() => exportImage("image/png")} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/15 cursor-pointer">
              <Download className="w-4 h-4" aria-hidden="true" /> Single PNG
            </button>
          </div>

          <button
            type="button"
            onClick={exportPastelBatchZip}
            disabled={zipBusy}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Archive className="w-4 h-4" aria-hidden="true" />
            {zipBusy
              ? zipProgress || "Generating ZIP…"
              : `Batch ZIP: ${batchCount} Unique Pastel Borders (${borderWidthPx}px)`}
          </button>
        </div>
      </div>
    </div>
  );
}
