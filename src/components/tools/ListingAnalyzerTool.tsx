"use client";

import { useMemo, useState } from "react";
import { SearchCheck, Sparkles, Copy, Check, Globe, AlertTriangle, CheckCircle2 } from "lucide-react";
import { generateWithGemini, getSavedGeminiKey } from "@/lib/ai-byok";
import { askExtension, type ExtensionProductPage } from "@/lib/extension-bridge";

const BANNED_WORDS = [
  "best seller",
  "bestseller",
  "#1",
  "100% free",
  "free shipping",
  "guaranteed",
  "cheap",
  "cheapest",
  "discount",
  "sale",
  "lowest price",
  "money back",
];

const CATEGORY_KEYWORD_SEEDS: Record<string, string[]> = {
  Apparel: ["cotton", "daily wear", "festive", "ethnic", "regular fit", "breathable", "summer", "women", "men", "stylish", "comfortable", "kurti", "office wear"],
  Electronics: ["fast charging", "wireless", "bluetooth", "compatible", "portable", "heavy duty", "warranty", "usb", "hd", "smart", "latest"],
  "Home & Kitchen": ["stainless steel", "food grade", "unbreakable", "space saving", "multipurpose", "kitchen organizer", "washable", "heavy quality", "home decor"],
  Beauty: ["paraben free", "sulfate free", "natural", "long lasting", "waterproof", "skin friendly", "all skin types", "matte", "herbal"],
  General: ["premium quality", "durable", "lightweight", "gift item", "value pack", "made in india", "easy to use", "daily use"],
};

export function ListingAnalyzerTool() {
  const [marketplace, setMarketplace] = useState<"Amazon" | "Flipkart" | "Meesho">("Amazon");
  const [category, setCategory] = useState<keyof typeof CATEGORY_KEYWORD_SEEDS>("Apparel");
  const [urlInput, setUrlInput] = useState("");
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [fetchMsg, setFetchMsg] = useState("");

  const [title, setTitle] = useState("Women Cotton Printed Straight Kurti with Palazzo Set for Daily & Office Wear (Blue, Medium)");
  const [bullets, setBullets] = useState(
    "100% Pure Breathable Cotton Fabric for all-day Indian summer comfort\nIncludes 1 Straight Calf-Length Kurti & 1 Matching Elasticated Palazzo\nColourfast Block Print — Machine & Hand Washable without shrinkage\nSide Pocket & 3/4th Sleeves tailored for office, college & festive outings\nCheck Size Chart in images (S to XXL) before ordering for best fit"
  );
  const [description, setDescription] = useState(
    "Upgrade your everyday ethnic wardrobe with this soft cotton straight kurti and palazzo set. Designed for Indian weather with breathable fabric, reinforced stitching, and versatile styling for office or casual occasions."
  );
  const [imageCount, setImageCount] = useState(6);
  const [aiResult, setAiResult] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [copiedKw, setCopiedKw] = useState(false);

  const handleFetchUrl = async () => {
    const cleanUrl = urlInput.trim();
    if (!cleanUrl) return;
    setFetchingUrl(true);
    setFetchMsg("");
    try {
      const ping = await askExtension({ type: "ping" }, 500);
      if (ping?.ok) {
        setFetchMsg("Reading live listing via E-com Tools Chrome Extension…");
        const extRes = await askExtension<ExtensionProductPage>(
          { type: "readListing", url: cleanUrl },
          40000
        );
        if (extRes?.ok && extRes.data?.title) {
          const page = extRes.data;
          setTitle(page.title || "");
          if (page.bullets?.length) setBullets(page.bullets.join("\n"));
          if (page.description) setDescription(page.description);
          if (page.images && page.images > 0) setImageCount(Math.min(12, page.images));
          if (page.market === "amazon") setMarketplace("Amazon");
          else if (page.market === "flipkart") setMarketplace("Flipkart");
          else if (page.market === "meesho") setMarketplace("Meesho");
          setFetchMsg(
            `Imported live ${page.market || "marketplace"} listing (title${page.bullets?.length ? `, ${page.bullets.length} bullets` : ""}${page.images ? `, ${page.images} images` : ""}) via Chrome Extension!`
          );
          return;
        }
        if (extRes?.error) {
          setFetchMsg(extRes.error);
          return;
        }
      }

      const res = await fetch(`/api/fetch-listing?url=${encodeURIComponent(cleanUrl)}`);
      const data = (await res.json()) as { title?: string; description?: string; error?: string };
      if (data.title) {
        setTitle(data.title);
        if (data.description) setDescription(data.description);
        setFetchMsg(
          "Imported public title & meta description. Install our free Chrome Extension (in Auto Listing Templates) to pull bullet points & image counts directly!"
        );
      } else {
        setFetchMsg(
          data.error ||
            "Marketplace blocked automated fetch — install the free E-com Tools Chrome Extension or paste your title & bullets below."
        );
      }
    } catch {
      setFetchMsg("Could not fetch URL directly — paste your listing title & bullets below.");
    } finally {
      setFetchingUrl(false);
    }
  };

  const audit = useMemo(() => {
    const t = title.trim();
    const bulletLines = bullets.split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
    const fullText = `${t} ${bulletLines.join(" ")} ${description}`.toLowerCase();

    const issues: Array<{ severity: "pass" | "warn" | "fail"; msg: string }> = [];
    let score = 0;

    // 1. Title length rules
    const maxTitle = marketplace === "Amazon" ? 200 : 125;
    if (t.length >= 50 && t.length <= maxTitle) {
      score += 25;
      issues.push({ severity: "pass", msg: `Title length (${t.length} chars) fits ${marketplace} ideal range (50–${maxTitle}).` });
    } else if (t.length > maxTitle) {
      score += 10;
      issues.push({ severity: "warn", msg: `Title is ${t.length} chars — trim under ${maxTitle} chars to avoid ${marketplace} suppression.` });
    } else {
      score += 8;
      issues.push({ severity: "fail", msg: `Title is too short (${t.length} chars). Add Brand + Material + Key Feature + Size/Pack.` });
    }

    // 2. Banned/Spam words
    const foundBanned = BANNED_WORDS.filter((bw) => fullText.includes(bw));
    const hasHtml = /<[^>]+>/.test(title + bullets + description);
    if (foundBanned.length === 0 && !hasHtml) {
      score += 20;
      issues.push({ severity: "pass", msg: "Zero banned promotional terms or HTML tags detected." });
    } else {
      issues.push({
        severity: "fail",
        msg: `Remove restricted terms/markup: ${[...foundBanned, ...(hasHtml ? ["HTML tags"] : [])].join(", ")}.`,
      });
    }

    // 3. Bullets
    if (bulletLines.length >= 5) {
      score += 20;
      issues.push({ severity: "pass", msg: `Great! ${bulletLines.length} bullet points cover buyer questions.` });
    } else {
      score += Math.min(15, bulletLines.length * 3);
      issues.push({ severity: "warn", msg: `Only ${bulletLines.length} bullet point(s). Aim for 5 benefit-led bullets.` });
    }

    // 4. Specs coverage
    const specSignals = ["size", "cotton", "steel", "plastic", "pack", "color", "colour", "inch", "cm", "ml", "kg", "warranty", "wash", "set"];
    const matchedSpecs = specSignals.filter((s) => fullText.includes(s));
    if (matchedSpecs.length >= 3) {
      score += 15;
      issues.push({ severity: "pass", msg: `Strong spec density (${matchedSpecs.slice(0, 5).join(", ")}).` });
    } else {
      score += 5;
      issues.push({ severity: "warn", msg: "Include concrete specs (Material, Size/Dimensions, Pack Qty, Care/Warranty)." });
    }

    // 5. Image count & description
    if (imageCount >= 5 && description.trim().length >= 100) {
      score += 20;
      issues.push({ severity: "pass", msg: `${imageCount} images + detailed description maximize conversion rate.` });
    } else {
      score += 10;
      issues.push({ severity: "warn", msg: "Upload 5–7 images (white BG + lifestyle + size/infographic) and 120+ char description." });
    }

    // Keyword suggestions built from core title nouns + category seeds
    const titleWords = t
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !["for", "and", "with", "set", "the"].includes(w));
    const core = titleWords.slice(0, 4).join(" ");
    const seeds = CATEGORY_KEYWORD_SEEDS[category] || CATEGORY_KEYWORD_SEEDS.General;

    const keywords = Array.from(
      new Set([
        ...seeds.map((s) => `${titleWords[0] || "product"} ${s}`),
        ...seeds.map((s) => `${core} ${s}`),
        `${core} online india`,
        `${core} combo`,
        `${core} under 500`,
        `${core} gift`,
        ...titleWords,
      ])
    )
      .map((k) => k.trim())
      .filter((k) => k.length > 3)
      .slice(0, 40);

    // Build Amazon 249-byte backend search terms string
    let backendTerms = "";
    for (const kw of keywords) {
      for (const word of kw.split(/\s+/)) {
        if (!backendTerms.includes(word) && !t.toLowerCase().includes(word)) {
          const cand = backendTerms ? `${backendTerms} ${word}` : word;
          if (new TextEncoder().encode(cand).length <= 245) backendTerms = cand;
        }
      }
    }

    return { score: Math.min(100, score), issues, keywords, backendTerms };
  }, [title, bullets, description, marketplace, category, imageCount]);

  const runGeminiRewrite = async () => {
    setAiError("");
    if (!getSavedGeminiKey()) {
      setAiError("Optional: click 'Free AI Key' in the top bar to paste a free Google Gemini key, or use the free instant audit & keywords on the right!");
      return;
    }
    setAiLoading(true);
    try {
      const prompt = `Optimize this ${marketplace} India (${category}) product listing for higher search rank and conversion. Keep Indian buyer search intent, avoid banned claims (#1, best seller, free).
Title: ${title}
Bullets:\n${bullets}
Description: ${description}

Provide:
1. Improved SEO Title (respecting ${marketplace} limit)
2. 5 High-Converting Bullet Points
3. Clean Description
4. 15 high-volume Indian buyer search terms (English + Hinglish).`;
      const text = await generateWithGemini(prompt);
      setAiResult(text);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Gemini request failed.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px]">
              <label htmlFor="la-url" className="block text-xs font-semibold text-slate-700 mb-1">
                Optional: Import from Product URL
              </label>
              <input
                id="la-url"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://www.amazon.in/dp/..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={handleFetchUrl}
              disabled={fetchingUrl || !urlInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-200 cursor-pointer disabled:opacity-50"
            >
              <Globe className="w-4 h-4" aria-hidden="true" />
              {fetchingUrl ? "Fetching…" : "Fetch Title"}
            </button>
          </div>
          {fetchMsg && <p className="text-xs text-slate-600">{fetchMsg}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="la-mp" className="block text-xs font-semibold text-slate-700 mb-1">Marketplace</label>
              <select id="la-mp" value={marketplace} onChange={(e) => setMarketplace(e.target.value as typeof marketplace)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="Amazon">Amazon India</option>
                <option value="Flipkart">Flipkart</option>
                <option value="Meesho">Meesho</option>
              </select>
            </div>
            <div>
              <label htmlFor="la-cat" className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select id="la-cat" value={category} onChange={(e) => setCategory(e.target.value as keyof typeof CATEGORY_KEYWORD_SEEDS)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                {Object.keys(CATEGORY_KEYWORD_SEEDS).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="la-imgs" className="block text-xs font-semibold text-slate-700 mb-1">Product Images Count</label>
              <input id="la-imgs" type="number" min={1} max={12} value={imageCount} onChange={(e) => setImageCount(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <label htmlFor="la-title">Listing Title</label>
              <span className="font-mono">{title.length} chars</span>
            </div>
            <input id="la-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </div>

          <div>
            <label htmlFor="la-bullets" className="block text-xs font-semibold text-slate-700 mb-1">
              Bullet Points (one per line)
            </label>
            <textarea id="la-bullets" rows={5} value={bullets} onChange={(e) => setBullets(e.target.value)} className="w-full rounded-xl border border-slate-300 p-3 text-sm" />
          </div>

          <div>
            <label htmlFor="la-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Product Description
            </label>
            <textarea id="la-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-slate-300 p-3 text-sm" />
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={runGeminiRewrite}
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f1e26] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#182c37] cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#f26430]" aria-hidden="true" />
              {aiLoading ? "Rewriting with Gemini…" : "Optional: Rewrite with Free Gemini Key"}
            </button>
            {aiError && <span className="text-xs text-amber-800">{aiError}</span>}
          </div>

          {aiResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs text-slate-800 whitespace-pre-wrap">
              {aiResult}
            </div>
          )}
        </section>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <SearchCheck className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
              Listing SEO Score
            </h2>
            <span className={`text-3xl font-extrabold ${audit.score >= 80 ? "text-emerald-300" : audit.score >= 55 ? "text-amber-300" : "text-rose-300"}`}>
              {audit.score}/100
            </span>
          </div>

          <ul className="space-y-2 text-xs">
            {audit.issues.map((item) => (
              <li key={item.msg} className="flex items-start gap-2 rounded-xl bg-white/10 p-3">
                {item.severity === "pass" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${item.severity === "warn" ? "text-amber-300" : "text-rose-300"}`} aria-hidden="true" />
                )}
                <span>{item.msg}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl bg-white/10 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-[#ff8559]">
                Backend Search Terms ({new TextEncoder().encode(audit.backendTerms).length}/249 bytes)
              </p>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(audit.backendTerms);
                  setCopiedKw(true);
                  setTimeout(() => setCopiedKw(false), 1800);
                }}
                className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-1 text-[11px] font-bold cursor-pointer"
              >
                {copiedKw ? <Check className="w-3 h-3 text-emerald-300" aria-hidden="true" /> : <Copy className="w-3 h-3" aria-hidden="true" />}
                {copiedKw ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="font-mono text-xs text-slate-200 break-words">{audit.backendTerms}</p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-300 mb-2">
              Buyer Keyword Ideas ({audit.keywords.length})
            </p>
            <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
              {audit.keywords.map((kw) => (
                <span key={kw} className="rounded-lg bg-white/10 px-2 py-1 text-[11px] text-slate-100">
                  {kw}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
