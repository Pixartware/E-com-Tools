import type { PdfPageTextInfo } from "./pdf-client";

export const MM_TO_POINTS = 72 / 25.4;

export type LabelMarketplace = "meesho" | "flipkart" | "amazon" | "generic";
export type MarketplaceSelectMode = "auto" | LabelMarketplace;
export type PrintLayout = "thermal_4x6" | "thermal_3x5" | "a4_4up";
export type SortField = "original" | "sku" | "courier" | "date" | "seller";
export type SortDirection = "asc" | "desc";
export type InvoiceMode = "none" | "separate_a4" | "separate_thermal" | "interleaved";

export interface CropMarginsMM {
  topTrimMM: number;
  bottomTrimMM: number;
  leftTrimMM: number;
  rightTrimMM: number;
}

export interface StoreBannerSettings {
  enabled: boolean;
  reviewText: string;
  amazonStoreUrl: string;
  meeshoStoreUrl: string;
  flipkartStoreUrl: string;
  footerHeightMM: number;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ParsedLabelItem {
  fileId: string;
  fileName: string;
  pageIndex: number;
  pageBounds: CropRect;
  cropRect: CropRect;
  marketplace: LabelMarketplace;
  isInvoice: boolean;
  hasEmbeddedInvoice: boolean;
  awbNumber: string | null;
  orderId: string | null;
  sku: string | null;
  qty: number;
  items: Array<{ sku: string; qty: number }>;
  courier: string;
  shippingDateStr: string | null;
  sellerName: string;
}

export const DEFAULT_CROP_MARGINS: Record<LabelMarketplace, CropMarginsMM> = {
  meesho: { leftTrimMM: 3, rightTrimMM: 3, topTrimMM: 3, bottomTrimMM: 167 },
  flipkart: { leftTrimMM: 67, rightTrimMM: 67, topTrimMM: 9, bottomTrimMM: 161 },
  amazon: { leftTrimMM: 14, rightTrimMM: 14, topTrimMM: 18, bottomTrimMM: 4 },
  generic: { leftTrimMM: 4, rightTrimMM: 4, topTrimMM: 4, bottomTrimMM: 4 },
};

export const DEFAULT_STORE_BANNER: StoreBannerSettings = {
  enabled: true,
  reviewText: "Please write a review and give 5-Star Rating!",
  amazonStoreUrl: "",
  meeshoStoreUrl: "",
  flipkartStoreUrl: "",
  footerHeightMM: 13,
};

/** Score-based LabelStudio marketplace detector across Amazon, Flipkart & Meesho. */
export function detectMarketplaceScored(sampleText: string): {
  marketplace: LabelMarketplace;
  confidence: number;
} {
  const lower = (sampleText || "").toLowerCase();

  let amazonScore = 0;
  if (lower.includes("amazon.in") || lower.includes("amazon")) amazonScore += 0.35;
  if (
    lower.includes("tax invoice/bill of supply/cash memo") ||
    lower.includes("triplicate for supplier")
  ) {
    amazonScore += 0.3;
  }
  if (lower.includes("atspl") || lower.includes("sortzone") || lower.includes("delivery station")) {
    amazonScore += 0.25;
  }
  if (lower.includes("awb") && (lower.includes("ship to:") || lower.includes("ship from:"))) {
    amazonScore += 0.2;
  }

  let flipkartScore = 0;
  if (lower.includes("e-kart logistics") || lower.includes("ekart")) flipkartScore += 0.4;
  if (lower.includes("flipkart") || lower.includes("fmpc") || lower.includes("fmpp")) {
    flipkartScore += 0.3;
  }
  if (
    lower.includes("use transparent packaging") ||
    (lower.includes("hbd:") && lower.includes("cpd:"))
  ) {
    flipkartScore += 0.25;
  }
  if (lower.includes("shipping/customer address:") && lower.includes("tax invoice")) {
    flipkartScore += 0.25;
  }

  let meeshoScore = 0;
  if (lower.includes("if undelivered, return to:") || lower.includes("return code")) {
    meeshoScore += 0.35;
  }
  if (
    lower.includes("shadowfax") ||
    lower.includes("delhivery") ||
    lower.includes("destination code") ||
    lower.includes("valmo") ||
    lower.includes("fashnear")
  ) {
    meeshoScore += 0.3;
  }
  if (
    lower.includes("prepaid: do not collect cash") ||
    lower.includes("cod: check the payable amount")
  ) {
    meeshoScore += 0.25;
  }
  if (
    lower.includes("customer address") &&
    lower.includes("tax invoice") &&
    lower.includes("original for recipient")
  ) {
    meeshoScore += 0.25;
  }

  let best: LabelMarketplace = "generic";
  let bestScore = 0;

  if (amazonScore >= 0.45 && amazonScore > bestScore) {
    best = "amazon";
    bestScore = amazonScore;
  }
  if (flipkartScore >= 0.45 && flipkartScore > bestScore) {
    best = "flipkart";
    bestScore = flipkartScore;
  }
  if (meeshoScore >= 0.45 && meeshoScore > bestScore) {
    best = "meesho";
    bestScore = meeshoScore;
  }

  // Fallback simple keyword match if score slightly under 0.45
  if (best === "generic") {
    if (lower.includes("meesho") || lower.includes("valmo") || lower.includes("fashnear")) {
      return { marketplace: "meesho", confidence: 0.5 };
    }
    if (lower.includes("flipkart") || lower.includes("ekart")) {
      return { marketplace: "flipkart", confidence: 0.5 };
    }
    if (lower.includes("amazon") || lower.includes("easy ship")) {
      return { marketplace: "amazon", confidence: 0.5 };
    }
  }

  return { marketplace: best, confidence: Math.min(1, bestScore) };
}

export function isAmazonInvoicePage(text: string): boolean {
  const lower = (text || "").toLowerCase();
  if (
    lower.includes("tax invoice/bill of supply/cash memo") ||
    lower.includes("triplicate for supplier") ||
    (lower.includes("tax invoice") && lower.includes("sold by"))
  ) {
    return true;
  }
  return false;
}

function normalizeOrderId(str: string): string {
  return (str || "")
    .replace(/Order\s*Id:/gi, "")
    .replace(/Order\s*Number:/gi, "")
    .replace(/Order:/gi, "")
    .replace(/\s+/g, "")
    .trim();
}

function extractAmazonInvoiceSKUAndOrder(text: string) {
  const orderMatch = text.match(/Order\s*Number:\s*([0-9\-]+)/i);
  const orderNumber = orderMatch?.[1]?.trim() || null;

  const tableStart = text.indexOf("Description");
  const tableEnd = text.indexOf("TOTAL:", tableStart > 0 ? tableStart : 0);
  const tableText =
    tableStart !== -1 && tableEnd !== -1 ? text.slice(tableStart, tableEnd) : text;

  const skuRegex = /\(\s*([^()\n\r]+?)\s*\)/g;
  let match: RegExpExecArray | null;
  const matches: Array<{ sku: string; index: number; length: number }> = [];

  while ((match = skuRegex.exec(tableText)) !== null) {
    const candidate = match[1].trim();
    const candLower = candidate.toLowerCase();
    if (
      candLower.includes("triplicate") ||
      candLower.includes("only where") ||
      candLower.includes("for supplier") ||
      candLower.includes("authorized") ||
      candLower.includes("signatory") ||
      candLower.includes("page 1") ||
      candLower.includes("tax invoice") ||
      candidate.length <= 2 ||
      candidate === "1" ||
      candidate === "2" ||
      candidate === "3"
    ) {
      continue;
    }
    matches.push({ sku: candidate, index: match.index, length: match[0].length });
  }

  const items: Array<{ sku: string; qty: number }> = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const afterText = tableText.slice(
      m.index + m.length,
      i + 1 < matches.length ? matches[i + 1].index : tableText.length
    );
    let qty = 1;
    const qtyMatch =
      afterText.match(
        /(?:₹|Rs\.?)\s*[\d,.]+(?:\s*-\s*(?:₹|Rs\.?)\s*[\d,.]+)?\s+(\d+)\s+(?:₹|Rs\.?)/i
      ) || afterText.match(/(?:Qty|Quantity)[:\s]+(\d+)/i);
    if (qtyMatch && parseInt(qtyMatch[1], 10) > 0) {
      qty = parseInt(qtyMatch[1], 10);
    }
    items.push({ sku: m.sku, qty });
  }

  const dateMatch =
    text.match(
      /(?:Order\s*Date|Invoice\s*Date|Date)[:\s]+([0-9]{1,2}[-/.][0-9]{1,2}[-/.][0-9]{2,4})/i
    ) ||
    text.match(/(?:Order\s*Date|Invoice\s*Date)[:\s]+([0-9]{1,2}\s+[A-Za-z]{3,}\s+[0-9]{4})/i);
  const shippingDateStr = dateMatch?.[1]?.trim() || null;

  let sellerName: string | null = null;
  const sellerMatch = text.match(/Sold\s*By[:\s]+([^\n\r,]+)/i);
  if (sellerMatch) {
    const raw = sellerMatch[1].trim();
    if (raw && !raw.toLowerCase().includes("gstin") && !raw.toLowerCase().includes("pan")) {
      sellerName = raw;
    }
  }

  if (items.length > 0) {
    return {
      orderNumber,
      items,
      sku: items.map((it) => it.sku).join(" | "),
      qty: items.reduce((sum, it) => sum + it.qty, 0),
      shippingDateStr,
      sellerName,
    };
  }
  return null;
}

function clampCropToBounds(crop: CropRect, bounds: CropRect): CropRect {
  const minX = Math.max(bounds.x, Math.min(crop.x, bounds.x + bounds.width - 20));
  const minY = Math.max(bounds.y, Math.min(crop.y, bounds.y + bounds.height - 20));
  const maxX = Math.min(bounds.x + bounds.width, Math.max(crop.x + crop.width, minX + 20));
  const maxY = Math.min(bounds.y + bounds.height, Math.max(crop.y + crop.height, minY + 20));
  return {
    x: minX,
    y: minY,
    width: Math.max(20, maxX - minX),
    height: Math.max(20, maxY - minY),
  };
}

function computeTrimRect(bounds: CropRect, margins: CropMarginsMM): CropRect {
  const lPt = margins.leftTrimMM * MM_TO_POINTS;
  const rPt = margins.rightTrimMM * MM_TO_POINTS;
  const tPt = margins.topTrimMM * MM_TO_POINTS;
  const bPt = margins.bottomTrimMM * MM_TO_POINTS;
  const x = bounds.x + lPt;
  const y = bounds.y + bPt;
  const width = Math.max(50, bounds.width - lPt - rPt);
  const height = Math.max(50, bounds.y + bounds.height - tPt - y);
  return clampCropToBounds({ x, y, width, height }, bounds);
}

/**
 * Exact LabelStudio page extractor ported from LabelStudio (meesho.js / flipkart.js / amazon.js / generic.js).
 * Preserves Meesho dynamic TAX INVOICE boundary (`taxY + 9.5`), Flipkart A4 `67/67/9/161` mm isolation,
 * and Amazon paired Invoice SKU + Order matching.
 */
export function extractMarketplaceLabelsFromFile(
  fileId: string,
  fileName: string,
  pagesInfo: PdfPageTextInfo[],
  pageMediaBoxes: CropRect[],
  marketplace: LabelMarketplace,
  margins: CropMarginsMM
): { labels: ParsedLabelItem[]; invoices: ParsedLabelItem[] } {
  const labels: ParsedLabelItem[] = [];
  const invoices: ParsedLabelItem[] = [];

  if (marketplace === "amazon") {
    const invoiceItemMap = new Map<
      string,
      ReturnType<typeof extractAmazonInvoiceSKUAndOrder> & {}
    >();
    const sequentialInvoices = new Map<
      number,
      ReturnType<typeof extractAmazonInvoiceSKUAndOrder> & {}
    >();

    for (let i = 0; i < pagesInfo.length; i++) {
      const text = pagesInfo[i]?.fullText || "";
      if (isAmazonInvoicePage(text)) {
        const parsed = extractAmazonInvoiceSKUAndOrder(text);
        if (parsed) {
          if (parsed.orderNumber) {
            invoiceItemMap.set(normalizeOrderId(parsed.orderNumber), parsed);
          }
          sequentialInvoices.set(i, parsed);
        }
      }
    }

    for (let pageIndex = 0; pageIndex < pagesInfo.length; pageIndex++) {
      const page = pagesInfo[pageIndex];
      const bounds = pageMediaBoxes[pageIndex] || {
        x: 0,
        y: 0,
        width: page.width,
        height: page.height,
      };
      const text = page.fullText || "";

      if (isAmazonInvoicePage(text)) {
        invoices.push({
          fileId,
          fileName,
          pageIndex,
          pageBounds: bounds,
          cropRect: bounds,
          marketplace: "amazon",
          isInvoice: true,
          hasEmbeddedInvoice: false,
          awbNumber: null,
          orderId: null,
          sku: null,
          qty: 1,
          items: [],
          courier: "Amazon Invoice",
          shippingDateStr: null,
          sellerName: "Amazon Seller",
        });
        continue;
      }

      const awbMatch =
        text.match(/AWB[:\s]*([A-Za-z0-9\-]{8,})/i) || text.match(/\b([0-9]{10,14})\b/);
      const detectedAWB = awbMatch?.[1]?.trim() || null;

      const orderMatch =
        text.match(/Order\s*Id[:\s]*([0-9\-]+)/i) || text.match(/Order[:\s]*([0-9\-]+)/i);
      const detectedOrder = orderMatch?.[1]?.trim() || null;

      // For A4 Easy Ship sheets (~595x842), apply trim margins; for compact thermal (<500pt), keep minimal 2mm margin
      let cropRect = bounds;
      if (bounds.height >= 520) {
        cropRect = computeTrimRect(bounds, margins);
      } else {
        cropRect = computeTrimRect(bounds, {
          leftTrimMM: 2,
          rightTrimMM: 2,
          topTrimMM: 2,
          bottomTrimMM: 2,
        });
      }

      let matchedSKU: string | null = null;
      let matchedQty = 1;
      let matchedItems: Array<{ sku: string; qty: number }> = [];
      let matchedDateStr: string | null = null;
      let matchedSeller: string | null = null;

      if (detectedOrder) {
        const normalized = normalizeOrderId(detectedOrder);
        for (const [ordKey, val] of invoiceItemMap.entries()) {
          if (val && (normalized.includes(ordKey) || ordKey.includes(normalized))) {
            matchedSKU = val.sku;
            matchedQty = val.qty;
            matchedItems = val.items;
            matchedDateStr = val.shippingDateStr;
            matchedSeller = val.sellerName;
            break;
          }
        }
      }

      if (!matchedSKU && sequentialInvoices.has(pageIndex + 1)) {
        const nextInv = sequentialInvoices.get(pageIndex + 1);
        if (nextInv) {
          matchedSKU = nextInv.sku;
          matchedQty = nextInv.qty;
          matchedItems = nextInv.items;
          matchedDateStr = nextInv.shippingDateStr;
          matchedSeller = nextInv.sellerName;
        }
      }

      labels.push({
        fileId,
        fileName,
        pageIndex,
        pageBounds: bounds,
        cropRect,
        marketplace: "amazon",
        isInvoice: false,
        hasEmbeddedInvoice: false,
        awbNumber: detectedAWB,
        orderId: detectedOrder,
        sku: matchedSKU,
        qty: matchedQty,
        items:
          matchedItems.length > 0
            ? matchedItems
            : matchedSKU
              ? [{ sku: matchedSKU, qty: matchedQty }]
              : [],
        courier: "Amazon Logistics (ATSPL)",
        shippingDateStr: matchedDateStr,
        sellerName: matchedSeller || "Amazon Seller",
      });
    }
    return { labels, invoices };
  }

  if (marketplace === "flipkart") {
    for (let pageIndex = 0; pageIndex < pagesInfo.length; pageIndex++) {
      const page = pagesInfo[pageIndex];
      const bounds = pageMediaBoxes[pageIndex] || {
        x: 0,
        y: 0,
        width: page.width,
        height: page.height,
      };
      const text = page.fullText || "";
      const isA4Full = bounds.width >= 500 && bounds.height >= 650;

      // In Flipkart A4 pages: centered 76x127mm sticker in upper half (left:67, right:67, top:9, bottom:161mm)
      const effMargins = isA4Full
        ? margins
        : { leftTrimMM: 2, rightTrimMM: 2, topTrimMM: 2, bottomTrimMM: 2 };
      const cropRect = computeTrimRect(bounds, effMargins);

      const awbMatch =
        text.match(/AWB\s*No\.?\s*([A-Za-z0-9\-]{8,})/i) ||
        text.match(/\b(FMP[CP][0-9A-Za-z]+)\b/);
      const awbNumber = awbMatch?.[1]?.trim() || null;

      const orderMatch = text.match(/\b(OD[0-9]{12,22})\b/);
      const orderId = orderMatch?.[1]?.trim() || null;

      const dateMatch = text.match(
        /(?:Invoice\s*Date|Order\s*Date|Date)[:\s]+([0-9]{1,2}[-/.][0-9]{1,2}[-/.][0-9]{2,4})/i
      );
      const sellerMatch = text.match(/(?:Sold\s*By|Seller)[:\s]+([^\n\r,]+)/i);
      const skuMatch = text.match(/(?:FSN|SKU)[:\s]+([A-Za-z0-9_\-]+)/i);
      const qtyMatch = text.match(/(?:Qty|Quantity)[:\s]+(\d{1,3})\b/i);

      const detectedSKU = skuMatch?.[1]?.trim() || null;
      const qty = qtyMatch?.[1] ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1;

      labels.push({
        fileId,
        fileName,
        pageIndex,
        pageBounds: bounds,
        cropRect,
        marketplace: "flipkart",
        isInvoice: false,
        hasEmbeddedInvoice: isA4Full,
        awbNumber,
        orderId,
        sku: detectedSKU,
        qty,
        items: detectedSKU ? [{ sku: detectedSKU, qty }] : [],
        courier: "E-Kart Logistics",
        shippingDateStr: dateMatch?.[1]?.trim() || null,
        sellerName:
          sellerMatch?.[1] && !sellerMatch[1].toLowerCase().includes("gstin")
            ? sellerMatch[1].trim()
            : "Flipkart Seller",
      });

      if (isA4Full) {
        const invoiceMargin = 15;
        const invoiceBottomY = bounds.y + 75;
        const invoiceCrop = clampCropToBounds(
          {
            x: bounds.x + invoiceMargin,
            y: invoiceBottomY,
            width: Math.max(50, bounds.width - invoiceMargin * 2),
            height: Math.max(50, cropRect.y - invoiceBottomY),
          },
          bounds
        );
        invoices.push({
          fileId,
          fileName,
          pageIndex,
          pageBounds: bounds,
          cropRect: invoiceCrop,
          marketplace: "flipkart",
          isInvoice: true,
          hasEmbeddedInvoice: false,
          awbNumber,
          orderId,
          sku: detectedSKU,
          qty,
          items: [],
          courier: "Flipkart Invoice",
          shippingDateStr: dateMatch?.[1]?.trim() || null,
          sellerName: "Flipkart Seller",
        });
      }
    }
    return { labels, invoices };
  }

  if (marketplace === "meesho") {
    for (let pageIndex = 0; pageIndex < pagesInfo.length; pageIndex++) {
      const page = pagesInfo[pageIndex];
      const bounds = pageMediaBoxes[pageIndex] || {
        x: 0,
        y: 0,
        width: page.width,
        height: page.height,
      };
      const text = page.fullText || "";
      const items = page.lines || [];
      const isA4Full = bounds.height >= 520;

      // Exact Meesho LabelStudio TAX INVOICE / Original For Recipient dynamic Y detection
      let taxY: number | null = null;
      let minBelowY = 1000;
      for (const item of items) {
        if (
          item.text &&
          (item.text.includes("TAX INVOICE") ||
            item.text.includes("Original For Recipient") ||
            item.text.toUpperCase().includes("TAX INVOICE"))
        ) {
          taxY = Math.max(taxY ?? 0, item.y);
        }
      }
      if (taxY !== null) {
        for (const item of items) {
          if (item.text && item.text.trim() && item.y < taxY) {
            if (item.y < minBelowY) minBelowY = item.y;
          }
        }
      }

      let cropRect: CropRect;
      let cropY = bounds.y;
      if (!isA4Full) {
        cropRect = computeTrimRect(bounds, {
          leftTrimMM: 2,
          rightTrimMM: 2,
          topTrimMM: 2,
          bottomTrimMM: 2,
        });
        cropY = cropRect.y;
      } else {
        if (taxY !== null) {
          // Product Details bottom border is at (taxY + 12.95 pt); TAX INVOICE text is at (taxY + 8 pt).
          // Cutting at (taxY + 9.5 pt) + any user fine-tune delta from 167mm keeps box intact cleanly.
          const deltaPt =
            Math.abs(margins.bottomTrimMM - 167) > 0.5
              ? (margins.bottomTrimMM - 167) * MM_TO_POINTS
              : 0;
          cropY = bounds.y + taxY + 9.5 + deltaPt;
        } else if (margins.bottomTrimMM > 50) {
          cropY = bounds.y + margins.bottomTrimMM * MM_TO_POINTS;
        } else {
          cropY = bounds.y + 475;
        }

        const effLeft = margins.leftTrimMM * MM_TO_POINTS;
        const effRight = margins.rightTrimMM * MM_TO_POINTS;
        const effTop = margins.topTrimMM * MM_TO_POINTS;
        const rawX = bounds.x + effLeft;
        const rawW = Math.max(50, bounds.width - effLeft - effRight);
        const rawH = bounds.y + bounds.height - effTop - cropY;

        cropRect = clampCropToBounds(
          { x: rawX, y: cropY, width: rawW, height: rawH },
          bounds
        );
      }

      let courierName = "Meesho Logistics";
      if (/shadowfax/i.test(text)) courierName = "Shadowfax";
      else if (/delhivery/i.test(text)) courierName = "Delhivery";
      else if (/valmo/i.test(text)) courierName = "Valmo";
      else if (/xpressbees/i.test(text)) courierName = "XpressBees";
      else if (/ecom\s*express/i.test(text)) courierName = "Ecom Express";

      const orderMatches = text.match(/\b\d{16,22}(?:_\d+)?\b/g);
      const orderId =
        orderMatches?.find((m) => m.includes("_")) || orderMatches?.[0] || null;

      const dateMatch = text.match(
        /(?:Order\s*Date|Invoice\s*Date|Date|Dispatch\s*Date)[:\s]+([0-9]{1,2}[-/.][0-9]{1,2}[-/.][0-9]{2,4})/i
      );
      const sellerMatch = text.match(/(?:Supplier|Sold\s*By|Shipped\s*By)[:\s]+([^\n\r,]+)/i);
      const skuMatch = text.match(/(?:SKU|Style\s*ID|Product\s*Code)[:\s]+([A-Za-z0-9_\-]+)/i);
      const qtyMatch = text.match(/(?:Qty|Quantity)[:\s]+(\d{1,3})\b/i);

      const detectedSKU = skuMatch?.[1]?.trim() || null;
      const qty = qtyMatch?.[1] ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1;

      labels.push({
        fileId,
        fileName,
        pageIndex,
        pageBounds: bounds,
        cropRect,
        marketplace: "meesho",
        isInvoice: false,
        hasEmbeddedInvoice: isA4Full,
        awbNumber: null,
        orderId,
        sku: detectedSKU,
        qty,
        items: detectedSKU ? [{ sku: detectedSKU, qty }] : [],
        courier: courierName,
        shippingDateStr: dateMatch?.[1]?.trim() || null,
        sellerName:
          sellerMatch?.[1] && !sellerMatch[1].toLowerCase().includes("gstin")
            ? sellerMatch[1].trim()
            : "Meesho Supplier",
      });

      if (isA4Full) {
        const invoiceTopY = taxY !== null ? bounds.y + taxY + 8.5 : cropY - 4;
        const invoiceBottomY =
          bounds.y + (taxY !== null && minBelowY < 1000 ? Math.max(10, minBelowY - 14) : 180);
        const invoiceMargin = 15;
        const invoiceCrop = clampCropToBounds(
          {
            x: bounds.x + invoiceMargin,
            y: invoiceBottomY,
            width: Math.max(50, bounds.width - invoiceMargin * 2),
            height: Math.max(50, invoiceTopY - invoiceBottomY),
          },
          bounds
        );
        invoices.push({
          fileId,
          fileName,
          pageIndex,
          pageBounds: bounds,
          cropRect: invoiceCrop,
          marketplace: "meesho",
          isInvoice: true,
          hasEmbeddedInvoice: false,
          awbNumber: null,
          orderId,
          sku: detectedSKU,
          qty,
          items: [],
          courier: `${courierName} (Invoice)`,
          shippingDateStr: dateMatch?.[1]?.trim() || null,
          sellerName: "Meesho Supplier",
        });
      }
    }
    return { labels, invoices };
  }

  // Generic / Custom Trim
  for (let pageIndex = 0; pageIndex < pagesInfo.length; pageIndex++) {
    const page = pagesInfo[pageIndex];
    const bounds = pageMediaBoxes[pageIndex] || {
      x: 0,
      y: 0,
      width: page.width,
      height: page.height,
    };
    const text = page.fullText || "";
    const awbMatch = text.match(/AWB[:\s]*([A-Za-z0-9\-]{8,})/i) || text.match(/\b([0-9]{10,16})\b/);
    const orderMatch =
      text.match(/Order\s*Id[:\s]*([0-9\-]+)/i) || text.match(/Order[:\s]*([0-9\-]+)/i);
    const skuMatch = text.match(/(?:SKU|Product SKU)[:\s]+([A-Za-z0-9_\-]+)/i);

    labels.push({
      fileId,
      fileName,
      pageIndex,
      pageBounds: bounds,
      cropRect: computeTrimRect(bounds, margins),
      marketplace: "generic",
      isInvoice: false,
      hasEmbeddedInvoice: false,
      awbNumber: awbMatch?.[1]?.trim() || null,
      orderId: orderMatch?.[1]?.trim() || null,
      sku: skuMatch?.[1]?.trim() || null,
      qty: 1,
      items: skuMatch?.[1] ? [{ sku: skuMatch[1].trim(), qty: 1 }] : [],
      courier: "Standard Courier",
      shippingDateStr: null,
      sellerName: "Seller",
    });
  }
  return { labels, invoices };
}

export function filterDuplicateItems(items: ParsedLabelItem[]): {
  unique: ParsedLabelItem[];
  duplicateCount: number;
} {
  const unique: ParsedLabelItem[] = [];
  const seen = new Set<string>();
  let duplicateCount = 0;

  for (const item of items) {
    const id =
      (item.awbNumber && item.awbNumber.trim()) ||
      (item.orderId && item.orderId.trim()) ||
      "";
    if (id) {
      const key = item.isInvoice ? `INV_${id}` : id;
      if (seen.has(key)) {
        duplicateCount++;
        continue;
      }
      seen.add(key);
    }
    unique.push(item);
  }
  return { unique, duplicateCount };
}

export function sortParsedLabels(
  items: ParsedLabelItem[],
  criteria: SortField,
  direction: SortDirection = "asc"
): ParsedLabelItem[] {
  if (items.length <= 1 || criteria === "original") return items;
  return [...items].sort((a, b) => {
    let cmp = 0;
    if (criteria === "sku") {
      const sa = (a.sku || "").trim();
      const sb = (b.sku || "").trim();
      if (!sa && sb) return 1;
      if (sa && !sb) return -1;
      cmp = sa.localeCompare(sb, undefined, { numeric: true, sensitivity: "base" });
    } else if (criteria === "courier") {
      cmp = a.courier.localeCompare(b.courier, undefined, { numeric: true, sensitivity: "base" });
    } else if (criteria === "date") {
      const da = (a.shippingDateStr || "").trim();
      const db = (b.shippingDateStr || "").trim();
      if (!da && db) return 1;
      if (da && !db) return -1;
      cmp = da.localeCompare(db, undefined, { numeric: true });
    } else if (criteria === "seller") {
      cmp = a.sellerName.localeCompare(b.sellerName, undefined, {
        numeric: true,
        sensitivity: "base",
      });
    }
    return direction === "asc" ? cmp : -cmp;
  });
}
