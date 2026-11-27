import type { ToolCategory } from "@/lib/tools-catalog";

export const CATEGORY_PASTEL_STYLE: Record<
  ToolCategory,
  { tileBg: string; dotHex: string }
> = {
  Shipping: { tileBg: "#FFE0B8", dotHex: "#f59e0b" },
  Packaging: { tileBg: "#CFE3FB", dotHex: "#3b82f6" },
  "Product tags": { tileBg: "#C6EED7", dotHex: "#16a34a" },
  "Fees & profit": { tileBg: "#E6DAFB", dotHex: "#8b5cf6" },
  "Billing & GST": { tileBg: "#CCF0EC", dotHex: "#14b8a6" },
  "Listing & AI": { tileBg: "#FDE1EA", dotHex: "#ec4899" },
  Marketing: { tileBg: "#CFF5DC", dotHex: "#22c55e" },
  Support: { tileBg: "#DBE4FD", dotHex: "#6366f1" },
  Safety: { tileBg: "#FDDCDC", dotHex: "#ef4444" },
  Compliance: { tileBg: "#FDEEC8", dotHex: "#d97706" },
};

/** 30 bespoke multi-colored vector SVG icons modeled after MarkRTD's joyful iconic style. */
export function ToolVectorGlyph({
  slug,
  className = "w-14 h-14",
}: {
  slug: string;
  className?: string;
}) {
  switch (slug) {
    case "label-cropper":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Dotted cut line */}
          <path d="M10 32h44" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="4 4" strokeLinecap="round" />
          {/* Blades */}
          <path d="M26 30L50 14c1.5 2.5.8 5.2-1.2 6.8L29 33z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M26 34L50 50c1.5-2.5.8-5.2-1.2-6.8L29 31z" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Red handles */}
          <circle cx="17" cy="21" r="7.5" fill="none" stroke="#ef4444" strokeWidth="4.5" />
          <circle cx="17" cy="43" r="7.5" fill="none" stroke="#dc2626" strokeWidth="4.5" />
          <circle cx="31" cy="32" r="2.2" fill="#475569" />
        </svg>
      );

    case "shipment-report":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="8" y="21" width="31" height="22" rx="4" fill="#f97316" />
          <rect x="11" y="24" width="25" height="9" rx="2" fill="#fb923c" />
          <path d="M39 27h11l6 7v9H39V27Z" fill="#ef4444" />
          <path d="M42 30h7l4 5h-11v-5Z" fill="#bae6fd" />
          <rect x="6" y="42" width="52" height="3.5" rx="1.7" fill="#334155" />
          <circle cx="18" cy="47" r="5.5" fill="#1e293b" />
          <circle cx="18" cy="47" r="2.3" fill="#cbd5e1" />
          <circle cx="47" cy="47" r="5.5" fill="#1e293b" />
          <circle cx="47" cy="47" r="2.3" fill="#cbd5e1" />
        </svg>
      );

    case "shipping-rate-calculator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Delivery scooter */}
          <rect x="10" y="22" width="16" height="13" rx="3" fill="#f97316" stroke="#c2410c" strokeWidth="1.6" />
          <path d="M24 35h15l5-13h-6" fill="none" stroke="#eab308" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 39h30l4-6c-3-4-9-4-13 0H21c-3-2-7-1-9 2l2 4Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.6" />
          <circle cx="40" cy="19" r="3" fill="#38bdf8" />
          <circle cx="18" cy="46" r="6" fill="#1e293b" />
          <circle cx="18" cy="46" r="2.5" fill="#e2e8f0" />
          <circle cx="46" cy="46" r="6" fill="#1e293b" />
          <circle cx="46" cy="46" r="2.5" fill="#e2e8f0" />
        </svg>
      );

    case "volumetric-weight-calculator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="29" y="14" width="6" height="34" rx="3" fill="#b45309" />
          <rect x="19" y="48" width="26" height="6" rx="3" fill="#92400e" />
          <path d="M13 21h38" stroke="#d97706" strokeWidth="4" strokeLinecap="round" />
          <circle cx="32" cy="13" r="3.5" fill="#fbbf24" />
          {/* Left pan */}
          <path d="M15 22l-6 14h12l-6-14Z" fill="none" stroke="#64748b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M8 36h14c0 3.5-3 6-7 6s-7-2.5-7-6Z" fill="#f59e0b" />
          {/* Right pan */}
          <path d="M49 22l-6 14h12l-6-14Z" fill="none" stroke="#64748b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M42 36h14c0 3.5-3 6-7 6s-7-2.5-7-6Z" fill="#f59e0b" />
        </svg>
      );

    case "polybag-size-calculator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M23 22v-5a9 9 0 0 1 18 0v5" fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
          <path d="M14 21h36l3 31a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4l3-31Z" fill="#ec4899" />
          <path d="M14 21h36l1 7H13l1-7Z" fill="#db2777" />
          <rect x="21" y="34" width="22" height="12" rx="3" fill="#fdf2f8" />
          <path d="M25 40h14" stroke="#be185d" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case "packaging-material-finder":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="32,10 53,20 32,30 11,20" fill="#eab676" />
          <polygon points="11,20 32,30 32,53 11,43" fill="#c88d51" />
          <polygon points="53,20 32,30 32,53 53,43" fill="#9c6631" />
          {/* Packing tape strip */}
          <polygon points="27,12.4 37,17.2 21,25 11,20" fill="#fef3c7" opacity="0.85" />
          <rect x="38" y="34" width="10" height="7" rx="1" fill="#ffffff" opacity="0.85" />
        </svg>
      );

    case "mrp-tag-generator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M17 13h18l17 17-19 19-17-17V13Z" fill="#f59e0b" />
          <path d="M17 13h18l6 6-18 18-6-6V13Z" fill="#fbbf24" />
          <circle cx="25" cy="22" r="3.5" fill="#fffbeb" stroke="#b45309" strokeWidth="1.5" />
          <text x="27" y="40" fontFamily="ui-sans-serif, system-ui, sans-serif" fontWeight="900" fontSize="14" fill="#78350f" transform="rotate(-45 33 35)">
            ₹
          </text>
        </svg>
      );

    case "sku-barcode-labels":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="15" width="44" height="34" rx="6" fill="#0f172a" />
          <rect x="13" y="18" width="38" height="28" rx="4" fill="#ffffff" />
          <g fill="#0f172a">
            <rect x="17" y="22" width="3" height="17" />
            <rect x="22" y="22" width="1.8" height="17" />
            <rect x="26" y="22" width="4" height="17" />
            <rect x="32" y="22" width="2" height="17" />
            <rect x="36" y="22" width="3.5" height="17" />
            <rect x="42" y="22" width="2" height="17" />
            <rect x="45.5" y="22" width="2" height="17" />
          </g>
          <rect x="19" y="41.5" width="26" height="2" rx="1" fill="#16a34a" />
        </svg>
      );

    case "sku-id-generator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="16" y="14" width="32" height="36" rx="6" fill="#ffffff" stroke="#16a34a" strokeWidth="2.5" />
          <rect x="16" y="14" width="32" height="10" rx="4" fill="#22c55e" />
          <text
            x="32"
            y="43"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
            fontWeight="900"
            fontSize="20"
            fill="#15803d"
          >
            #SKU
          </text>
        </svg>
      );

    case "payment-reconciliation":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 10h32v44l-5-3-5 3-6-3-6 3-5-3-5 3V10Z" fill="#ffffff" stroke="#8b5cf6" strokeWidth="2" />
          <rect x="21" y="17" width="22" height="4" rx="2" fill="#8b5cf6" />
          <rect x="21" y="25" width="12" height="3" rx="1.5" fill="#cbd5e1" />
          <rect x="37" y="25" width="6" height="3" rx="1.5" fill="#10b981" />
          <rect x="21" y="32" width="14" height="3" rx="1.5" fill="#cbd5e1" />
          <rect x="37" y="32" width="6" height="3" rx="1.5" fill="#10b981" />
          <circle cx="44" cy="43" r="8" fill="#10b981" />
          <path d="M40.5 43l2.3 2.3 4.7-4.7" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "price-calculator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="15" y="11" width="34" height="42" rx="7" fill="#7c3aed" />
          <rect x="20" y="16" width="24" height="10" rx="3" fill="#ddd6fe" />
          <circle cx="44" cy="42" r="11" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
          <text x="44" y="46.5" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, sans-serif" fontWeight="900" fontSize="14" fill="#78350f">
            ₹
          </text>
          <circle cx="24" cy="34" r="3" fill="#ede9fe" />
          <circle cx="32" cy="34" r="3" fill="#ede9fe" />
          <circle cx="24" cy="42" r="3" fill="#ede9fe" />
        </svg>
      );

    case "return-loss-calculator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="12" y="12" width="40" height="40" rx="11" fill="#64748b" />
          <path
            d="M23 26h13a8 8 0 0 1 0 16H25"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <polygon points="25,18 16,26 25,34" fill="#ffffff" />
        </svg>
      );

    case "roas-calculator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="11" width="42" height="42" rx="7" fill="#ffffff" stroke="#a855f7" strokeWidth="2" />
          <path d="M16 44V20M16 44h32" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 40l10-10 7 6 12-15" fill="none" stroke="#ec4899" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="48,16 41,21 48,24" fill="#ec4899" />
        </svg>
      );

    case "gst-invoice-generator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="14" y="10" width="36" height="44" rx="5" fill="#ffffff" stroke="#0d9488" strokeWidth="2.2" />
          <rect x="14" y="10" width="36" height="11" rx="4" fill="#14b8a6" />
          <text x="32" y="18" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, sans-serif" fontWeight="900" fontSize="8" fill="#ffffff">
            TAX INVOICE
          </text>
          <rect x="20" y="27" width="24" height="3" rx="1.5" fill="#94a3b8" />
          <rect x="20" y="33" width="18" height="3" rx="1.5" fill="#cbd5e1" />
          <rect x="20" y="39" width="24" height="3" rx="1.5" fill="#cbd5e1" />
          <rect x="30" y="45" width="14" height="4" rx="2" fill="#0d9488" />
        </svg>
      );

    case "gst-calculator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="15" y="10" width="34" height="44" rx="7" fill="#0f766e" />
          <rect x="20" y="15" width="24" height="11" rx="2.5" fill="#ccfbf1" />
          <text x="41" y="23.5" textAnchor="end" fontFamily="ui-monospace, monospace" fontWeight="900" fontSize="9" fill="#0f766e">
            18%
          </text>
          <rect x="20" y="30" width="6" height="5" rx="1.5" fill="#5eead4" />
          <rect x="29" y="30" width="6" height="5" rx="1.5" fill="#5eead4" />
          <rect x="38" y="30" width="6" height="5" rx="1.5" fill="#f59e0b" />
          <rect x="20" y="38" width="6" height="5" rx="1.5" fill="#5eead4" />
          <rect x="29" y="38" width="6" height="5" rx="1.5" fill="#5eead4" />
          <rect x="38" y="38" width="6" height="12" rx="1.5" fill="#fb923c" />
          <rect x="20" y="45" width="15" height="5" rx="1.5" fill="#5eead4" />
        </svg>
      );

    case "gstr1-report-maker":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="12" y="15" width="34" height="38" rx="4" fill="#cbd5e1" />
          <rect x="17" y="11" width="34" height="40" rx="4" fill="#ffffff" stroke="#0d9488" strokeWidth="2.2" />
          <rect x="51" y="17" width="5" height="8" rx="1.5" fill="#f59e0b" />
          <rect x="51" y="28" width="5" height="8" rx="1.5" fill="#14b8a6" />
          <rect x="51" y="39" width="5" height="8" rx="1.5" fill="#ec4899" />
          <rect x="22" y="18" width="24" height="5" rx="2" fill="#14b8a6" />
          <path d="M22 29h24M22 35h24M22 41h24" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case "gst-verification":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="12" y="12" width="40" height="40" rx="11" fill="#16a34a" />
          <path d="M21 33l7 7 16-16" fill="none" stroke="#ffffff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "e-way-bill-checker":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 11h23l11 11v31H16V11Z" fill="#ffffff" stroke="#0f766e" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M39 11v11h11" fill="#99f6e4" stroke="#0f766e" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="30" r="3" fill="#0d9488" />
          <circle cx="42" cy="43" r="3" fill="#f97316" />
          <path d="M24 30c9 0 9 13 18 13" fill="none" stroke="#0f766e" strokeWidth="2.8" strokeDasharray="3 2" />
        </svg>
      );

    case "auto-listing-templates":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon points="36,8 15,35 30,35 26,56 49,27 33,27" fill="#facc15" stroke="#ca8a04" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="35,11 20,33 32,33 29,49 44,29 31,29" fill="#fde047" />
        </svg>
      );

    case "listing-analyzer":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <line x1="36" y1="36" x2="50" y2="50" stroke="#1e293b" strokeWidth="7" strokeLinecap="round" />
          <circle cx="27" cy="27" r="15" fill="#e0f2fe" stroke="#334155" strokeWidth="4.5" />
          <path d="M20 22a9 9 0 0 1 11-4" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case "listing-photo-maker":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="21" width="44" height="30" rx="6" fill="#1e293b" />
          <path d="M21 21l3-6h16l3 6H21Z" fill="#475569" />
          <circle cx="32" cy="36" r="10.5" fill="#94a3b8" />
          <circle cx="32" cy="36" r="7" fill="#0f172a" />
          <circle cx="29" cy="33" r="2.2" fill="#e0f2fe" />
          {/* Golden flash burst */}
          <polygon points="16,13 18,19 24,18 19,22 21,28 15,24 10,27 12,21 7,17 13,18" fill="#fb923c" />
        </svg>
      );

    case "thank-you-card-maker":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="17" width="44" height="30" rx="5" fill="#ffffff" stroke="#22c55e" strokeWidth="2.2" />
          <path d="M11 19l21 15 21-15" fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinejoin="round" />
          <path
            d="M32 42s-8.5-5.3-8.5-10.7a4.6 4.6 0 0 1 8.5-2.5 4.6 4.6 0 0 1 8.5 2.5C40.5 36.7 32 42 32 42Z"
            fill="#ef4444"
          />
        </svg>
      );

    case "whatsapp-link-generator":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#25D366" />
          <path
            d="M21.5 44.5l2.2-6.2a13.5 13.5 0 1 1 5.4 4.8l-7.6 1.4Z"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M27.6 25.4c-.5-1.1-1-.9-1.5-.9-.4 0-.9 0-1.3.4-.5.5-1.7 1.7-1.7 4.1s1.8 4.8 2 5.1c.3.3 3.4 5.4 8.3 7.3 4.1 1.6 4.9 1.3 5.8 1.2.9-.1 2.9-1.2 3.3-2.3.4-1.1.4-2.1.3-2.3-.1-.2-.5-.3-1-.6s-3-1.5-3.4-1.6c-.5-.2-.8-.3-1.1.3-.3.5-1.3 1.6-1.6 2-.3.3-.6.4-1.1.1-.5-.2-2.2-.8-4.1-2.6-1.5-1.4-2.5-3-2.8-3.6-.3-.5 0-.8.2-1 .2-.2.5-.6.8-.9.2-.3.3-.5.5-.8.1-.3.1-.6 0-.9-.1-.3-1.1-2.7-1.5-3.7Z"
            fill="#ffffff"
          />
        </svg>
      );

    case "ticket-writer":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M11 21h42v7a4 4 0 0 0 0 8v7H11v-7a4 4 0 0 0 0-8v-7Z"
            fill="#fde047"
            stroke="#4f46e5"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="25" y1="22" x2="25" y2="42" stroke="#ca8a04" strokeWidth="2" strokeDasharray="3 3" />
          <rect x="30" y="27" width="16" height="3.5" rx="1.7" fill="#3730a3" />
          <rect x="30" y="34" width="11" height="3" rx="1.5" fill="#6366f1" />
        </svg>
      );

    case "fake-email-checker":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 10L51 18v15c0 11.5-8 19.5-19 22-11-2.5-19-10.5-19-22V18l19-8Z" fill="#ef4444" />
          <path d="M32 10v45c11-2.5 19-10.5 19-22V18L32 10Z" fill="#dc2626" />
          <path d="M32 15l13 5.5v11.8c0 8.2-5.5 14-13 16.2-7.5-2.2-13-8-13-16.2V20.5L32 15Z" fill="#ffffff" />
          <path d="M26 32l4.5 4.5L39 27" fill="none" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "image-to-pdf":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 10h22l12 12v32H16V10Z" fill="#ffffff" stroke="#475569" strokeWidth="2" strokeLinejoin="round" />
          <path d="M38 10v12h12" fill="#e2e8f0" stroke="#475569" strokeWidth="2" strokeLinejoin="round" />
          <rect x="21" y="28" width="22" height="15" rx="2.5" fill="#fde68a" />
          <polygon points="22,42 29,34 34,39 38,35 42,42" fill="#d97706" />
          <circle cx="27" cy="32" r="2.2" fill="#ef4444" />
        </svg>
      );

    case "business-registration-documents":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="15" y="14" width="34" height="40" rx="5" fill="#b45309" />
          <rect x="19" y="18" width="26" height="32" rx="2.5" fill="#ffffff" />
          <rect x="25" y="10" width="14" height="7" rx="3" fill="#64748b" />
          <path d="M23 27h16M23 34h16M23 41h11" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case "documents-to-sell-online":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="14" y="15" width="32" height="38" rx="4" fill="#cbd5e1" />
          <rect x="18" y="11" width="32" height="38" rx="4" fill="#ffffff" stroke="#b45309" strokeWidth="2" />
          <rect x="50" y="16" width="5" height="8" rx="1.5" fill="#ef4444" />
          <rect x="50" y="27" width="5" height="8" rx="1.5" fill="#3b82f6" />
          <rect x="50" y="38" width="5" height="8" rx="1.5" fill="#22c55e" />
          <rect x="23" y="19" width="21" height="4" rx="2" fill="#f59e0b" />
          <rect x="23" y="27" width="21" height="3" rx="1.5" fill="#94a3b8" />
          <rect x="23" y="34" width="16" height="3" rx="1.5" fill="#94a3b8" />
        </svg>
      );

    case "hsn-code-finder":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="18" width="30" height="34" rx="5" fill="#ffffff" stroke="#d97706" strokeWidth="2.2" />
          <text x="26" y="34" textAnchor="middle" fontFamily="ui-monospace, monospace" fontWeight="900" fontSize="11" fill="#92400e">
            HSN
          </text>
          <line x1="41" y1="39" x2="52" y2="50" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="35" cy="33" r="10.5" fill="#e0f2fe" fillOpacity="0.82" stroke="#1e293b" strokeWidth="3.2" />
        </svg>
      );

    case "trademark-class-finder":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="15" width="42" height="34" rx="9" fill="#0f172a" />
          <text
            x="32"
            y="40"
            textAnchor="middle"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
            fontWeight="900"
            fontSize="22"
            letterSpacing="0.5"
            fill="#fbbf24"
          >
            TM
          </text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="14" y="14" width="36" height="36" rx="10" fill="#f26430" />
          <circle cx="32" cy="32" r="10" fill="#ffffff" />
        </svg>
      );
  }
}

/** Category pastel tile wrapper around bespoke multi-colored tool artwork. */
export function ToolArtTile({
  slug,
  category,
  size = "lg",
}: {
  slug: string;
  category: ToolCategory;
  size?: "sm" | "md" | "lg";
}) {
  const palette = CATEGORY_PASTEL_STYLE[category];
  const boxClass =
    size === "lg"
      ? "aspect-square w-full rounded-[14px]"
      : size === "md"
        ? "h-12 w-12 rounded-2xl shrink-0"
        : "h-10 w-10 rounded-xl shrink-0";
  const glyphClass =
    size === "lg"
      ? "w-14 h-14 sm:w-16 sm:h-16 transition-transform duration-300 group-hover:scale-110"
      : size === "md"
        ? "w-8 h-8"
        : "w-6 h-6";

  return (
    <div
      className={`grid place-items-center overflow-hidden ${boxClass}`}
      style={{ backgroundColor: palette.tileBg }}
    >
      <ToolVectorGlyph slug={slug} className={glyphClass} />
    </div>
  );
}
