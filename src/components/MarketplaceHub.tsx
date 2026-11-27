import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { CATEGORY_COLORS, TOOLS, type MarketplaceId } from "@/lib/tools-catalog";
import { PlatformLogo } from "./PlatformLogos";
import { ScrambleText } from "./ScrambleText";
import { ToolArtTile } from "./ToolArt";

export function MarketplaceHub({
  marketplace,
  title,
  subtitle,
  highlights,
}: {
  marketplace: MarketplaceId;
  title: string;
  subtitle: string;
  highlights: string[];
}) {
  const matching = TOOLS.filter((t) => t.marketplaces.includes(marketplace));

  return (
    <div>
      <section className="bg-gradient-to-br from-[#0f1e26] to-[#1a3340] text-white py-12 border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> All tools
            </Link>
            <span className="inline-flex items-center rounded-xl bg-white px-3.5 py-1.5 shadow-sm">
              <PlatformLogo brand={marketplace} className="h-5 w-auto" />
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            <ScrambleText text={title} triggerOnMount mono={false} pill />
          </h1>
          <p className="text-slate-300 max-w-2xl text-sm sm:text-base">{subtitle}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {highlights.map((h) => (
              <span
                key={h}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {h}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matching.map((tool) => {
            const palette = CATEGORY_COLORS[tool.category];
            return (
              <Link
                key={tool.slug}
                href={`/tools/${tool.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#f26430] hover:shadow-md transition-all card-surface"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <ToolArtTile slug={tool.slug} category={tool.category} size="md" />
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${palette.bg} ${palette.text} ${palette.border}`}>
                      {tool.category}
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-slate-900 group-hover:text-[#c2410c]">
                    <ScrambleText text={tool.name} pill />
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{tool.shortDesc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-700">
                  <span>100% Free</span>
                  <span className="inline-flex items-center gap-1 text-slate-700 group-hover:text-[#c2410c]">
                    Open <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
