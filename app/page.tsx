import type { Metadata } from "next";
import Link from "next/link";
import HomeLanding from "@/components/HomeLanding";
import { DashboardGenerator } from "@/components/DashboardGenerator";
import { getAnonId, getOrCreateUsage, usageSnapshot } from "@/lib/anonymous";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Free AI Hook Generator for Reels, TikTok & Shorts",
  description:
    "Turn ideas into scroll-stopping hooks, captions, and short-form content with HookTos AI. Create stronger Reels, TikTok, and YouTube Shorts openings.",
  path: "/",
});

type HomePageProps = {
  searchParams: Promise<{ view?: string | string[] }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const { view } = await searchParams;
  const isAppView = view === "app" || (Array.isArray(view) && view.includes("app"));

  const initialUsage = isAppView
    ? await getOrCreateUsage(await getAnonId())
    : null;

  return (
    <>
      <div className="border-b border-white/5 bg-[#0d1021] px-4 py-3 text-slate-100">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Choose your HookTos view
          </span>
          <nav
            aria-label="Home page view"
            className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1"
          >
            <Link
              href="/"
              aria-current={!isAppView ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                !isAppView
                  ? "bg-indigo-500/20 text-indigo-200"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Landing Page
            </Link>
            <Link
              href="/?view=app"
              aria-current={isAppView ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                isAppView
                  ? "bg-indigo-500/20 text-indigo-200"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Main App Hook Generator
            </Link>
          </nav>
        </div>
      </div>
      {isAppView && initialUsage ? (
        <main className="min-h-screen bg-[#0d1021] px-4 py-10 text-slate-100 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl space-y-6">
            <header>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">
                HookTos AI
              </p>
              <h1 className="mt-2 text-3xl font-bold text-white">
                Main App Hook Generator
              </h1>
              <p className="mt-2 text-sm text-zinc-400">
                Generate hooks as a guest. No account or sign-in required.
              </p>
            </header>
            <DashboardGenerator
              initialUsage={usageSnapshot(
                initialUsage.freeCreditsLeft,
                initialUsage.isPremium,
              )}
            />
          </div>
        </main>
      ) : (
        <HomeLanding />
      )}
    </>
  );
}
