"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShieldCheck, Zap, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import {
  CATEGORIES,
  CATEGORY_COLORS,
  TOOLS,
  TOOL_MAP,
  WORKFLOW_JOBS,
  type ToolCategory,
} from "@/lib/tools-catalog";
import { ToolIcon } from "./Icon";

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
      {/* Dark Slate Hero */}
      <section className="bg-gradient-to-br from-[#0f1e26] via-[#132833] to-[#1a3340] text-white border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f26430]/40 bg-[#f26430]/15 px-3.5 py-1 text-xs font-bold text-[#ff9b75] mb-5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              30 Free Tools · 0 Paywalls · 0 Login Walls
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-balance leading-[1.12]">
              Every tool an online seller needs,{" "}
              <span className="text-[#ff8559]">free forever.</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Crop Meesho, Flipkart &amp; Amazon shipping labels, calculate exact margins, reconcile payouts, create GST invoices &amp; GSTR-1 reports, generate barcodes, and optimize listings — right in your browser.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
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

            <div className="mt-8 flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="font-semibold text-slate-400 mr-1">Built for:</span>
              {["Meesho", "Flipkart", "Amazon India", "Myntra", "Shopsy", "Shopify", "WooCommerce"].map(
                (mp) => (
                  <span
                    key={mp}
                    className="rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1 font-semibold text-slate-200"
                  >
                    {mp}
                  </span>
                )
              )}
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
            <span>Free GitHub + Vercel deploy ready</span>
          </div>
        </div>
      </section>

      {/* Main 30-Tool Directory */}
      <section id="all-tools" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 scroll-mt-20">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-6">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              What do you want to do?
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

        {/* Category Filter Pills */}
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
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={active}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? "border-[#f26430] bg-[#f26430] text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {category} ({count})
              </button>
            );
          })}
        </div>

        {/* Tool Cards Grid */}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => {
              const palette = CATEGORY_COLORS[tool.category];
              return (
                <Link
                  key={tool.slug}
                  href={`/tools/${tool.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs hover:border-[#f26430] hover:shadow-md transition-all card-surface"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800 group-hover:bg-[#0f1e26] group-hover:text-[#f26430] transition-colors">
                        <ToolIcon name={tool.iconName} className="w-5 h-5" />
                      </span>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {tool.badge && (
                          <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-[#c2410c]">
                            {tool.badge}
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${palette.bg} ${palette.text} ${palette.border}`}
                        >
                          {tool.category}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-[#c2410c] transition-colors">
                      {tool.name}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                      {tool.shortDesc}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-emerald-700">
                    <span>Free · Unlimited</span>
                    <span className="inline-flex items-center gap-1 text-slate-700 group-hover:text-[#c2410c]">
                      Open tool <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* By Job Section */}
      <section className="border-t border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Start from today&apos;s to-do list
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
                        <Link
                          href={`/tools/${slug}`}
                          className="flex items-center justify-between rounded-lg bg-white border border-slate-200/80 px-3 py-2 text-sm font-medium text-slate-800 hover:border-[#f26430] hover:text-[#c2410c] transition-colors"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <ToolIcon name={tool.iconName} className="w-4 h-4 text-slate-500 shrink-0" />
                            <span className="truncate">{tool.name}</span>
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        </Link>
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
              name: "Meesho Seller Tools",
              desc: "0% commission price calculator, Meesho PDF label cropper, payment ZIP reconciler, GSTR-1 & non-GST enrolment guide.",
              accent: "border-pink-200 bg-pink-50/60",
              badge: "text-pink-800 bg-pink-100",
            },
            {
              href: "/flipkart-seller-tools",
              name: "Flipkart Seller Tools",
              desc: "Flipkart thermal/A4 label cropper, Security Bag SB0–SB8 matcher, slab fee calculator, payment XLSX reconciler & SPF ticket writer.",
              accent: "border-blue-200 bg-blue-50/60",
              badge: "text-blue-800 bg-blue-100",
            },
            {
              href: "/amazon-seller-tools",
              name: "Amazon India Seller Tools",
              desc: "Easy Ship label & invoice splitter, 1600×1600 white-BG photo studio, Safe-T claim writer, MTR GSTR-1 maker & keyword analyzer.",
              accent: "border-amber-200 bg-amber-50/60",
              badge: "text-amber-900 bg-amber-100",
            },
          ].map((hub) => (
            <Link
              key={hub.href}
              href={hub.href}
              className={`rounded-2xl border p-6 hover:shadow-md transition-all ${hub.accent}`}
            >
              <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-bold ${hub.badge}`}>
                Marketplace Hub
              </span>
              <h3 className="mt-3 text-lg font-extrabold text-slate-900">{hub.name}</h3>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">{hub.desc}</p>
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
                  q: "How can I host my own copy of E-com Tools on GitHub & Vercel for free?",
                  a: "Push this repository to a free GitHub account, import it into Vercel (Free Hobby Plan), and click Deploy. Zero environment variables or paid databases are required.",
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
