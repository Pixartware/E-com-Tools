# E-com Tools — 30 Free Indian E-Commerce Seller Tools

**E-com Tools** is a complete, 100% free, zero-login web suite built with Next.js (App Router), TypeScript, and Tailwind CSS — designed to run on **GitHub + Vercel Free Hobby Tier** with zero database or subscription costs.

## All 30 Included Free Tools

### Shipping & Logistics
1. **Shipping Label Cropper** (`/tools/label-cropper`) — Auto-detects Meesho, Flipkart, Amazon Easy Ship labels, crops to 4×6 / 3×5 thermal or A4 4-up, adds bold SKU & Qty top strips, sorts by Courier/SKU, and separates or interleaves Tax Invoices.
2. **Daily Shipment Report** (`/tools/shipment-report`) — Combines CSV, XLSX, TXT, and label PDFs into a unified Handover Manifest PDF & SKU Picklist Excel.
3. **Shipping Rate Calculator** (`/tools/shipping-rate-calculator`) — Estimates Prepaid & COD rates across Indian pincode zones, volumetric vs dead weight slabs, and Amazon/Flipkart/Meesho shipping costs.
4. **Volumetric Weight Calculator** (`/tools/volumetric-weight-calculator`) — Courier (5000/4000/6000/custom divisor) & Transport PTL (CFT) multi-box calculator.

### Packaging
5. **Polybag Size Calculator** (`/tools/polybag-size-calculator`) — Calculates courier polybag sizes and matches Flipkart Security Bags (`SB0`–`SB8`).
6. **Packaging Material Finder** (`/tools/packaging-material-finder`) — English/Hinglish product lookup for corrugated boxes, bubble wrap, tape & marketplace packing rules.

### Product Tags & SKUs
7. **MRP Tag Generator** (`/tools/mrp-tag-generator`) — Multi-SKU MRP, Mfd./Pkd. & Code 128 barcode stickers on A4 (12/24/40-up) or thermal rolls, with used-sticker skip offset.
8. **SKU Barcode Labels** (`/tools/sku-barcode-labels`) — Paste Excel/Sheets SKU lines to print Code 128 inventory labels on A4 or 1×4 / 2×1 thermal rolls.
9. **SKU ID Generator** (`/tools/sku-id-generator`) — Generate unique uppercase Colour × Size × Rack SKUs and export CSV/Excel or send directly to Barcode Labels.

### Fees & Profit
10. **Payment Reconciliation** (`/tools/payment-reconciliation`) — Parses Meesho ZIP/XLSX, Flipkart XLSX, and Amazon CSV/TSV settlement reports; saves per-SKU costs in `localStorage` and computes true net profit.
11. **Price Calculator** (`/tools/price-calculator`) — Algebraic selling price, list price, and break-even solver across Amazon, Flipkart & Meesho with GST, ads, discount, and return losses.
12. **Return Loss Calculator** (`/tools/return-loss-calculator`) — Computes hidden customer return & RTO loss per delivered order.
13. **ROI / ROAS Calculator** (`/tools/roas-calculator`) — Actual ROAS vs Break-even ROAS, Amazon ACoS %, and max safe ad spend.

### Billing & GST
14. **GST Invoice Generator** (`/tools/gst-invoice-generator`) — Auto CGST+SGST vs IGST, GSTIN validation, local business profile saving, amount in Indian Rupees words, and crisp A4 vector PDF export.
15. **GST Calculator** (`/tools/gst-calculator`) — Inclusive/Exclusive GST across all slabs + interactive comparison table.
16. **GSTR-1 Report Maker** (`/tools/gstr1-report-maker`) — Builds GSTR-1 Tables 4 (B2B), 7 (B2CS), 12 (HSN Summary), and 14 (ECO Supplies) + exports Excel & GST Portal JSON.
17. **GST Number Verification** (`/tools/gst-verification`) — Luhn Mod-36 checksum verification, State/PAN/Entity decoder, and official GST Portal lookup link.
18. **E-way Bill Checker** (`/tools/e-way-bill-checker`) — State-wise ₹50,000 / ₹1,00,000 thresholds, estimated road distance, ODC flag, and exact expiry date/time.

### Listing & AI Studio
19. **Listing Autofill & Templates** (`/tools/auto-listing-templates`) — Unlimited saved product templates + downloadable **Manifest V3 Chrome Extension (.zip)**.
20. **Listing Analyzer & Keywords** (`/tools/listing-analyzer`) — Instant 0–100 SEO audit, banned-word check, 40+ Indian buyer keywords, 249-byte backend search terms + optional BYOK Google Gemini rewrite.
21. **Listing Photo Maker** (`/tools/listing-photo-maker`) — Client-side Canvas Studio for pure `#FFFFFF` white backgrounds (Amazon 1600×1600, Flipkart 1000×1200, Meesho 1000×1000), corner background keying, studio shadows & infographic callout badges.

### Marketing, Support, Safety & Compliance
22. **Thank You Card Maker** (`/tools/thank-you-card-maker`) — Extract buyer names from label PDFs, pick from 12 themes, embed QR review codes, and print 4/6/9-per-A4 PDFs.
23. **WhatsApp Link Generator** (`/tools/whatsapp-link-generator`) — `wa.me` link, scannable QR PNG, and floating website button HTML snippet.
24. **AI Ticket Writer** (`/tools/ticket-writer`) — Generates formal Amazon Safe-T, Flipkart SPF, and Meesho claim/POA tickets with proof checklists (+ optional BYOK Gemini Hinglish polish).
25. **Fake Email Checker** (`/tools/fake-email-checker`) — Offline typosquatting/spoof detector + live Google Public DNS MX/SPF/DMARC lookup.
26. **Image to PDF Maker** (`/tools/image-to-pdf`) — Clean Scan / B&W / Greyscale document scanner in browser.
27. **Business Registration Documents & Fees** (`/tools/business-registration-documents`) — 36 States × 4 Entity Types × 6 Registrations checklist.
28. **Documents Needed to Sell Online** (`/tools/documents-to-sell-online`) — Amazon, Flipkart & Meesho product compliance rules (GST/Enrolment ID, BIS, FSSAI, Legal Metrology).
29. **HSN Code Finder** (`/tools/hsn-code-finder`) — Search Indian HSN codes & GST rates with one-click deep links to GST Invoice & Calculator.
30. **Trademark Class Finder** (`/tools/trademark-class-finder`) — Search Nice Classes 1–45 in English or Hinglish with IP India public search links.

## Free GitHub + Vercel Deployment

1. **Push to GitHub**:
   ```bash
   git add .
   git commit -m "Initial E-com Tools release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/ecom-tools.git
   git push -u origin main
   ```
2. **Deploy Free on Vercel**:
   - Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
   - Import the `ecom-tools` repository.
   - Keep default Next.js build settings (`npm run build`). Zero environment variables are required!
   - Click **Deploy**. Your free `.vercel.app` site goes live automatically on every `git push`.

## Free Chrome Extension (`chrome-extension/`)

A complete 100% free Manifest V3 Chrome Extension (with zero login walls, zero subscriptions, and optional free Gemini BYOK) is included in [`chrome-extension/`](./chrome-extension) and downloadable directly inside `/tools/auto-listing-templates` (`public/downloads/ecom-tools-extension.zip`).

- **Meesho & Flipkart Autofill**: Save unlimited form templates (including multiple shops) and 1-click autofill single/multi/combobox fields on `supplier.meesho.com` and `seller.flipkart.com`.
- **Amazon Smart Autofill (Unlocked Free)**: Scans 5 Seller Central catalog tabs and fills attributes locally or via your optional Gemini API key.
- **Account Health & Combo Suggestions**: Tracks Meesho & Flipkart performance alerts locally in Chrome storage and suggests high-converting Combo / Pack-of-2 catalog ideas.
- **Web Bridge**: Connects `localhost` / `*.vercel.app` E-com Tools pages so templates sync directly and `/tools/listing-analyzer` can import live Amazon/Flipkart/Meesho product pages.

### Install Unpacked in Chrome

1. Open `chrome://extensions` in Google Chrome.
2. Turn ON **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `chrome-extension/` folder (or unzip `public/downloads/ecom-tools-extension.zip`).

## Local Development

```bash
npm install
npm run dev
```
