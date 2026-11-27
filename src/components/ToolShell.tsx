import Link from "next/link";
import { ArrowLeft, ShieldCheck, CheckCircle2 } from "lucide-react";
import { CATEGORY_COLORS, TOOLS, type ToolMeta } from "@/lib/tools-catalog";
import { ToolIcon } from "./Icon";

export function ToolShell({
  tool,
  children,
}: {
  tool: ToolMeta;
  children: React.ReactNode;
}) {
  const palette = CATEGORY_COLORS[tool.category];
  const related = TOOLS.filter(
    (t) => t.category === tool.category && t.slug !== tool.slug
  ).slice(0, 4);

  return (
    <div className="min-h-full bg-[radial-gradient(ellipse_at_top_right,rgba(242,100,48,0.08),transparent_45%)]">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Breadcrumb & Privacy indicator */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:border-slate-300 hover:text-slate-900 shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            All 30 tools
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${palette.bg} ${palette.text} ${palette.border}`}
            >
              {tool.category}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {tool.runsOffline
                ? "Free Forever · Runs in your browser"
                : "Free Forever · Live public DNS/RDAP"}
            </span>
          </div>
        </div>

        {/* Tool Header */}
        <div className="mb-7 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs card-surface">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0f1e26] text-[#f26430]">
                <ToolIcon name={tool.iconName} className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                  {tool.name}
                </h1>
                <p className="mt-1 text-sm sm:text-base text-slate-600 max-w-2xl">
                  {tool.shortDesc}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {tool.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tool Interactive Workspace */}
        <div>{children}</div>

        {/* Quick How-to & Related Tools */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs card-surface">
            <h2 className="text-base font-bold text-slate-900 mb-3">How this tool works</h2>
            <ol className="space-y-2.5 text-sm text-slate-700">
              {tool.steps.map((step, i) => (
                <li key={step} className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f26430] text-[11px] font-bold text-white mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {related.length > 0 && (
            <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs card-surface">
              <h2 className="text-base font-bold text-slate-900 mb-3">
                More free {tool.category} tools
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {related.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/tools/${rel.slug}`}
                    className="flex items-start gap-3 rounded-xl border border-slate-200/80 p-3 hover:border-[#f26430]/50 hover:bg-orange-50/30 transition-colors"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <ToolIcon name={rel.iconName} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{rel.name}</p>
                      <p className="text-xs text-slate-600 line-clamp-2">{rel.shortDesc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
