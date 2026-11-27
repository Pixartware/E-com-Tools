"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument, StandardFonts, degrees, rgb, type PDFImage } from "pdf-lib";
import {
  Upload,
  Scissors,
  Download,
  FileCheck2,
  AlertCircle,
  Trash2,
  QrCode,
  Star,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import { extractPdfPagesInfo, renderPdfPageToDataUrl, renderQrPngBytes, type PdfPageTextInfo } from "@/lib/pdf-client";
import { downloadBlob } from "@/lib/format";
import {
  DEFAULT_CROP_MARGINS,
  DEFAULT_STORE_BANNER,
  MM_TO_POINTS,
  detectMarketplaceScored,
  extractMarketplaceLabelsFromFile,
  filterDuplicateItems,
  sortParsedLabels,
  type CropMarginsMM,
  type CropRect,
  type InvoiceMode,
  type LabelMarketplace,
  type MarketplaceSelectMode,
  type ParsedLabelItem,
  type PrintLayout,
  type SortDirection,
  type SortField,
  type StoreBannerSettings,
} from "@/lib/label-studio-engine";

interface UploadedPdf {
  id: string;
  name: string;
  bytes: ArrayBuffer;
  pageCount: number;
  pagesInfo: PdfPageTextInfo[];
  mediaBoxes: CropRect[];
  detectedMarketplace: LabelMarketplace;
  previewUrl?: string;
}

const BANNER_STORAGE_KEY = "ecom_tools_label_store_banner_v1";
const CROPS_STORAGE_KEY = "ecom_tools_label_crops_v1";

// Star polygon oriented upright with top tip pointing upwards in PDF coordinates (Y-up)
const STAR_SVG_PATH =
  "M 0 5 L 1.18 1.62 L 4.76 1.55 L 1.90 -0.62 L 2.94 -4.05 L 0 -2.00 L -2.94 -4.05 L -1.90 -0.62 L -4.76 1.55 L -1.18 1.62 Z";

function computeAmazonSkuFontSize(lines: string[], boxW: number, measure: (s: string, sz: number) => number) {
  let fontSize = lines.length > 2 ? 6.5 : lines.length > 1 ? 7.5 : 8.5;
  for (const line of lines) {
    while (measure(line, fontSize) > boxW - 10 && fontSize > 4.5) {
      fontSize -= 0.5;
    }
  }
  return fontSize;
}

export function LabelCropperTool() {
  const [files, setFiles] = useState<UploadedPdf[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const [marketplaceMode, setMarketplaceMode] = useState<MarketplaceSelectMode>("auto");
  const [cropMargins, setCropMargins] = useState<Record<LabelMarketplace, CropMarginsMM>>(
    DEFAULT_CROP_MARGINS
  );
  const [editCropMp, setEditCropMp] = useState<LabelMarketplace>("meesho");
  const [showPrecisionCrops, setShowPrecisionCrops] = useState(false);

  const [printLayout, setPrintLayout] = useState<PrintLayout>("a4_4up");
  const [sortField, setSortField] = useState<SortField>("original");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [showSkuStrip, setShowSkuStrip] = useState(true);
  const [printAmazonSku, setPrintAmazonSku] = useState(true);
  const [dedupeLabels, setDedupeLabels] = useState(true);
  const [showCutGuides, setShowCutGuides] = useState(true);
  const [showBorders, setShowBorders] = useState(false);
  const [invoiceMode, setInvoiceMode] = useState<InvoiceMode>("separate_a4");

  const [storeBanner, setStoreBanner] = useState<StoreBannerSettings>(DEFAULT_STORE_BANNER);
  const [qrPreviewUrl, setQrPreviewUrl] = useState("");

  const [processing, setProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Generated output preview state
  const [outputLabelsBytes, setOutputLabelsBytes] = useState<Uint8Array | null>(null);
  const [outputInvoicesBytes, setOutputInvoicesBytes] = useState<Uint8Array | null>(null);
  const [previewDocTab, setPreviewDocTab] = useState<"labels" | "invoices">("labels");
  const [previewSheetPage, setPreviewSheetPage] = useState(1);
  const [previewSheetTotal, setPreviewSheetTotal] = useState(0);
  const [previewSheetUrl, setPreviewSheetUrl] = useState("");
  const [stats, setStats] = useState({ labels: 0, invoices: 0, duplicatesOmitted: 0, sheets: 0 });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const id = setTimeout(() => {
      try {
        const rawBanner = window.localStorage.getItem(BANNER_STORAGE_KEY);
        if (rawBanner) {
          setStoreBanner((prev) => ({ ...prev, ...JSON.parse(rawBanner) }));
        }
        const rawCrops = window.localStorage.getItem(CROPS_STORAGE_KEY);
        if (rawCrops) {
          setCropMargins((prev) => ({ ...prev, ...JSON.parse(rawCrops) }));
        }
      } catch {
        // Ignore storage read errors
      }
    }, 0);
    return () => {
      mountedRef.current = false;
      clearTimeout(id);
    };
  }, []);

  const updateStoreBanner = (patch: Partial<StoreBannerSettings>) => {
    setStoreBanner((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(BANNER_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const updateCropEdge = (mp: LabelMarketplace, key: keyof CropMarginsMM, val: number) => {
    const clean = Math.max(0, Math.min(250, val));
    setCropMargins((prev) => {
      const next = { ...prev, [mp]: { ...prev[mp], [key]: clean } };
      try {
        window.localStorage.setItem(CROPS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  // Live QR preview thumbnail for settings
  useEffect(() => {
    let active = true;
    const url =
      storeBanner.amazonStoreUrl.trim() ||
      storeBanner.meeshoStoreUrl.trim() ||
      storeBanner.flipkartStoreUrl.trim();
    if (!url) {
      const t = setTimeout(() => {
        if (active) setQrPreviewUrl("");
      }, 0);
      return () => {
        active = false;
        clearTimeout(t);
      };
    }
    void renderQrPngBytes(url, 120)
      .then((bytes) => {
        if (!active) return;
        const blob = new Blob([new Uint8Array(bytes)], { type: "image/png" });
        const reader = new FileReader();
        reader.onload = () => {
          if (active) setQrPreviewUrl(String(reader.result || ""));
        };
        reader.readAsDataURL(blob);
      })
      .catch(() => {
        if (active) setQrPreviewUrl("");
      });
    return () => {
      active = false;
    };
  }, [storeBanner.amazonStoreUrl, storeBanner.meeshoStoreUrl, storeBanner.flipkartStoreUrl]);

  const handleFilesSelected = useCallback(async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage("");
    setStatusMessage("Inspecting uploaded PDF pages…");

    const loaded: UploadedPdf[] = [];
    try {
      for (const file of Array.from(fileList)) {
        if (!file.name.toLowerCase().endsWith(".pdf")) continue;
        const bytes = await file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(bytes.slice(0));
        const mediaBoxes: CropRect[] = pdfDoc.getPages().map((p) => p.getMediaBox());
        const pagesInfo = await extractPdfPagesInfo(bytes);
        const sampleText = pagesInfo
          .slice(0, 4)
          .map((p) => p.fullText)
          .join(" ");
        const { marketplace } = detectMarketplaceScored(sampleText);

        let previewUrl: string | undefined;
        try {
          const rendered = await renderPdfPageToDataUrl(bytes, 0, 1.0);
          previewUrl = rendered.dataUrl;
        } catch {
          previewUrl = undefined;
        }

        loaded.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          name: file.name,
          bytes,
          pageCount: pagesInfo.length,
          pagesInfo,
          mediaBoxes,
          detectedMarketplace: marketplace,
          previewUrl,
        });
      }

      if (loaded.length === 0) {
        setErrorMessage("No valid PDF files selected. Please upload shipping label PDFs.");
        setStatusMessage("");
        return;
      }

      setFiles((prev) => [...prev, ...loaded]);
      setEditCropMp(loaded[0].detectedMarketplace);
      setStatusMessage(
        `Added ${loaded.length} PDF(s) (${loaded.reduce((s, f) => s + f.pageCount, 0)} pages) — detected ${loaded[0].detectedMarketplace.toUpperCase()}.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not read PDF file.");
      setStatusMessage("");
    }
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
    let fileList: File[] = [];
    if (dt?.files && dt.files.length > 0) {
      fileList = Array.from(dt.files);
    } else if (dt?.items) {
      for (const item of Array.from(dt.items)) {
        if (item.kind === "file") {
          const f = item.getAsFile();
          if (f) fileList.push(f);
        }
      }
    }
    void handleFilesSelected(fileList);
  };

  // Prevent browser opening dropped PDF outside dropzone, and allow dropping PDF anywhere on the page
  useEffect(() => {
    const preventWindowDrag = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    };
    const onWindowDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      const dt = e.dataTransfer;
      const pdfs: File[] = [];
      if (dt?.files && dt.files.length > 0) {
        for (const f of Array.from(dt.files)) {
          if (f.name.toLowerCase().endsWith(".pdf") || f.type === "application/pdf") {
            pdfs.push(f);
          }
        }
      } else if (dt?.items) {
        for (const item of Array.from(dt.items)) {
          if (item.kind === "file") {
            const f = item.getAsFile();
            if (f && (f.name.toLowerCase().endsWith(".pdf") || f.type === "application/pdf")) {
              pdfs.push(f);
            }
          }
        }
      }
      if (pdfs.length > 0) {
        void handleFilesSelected(pdfs);
      }
    };
    const handlePaste = (e: ClipboardEvent) => {
      const pdfs = Array.from(e.clipboardData?.files || []).filter(
        (f) => f.name.toLowerCase().endsWith(".pdf") || f.type === "application/pdf"
      );
      if (pdfs.length > 0) {
        void handleFilesSelected(pdfs);
      }
    };

    window.addEventListener("dragover", preventWindowDrag);
    window.addEventListener("drop", onWindowDrop);
    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("dragover", preventWindowDrag);
      window.removeEventListener("drop", onWindowDrop);
      window.removeEventListener("paste", handlePaste);
    };
  }, [handleFilesSelected]);

  // Live crop rectangle preview on first uploaded PDF page 1
  const firstPageOverlay = useMemo(() => {
    const f = files[0];
    if (!f || !f.pagesInfo[0]) return null;
    const mp: LabelMarketplace =
      marketplaceMode === "auto" ? f.detectedMarketplace : marketplaceMode;
    const extracted = extractMarketplaceLabelsFromFile(
      f.id,
      f.name,
      [f.pagesInfo[0]],
      [f.mediaBoxes[0]],
      mp,
      cropMargins[mp]
    );
    const firstLabel = extracted.labels[0];
    if (!firstLabel) return null;
    const { pageBounds, cropRect } = firstLabel;
    return {
      leftPct: ((cropRect.x - pageBounds.x) / pageBounds.width) * 100,
      bottomPct: ((cropRect.y - pageBounds.y) / pageBounds.height) * 100,
      widthPct: (cropRect.width / pageBounds.width) * 100,
      heightPct: (cropRect.height / pageBounds.height) * 100,
      marketplace: mp,
    };
  }, [files, marketplaceMode, cropMargins]);

  // Render generated output sheet page preview when output PDF updates
  useEffect(() => {
    const activeBytes =
      previewDocTab === "invoices" && outputInvoicesBytes ? outputInvoicesBytes : outputLabelsBytes;
    if (!activeBytes) {
      const t = setTimeout(() => {
        setPreviewSheetUrl("");
        setPreviewSheetTotal(0);
      }, 0);
      return () => clearTimeout(t);
    }
    let active = true;
    const buf = activeBytes.slice().buffer;
    void (async () => {
      try {
        const doc = await PDFDocument.load(buf);
        const total = doc.getPageCount();
        const safePage = Math.max(1, Math.min(total, previewSheetPage));
        const rendered = await renderPdfPageToDataUrl(buf, safePage - 1, 1.35);
        if (!active) return;
        setPreviewSheetTotal(total);
        if (safePage !== previewSheetPage) setPreviewSheetPage(safePage);
        setPreviewSheetUrl(rendered.dataUrl);
      } catch {
        if (active) setPreviewSheetUrl("");
      }
    })();
    return () => {
      active = false;
    };
  }, [outputLabelsBytes, outputInvoicesBytes, previewDocTab, previewSheetPage]);

  const handleProcess = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setErrorMessage("");
    setStatusMessage("Extracting exact marketplace label bounds and building print PDF…");

    try {
      const sourceDocs = new Map<string, PDFDocument>();
      const rawLabels: ParsedLabelItem[] = [];
      const rawInvoices: ParsedLabelItem[] = [];

      for (const f of files) {
        const srcDoc = await PDFDocument.load(f.bytes.slice(0));
        sourceDocs.set(f.id, srcDoc);
        const effMp: LabelMarketplace =
          marketplaceMode === "auto" ? f.detectedMarketplace : marketplaceMode;
        const { labels, invoices } = extractMarketplaceLabelsFromFile(
          f.id,
          f.name,
          f.pagesInfo,
          f.mediaBoxes,
          effMp,
          cropMargins[effMp]
        );
        rawLabels.push(...labels);
        rawInvoices.push(...invoices);
      }

      const labelDedup = dedupeLabels
        ? filterDuplicateItems(rawLabels)
        : { unique: rawLabels, duplicateCount: 0 };
      const invDedup = dedupeLabels
        ? filterDuplicateItems(rawInvoices)
        : { unique: rawInvoices, duplicateCount: 0 };

      const sortedLabels = sortParsedLabels(labelDedup.unique, sortField, sortDirection);
      const sortedInvoices = sortParsedLabels(invDedup.unique, sortField, sortDirection);

      const qrCache = new Map<string, PDFImage>();

      const drawBottomReviewBanner = async (
        page: ReturnType<PDFDocument["addPage"]>,
        doc: PDFDocument,
        rect: CropRect,
        mp: LabelMarketplace,
        regularFont: Awaited<ReturnType<PDFDocument["embedFont"]>>,
        boldFont: Awaited<ReturnType<PDFDocument["embedFont"]>>
      ) => {
        page.drawRectangle({
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          color: rgb(1, 1, 1),
          borderWidth: 0,
        });

        page.drawLine({
          start: { x: rect.x + 2, y: rect.y + rect.height },
          end: { x: rect.x + rect.width - 2, y: rect.y + rect.height },
          thickness: 0.6,
          color: rgb(0.75, 0.75, 0.75),
        });

        let rawUrl = "";
        let mpName = "Store";
        if (mp === "amazon") {
          rawUrl = storeBanner.amazonStoreUrl;
          mpName = "Amazon";
        } else if (mp === "meesho") {
          rawUrl = storeBanner.meeshoStoreUrl;
          mpName = "Meesho";
        } else if (mp === "flipkart") {
          rawUrl = storeBanner.flipkartStoreUrl;
          mpName = "Flipkart";
        } else {
          rawUrl = storeBanner.amazonStoreUrl || storeBanner.meeshoStoreUrl;
        }

        const trimmedUrl = (rawUrl || "").trim();
        const hasQR = trimmedUrl.length > 4 && /^https?:\/\//i.test(trimmedUrl);
        const reviewText = (storeBanner.reviewText || DEFAULT_STORE_BANNER.reviewText).trim();

        const starScale = 0.62;
        const starSpacing = 6.8;
        const goldColor = rgb(0.9, 0.68, 0);

        const drawStars = (sx: number, sy: number) => {
          for (let i = 0; i < 5; i++) {
            page.drawSvgPath(STAR_SVG_PATH, {
              x: sx + i * starSpacing,
              y: sy,
              scale: starScale,
              color: goldColor,
            });
          }
        };

        if (hasQR) {
          let qrImg = qrCache.get(trimmedUrl);
          if (!qrImg) {
            const qrBytes = await renderQrPngBytes(trimmedUrl, 160, "#000000");
            qrImg = await doc.embedPng(qrBytes);
            qrCache.set(trimmedUrl, qrImg);
          }

          const qrPad = 2.5;
          const qrSize = Math.max(12, rect.height - qrPad * 2);
          const qrX = rect.x + rect.width - qrSize - 4;
          const qrY = rect.y + qrPad;

          page.drawImage(qrImg, { x: qrX, y: qrY, width: qrSize, height: qrSize });
          page.drawRectangle({
            x: qrX,
            y: qrY,
            width: qrSize,
            height: qrSize,
            borderColor: rgb(0.8, 0.8, 0.8),
            borderWidth: 0.5,
          });

          const textStartX = rect.x + 6;
          const maxTextW = Math.max(12, qrX - textStartX - 8);
          const starsW = 5 * starSpacing;
          const line1Y = rect.y + rect.height * 0.56;

          drawStars(textStartX + 2, line1Y + 2.5);

          let revSize = 7.4;
          let revTxt = reviewText;
          const availRev = Math.max(20, maxTextW - starsW - 6);
          while (boldFont.widthOfTextAtSize(revTxt, revSize) > availRev && revSize > 5.2) {
            revSize -= 0.4;
          }
          if (boldFont.widthOfTextAtSize(revTxt, revSize) > availRev) {
            while (
              revTxt.length > 5 &&
              boldFont.widthOfTextAtSize(revTxt + "...", revSize) > availRev
            ) {
              revTxt = revTxt.slice(0, -1);
            }
            revTxt += "...";
          }

          page.drawText(revTxt, {
            x: textStartX + starsW + 6,
            y: line1Y,
            size: revSize,
            font: boldFont,
            color: rgb(0, 0, 0),
          });

          page.drawText(`Scan QR for ${mpName} Store & Offers ->`, {
            x: textStartX + 2,
            y: rect.y + rect.height * 0.2,
            size: 6.5,
            font: regularFont,
            color: rgb(0.32, 0.32, 0.32),
          });
        } else {
          // Centered 5-star review request banner cleanly styled without QR
          const line1Y = rect.y + rect.height * 0.56;
          const line2Y = rect.y + rect.height * 0.2;
          const starsW = 5 * starSpacing;

          let revSize = 7.5;
          const revTxt = reviewText;
          while (
            boldFont.widthOfTextAtSize(revTxt, revSize) + starsW * 2 + 16 > rect.width - 8 &&
            revSize > 5.2
          ) {
            revSize -= 0.4;
          }
          const revW = boldFont.widthOfTextAtSize(revTxt, revSize);
          const totalW = starsW + 8 + revW + 8 + starsW;
          const sx = rect.x + Math.max(4, (rect.width - totalW) / 2);

          drawStars(sx + 2, line1Y + 2.5);
          page.drawText(revTxt, {
            x: sx + starsW + 6,
            y: line1Y,
            size: revSize,
            font: boldFont,
            color: rgb(0, 0, 0),
          });
          drawStars(sx + starsW + 6 + revW + 6, line1Y + 2.5);

          const subTxt = "Thank you for shopping with us! Your feedback helps us grow.";
          const subSize = 6.5;
          const subW = regularFont.widthOfTextAtSize(subTxt, subSize);
          page.drawText(subTxt, {
            x: rect.x + Math.max(4, (rect.width - subW) / 2),
            y: line2Y,
            size: subSize,
            font: regularFont,
            color: rgb(0.35, 0.35, 0.35),
          });
        }
      };

      const drawAmazonSkuInWhiteBand = (
        page: ReturnType<PDFDocument["addPage"]>,
        targetX: number,
        targetY: number,
        targetW: number,
        targetH: number,
        item: ParsedLabelItem,
        boldFont: Awaited<ReturnType<PDFDocument["embedFont"]>>
      ) => {
        if (!printAmazonSku || item.marketplace !== "amazon" || item.isInvoice) return;
        const itemList =
          item.items.length > 0 ? item.items : item.sku ? [{ sku: item.sku, qty: item.qty }] : [];
        if (itemList.length === 0) return;

        const srcW = item.cropRect.width || 595.28;
        const srcH = item.cropRect.height || 841.89;
        const offX = item.cropRect.x || 0;
        const offY = item.cropRect.y || 0;
        const scaleX = targetW / srcW;
        const scaleY = targetH / srcH;

        const boxX = targetX + (55 - offX) * scaleX;
        const boxW = 485 * scaleX;
        const boxY = targetY + (130 - offY) * scaleY;
        const boxH = 68 * scaleY;

        if (boxY < targetY || boxY + boxH > targetY + targetH + 4) return;

        page.drawRectangle({
          x: boxX,
          y: boxY,
          width: boxW,
          height: boxH,
          color: rgb(1, 1, 1),
          borderWidth: 0,
        });

        const lines = itemList
          .map((it) => {
            const clean = it.sku.replace(/^SKU[:\s]*/i, "").trim();
            return clean ? `${clean} (Qty: ${it.qty || 1})` : "";
          })
          .filter(Boolean);
        if (lines.length === 0) return;

        const fontSize = computeAmazonSkuFontSize(lines, boxW, (s, sz) =>
          boldFont.widthOfTextAtSize(s, sz)
        );
        const lineHeight = fontSize * 1.35;
        const totalH = lines.length * lineHeight;
        let cy = boxY + (boxH - totalH) / 2 + (lines.length - 1) * lineHeight + 2;

        for (const line of lines) {
          const tw = boldFont.widthOfTextAtSize(line, fontSize);
          page.drawText(line, {
            x: boxX + Math.max(0, (boxW - tw) / 2),
            y: cy,
            size: fontSize,
            font: boldFont,
            color: rgb(0, 0, 0),
          });
          cy -= lineHeight;
        }
      };

      const renderCellContent = async (
        targetDoc: PDFDocument,
        targetPage: ReturnType<PDFDocument["addPage"]>,
        item: ParsedLabelItem,
        cellX: number,
        cellY: number,
        cellW: number,
        cellH: number,
        allowBanner: boolean,
        allowStrips: boolean,
        regularFont: Awaited<ReturnType<PDFDocument["embedFont"]>>,
        boldFont: Awaited<ReturnType<PDFDocument["embedFont"]>>
      ) => {
        if (showBorders) {
          targetPage.drawRectangle({
            x: cellX,
            y: cellY,
            width: cellW,
            height: cellH,
            borderColor: rgb(0.78, 0.78, 0.78),
            borderWidth: 0.5,
          });
        }

        let availY = cellY;
        let availH = cellH;

        if (allowBanner && storeBanner.enabled && !item.isInvoice) {
          const footerH = Math.min(
            cellH * 0.25,
            Math.max(24, (storeBanner.footerHeightMM || 13) * MM_TO_POINTS)
          );
          await drawBottomReviewBanner(
            targetPage,
            targetDoc,
            { x: cellX, y: cellY, width: cellW, height: footerH },
            item.marketplace,
            regularFont,
            boldFont
          );
          availY = cellY + footerH + 2;
          availH = Math.max(20, cellH - footerH - 2);
        }

        const stripH = allowStrips && showSkuStrip && !item.isInvoice ? 16 : 0;
        const labelAreaH = Math.max(20, availH - stripH - (stripH ? 2 : 0));

        const srcDoc = sourceDocs.get(item.fileId)!;
        const srcPage = srcDoc.getPage(item.pageIndex);
        const crop = item.cropRect;
        const bbox = {
          left: crop.x,
          bottom: crop.y,
          right: crop.x + crop.width,
          top: crop.y + crop.height,
        };
        const embedded = await targetDoc.embedPage(srcPage, bbox);

        // Auto-rotation matching LabelStudio composer.js
        const normalRatio = crop.width / crop.height;
        const rotatedRatio = crop.height / crop.width;
        const cellRatio = cellW / labelAreaH;
        const rotate90 = Math.abs(rotatedRatio - cellRatio) < Math.abs(normalRatio - cellRatio);

        const effW = rotate90 ? crop.height : crop.width;
        const effH = rotate90 ? crop.width : crop.height;
        const scale = Math.min(cellW / effW, labelAreaH / effH);
        const drawW = effW * scale;
        const drawH = effH * scale;

        const targetX = cellX + (cellW - drawW) / 2;
        const targetY = availY + labelAreaH - drawH; // Top-aligned cleanly just like LabelStudio!

        if (rotate90) {
          targetPage.drawPage(embedded, {
            x: targetX + drawW,
            y: targetY,
            width: drawH,
            height: drawW,
            rotate: degrees(90),
          });
        } else {
          targetPage.drawPage(embedded, {
            x: targetX,
            y: targetY,
            width: drawW,
            height: drawH,
          });
          drawAmazonSkuInWhiteBand(targetPage, targetX, targetY, drawW, drawH, item, boldFont);
        }

        if (stripH > 0) {
          const stripY = availY + availH - stripH;
          const isMulti = item.qty > 1;
          targetPage.drawRectangle({
            x: cellX,
            y: stripY,
            width: cellW,
            height: stripH,
            color: isMulti ? rgb(0.06, 0.09, 0.14) : rgb(0.94, 0.96, 0.98),
          });
          const skuDisplay = (item.sku || item.orderId || item.awbNumber || "LABEL").slice(0, 28);
          targetPage.drawText(
            `QTY: ${item.qty}  |  ${skuDisplay}  |  ${item.courier}`,
            {
              x: cellX + 5,
              y: stripY + 4.5,
              size: 7.2,
              font: boldFont,
              color: isMulti ? rgb(1, 1, 1) : rgb(0.08, 0.12, 0.18),
            }
          );
        }
      };

      // Build Labels PDF
      const outLabelsDoc = await PDFDocument.create();
      const lReg = await outLabelsDoc.embedFont(StandardFonts.Helvetica);
      const lBold = await outLabelsDoc.embedFont(StandardFonts.HelveticaBold);

      if (printLayout === "a4_4up") {
        const w = 595.28;
        const h = 841.89;
        const margin = 5 * MM_TO_POINTS; // 5mm LabelStudio standard
        const gap = 4 * MM_TO_POINTS; // 4mm gap
        const cellW = (w - margin * 2 - gap) / 2;
        const cellH = (h - margin * 2 - gap) / 2;

        for (let i = 0; i < sortedLabels.length; i += 4) {
          const sheetPage = outLabelsDoc.addPage([w, h]);
          if (showCutGuides) {
            const dash = 4;
            const space = 4;
            for (let cy = 0; cy < h; cy += dash + space) {
              sheetPage.drawLine({
                start: { x: w / 2, y: cy },
                end: { x: w / 2, y: Math.min(cy + dash, h) },
                thickness: 0.5,
                color: rgb(0.6, 0.6, 0.6),
              });
            }
            for (let cx = 0; cx < w; cx += dash + space) {
              sheetPage.drawLine({
                start: { x: cx, y: h / 2 },
                end: { x: Math.min(cx + dash, w), y: h / 2 },
                thickness: 0.5,
                color: rgb(0.6, 0.6, 0.6),
              });
            }
          }

          for (let slot = 0; slot < 4 && i + slot < sortedLabels.length; slot++) {
            const col = slot % 2;
            const row = Math.floor(slot / 2);
            const cellX = margin + col * (cellW + gap);
            const cellY = h - margin - (row + 1) * cellH - row * gap;
            await renderCellContent(
              outLabelsDoc,
              sheetPage,
              sortedLabels[i + slot],
              cellX,
              cellY,
              cellW,
              cellH,
              true,
              true,
              lReg,
              lBold
            );
          }
        }
      } else {
        const tW = printLayout === "thermal_3x5" ? 216 : 288;
        const tH = printLayout === "thermal_3x5" ? 360 : 432;
        for (let i = 0; i < sortedLabels.length; i++) {
          const item = sortedLabels[i];
          const p = outLabelsDoc.addPage([tW, tH]);
          await renderCellContent(
            outLabelsDoc,
            p,
            item,
            6,
            6,
            tW - 12,
            tH - 12,
            true,
            true,
            lReg,
            lBold
          );
          if (invoiceMode === "interleaved") {
            const matchingInv = sortedInvoices.find(
              (inv) => inv.fileId === item.fileId && inv.pageIndex === item.pageIndex
            );
            if (matchingInv) {
              const invP = outLabelsDoc.addPage([tW, tH]);
              await renderCellContent(
                outLabelsDoc,
                invP,
                matchingInv,
                6,
                6,
                tW - 12,
                tH - 12,
                false,
                false,
                lReg,
                lBold
              );
            }
          }
        }
      }

      const labelPdfBytes = await outLabelsDoc.save();
      setOutputLabelsBytes(labelPdfBytes);

      // Build Separate Invoices PDF if requested
      let invPdfBytes: Uint8Array | null = null;
      if (
        (invoiceMode === "separate_a4" || invoiceMode === "separate_thermal") &&
        sortedInvoices.length > 0
      ) {
        const outInvDoc = await PDFDocument.create();
        const iReg = await outInvDoc.embedFont(StandardFonts.Helvetica);
        const iBold = await outInvDoc.embedFont(StandardFonts.HelveticaBold);

        if (invoiceMode === "separate_a4") {
          const w = 595.28;
          const h = 841.89;
          const margin = 5 * MM_TO_POINTS;
          const gap = 4 * MM_TO_POINTS;
          const cellW = (w - margin * 2 - gap) / 2;
          const cellH = (h - margin * 2 - gap) / 2;
          for (let i = 0; i < sortedInvoices.length; i += 4) {
            const p = outInvDoc.addPage([w, h]);
            for (let slot = 0; slot < 4 && i + slot < sortedInvoices.length; slot++) {
              const col = slot % 2;
              const row = Math.floor(slot / 2);
              await renderCellContent(
                outInvDoc,
                p,
                sortedInvoices[i + slot],
                margin + col * (cellW + gap),
                h - margin - (row + 1) * cellH - row * gap,
                cellW,
                cellH,
                false,
                false,
                iReg,
                iBold
              );
            }
          }
        } else {
          for (const inv of sortedInvoices) {
            const p = outInvDoc.addPage([288, 432]);
            await renderCellContent(outInvDoc, p, inv, 6, 6, 276, 420, false, false, iReg, iBold);
          }
        }
        invPdfBytes = await outInvDoc.save();
        setOutputInvoicesBytes(invPdfBytes);
      } else {
        setOutputInvoicesBytes(null);
      }

      setPreviewDocTab("labels");
      setPreviewSheetPage(1);
      setStats({
        labels: sortedLabels.length,
        invoices: sortedInvoices.length,
        duplicatesOmitted: labelDedup.duplicateCount,
        sheets: outLabelsDoc.getPageCount(),
      });

      downloadBlob(
        new Blob([new Uint8Array(labelPdfBytes)], { type: "application/pdf" }),
        `ecom-tools-labels-${printLayout}.pdf`
      );
      if (invPdfBytes) {
        downloadBlob(
          new Blob([new Uint8Array(invPdfBytes)], { type: "application/pdf" }),
          `ecom-tools-invoices.pdf`
        );
      }

      setStatusMessage(
        `Done! ${sortedLabels.length} cropped label(s) on ${outLabelsDoc.getPageCount()} sheet(s)${
          labelDedup.duplicateCount > 0 ? ` (${labelDedup.duplicateCount} duplicates removed)` : ""
        }${invPdfBytes ? ` + ${sortedInvoices.length} separated invoice(s)` : ""}.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to crop labels.");
      setStatusMessage("");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-5">
        {/* Step 1: Drop PDFs */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs card-surface">
          <div className="flex items-center gap-2.5 mb-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f1e26] text-xs font-bold text-white">
              1
            </span>
            <h2 className="text-base font-bold text-slate-900">
              Drag &amp; Drop Shipping Label PDF(s)
            </h2>
          </div>

          <label
            htmlFor="label-pdf-input"
            onDragEnter={onDragOverZone}
            onDragOver={onDragOverZone}
            onDragLeave={onDragLeaveZone}
            onDrop={onDropZone}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-7 text-center transition-colors cursor-pointer ${
              isDragOver
                ? "border-[#f26430] bg-orange-50/80 ring-2 ring-[#f26430]/30"
                : "border-slate-300 bg-slate-50 hover:border-[#f26430] hover:bg-orange-50/30"
            }`}
          >
            <Upload className="w-8 h-8 text-[#c2410c] mb-2" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900">
              {isDragOver
                ? "Drop your shipping label PDF(s) here!"
                : "Drag & Drop or Click to Select PDFs (Meesho, Flipkart, Amazon Easy Ship)"}
            </span>
            <span className="mt-1 text-xs text-slate-600">
              LabelStudio Precision Engine · Cropped 100% locally in your browser
            </span>
            <input
              id="label-pdf-input"
              type="file"
              accept="application/pdf"
              multiple
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.currentTarget.value = "";
              }}
              className="visually-hidden"
            />
          </label>

          {files.length > 0 && (
            <ul className="mt-4 space-y-2">
              {files.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{f.name}</p>
                    <p className="text-xs text-slate-600">
                      {f.pageCount} page(s) · Auto-detected:{" "}
                      <span className="font-bold uppercase text-[#c2410c]">
                        {f.detectedMarketplace}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((item) => item.id !== f.id))}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                    aria-label={`Remove ${f.name}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Step 2: Crop & Precision Settings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs card-surface space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f1e26] text-xs font-bold text-white">
                2
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Marketplace Crop &amp; Print Layout
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowPrecisionCrops((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:border-[#f26430] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#c2410c]" aria-hidden="true" />
              {showPrecisionCrops ? "Hide Crop Margins (mm)" : "Fine-Tune Crop Margins (mm)"}
            </button>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
              Marketplace Extraction Engine
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["auto", "Auto-detect"],
                  ["meesho", "Meesho"],
                  ["flipkart", "Flipkart"],
                  ["amazon", "Amazon Easy Ship"],
                  ["generic", "Custom / Other"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMarketplaceMode(id);
                    if (id !== "auto") setEditCropMp(id);
                  }}
                  aria-pressed={marketplaceMode === id}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                    marketplaceMode === id
                      ? "border-[#f26430] bg-[#f26430] text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {showPrecisionCrops && (
            <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(["meesho", "flipkart", "amazon", "generic"] as const).map((mp) => (
                    <button
                      key={mp}
                      type="button"
                      onClick={() => setEditCropMp(mp)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold capitalize cursor-pointer border ${
                        editCropMp === mp
                          ? "bg-[#0f1e26] border-[#0f1e26] text-white"
                          : "bg-white border-slate-300 text-slate-700"
                      }`}
                    >
                      {mp}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCropMargins((prev) => ({
                      ...prev,
                      [editCropMp]: DEFAULT_CROP_MARGINS[editCropMp],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#c2410c] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" /> Reset {editCropMp} defaults
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    ["topTrimMM", "Top Trim (mm)"],
                    ["bottomTrimMM", "Bottom Trim (mm)"],
                    ["leftTrimMM", "Left Trim (mm)"],
                    ["rightTrimMM", "Right Trim (mm)"],
                  ] as const
                ).map(([key, lbl]) => (
                  <div key={key} className="flex flex-col gap-1">
                    <label htmlFor={`mm-${key}`} className="text-[11px] font-bold text-slate-800">
                      {lbl}
                    </label>
                    <input
                      id={`mm-${key}`}
                      type="number"
                      min={0}
                      max={250}
                      step={0.5}
                      value={cropMargins[editCropMp][key]}
                      onChange={(e) =>
                        updateCropEdge(editCropMp, key, parseFloat(e.target.value) || 0)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono"
                    />
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-600">
                Meesho auto-detects the <code>TAX INVOICE</code> cut line per page cleanly keeping the bottom box border closed; Flipkart isolates the centered <code>76×127 mm</code> top sticker (<code>L67 / R67 / T9 / B161</code>).
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="print-layout-select" className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Print Paper Size
              </label>
              <select
                id="print-layout-select"
                value={printLayout}
                onChange={(e) => setPrintLayout(e.target.value as PrintLayout)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
              >
                <option value="a4_4up">A4 sheet — 4 labels per page (2×2 Grid)</option>
                <option value="thermal_4x6">4×6 inch thermal (1 label/page)</option>
                <option value="thermal_3x5">3×5 inch thermal (1 label/page)</option>
              </select>
            </div>

            <div>
              <label htmlFor="tax-invoice-select" className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Tax Invoice Handling
              </label>
              <select
                id="tax-invoice-select"
                value={invoiceMode}
                onChange={(e) => setInvoiceMode(e.target.value as InvoiceMode)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
              >
                <option value="separate_a4">Separate PDF — A4 (4 per sheet)</option>
                <option value="separate_thermal">Separate PDF — 4×6 thermal</option>
                <option value="interleaved">Right after each thermal label</option>
                <option value="none">Strip invoices completely (labels only)</option>
              </select>
            </div>

            <div>
              <label htmlFor="sort-order-select" className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Sort Labels By
              </label>
              <div className="flex gap-2">
                <select
                  id="sort-order-select"
                  value={sortField}
                  onChange={(e) => setSortField(e.target.value as SortField)}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900"
                >
                  <option value="original">As in the PDF</option>
                  <option value="sku">SKU (same products together)</option>
                  <option value="courier">Courier partner</option>
                  <option value="date">Order / Ship date</option>
                  <option value="seller">Seller name</option>
                </select>
                <button
                  type="button"
                  onClick={() => setSortDirection((d) => (d === "asc" ? "desc" : "asc"))}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  aria-label="Toggle sort direction"
                >
                  {sortDirection === "asc" ? "A→Z ↑" : "Z→A ↓"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-800 pt-1">
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showSkuStrip}
                  onChange={(e) => setShowSkuStrip(e.target.checked)}
                  className="h-4 w-4 accent-[#f26430]"
                />
                <span>Top SKU &amp; Qty bar</span>
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={printAmazonSku}
                  onChange={(e) => setPrintAmazonSku(e.target.checked)}
                  className="h-4 w-4 accent-[#f26430]"
                />
                <span>Amazon inline SKU</span>
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dedupeLabels}
                  onChange={(e) => setDedupeLabels(e.target.checked)}
                  className="h-4 w-4 accent-[#f26430]"
                />
                <span>Remove duplicates</span>
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCutGuides}
                  onChange={(e) => setShowCutGuides(e.target.checked)}
                  className="h-4 w-4 accent-[#f26430]"
                />
                <span>Cut guides (4-up)</span>
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer col-span-2">
                <input
                  type="checkbox"
                  checked={showBorders}
                  onChange={(e) => setShowBorders(e.target.checked)}
                  className="h-4 w-4 accent-[#f26430]"
                />
                <span>Draw subtle box border around each cropped cell</span>
              </label>
            </div>
          </div>
        </section>

        {/* Step 3: Store QR & 5-Star Rating Request Footer (from LabelStudio) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs card-surface space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0f1e26] text-xs font-bold text-white">
                3
              </span>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-[#c2410c]" aria-hidden="true" />
                Store QR &amp; 5-Star Rating Request Banner
              </h2>
            </div>

            <label className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900 cursor-pointer">
              <input
                type="checkbox"
                checked={storeBanner.enabled}
                onChange={(e) => updateStoreBanner({ enabled: e.target.checked })}
                className="h-4 w-4 accent-emerald-600"
              />
              Enable on Every Label
            </label>
          </div>

          {storeBanner.enabled && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label htmlFor="rating-req-txt" className="block text-xs font-semibold text-slate-700 mb-1">
                    5-Star Rating Request Text (printed under each label)
                  </label>
                  <input
                    id="rating-req-txt"
                    type="text"
                    value={storeBanner.reviewText}
                    onChange={(e) => updateStoreBanner({ reviewText: e.target.value })}
                    placeholder="Please write a review and give 5-Star Rating!"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="banner-h-mm" className="block text-xs font-semibold text-slate-700 mb-1">
                    Banner Height (mm)
                  </label>
                  <input
                    id="banner-h-mm"
                    type="number"
                    min={8}
                    max={22}
                    step={0.5}
                    value={storeBanner.footerHeightMM}
                    onChange={(e) =>
                      updateStoreBanner({
                        footerHeightMM: Math.max(8, Math.min(22, parseFloat(e.target.value) || 13)),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label htmlFor="qr-amz-url" className="block font-semibold text-slate-700 mb-1">
                    Amazon Store URL (Optional QR)
                  </label>
                  <input
                    id="qr-amz-url"
                    type="url"
                    value={storeBanner.amazonStoreUrl}
                    onChange={(e) => updateStoreBanner({ amazonStoreUrl: e.target.value })}
                    placeholder="https://www.amazon.in/storefront?..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="qr-msh-url" className="block font-semibold text-slate-700 mb-1">
                    Meesho Store URL (Optional QR)
                  </label>
                  <input
                    id="qr-msh-url"
                    type="url"
                    value={storeBanner.meeshoStoreUrl}
                    onChange={(e) => updateStoreBanner({ meeshoStoreUrl: e.target.value })}
                    placeholder="https://www.meesho.com/YourShop"
                    className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="qr-flp-url" className="block font-semibold text-slate-700 mb-1">
                    Flipkart Store URL (Optional QR)
                  </label>
                  <input
                    id="qr-flp-url"
                    type="url"
                    value={storeBanner.flipkartStoreUrl}
                    onChange={(e) => updateStoreBanner({ flipkartStoreUrl: e.target.value })}
                    placeholder="https://www.flipkart.com/..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              {/* Mini Visual Preview of the Printed Footer Banner */}
              <div className="rounded-xl border border-slate-300 bg-white p-3 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-0.5 text-amber-500" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      ))}
                    </span>
                    <span className="text-xs font-extrabold text-slate-900 truncate">
                      {storeBanner.reviewText || DEFAULT_STORE_BANNER.reviewText}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {qrPreviewUrl
                      ? "Scan QR for Storefront & Offers → (saved locally for future prints)"
                      : "Thank you for shopping with us! Your feedback helps us grow. (Paste a Store URL above to add a QR code)"}
                  </p>
                </div>
                {qrPreviewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrPreviewUrl}
                    alt="Storefront QR preview"
                    width={44}
                    height={44}
                    className="h-11 w-11 rounded border border-slate-200 shrink-0"
                  />
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Right Summary & Live Preview */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 rounded-2xl border border-slate-800 bg-[#0f1e26] p-6 text-white shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Scissors className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              Print Output Summary
            </h2>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
              LabelStudio Engine
            </span>
          </div>

          <dl className="grid grid-cols-3 gap-2.5 text-sm">
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-[11px] text-slate-400">PDFs</dt>
              <dd className="text-lg font-extrabold mt-0.5">{files.length}</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-[11px] text-slate-400">Source Pages</dt>
              <dd className="text-lg font-extrabold mt-0.5">
                {files.reduce((sum, f) => sum + f.pageCount, 0)}
              </dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-[11px] text-slate-400">Output Sheets</dt>
              <dd className="text-lg font-extrabold mt-0.5 text-[#ff9b75]">
                {stats.sheets || "—"}
              </dd>
            </div>
          </dl>

          {/* Cropped Output Sheet Preview if generated, else Uploaded Page 1 with Real Crop Box */}
          {previewSheetUrl ? (
            <div className="rounded-xl bg-white p-3 text-slate-900 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewDocTab("labels");
                      setPreviewSheetPage(1);
                    }}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                      previewDocTab === "labels"
                        ? "bg-[#0f1e26] text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    Labels ({stats.labels})
                  </button>
                  {outputInvoicesBytes && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewDocTab("invoices");
                        setPreviewSheetPage(1);
                      }}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                        previewDocTab === "invoices"
                          ? "bg-[#0f1e26] text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      Invoices ({stats.invoices})
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-slate-700">
                  <button
                    type="button"
                    disabled={previewSheetPage <= 1}
                    onClick={() => setPreviewSheetPage((p) => Math.max(1, p - 1))}
                    className="rounded p-0.5 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    aria-label="Previous sheet"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span>
                    {previewSheetPage}/{Math.max(1, previewSheetTotal)}
                  </span>
                  <button
                    type="button"
                    disabled={previewSheetPage >= previewSheetTotal}
                    onClick={() => setPreviewSheetPage((p) => Math.min(previewSheetTotal, p + 1))}
                    className="rounded p-0.5 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    aria-label="Next sheet"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-100 p-1 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewSheetUrl}
                  alt="Cropped print sheet preview"
                  className="max-h-72 w-auto object-contain rounded shadow-xs"
                />
              </div>
            </div>
          ) : (
            files[0]?.previewUrl && (
              <div className="rounded-xl bg-white p-3 text-slate-900 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="truncate">Crop Preview ({files[0].name})</span>
                  <span className="uppercase text-[#c2410c]">
                    {firstPageOverlay?.marketplace || files[0].detectedMarketplace}
                  </span>
                </div>
                <div className="relative mx-auto w-fit max-h-64 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={files[0].previewUrl}
                    alt="First uploaded label page preview"
                    className="max-h-64 w-auto block"
                  />
                  {firstPageOverlay && (
                    <div
                      className="pointer-events-none absolute border-2 border-[#f26430] bg-[#f26430]/15"
                      style={{
                        left: `${firstPageOverlay.leftPct}%`,
                        bottom: `${firstPageOverlay.bottomPct}%`,
                        width: `${firstPageOverlay.widthPct}%`,
                        height: `${firstPageOverlay.heightPct}%`,
                      }}
                    />
                  )}
                </div>
              </div>
            )
          )}

          {errorMessage && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusMessage && (
            <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs text-emerald-200">
              <FileCheck2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          <button
            type="button"
            disabled={files.length === 0 || processing}
            onClick={handleProcess}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f26430] px-5 py-3.5 text-sm font-extrabold text-white shadow-lg hover:bg-[#d95322] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {processing ? "Cropping labels…" : "Crop & Download Print PDF"}
          </button>

          {outputLabelsBytes && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadBlob(
                    new Blob([new Uint8Array(outputLabelsBytes)], { type: "application/pdf" }),
                    `ecom-tools-labels-${printLayout}.pdf`
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Re-download Labels
              </button>
              {outputInvoicesBytes && (
                <button
                  type="button"
                  onClick={() =>
                    downloadBlob(
                      new Blob([new Uint8Array(outputInvoicesBytes)], { type: "application/pdf" }),
                      "ecom-tools-invoices.pdf"
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/15 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Re-download Invoices
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
