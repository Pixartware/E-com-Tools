"use client";

import JsBarcode from "jsbarcode";
import QRCode from "qrcode";

let pdfJsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

export async function getPdfJs() {
  if (!pdfJsPromise) {
    pdfJsPromise = import("pdfjs-dist").then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return pdfjs;
    });
  }
  return pdfJsPromise;
}

export interface PdfPageTextInfo {
  pageIndex: number;
  width: number;
  height: number;
  fullText: string;
  lines: Array<{ text: string; y: number; x: number }>;
}

export async function extractPdfPagesInfo(
  bytes: ArrayBuffer
): Promise<PdfPageTextInfo[]> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) });
  const doc = await loadingTask.promise;
  const pages: PdfPageTextInfo[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();
    const lines: Array<{ text: string; y: number; x: number }> = [];
    const textParts: string[] = [];

    for (const item of textContent.items) {
      if ("str" in item && item.str.trim()) {
        textParts.push(item.str);
        const transform = item.transform;
        lines.push({
          text: item.str.trim(),
          x: transform[4] ?? 0,
          y: transform[5] ?? 0,
        });
      }
    }

    pages.push({
      pageIndex: i - 1,
      width: viewport.width,
      height: viewport.height,
      fullText: textParts.join(" "),
      lines,
    });
  }

  return pages;
}

export async function renderPdfPageToDataUrl(
  bytes: ArrayBuffer,
  pageIndex = 0,
  scale = 1.4
): Promise<{ dataUrl: string; width: number; height: number }> {
  const pdfjs = await getPdfJs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  const page = await doc.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return {
    dataUrl: canvas.toDataURL("image/png"),
    width: canvas.width,
    height: canvas.height,
  };
}

export function renderCode128PngBytes(
  value: string,
  options?: { width?: number; height?: number; displayValue?: boolean; fontSize?: number }
): Uint8Array {
  const canvas = document.createElement("canvas");
  const safeVal = value.trim() || "SKU-001";
  JsBarcode(canvas, safeVal, {
    format: "CODE128",
    width: options?.width ?? 2,
    height: options?.height ?? 56,
    displayValue: options?.displayValue ?? true,
    fontSize: options?.fontSize ?? 14,
    margin: 4,
    background: "#ffffff",
    lineColor: "#000000",
  });
  const dataUrl = canvas.toDataURL("image/png");
  return dataUrlToUint8Array(dataUrl);
}

export function renderCode128DataUrl(
  value: string,
  options?: { width?: number; height?: number; displayValue?: boolean }
): string {
  if (typeof document === "undefined") return "";
  const canvas = document.createElement("canvas");
  const safeVal = value.trim() || "SKU-001";
  JsBarcode(canvas, safeVal, {
    format: "CODE128",
    width: options?.width ?? 2,
    height: options?.height ?? 48,
    displayValue: options?.displayValue ?? true,
    fontSize: 13,
    margin: 4,
    background: "#ffffff",
    lineColor: "#000000",
  });
  return canvas.toDataURL("image/png");
}

export async function renderQrPngBytes(
  text: string,
  size = 240,
  dark = "#0f172a"
): Promise<Uint8Array> {
  const dataUrl = await QRCode.toDataURL(text, {
    width: size,
    margin: 1,
    color: { dark, light: "#ffffff" },
  });
  return dataUrlToUint8Array(dataUrl);
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] || "";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
