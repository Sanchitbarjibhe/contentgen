"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, CheckCircle2, Mail, Sparkles } from "lucide-react";
import { SUPPORT_EMAIL } from "@/lib/seo/config";
import { webPath } from "@hooktos/config/site";
import {
  isValidSocialUrl,
  SOCIAL_PROFILES,
  type SocialPlatform,
} from "@hooktos/config/social";

const productLinks = [
  { href: "/web", label: "Home & AI Hook Generator" },
  { href: webPath("/hooks"), label: "Hook Ideas" },
  { href: webPath("/tools"), label: "Creator Tools" },
  { href: webPath("/pricing"), label: "Pricing" },
  { href: webPath("/audio"), label: "Trending Audio" },
  { href: webPath("/hashtag"), label: "Hashtag Explorer" },
  { href: "/", label: "Creator Workspace" },
];

const discoveryLinks = [
  { href: webPath("/marketplace"), label: "Creator Marketplace" },
  { href: webPath("/claim-spot"), label: "List your business" },
  { href: webPath("/resources"), label: "Creator Resource Hub" },
  { href: webPath("/blog"), label: "Guides & Articles" },
  { href: webPath("/about"), label: "About HookTos AI" },
  { href: webPath("/changelog"), label: "What's New" },
  { href: webPath("/waitlist"), label: "Join the waitlist" },
];

const legalLinks = [
  { href: webPath("/privacy-policy"), label: "Privacy Policy" },
  { href: webPath("/cookie-policy"), label: "Cookie Policy" },
  { href: webPath("/terms-of-service"), label: "Terms of Service" },
  { href: webPath("/refund-policy"), label: "Refund & Cancellation Policy" },
];

function isWorkspaceRoute(pathname: string) {
  return ["/dashboard", "/admin", "/sign-in", "/sign-up"].some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      {platform === "youtube" && (
        <>
          <rect x="2.5" y="5" width="19" height="14" rx="4" />
          <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />
        </>
      )}
      {platform === "instagram" && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r=".75" fill="currentColor" />
        </>
      )}
      {platform === "linkedin" && (
        <path
          fill="currentColor"
          stroke="none"
          d="M5.2 8.6a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4ZM3.8 10h2.9v10H3.8zm4.8 0h2.8v1.4h.1c.4-.8 1.4-1.7 3-1.7 3.2 0 3.8 2.1 3.8 4.8V20h-2.9v-4.9c0-1.2 0-2.7-1.7-2.7s-2 1.3-2 2.6V20H8.6z"
        />
      )}
      {platform === "pinterest" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M10 19.5 12.5 14c.5 1 1.3 1.5 2.5 1.5 2.4 0 4-2.3 4-5.3 0-2.8-2.2-5.2-6.1-5.2-4.5 0-6.9 3.2-6.9 6.1 0 1.7.7 3.2 2.1 3.8.2.1.5 0 .6-.3l.2-.8c.1-.3.1-.4-.2-.7-.4-.5-.7-1.1-.7-2 0-2.6 2-4.9 5.2-4.9 2.8 0 4.4 1.7 4.4 4.1 0 3.1-1.4 5.7-3.4 5.7-1.1 0-1.9-.9-1.6-2l.7-2.8c.4-1.7.2-3.1-1.3-3.1-1.2 0-2.1 1.2-2.1 2.8 0 1 .3 1.7.3 1.7l-1.2 5.1c-.2 1-.2 2-.1 2.8" />
        </>
      )}
      {platform === "productHunt" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M10 17V7h4a3 3 0 0 1 0 6h-4m0-3h4" />
        </>
      )}
      {platform === "x" && (
        <path d="M4 3h4.5l11.5 18h-4.5L4 3Zm0 18 7.2-8.3m1.6-1.8L20 3" />
      )}
    </svg>
  );
}

export default function Footer() {
  const pathname = usePathname();

  if (isWorkspaceRoute(pathname)) return null;

  return (
    <footer className="relative isolate overflow-hidden border-t border-white/[0.08] bg-[#070b14]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-[radial-gradient(ellipse_at_top,rgba(41,98,255,0.12),transparent_68%)]"
      />
      <div className="mx-auto max-w-7xl px-5 pb-7 pt-12 sm:px-8 sm:pt-16 lg:px-10">
        <section className="mb-14 flex flex-col gap-6 rounded-2xl border border-indigo-400/15 bg-gradient-to-br from-indigo-500/[0.11] via-slate-900/80 to-cyan-400/[0.06] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300">
              <Sparkles aria-hidden="true" className="size-4" />
              Make your first seconds count
            </p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
              Find a stronger hook for your next video.
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Explore hook ideas and creator tools, then turn your next idea into a
              scroll-stopping opening.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          >
            Try HookTos AI
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </section>

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1fr_1fr] lg:gap-8">
          <section aria-labelledby="footer-brand-heading" className="max-w-sm">
            <h2 id="footer-brand-heading" className="sr-only">
              HookTos AI
            </h2>
            <Link
              href="/web"
              className="inline-flex items-center gap-3 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300"
            >
              <span className="grid size-10 place-items-center rounded-xl border border-indigo-300/20 bg-indigo-400/10 text-indigo-200">
                <Sparkles aria-hidden="true" className="size-5" />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-white">
                HookTos <span className="text-indigo-300">AI</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-6 text-slate-400">
              AI viral hook generator for Reels, Shorts, and YouTube creators.
            </p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="mt-4 inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white focus-visible:text-white"
            >
              <Mail aria-hidden="true" className="size-4" />
              {SUPPORT_EMAIL}
            </a>
            <div className="mt-5 flex flex-wrap gap-2" aria-label="Social profiles">
              {SOCIAL_PROFILES.map(({ platform, label, href }) => (
                isValidSocialUrl(href) ? (
                  <a
                    key={platform}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${label} - HookTos AI (opens in a new tab)`}
                    title={label}
                    className="inline-flex size-9 items-center justify-center rounded-full border border-white/10 text-slate-300 transition hover:border-indigo-300/40 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
                  >
                    <SocialIcon platform={platform} />
                  </a>
                ) : (
                  <span
                    key={platform}
                    role="img"
                    aria-label={`${label} profile URL not configured`}
                    title={`Configure ${label} in lib/social-links.ts`}
                    className="inline-flex size-9 cursor-not-allowed items-center justify-center rounded-full border border-white/[0.06] text-slate-600"
                  >
                    <SocialIcon platform={platform} />
                  </span>
                )
              ))}
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs font-medium text-slate-300">
              <CheckCircle2 aria-hidden="true" className="size-4 text-emerald-400" />
              Free tools to get started. No account required.
            </p>
          </section>

          <nav aria-label="Product and navigation">
            <h2 className="text-sm font-semibold text-white">Product &amp; Tools</h2>
            <ul className="mt-4 space-y-3">
              {productLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-slate-400 transition hover:text-white focus-visible:text-white"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Explore HookTos">
            <h2 className="text-sm font-semibold text-white">Explore</h2>
            <ul className="mt-4 space-y-3">
              {discoveryLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-slate-400 transition hover:text-white focus-visible:text-white"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Legal">
            <h2 className="text-sm font-semibold text-white">Legal</h2>
            <ul className="mt-4 space-y-3">
              {legalLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm text-slate-400 transition hover:text-white focus-visible:text-white"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/[0.08] pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} HookTos AI. All rights reserved.</p>
          <p>Built for creators making short-form video.</p>
        </div>
      </div>
    </footer>
  );
}
