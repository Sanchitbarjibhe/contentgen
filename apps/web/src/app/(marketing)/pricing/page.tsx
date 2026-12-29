import type { Metadata } from "next";
import Link from "next/link";
import { APP_URL } from "@/lib/app-url";
import { SITE } from "@/lib/seo/config";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Simple plans for creators using HookTos AI.",
  alternates: { canonical: `${SITE.webUrl}/pricing` },
};

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-16 text-slate-100">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">Pricing</p>
        <h1 className="mt-3 text-4xl font-bold">Create better hooks without limits slowing you down.</h1>
        <p className="mt-4 text-slate-400">Start free, then upgrade when you need higher-volume generations and premium features.</p>
      </div>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-7">
          <h2 className="text-xl font-semibold">Free</h2>
          <p className="mt-2 text-3xl font-bold">$0</p>
          <p className="mt-4 text-sm text-slate-400">Starter credits for testing HookTos AI.</p>
          <Link href={APP_URL} className="mt-6 inline-flex rounded-lg bg-slate-700 px-5 py-3 text-sm font-semibold text-white">Start free</Link>
        </section>
        <section className="rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-7">
          <h2 className="text-xl font-semibold">Pro</h2>
          <p className="mt-2 text-3xl font-bold">Flexible</p>
          <p className="mt-4 text-sm text-slate-400">Unlock premium generations and workspace features.</p>
          <Link href={APP_URL} className="mt-6 inline-flex rounded-lg bg-indigo-500 px-5 py-3 text-sm font-semibold text-white">Open workspace</Link>
        </section>
      </div>
    </main>
  );
}
