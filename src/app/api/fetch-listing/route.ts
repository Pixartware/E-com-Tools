import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url")?.trim() || "";
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return Response.json({ error: "Only http/https URLs are supported." }, { status: 400 });
    }
  } catch {
    return Response.json({ error: "Please enter a valid URL." }, { status: 400 });
  }

  try {
    const res = await fetch(parsed.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; EcomToolsBot/1.0)",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return Response.json(
        { error: `Site returned HTTP ${res.status}. Paste title and bullets manually below.` },
        { status: 200 }
      );
    }
    const html = (await res.text()).slice(0, 150000);
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch =
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);

    const decode = (s: string) =>
      s
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim();

    return Response.json({
      title: titleMatch?.[1] ? decode(titleMatch[1]) : "",
      description: descMatch?.[1] ? decode(descMatch[1]) : "",
    });
  } catch {
    return Response.json(
      { error: "Marketplace blocked direct fetch — paste title and bullets manually below." },
      { status: 200 }
    );
  }
}
