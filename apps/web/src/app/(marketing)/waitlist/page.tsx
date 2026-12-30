import type { Metadata } from "next";
import Link from "next/link";
import { SITE, webPath } from "@hooktos/config/site";

export const metadata: Metadata = {
  title: "Join the HookTos AI Waitlist",
  description: "Get product updates and early access to new HookTos AI features.",
  alternates: { canonical: `${SITE.webUrl}/waitlist` },
};

export default function WaitlistPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-16 text-slate-100">
      <h1 className="text-4xl font-bold">Join the waitlist</h1>
      <p className="mt-4 text-slate-400">
        Leave your email below for product updates and early access.
      </p>
      <form action={webPath("/api/waitlist")} method="post" className="mt-8 flex gap-3">
        <label className="sr-only" htmlFor="email">Email address</label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="you@example.com"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3"
        />
        <button type="submit" className="rounded-lg bg-indigo-500 px-5 py-3 font-semibold text-white">
          Join
        </button>
      </form>
      <Link href="/web" className="mt-8 inline-block text-sm text-indigo-300">Back to home</Link>
    </main>
  );
}
