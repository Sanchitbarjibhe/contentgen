import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo/metadata";
import {
  articleSchema,
  breadcrumbSchema,
  faqSchema,
} from "@/lib/seo/schema";
import { webPath } from "@hooktos/config/site";

const publishedDate = "2026-12-15";
const canonicalPath = "/hooks/instagram-reels/relationship-mental-health";

const examples = [
  "What helps me feel grounded when [relationship situation] feels uncertain?",
  "A way to name [need] without asking someone else to guess.",
  "When [conflict] repeats, I start by asking [curious question].",
  "Here is one thing I wish I knew before [relationship milestone].",
  "How I make room for [feeling] and still choose [next step].",
  "What [personal boundary] looks like in a real conversation.",
  "A reflection prompt for the moment [specific situation] comes up.",
  "Try describing [behavior] without deciding what it means about someone.",
];

const faqs = [
  {
    q: "Can a Reel hook diagnose an attachment style?",
    a: "No. A short hook should invite reflection, not label or diagnose a viewer or another person. A qualified mental-health professional can provide individual guidance.",
  },
  {
    q: "How do I make relationship advice hooks feel respectful?",
    a: "Describe a specific situation, avoid blame or guaranteed outcomes, and make sure the Reel offers the context and practical takeaway promised by its opening.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Relationship & Mental-Health Reel Hooks",
  description:
    "Explore respectful anxious attachment Reel hook examples for 2026, with prompts that invite reflection without diagnosing viewers.",
  path: canonicalPath,
  type: "article",
});

export default function RelationshipMentalHealthHooksPage() {
  return (
    <main className="min-h-screen bg-[#0B0F17] px-4 pb-20 pt-12 text-slate-100 sm:px-6 sm:pt-16 lg:px-8">
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", url: webPath("/") },
            { name: "Hooks", url: webPath("/hooks") },
            { name: "Instagram Reels", url: webPath("/hooks/instagram-reels") },
            { name: "Relationship and mental-health hooks", url: canonicalPath },
          ]),
          faqSchema(faqs),
          articleSchema({
            headline: "Relationship & Mental-Health Reel Hooks",
            url: canonicalPath,
            datePublished: publishedDate,
            dateModified: publishedDate,
            description:
              "Respectful hook examples for relationship and mental-health Reels.",
          }),
        ]}
      />
      <div className="mx-auto max-w-4xl">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-400">
          <Link href="/web">Home</Link>
          <span className="px-2 text-slate-600">/</span>
          <Link href={webPath("/hooks")}>Hooks</Link>
          <span className="px-2 text-slate-600">/</span>
          <Link href={webPath("/hooks/instagram-reels")}>Instagram Reels</Link>
          <span className="px-2 text-slate-600">/</span>
          <span className="text-slate-300">Relationship and mental health</span>
        </nav>

        <header className="mt-10">
          <p className="text-xs font-bold tracking-[0.12em] text-blue-300">
            INSTAGRAM REELS HOOK PLAYBOOK
          </p>
          <h1 className="mt-4 text-balance text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Relationship &amp; Mental-Health Reel Hooks
          </h1>
          <p className="mt-5 leading-7 text-slate-300">
            Open relationship-advice videos with a real situation or thoughtful
            question. Keep the language nonjudgmental, avoid diagnosing viewers,
            and make sure the video provides the context its hook promises.
            For anxious attachment topics, frame examples as personal reflection,
            not a clinical label or conclusion.
          </p>
        </header>

        <section className="mt-12">
          <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
            Anxious Attachment Reel Hook Examples for 2026
          </h2>
          <ul className="mt-5 grid gap-3">
            {examples.map((example) => (
              <li
                key={example}
                className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 font-semibold leading-7 text-white"
              >
                {example}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
          <h2 className="text-2xl font-extrabold text-white">
            Keep relationship advice thoughtful
          </h2>
          <p className="mt-3 leading-7 text-slate-300">
            Attachment language can help people reflect, but social content
            cannot diagnose anyone. Frame examples as prompts rather than
            universal rules, and point viewers toward qualified support when
            they need personal mental-health care.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-extrabold text-white">
            Questions about relationship Reel hooks
          </h2>
          <div className="mt-5 space-y-3">
            {faqs.map((faq) => (
              <article
                key={faq.q}
                className="rounded-xl border border-slate-800 bg-slate-900/50 p-5"
              >
                <h3 className="font-bold text-white">{faq.q}</h3>
                <p className="mt-2 leading-7 text-slate-300">{faq.a}</p>
              </article>
            ))}
          </div>
        </section>

        <nav
          aria-label="Related hook guides"
          className="mt-12 flex flex-wrap gap-4 border-t border-slate-800 pt-6 text-sm font-semibold"
        >
          <Link
            className="text-blue-300 hover:text-blue-200"
            href={webPath("/hooks/instagram-reels/curiosity")}
          >
            Curiosity gap hooks for relationship Reels
          </Link>
          <Link
            className="text-blue-300 hover:text-blue-200"
            href={webPath("/blog/best-viral-video-hooks-for-reels-2026")}
          >
            Relationship hook examples for Reels and Shorts
          </Link>
          <Link className="text-blue-300 hover:text-blue-200" href="/">
            Create a custom hook
          </Link>
        </nav>
      </div>
    </main>
  );
}
