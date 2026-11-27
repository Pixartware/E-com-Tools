import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Phone,
  Sparkles,
  Star,
  Building2,
} from "lucide-react";
import { ScrambleText } from "@/components/ScrambleText";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About Creator — Hitesh Bhesaniya",
  description:
    "Meet Hitesh Bhesaniya — Creator of E-com Tools, Founder of Stagato & Craftique, Akshar Sales and Services, Ahmedabad, India.",
  path: "/about",
});

const INSTAGRAM_HANDLES = [
  {
    handle: "@bhesaniyahitesh",
    url: "https://www.instagram.com/bhesaniyahitesh/",
    role: "Personal & Creator Updates",
  },
  {
    handle: "@lagnography",
    url: "https://www.instagram.com/lagnography/",
    role: "Wedding & Portrait Photography",
  },
  {
    handle: "@pixartware",
    url: "https://www.instagram.com/pixartware/",
    role: "Pixartware Software & Tools",
  },
  {
    handle: "@phototoolsai",
    url: "https://www.instagram.com/phototoolsai/",
    role: "AI Photography & Automation",
  },
  {
    handle: "@stagato.kids",
    url: "https://www.instagram.com/stagato.kids/",
    role: "Stagato Kids Stickers & Labels",
  },
];

const YOUTUBE_CHANNELS = [
  {
    name: "Lagnography",
    handle: "@lagnography",
    url: "https://www.youtube.com/@lagnography",
    desc: "Creative photography, wedding films & behind-the-scenes workflows.",
  },
  {
    name: "PhotoToolsAI",
    handle: "@PhotoToolsAI",
    url: "https://www.youtube.com/@PhotoToolsAI",
    desc: "AI photo utilities, automation tools & digital seller tutorials.",
  },
];

function InstagramGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="6" fill="#E1306C" />
      <circle cx="12" cy="12" r="4.2" fill="none" stroke="#ffffff" strokeWidth="1.9" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="#ffffff" />
    </svg>
  );
}

function YouTubeGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <rect x="2" y="4.5" width="20" height="15" rx="4.2" fill="#FF0000" />
      <polygon points="10,8.5 16.2,12 10,15.5" fill="#ffffff" />
    </svg>
  );
}

export default function AboutPage() {
  return (
    <div>
      {/* Creator Hero */}
      <section className="bg-gradient-to-br from-[#0f1e26] via-[#132833] to-[#1a3340] text-white border-b border-slate-800">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to all 30 tools
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
            {/* Creator Portrait */}
            <div className="md:col-span-4 flex justify-center md:justify-start">
              <div className="relative w-64 sm:w-72 aspect-square rounded-3xl overflow-hidden border-2 border-[#f26430]/70 bg-[#f4efe6] shadow-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/creator-hitesh.jpg"
                  alt="Hitesh Bhesaniya — Creator of E-com Tools"
                  width={960}
                  height={960}
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Creator Info */}
            <div className="md:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#f26430]/40 bg-[#f26430]/15 px-3.5 py-1 text-xs font-bold text-[#ff9b75]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <ScrambleText text="CREATOR & FOUNDER" />
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                <ScrambleText text="Hitesh Bhesaniya" triggerOnMount pill />
              </h1>

              <p className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-emerald-300">
                <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Akshar Sales and Services · Ahmedabad, India
              </p>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Building 100% free, privacy-first browser software and Chrome utilities to help Indian online sellers, print studios, and small businesses save time every day — with zero subscriptions or paywalls.
              </p>

              {/* Quick Direct Actions */}
              <div className="pt-2 flex flex-wrap gap-2.5">
                <a
                  href="tel:+919016671446"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#f26430] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg hover:bg-[#d95322] transition-colors"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  +91 9016671446
                </a>
                <a
                  href="https://wa.me/919016671446"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  WhatsApp Chat
                </a>
                <a
                  href="mailto:phototoolsai@gmail.com"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/15 transition-colors"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  phototoolsai@gmail.com
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Details Section */}
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-10">
        {/* Founder Ventures */}
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Founder Ventures
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <a
              href="https://stagato.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border border-blue-200 bg-white p-6 shadow-xs hover:border-blue-500 hover:shadow-md transition-all card-surface flex items-start justify-between gap-4"
            >
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-0.5 text-xs font-bold text-blue-800">
                  <Star className="w-3.5 h-3.5 text-blue-600 fill-blue-600" aria-hidden="true" />
                  Founder · Brand Store
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-blue-700">
                  <ScrambleText text="STAGATO" pill />
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Custom stickers, kids name labels, festive rangoli stickers &amp; high-adhesion packaging sheets by Akshar Sales and Services.
                </p>
                <p className="text-xs font-mono font-semibold text-blue-700">
                  https://stagato.vercel.app/
                </p>
              </div>
              <ExternalLink className="w-5 h-5 text-slate-400 group-hover:text-blue-700 shrink-0" aria-hidden="true" />
            </a>

            <a
              href="https://craftique-art.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border border-orange-200 bg-white p-6 shadow-xs hover:border-orange-500 hover:shadow-md transition-all card-surface flex items-start justify-between gap-4"
            >
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3 py-0.5 text-xs font-bold text-orange-800">
                  <Palette className="w-3.5 h-3.5 text-orange-600" aria-hidden="true" />
                  Founder · Custom Art Studio
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-[#c2410c]">
                  <ScrambleText text="CRAFTIQUE" pill />
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Handmade &amp; custom art, bespoke canvas scroll wall art, floating acrylic frames, and personalized gifting.
                </p>
                <p className="text-xs font-mono font-semibold text-[#c2410c]">
                  https://craftique-art.vercel.app/
                </p>
              </div>
              <ExternalLink className="w-5 h-5 text-slate-400 group-hover:text-[#c2410c] shrink-0" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Contact Info & Social Media */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Contact Details */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs card-surface space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900">Contact &amp; Business Details</h2>
            <dl className="space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <Building2 className="w-4 h-4 text-[#c2410c] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Company
                  </dt>
                  <dd className="font-bold text-slate-900">Akshar Sales and Services</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#c2410c] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Location
                  </dt>
                  <dd className="font-semibold text-slate-800">Ahmedabad, India</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-emerald-700 mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Phone / WhatsApp
                  </dt>
                  <dd className="font-mono font-bold text-slate-900">
                    <a href="tel:+919016671446" className="hover:text-[#c2410c] hover:underline">
                      +91 9016671446
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#c2410c] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Email
                  </dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    <a
                      href="mailto:phototoolsai@gmail.com"
                      className="hover:text-[#c2410c] hover:underline"
                    >
                      phototoolsai@gmail.com
                    </a>
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          {/* Instagram & YouTube */}
          <section className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs card-surface space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900">Instagram Profiles</h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {INSTAGRAM_HANDLES.map((item) => (
                  <a
                    key={item.handle}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 hover:border-pink-400 hover:bg-pink-50/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <InstagramGlyph />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 group-hover:text-pink-700 truncate font-mono">
                          {item.handle}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{item.role}</p>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-pink-700 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs card-surface space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900">YouTube Channels</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {YOUTUBE_CHANNELS.map((ch) => (
                  <a
                    key={ch.handle}
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3.5 hover:border-red-400 hover:bg-red-50/30 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5">
                        <YouTubeGlyph />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 group-hover:text-red-700">
                          {ch.name}{" "}
                          <span className="font-mono text-xs text-slate-500">{ch.handle}</span>
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 leading-snug">{ch.desc}</p>
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-700 shrink-0 mt-1" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
