"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Sparkles,
  Grid2x2,
  X,
  Check,
  ShieldCheck,
  ChevronDown,
  ArrowRight,
  KeyRound,
} from "lucide-react";
import { TOOLS, CATEGORIES, CATEGORY_COLORS } from "@/lib/tools-catalog";
import { ToolIcon } from "./Icon";
import { getSavedGeminiKey, saveGeminiKey } from "@/lib/ai-byok";

function attachLightDismissFallback(dialog: HTMLDialogElement | null) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) return () => {};
  let pressedOutside = false;
  const isOutside = (e: PointerEvent) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  const onDown = (e: PointerEvent) => {
    pressedOutside = isOutside(e);
  };
  const onUp = (e: PointerEvent) => {
    if (pressedOutside && isOutside(e)) dialog.close();
  };
  dialog.addEventListener("pointerdown", onDown);
  dialog.addEventListener("pointerup", onUp);
  return () => {
    dialog.removeEventListener("pointerdown", onDown);
    dialog.removeEventListener("pointerup", onUp);
  };
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchDialogRef = useRef<HTMLDialogElement>(null);
  const aiDialogRef = useRef<HTMLDialogElement>(null);
  const browsePopoverRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [hasAiKey, setHasAiKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const syncKey = () => {
      const k = getSavedGeminiKey();
      setHasAiKey(Boolean(k));
      setApiKeyInput(k);
    };
    syncKey();
    window.addEventListener("ecom-tools-ai-key-updated", syncKey);
    return () => window.removeEventListener("ecom-tools-ai-key-updated", syncKey);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchDialogRef.current?.showModal();
        setTimeout(() => searchInputRef.current?.focus(), 20);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const cleanSearch = attachLightDismissFallback(searchDialogRef.current);
    const cleanAi = attachLightDismissFallback(aiDialogRef.current);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      cleanSearch();
      cleanAi();
    };
  }, []);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS.slice(0, 12);
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortDesc.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.keywords.some((kw) => kw.includes(q))
    );
  }, [query]);

  const closeBrowsePopover = () => {
    try {
      (browsePopoverRef.current as unknown as { hidePopover?: () => void })?.hidePopover?.();
    } catch {
      // Ignore if already closed
    }
  };

  const handleSaveAiKey = (e: React.FormEvent) => {
    e.preventDefault();
    saveGeminiKey(apiKeyInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white">
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 shrink-0 rounded-lg py-0.5 text-slate-900 no-underline"
              aria-current={pathname === "/" ? "page" : undefined}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f1e26] text-[#f26430] shadow-sm font-bold text-base">
                ET
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-base font-extrabold tracking-tight text-slate-900">
                  E-com Tools
                </span>
                <span className="text-[11px] font-semibold text-emerald-700">
                  30 Free Seller Utilities
                </span>
              </span>
            </Link>

            <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
              <button
                type="button"
                popoverTarget="browse-tools-popover"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <Grid2x2 className="w-4 h-4 text-[#c2410c]" aria-hidden="true" />
                <span>Browse All Tools</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              </button>

              <Link
                href="/meesho-seller-tools"
                aria-current={pathname === "/meesho-seller-tools" ? "page" : undefined}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 aria-[current=page]:bg-orange-50 aria-[current=page]:text-[#c2410c] aria-[current=page]:font-semibold"
              >
                Meesho
              </Link>
              <Link
                href="/flipkart-seller-tools"
                aria-current={pathname === "/flipkart-seller-tools" ? "page" : undefined}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 aria-[current=page]:bg-orange-50 aria-[current=page]:text-[#c2410c] aria-[current=page]:font-semibold"
              >
                Flipkart
              </Link>
              <Link
                href="/amazon-seller-tools"
                aria-current={pathname === "/amazon-seller-tools" ? "page" : undefined}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 aria-[current=page]:bg-orange-50 aria-[current=page]:text-[#c2410c] aria-[current=page]:font-semibold"
              >
                Amazon
              </Link>
              <Link
                href="/tools/business-registration-documents"
                aria-current={pathname === "/tools/business-registration-documents" ? "page" : undefined}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 aria-[current=page]:bg-orange-50 aria-[current=page]:text-[#c2410c] aria-[current=page]:font-semibold"
              >
                GST & Docs
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                searchDialogRef.current?.showModal();
                setTimeout(() => searchInputRef.current?.focus(), 20);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600 hover:border-slate-400 hover:bg-white transition-colors cursor-pointer"
              aria-label="Search all 30 tools"
            >
              <Search className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <span className="hidden sm:inline">Search tools…</span>
              <kbd className="hidden md:inline-flex items-center rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-500">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => aiDialogRef.current?.showModal()}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                hasAiKey
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#c2410c]" aria-hidden="true" />
              <span className="hidden sm:inline">{hasAiKey ? "Gemini Connected" : "Free AI Key"}</span>
            </button>

            <button
              type="button"
              popoverTarget="browse-tools-popover"
              className="lg:hidden inline-flex items-center gap-1 rounded-xl bg-[#0f1e26] px-3 py-2 text-sm font-semibold text-white cursor-pointer"
              aria-label="Open tools menu"
            >
              <Grid2x2 className="w-4 h-4" aria-hidden="true" />
              <span>Tools</span>
            </button>
          </div>
        </div>

        {/* Native Top-Layer Popover for Browse All 30 Tools */}
        <div
          id="browse-tools-popover"
          ref={browsePopoverRef}
          popover="auto"
          className="fixed inset-x-3 top-16 mx-auto max-w-6xl max-h-[82dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl overscroll-contain"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 mb-4">
            <div>
              <p className="text-base font-bold text-slate-900">All 30 Free Seller Tools</p>
              <p className="text-xs text-slate-600">
                100% free forever — zero sign-up, zero trial caps, runs privately in your browser.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                onClick={closeBrowsePopover}
                className="inline-flex items-center gap-1 rounded-lg bg-[#f26430] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#d95322]"
              >
                View all tools <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                popoverTarget="browse-tools-popover"
                popoverTargetAction="hide"
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                aria-label="Close tools menu"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {CATEGORIES.map((category) => {
              const catTools = TOOLS.filter((t) => t.category === category);
              const palette = CATEGORY_COLORS[category];
              return (
                <div key={category} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${palette.bg} ${palette.text} ${palette.border}`}
                  >
                    {category}
                  </span>
                  <ul className="mt-2.5 space-y-1">
                    {catTools.map((tool) => (
                      <li key={tool.slug}>
                        <Link
                          href={`/tools/${tool.slug}`}
                          onClick={closeBrowsePopover}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-800 hover:bg-white hover:text-[#c2410c] hover:shadow-xs transition-colors"
                        >
                          <ToolIcon name={tool.iconName} className="w-4 h-4 shrink-0 text-slate-500" />
                          <span className="truncate">{tool.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {/* Command Search Modal Dialog */}
      <dialog
        ref={searchDialogRef}
        closedby="any"
        aria-labelledby="cmd-search-title"
        className="m-auto w-[min(94dvw,40rem)] rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h1 id="cmd-search-title" className="text-sm font-bold text-slate-900">
            Find a Seller Tool
          </h1>
          <form method="dialog">
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Close
            </button>
          </form>
        </div>

        <div className="p-4">
          <search>
            <label htmlFor="global-tool-search" className="visually-hidden">
              Search 30 free e-commerce seller tools
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="global-tool-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filteredTools.length > 0 && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    searchDialogRef.current?.close();
                    router.push(`/tools/${filteredTools[0].slug}`);
                  }
                }}
                placeholder="Search label cropper, GST, HSN, Meesho, margin, photo…"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:bg-white"
                autoFocus
              />
            </div>
          </search>

          <ul className="mt-3 max-h-[55dvh] overflow-y-auto divide-y divide-slate-100">
            {filteredTools.length === 0 ? (
              <li className="py-8 text-center text-sm text-slate-500">
                No matching tool found for &ldquo;{query}&rdquo;.
              </li>
            ) : (
              filteredTools.map((tool) => {
                const palette = CATEGORY_COLORS[tool.category];
                return (
                  <li key={tool.slug}>
                    <Link
                      href={`/tools/${tool.slug}`}
                      onClick={() => searchDialogRef.current?.close()}
                      className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-orange-50/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                          <ToolIcon name={tool.iconName} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {tool.name}
                          </p>
                          <p className="text-xs text-slate-600 truncate">{tool.shortDesc}</p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${palette.bg} ${palette.text} ${palette.border}`}
                      >
                        {tool.category}
                      </span>
                    </Link>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      </dialog>

      {/* Optional Free BYOK Gemini API Settings Dialog */}
      <dialog
        ref={aiDialogRef}
        closedby="any"
        aria-labelledby="ai-settings-title"
        className="m-auto w-[min(94dvw,32rem)] rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#c2410c]" aria-hidden="true" />
            <h1 id="ai-settings-title" className="text-base font-bold text-slate-900">
              Optional Free Gemini AI Boost
            </h1>
          </div>
          <form method="dialog">
            <button
              type="submit"
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Close
            </button>
          </form>
        </div>

        <form onSubmit={handleSaveAiKey} className="p-5 space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              All 30 tools already work 100% free without any API key.
            </p>
            <p>
              If you also want generative AI rewrites (Listing Analyzer, Ticket Writer, OCR), you can paste a free Google AI Studio Gemini key below. It stays strictly in your browser&apos;s localStorage and is never sent to our servers.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="gemini-byok-input" className="text-sm font-semibold text-slate-800">
              Google Gemini API Key (optional)
            </label>
            <input
              id="gemini-byok-input"
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="AIzaSy..."
              spellCheck={false}
              autoComplete="off"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setApiKeyInput("");
                saveGeminiKey("");
                setSavedNotice(true);
                setTimeout(() => setSavedNotice(false), 2000);
              }}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Clear key
            </button>
            <div className="flex items-center gap-2">
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700" role="status">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" /> Saved
                </span>
              )}
              <button
                type="submit"
                className="rounded-xl bg-[#0f1e26] px-4 py-2 text-sm font-bold text-white hover:bg-[#182c37] cursor-pointer"
              >
                Save locally
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </>
  );
}
