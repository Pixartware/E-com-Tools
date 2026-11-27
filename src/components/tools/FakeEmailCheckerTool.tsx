"use client";

import { useState } from "react";
import { MailWarning, ShieldCheck, AlertTriangle, Globe } from "lucide-react";

const OFFICIAL_DOMAINS: Array<{ entity: string; domains: string[]; category: string }> = [
  { entity: "Amazon India", domains: ["amazon.in", "amazon.com", "amazonsellerservices.com"], category: "Marketplace" },
  { entity: "Flipkart", domains: ["flipkart.com"], category: "Marketplace" },
  { entity: "Meesho", domains: ["meesho.com"], category: "Marketplace" },
  { entity: "Myntra", domains: ["myntra.com"], category: "Marketplace" },
  { entity: "Delhivery", domains: ["delhivery.com"], category: "Courier" },
  { entity: "Shiprocket", domains: ["shiprocket.in", "shiprocket.com"], category: "Courier" },
  { entity: "GST Portal / Govt", domains: ["gst.gov.in", "incometax.gov.in", "ipindia.gov.in"], category: "Government" },
  { entity: "Razorpay / PayU", domains: ["razorpay.com", "payu.in"], category: "Payments" },
];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[m][n];
}

function analyzeEmailDomain(email: string) {
  const clean = email.trim().toLowerCase();
  const parts = clean.split("@");
  const domain = parts.length === 2 ? parts[1] : "";
  if (!domain || !domain.includes(".")) {
    return { status: "invalid" as const, domain: "", message: "Enter a valid sender email address (e.g. seller@flipkart.com)." };
  }

  const exactOfficial = OFFICIAL_DOMAINS.find((o) =>
    o.domains.some((d) => domain === d || domain.endsWith(`.${d}`))
  );
  if (exactOfficial) {
    return {
      status: "official" as const,
      domain,
      message: `Matches official ${exactOfficial.entity} domain (${domain}). Always verify SPF/DMARC headers in Gmail before clicking links.`,
    };
  }

  const normalized = domain.replace(/0/g, "o").replace(/1/g, "l").replace(/-/g, "");
  for (const off of OFFICIAL_DOMAINS) {
    const brandWord = off.domains[0].split(".")[0];
    if (
      normalized.includes(brandWord) ||
      off.domains.some((d) => levenshtein(domain, d) <= 3 || levenshtein(normalized, d) <= 2)
    ) {
      return {
        status: "fake" as const,
        domain,
        message: `DANGER: Spoofed / Lookalike domain pretending to be ${off.entity}! Official domains are: ${off.domains.join(", ")}.`,
      };
    }
  }

  if (["gmail.com", "yahoo.com", "outlook.com", "hotmail.com"].includes(domain)) {
    return {
      status: "suspect" as const,
      domain,
      message: `Sent from a free personal webmail (${domain}). Official marketplaces and GST departments never send account suspension notices from @gmail.com.`,
    };
  }

  return {
    status: "unknown" as const,
    domain,
    message: `Unrecognized domain (${domain}). Not in the official Indian marketplace/courier whitelist — run live DNS check below.`,
  };
}

export function FakeEmailCheckerTool() {
  const [email, setEmail] = useState("support@amaz0n.in");
  const [dnsLoading, setDnsLoading] = useState(false);
  const [dnsInfo, setDnsInfo] = useState<{
    mxCount: number;
    hasSpf: boolean;
    hasDmarc: boolean;
    mxHosts: string[];
  } | null>(null);

  const analysis = analyzeEmailDomain(email);

  const runLiveDns = async () => {
    if (!analysis.domain) return;
    setDnsLoading(true);
    try {
      const [mxRes, txtRes, dmarcRes] = await Promise.all([
        fetch(`https://dns.google/resolve?name=${encodeURIComponent(analysis.domain)}&type=MX`).then((r) => r.json()),
        fetch(`https://dns.google/resolve?name=${encodeURIComponent(analysis.domain)}&type=TXT`).then((r) => r.json()),
        fetch(`https://dns.google/resolve?name=_dmarc.${encodeURIComponent(analysis.domain)}&type=TXT`).then((r) => r.json()),
      ]);
      const mxHosts = (mxRes.Answer || []).map((a: { data: string }) => a.data).slice(0, 3);
      const hasSpf = (txtRes.Answer || []).some((a: { data: string }) => String(a.data).toLowerCase().includes("v=spf1"));
      const hasDmarc = (dmarcRes.Answer || []).some((a: { data: string }) => String(a.data).toLowerCase().includes("v=dmarc1"));
      setDnsInfo({ mxCount: mxHosts.length, hasSpf, hasDmarc, mxHosts });
    } catch {
      setDnsInfo({ mxCount: 0, hasSpf: false, hasDmarc: false, mxHosts: [] });
    } finally {
      setDnsLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 card-surface space-y-4">
        <div>
          <label htmlFor="fe-email" className="block text-sm font-bold text-slate-900 mb-1">
            Sender&apos;s Email Address
          </label>
          <input
            id="fe-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setDnsInfo(null);
            }}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="text-xs font-semibold text-slate-500 self-center">Test examples:</span>
          {[
            "no-reply@flipkart.com",
            "support@flip-kart.com",
            "support@amaz0n.in",
            "seller@meesho-support.com",
          ].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setEmail(ex);
                setDnsInfo(null);
              }}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-mono text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {ex}
            </button>
          ))}
        </div>

        <section className="pt-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
            Official Verified Domains Directory
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {OFFICIAL_DOMAINS.map((o) => (
              <div key={o.entity} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <p className="font-bold text-slate-900">{o.entity}</p>
                <p className="font-mono text-[11px] text-slate-600">{o.domains.join(", ")}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="lg:col-span-6">
        <div className="rounded-2xl bg-[#0f1e26] p-6 text-white shadow-xl space-y-5">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <MailWarning className="w-5 h-5 text-[#f26430]" aria-hidden="true" />
            Phishing &amp; Spoof Verdict
          </h2>

          <div
            className={`rounded-xl border p-4 flex items-start gap-3 ${
              analysis.status === "official"
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                : analysis.status === "fake" || analysis.status === "suspect"
                  ? "border-rose-400/50 bg-rose-500/20 text-rose-100"
                  : "border-amber-400/40 bg-amber-500/15 text-amber-100"
            }`}
          >
            {analysis.status === "official" ? (
              <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <p className="text-sm font-semibold leading-relaxed">{analysis.message}</p>
          </div>

          {analysis.domain && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={runLiveDns}
                disabled={dnsLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#f26430] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#d95322] cursor-pointer"
              >
                <Globe className="w-4 h-4" aria-hidden="true" />
                {dnsLoading ? "Querying Google Public DNS…" : `Check Live MX / SPF / DMARC for ${analysis.domain}`}
              </button>

              {dnsInfo && (
                <dl className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl bg-white/10 p-3">
                    <dt className="text-slate-400">MX Mail Servers</dt>
                    <dd className="font-bold mt-0.5">{dnsInfo.mxCount > 0 ? `${dnsInfo.mxCount} active` : "None found"}</dd>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <dt className="text-slate-400">SPF Record</dt>
                    <dd className={`font-bold mt-0.5 ${dnsInfo.hasSpf ? "text-emerald-300" : "text-rose-300"}`}>
                      {dnsInfo.hasSpf ? "Present" : "Missing"}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <dt className="text-slate-400">DMARC Policy</dt>
                    <dd className={`font-bold mt-0.5 ${dnsInfo.hasDmarc ? "text-emerald-300" : "text-rose-300"}`}>
                      {dnsInfo.hasDmarc ? "Present" : "Missing"}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
