import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-[#0f1e26] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f26430] text-white font-bold text-sm">
                ET
              </span>
              <span className="text-lg font-extrabold text-white">E-com Tools</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every essential Indian e-commerce seller tool — label cropper, GST invoicing, GSTR-1, payment reconciliation, pricing &amp; photo studio — completely free forever.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Files processed privately in your browser
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white mb-3">
              Popular Tools
            </h2>
            <ul className="space-y-2 text-sm">
              <li><Link href="/tools/label-cropper" className="hover:text-white">Shipping Label Cropper</Link></li>
              <li><Link href="/tools/price-calculator" className="hover:text-white">Price Calculator</Link></li>
              <li><Link href="/tools/payment-reconciliation" className="hover:text-white">Payment Reconciliation</Link></li>
              <li><Link href="/tools/gst-invoice-generator" className="hover:text-white">GST Invoice Generator</Link></li>
              <li><Link href="/tools/gstr1-report-maker" className="hover:text-white">GSTR-1 Report Maker</Link></li>
              <li><Link href="/tools/thank-you-card-maker" className="hover:text-white">Thank You Card Maker</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white mb-3">
              Marketplaces &amp; AI
            </h2>
            <ul className="space-y-2 text-sm">
              <li><Link href="/meesho-seller-tools" className="hover:text-white">Meesho Seller Tools</Link></li>
              <li><Link href="/flipkart-seller-tools" className="hover:text-white">Flipkart Seller Tools</Link></li>
              <li><Link href="/amazon-seller-tools" className="hover:text-white">Amazon Seller Tools</Link></li>
              <li><Link href="/tools/listing-analyzer" className="hover:text-white">Listing Analyzer &amp; Keywords</Link></li>
              <li><Link href="/tools/listing-photo-maker" className="hover:text-white">Listing Photo Maker</Link></li>
              <li><Link href="/tools/auto-listing-templates" className="hover:text-white">Autofill &amp; Chrome Extension</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white mb-3">
              GST &amp; Compliance
            </h2>
            <ul className="space-y-2 text-sm">
              <li><Link href="/tools/hsn-code-finder" className="hover:text-white">HSN Code Finder</Link></li>
              <li><Link href="/tools/trademark-class-finder" className="hover:text-white">Trademark Class Finder</Link></li>
              <li><Link href="/tools/e-way-bill-checker" className="hover:text-white">E-way Bill Checker</Link></li>
              <li><Link href="/tools/gst-verification" className="hover:text-white">GST Number Verification</Link></li>
              <li><Link href="/tools/business-registration-documents" className="hover:text-white">Business Registration Docs</Link></li>
              <li><Link href="/tools/documents-to-sell-online" className="hover:text-white">Documents to Sell Online</Link></li>
              <li><Link href="/about" className="font-semibold text-[#ff9b75] hover:text-white">About Creator (Hitesh Bhesaniya)</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <p>
            E-com Tools by <Link href="/about" className="text-slate-200 hover:text-white underline">Hitesh Bhesaniya</Link> (Akshar Sales and Services, Ahmedabad).
          </p>
          <p>Free Forever · Zero subscriptions, zero login walls.</p>
        </div>
      </div>
    </footer>
  );
}
