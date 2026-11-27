import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOOLS, TOOL_MAP } from "@/lib/tools-catalog";
import { ToolShell } from "@/components/ToolShell";
import { ToolRenderer } from "@/components/tools/ToolRenderer";
import { buildPageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

type ToolPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = TOOL_MAP[slug];
  if (!tool) return { title: "Tool Not Found" };
  return buildPageMetadata({
    title: `${tool.name} (Free Forever)`,
    description: tool.shortDesc,
    path: `/tools/${tool.slug}`,
  });
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const tool = TOOL_MAP[slug];
  if (!tool) notFound();

  return (
    <ToolShell tool={tool}>
      <ToolRenderer slug={slug} />
    </ToolShell>
  );
}
