"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShieldCheck, Zap, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import {
  CATEGORIES,
  TOOLS,
  TOOL_MAP,
  WORKFLOW_JOBS,
  type ToolCategory,
  type ToolMeta,
} from "@/lib/tools-catalog";
import { PlatformLogo, type PlatformBrand } from "./PlatformLogos";
import { HeroBrandSpotlight } from "./PromoTopBanner";
import { ScrambleText } from "./ScrambleText";
import { CATEGORY_PASTEL_STYLE, ToolArtTile } from "./ToolArt";

const PLATFORMS: { brand: PlatformBrand; label: string }[] = [
  { brand: "meesho", label: "Meesho" },
  { brand: "flipkart", label: "Flipkart" },
  { brand: "amazon", label: "Amazon India" },
  { brand: "myntra", label: "Myntra" },
  { brand: "shopsy", label: "Shopsy" },
  { brand: "shopify", label: "Shopify" },
  { brand: "woocommerce", label: "WooCommerce" },
];

function IconicToolCard({ tool }: { tool: ToolMeta }) {
  const [scrambleTick, setScrambleTick] = useState(0);
  const pastel = CATEGORY_PASTEL_STYLE[tool.category];

  return (
    <Link
      href={`/tools/${tool.slug}`}
      onPointerEnter={() => setScrambleTick((t) => t + 1)}
      className="group flex flex-col justify-between rounded-[18px] border border-slate-200/90 bg-white p-2.5 sm:p-3 pb-3.5 shadow-xs hover:-translate-y-0.5 hover:border-[#f26430]/60 hover:shadow-md transition-all card-surface"
    >
      <div>
        <div className="relative">
          <ToolArtTile slug={tool.slug} category={tool.category} size="lg" />
          {tool.badge && (
            <span className="absolute top-2 right-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold text-[#c2410c] shadow-xs border border-orange-200/80">
              {tool.badge}
            </span>
          )}
        </div>

        <h3 className="mt-3 text-center px-0.5 text-[13px] font-bold text-slate-900 group-hover:text-[#c2410c] leading-snug">
          <ScrambleText text={tool.name} pill triggerSignal={scrambleTick} />
        </h3>
        <p className="mt-1 text-center text-[11px] text-slate-500 line-clamp-2 leading-snug px-0.5">
          {tool.shortDesc}
        </p>
      </div>

      <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-600">
        <span
          className="h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: pastel.dotHex }}
          aria-hidden="true"
        />
        <span className="text-emerald-700 font-bold">Free</span>
        <span className="text-slate-300">·</span>
        <span className="truncate">{tool.category}</span>
      </div>
    </Link>
  );
}

function JobToolLink({ tool }: { tool: ToolMeta }) {
  const [scrambleTick, setScrambleTick] = useState(0);

  return (
    <Link
      href={`/tools/${tool.slug}`}
      onPointerEnter={() => setScrambleTick((t) => t + 1)}
      className="group flex items-center justify-between rounded-xl bg-white border border-slate-200/80 px-2.5 py-2 text-sm font-medium text-slate-800 hover:border-[#f26430] hover:text-[#c2410c] transition-colors"
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <ToolArtTile slug={tool.slug} category={tool.category} size="sm" />
        <span className="truncate text-[13px] font-semibold">
          <ScrambleText text={tool.name} pill triggerSignal={scrambleTick} />
        </span>
      </span>
      <ArrowRight className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-[#c2410c]" aria-hidden="true" />
    </Link>
  );
}

export function HomeDirectory() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | "All">("All");

  const filteredTools = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const catMatch = selectedCategory === "All" || tool.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.shortDesc.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.includes(q))
      );
    });
  }, [searchTerm, selectedCategory]);

  return (
    <div>
      {/* Dark Slate Hero + Featured Stagato & Craftique Spotlight */}
      <section className="bg-gradient-to-br from-[#0f1e26] via-[#132833] to-[#1a3340] text-white border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#f26430]/40 bg-[#f26430]/15 px-3.5 py-1 text-xs font-bold text-[#ff9b75] mb-5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <ScrambleText text="30 FREE TOOLS · 0 PAYWALLS · 0 LOGIN WALLS" />
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-balance leading-[1.12]">
                Every tool an online seller needs,{" "}
                <span className="text-[#ff8559]">free forever.</span>
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                Crop Meesho, Flipkart &amp; Amazon shipping labels, calculate exact margins, reconcile payouts, create GST invoices &amp; GSTR-1 reports, generate barcodes, and optimize listings — right in your browser.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#all-tools"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#f26430] px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-[#d95322] transition-colors"
                >
                  Explore all 30 tools
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <Link
                  href="/tools/label-cropper"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
                >
                  Open Label Cropper
                </Link>
                <Link
                  href="/tools/price-calculator"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
                >
                  Price Calculator
                </Link>
              </div>

              {/* Iconic White Pill Platform Badges */}
              <div className="mt-8 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Built for Indian sellers on
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {PLATFORMS.map((p) => (
                    <span
                      key={p.brand}
                      title={p.label}
                      className="inline-flex h-10 sm:h-11 items-center justify-center rounded-xl bg-white px-3 shadow-sm hover:-translate-y-0.5 transition-transform"
                    >
                      <PlatformLogo brand={p.brand} className="h-5 sm:h-6 w-auto" />
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Stagato & Craftique Banner Ad Card */}
            <div className="lg:col-span-5">
              <HeroBrandSpotlight />
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div className="flex items-center gap-2.5 font-medium text-slate-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>All 30 tools 100% free &amp; unlimited</span>
          </div>
          <div className="flex items-center gap-2.5 font-medium text-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Files stay private inside your browser</span>
          </div>
          <div className="flex items-center gap-2.5 font-medium text-slate-800">
            <Zap className="w-4 h-4 text-[#c2410c] shrink-0" aria-hidden="true" />
            <span>No sign-up, no watermarks, no daily caps</span>
          </div>
          <div className="flex items-center gap-2.5 font-medium text-slate-800">
            <Sparkles className="w-4 h-4 text-[#c2410c] shrink-0" aria-hidden="true" />
            <span>Instant PDF, Excel &amp; Chrome Extension</span>
          </div>
        </div>
      </section>

      {/* Main 30-Tool Directory */}
      <section id="all-tools" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 scroll-mt-20">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-6">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              <ScrambleText text="What do you want to do?" triggerOnMount mono={false} />
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Click any tool to launch immediately — zero credit cards, zero sign-ins.
            </p>
          </div>

          <search className="w-full md:w-80">
            <label htmlFor="home-tool-filter" className="visually-hidden">
              Filter tools by keyword
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="home-tool-filter"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter by tool, GST, barcode, margin…"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-2xs"
              />
            </div>
          </search>
        </div>

        {/* Category Filter Pills with Colored Dots */}
        <div className="flex flex-wrap gap-2 mb-7" role="group" aria-label="Filter tools by category">
          <button
            type="button"
            onClick={() => setSelectedCategory("All")}
            aria-pressed={selectedCategory === "All"}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              selectedCategory === "All"
                ? "border-[#0f1e26] bg-[#0f1e26] text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            All ({TOOLS.length})
          </button>
          {CATEGORIES.map((category) => {
            const count = TOOLS.filter((t) => t.category === category).length;
            const active = selectedCategory === category;
            const dot = CATEGORY_PASTEL_STYLE[category].dotHex;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "border-[#f26430] bg-[#f26430] text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? "#ffffff" : dot }}
                  aria-hidden="true"
                />
                {category} ({count})
              </button>
            );
          })}
        </div>

        {/* Iconic Pastel-Tile Grid */}
        {filteredTools.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-base font-semibold text-slate-800">
              No tool matched &ldquo;{searchTerm}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("All");
              }}
              className="mt-3 rounded-xl bg-[#0f1e26] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filteredTools.map((tool) => (
              <IconicToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        )}
      </section>

      {/* By Job Section */}
      <section className="border-t border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
            <ScrambleText text="Start from today's to-do list" mono={false} />
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Grouped by the daily jobs Indian e-commerce sellers actually run.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {WORKFLOW_JOBS.map((job) => (
              <div
                key={job.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 card-surface"
              >
                <h3 className="text-base font-bold text-slate-900">{job.title}</h3>
                <p className="text-xs text-slate-600 mt-0.5 mb-3">{job.subtitle}</p>
                <ul className="space-y-1.5">
                  {job.slugs.map((slug) => {
                    const tool = TOOL_MAP[slug];
                    if (!tool) return null;
                    return (
                      <li key={slug}>
                        <JobToolLink tool={tool} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* By Marketplace Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Sell on one marketplace? Start here
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              href: "/meesho-seller-tools",
              brand: "meesho" as const,
              name: "Meesho Seller Tools",
              desc: "0% commission price calculator, Meesho PDF label cropper, payment ZIP reconciler, GSTR-1 & non-GST enrolment guide.",
              accent: "border-pink-200 bg-white hover:border-pink-400",
            },
            {
              href: "/flipkart-seller-tools",
              brand: "flipkart" as const,
              name: "Flipkart Seller Tools",
              desc: "Flipkart thermal/A4 label cropper, Security Bag SB0–SB8 matcher, slab fee calculator, payment XLSX reconciler & SPF ticket writer.",
              accent: "border-blue-200 bg-white hover:border-blue-400",
            },
            {
              href: "/amazon-seller-tools",
              brand: "amazon" as const,
              name: "Amazon India Seller Tools",
              desc: "Easy Ship label & invoice splitter, 1600×1600 white-BG photo studio, Safe-T claim writer, MTR GSTR-1 maker & keyword analyzer.",
              accent: "border-amber-200 bg-white hover:border-amber-400",
            },
          ].map((hub) => (
            <Link
              key={hub.href}
              href={hub.href}
              className={`group rounded-2xl border p-6 shadow-xs hover:-translate-y-0.5 hover:shadow-md transition-all ${hub.accent}`}
            >
              <div className="mb-4">
                <PlatformLogo brand={hub.brand} className="h-7 w-auto" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-[#c2410c]">
                <ScrambleText text={hub.name} pill mono={false} />
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{hub.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#c2410c]">
                Open hub <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Comparison Table & FAQ */}
      <section className="border-t border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div>
            <h2 id="quick-picker-caption" className="text-xl font-extrabold text-slate-900 mb-4">
              Which Seller Tool Do I Need?
            </h2>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="quick-picker-caption"
              className="table-region rounded-xl border border-slate-200"
            >
              <table className="text-left text-sm">
                <thead className="bg-slate-100 text-slate-900 font-bold">
                  <tr>
                    <th scope="col" className="px-4 py-3 border-b border-slate-200">Daily Task</th>
                    <th scope="col" className="px-4 py-3 border-b border-slate-200">Best Free Tool</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {[
                    ["Print 4×6 thermal shipping labels", "Shipping Label Cropper", "label-cropper"],
                    ["Find right selling price after returns", "Price Calculator", "price-calculator"],
                    ["Check net bank payout vs product cost", "Payment Reconciliation", "payment-reconciliation"],
                    ["Prepare monthly GSTR-1 tables", "GSTR-1 Report Maker", "gstr1-report-maker"],
                    ["Print MRP & Code 128 SKU stickers", "MRP Tag Generator", "mrp-tag-generator"],
                    ["Make customer Thank You cards with QR", "Thank You Card Maker", "thank-you-card-maker"],
                    ["Check if email is phishing/spoofed", "Fake Email Checker", "fake-email-checker"],
                  ].map(([task, label, slug]) => (
                    <tr key={slug}>
                      <th scope="row" className="px-4 py-2.5 font-medium text-slate-800">
                        {task}
                      </th>
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/tools/${slug}`}
                          className="font-semibold text-[#c2410c] hover:underline"
                        >
                          {label} →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h2 id="faq-heading" className="text-xl font-extrabold text-slate-900 mb-4">
              Frequently Asked Questions
            </h2>
            <div className="space-y-2.5" aria-labelledby="faq-heading">
              {[
                {
                  q: "Are all 30 tools on E-com Tools really 100% free without trials?",
                  a: "Yes. Every calculator, PDF label cropper, invoice maker, GSTR-1 processor, listing SEO analyzer, photo studio, and ticket writer works completely free with zero login walls and zero monthly limits.",
                },
                {
                  q: "Where do my uploaded PDFs, payment files, and GST invoices go?",
                  a: "Nowhere! All PDF cropping, Excel parsing, barcode rendering, and image editing run locally inside your own browser memory using JavaScript and WebAssembly. Your seller data never touches any third-party database.",
                },
                {
                  q: "How does the Chrome Extension work with E-com Tools?",
                  a: "Download our free Manifest V3 Chrome Extension inside the Listing Autofill tool, load it in chrome://extensions, and sync unlimited Meesho, Flipkart & Amazon autofill templates directly with zero monthly fees.",
                },
                {
                  q: "Do I need an API key for the Listing Analyzer or Ticket Writer?",
                  a: "No. Both include full built-in Indian marketplace rule engines and templates that work offline. If you want extra generative AI rewriting, you can optionally paste a free Google AI Studio Gemini key in the top bar.",
                },
              ].map((item) => (
                <details
                  key={item.q}
                  className="group rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 open:bg-white open:shadow-2xs"
                >
                  <summary className="cursor-pointer font-semibold text-sm text-slate-900 list-item">
                    {item.q}
                  </summary>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
