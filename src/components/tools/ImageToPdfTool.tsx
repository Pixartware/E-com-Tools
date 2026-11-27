"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import { Upload, Download, RotateCw, Trash2, ArrowUp, ArrowDown, FileImage } from "lucide-react";
import { downloadBlob } from "@/lib/format";

interface PhotoPage {
  id: string;
  name: string;
  dataUrl: string;
  rotation: number; // 0, 90, 180, 270
}

type ScanLook = "clean" | "bw" | "grey" | "original";

export function ImageToPdfTool() {
  const [pages, setPages] = useState<PhotoPage[]>([]);
  const [scanLook, setScanLook] = useState<ScanLook>("clean");
  const [pageSize, setPageSize] = useState<"a4" | "letter" | "fit">("a4");
  const [margin, setMargin] = useState<0 | 18 | 36>(18);
  const [quality, setQuality] = useState<0.92 | 0.68>(0.92);
  const [fileName, setFileName] = useState("scanned-documents");
  const [busy, setBusy] = useState(false);

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList) return;
    const loaded: PhotoPage[] = [];
    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith("image/")) continue;
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.readAsDataURL(file);
      });
      loaded.push({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        name: file.name,
        dataUrl,
        rotation: 0,
      });
    }
    setPages((prev) => [...prev, ...loaded]);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    const copy = [...pages];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setPages(copy);
  };

  const renderProcessedJpeg = async (p: PhotoPage): Promise<{ bytes: Uint8Array; w: number; h: number }> => {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = p.dataUrl;
    });

    const rot = p.rotation % 360;
    const swap = rot === 90 || rot === 270;
    const cw = swap ? img.naturalHeight : img.naturalWidth;
    const ch = swap ? img.naturalWidth : img.naturalHeight;

    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate((rot * Math.PI) / 180);
    if (scanLook === "clean") ctx.filter = "contrast(135%) brightness(108%) saturate(90%)";
    else if (scanLook === "grey") ctx.filter = "grayscale(100%) contrast(120%)";
    else if (scanLook === "bw") ctx.filter = "grayscale(100%) contrast(210%) brightness(115%)";
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();

    const jpegDataUrl = canvas.toDataURL("image/jpeg", quality);
    const bin = atob(jpegDataUrl.split(",")[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, w: cw, h: ch };
  };

  const buildPdf = async () => {
    if (pages.length === 0) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.create();
      for (const p of pages) {
        const { bytes, w, h } = await renderProcessedJpeg(p);
        const embedded = await doc.embedJpg(bytes);

        const targetW = pageSize === "a4" ? 595.28 : pageSize === "letter" ? 612 : w + margin * 2;
        const targetH = pageSize === "a4" ? 841.89 : pageSize === "letter" ? 792 : h + margin * 2;

        const pdfPage = doc.addPage([targetW, targetH]);
        const availW = targetW - margin * 2;
        const availH = targetH - margin * 2;
        const scale = Math.min(availW / w, availH / h);
        const dw = w * scale;
        const dh = h * scale;
        pdfPage.drawImage(embedded, {
          x: (targetW - dw) / 2,
          y: (targetH - dh) / 2,
          width: dw,
          height: dh,
        });
      }
      const out = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(out)], { type: "application/pdf" }),
        `${fileName.trim() || "document"}.pdf`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-8 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <label
            htmlFor="img2pdf-upload"
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-[#f26430] cursor-pointer"
          >
            <Upload className="w-8 h-8 text-[#c2410c] mb-2" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900">
              Select Photos (JPG, PNG, WebP — up to 50 pages)
            </span>
            <span className="text-xs text-slate-600 mt-1">
              Runs locally in your browser · Rotate, reorder, and apply Clean Scan filters
            </span>
            <input id="img2pdf-upload" type="file" accept="image/*" multiple onChange={(e) => handleUpload(e.target.files)} className="visually-hidden" />
          </label>

          {pages.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {pages.map((p, idx) => (
                <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 flex flex-col justify-between">
                  <div className="h-36 flex items-center justify-center overflow-hidden rounded-lg bg-white border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.dataUrl}
                      alt={p.name}
                      style={{
                        transform: `rotate(${p.rotation}deg)`,
                        filter:
                          scanLook === "clean"
                            ? "contrast(1.35) brightness(1.08)"
                            : scanLook === "grey"
                              ? "grayscale(1)"
                              : scanLook === "bw"
                                ? "grayscale(1) contrast(2.1)"
                                : "none",
                      }}
                      className="max-h-32 w-auto object-contain"
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">#{idx + 1}</span>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => move(idx, -1)} aria-label="Move page earlier" className="rounded p-1 hover:bg-slate-200 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" aria-hidden="true" /></button>
                      <button type="button" onClick={() => move(idx, 1)} aria-label="Move page later" className="rounded p-1 hover:bg-slate-200 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" aria-hidden="true" /></button>
                      <button type="button" onClick={() => setPages((prev) => prev.map((x) => x.id === p.id ? { ...x, rotation: (x.rotation + 90) % 360 } : x))} aria-label="Rotate 90 degrees" className="rounded p-1 hover:bg-slate-200 cursor-pointer"><RotateCw className="w-3.5 h-3.5" aria-hidden="true" /></button>
                      <button type="button" onClick={() => setPages((prev) => prev.filter((x) => x.id !== p.id))} aria-label="Remove page" className="rounded p-1 text-rose-700 hover:bg-rose-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="lg:col-span-4">
        <div className="sticky top-24 rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-4">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <FileImage className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            PDF Output Settings
          </h2>

          <div>
            <p className="text-xs text-slate-300 font-bold mb-1.5">Document Scan Look</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["clean", "Clean Scan"],
                  ["bw", "B&W Crisp"],
                  ["grey", "Greyscale"],
                  ["original", "Original Photo"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setScanLook(id)}
                  aria-pressed={scanLook === id}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-bold cursor-pointer ${
                    scanLook === id ? "border-[#f26430] bg-[#f26430] text-white" : "border-slate-600 bg-white/5 text-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="i2p-size" className="block text-slate-300 font-semibold mb-1">Page Size</label>
              <select id="i2p-size" value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)} className="w-full rounded-lg bg-slate-800 border border-slate-600 px-2.5 py-2 text-white">
                <option value="a4">A4</option>
                <option value="letter">Letter</option>
                <option value="fit">Fit to Photo</option>
              </select>
            </div>
            <div>
              <label htmlFor="i2p-margin" className="block text-slate-300 font-semibold mb-1">Margin</label>
              <select id="i2p-margin" value={margin} onChange={(e) => setMargin(Number(e.target.value) as 0 | 18 | 36)} className="w-full rounded-lg bg-slate-800 border border-slate-600 px-2.5 py-2 text-white">
                <option value={0}>None</option>
                <option value={18}>Small</option>
                <option value={36}>Normal</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="i2p-qual" className="block text-slate-300 font-semibold mb-1">File Size</label>
              <select id="i2p-qual" value={quality} onChange={(e) => setQuality(Number(e.target.value) as 0.92 | 0.68)} className="w-full rounded-lg bg-slate-800 border border-slate-600 px-2.5 py-2 text-white">
                <option value={0.92}>High Quality</option>
                <option value={0.68}>Small File (&lt;1MB)</option>
              </select>
            </div>
            <div>
              <label htmlFor="i2p-fn" className="block text-slate-300 font-semibold mb-1">File Name</label>
              <input id="i2p-fn" type="text" value={fileName} onChange={(e) => setFileName(e.target.value)} className="w-full rounded-lg bg-slate-800 border border-slate-600 px-2.5 py-2 text-white" />
            </div>
          </div>

          <button
            type="button"
            disabled={pages.length === 0 || busy}
            onClick={buildPdf}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-5 py-3.5 text-sm font-extrabold text-white hover:bg-[#d95322] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {busy ? "Generating PDF…" : `Download PDF (${pages.length} pages)`}
          </button>
        </div>
      </div>
    </div>
  );
}
