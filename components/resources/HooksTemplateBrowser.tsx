"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Search } from "lucide-react";
import type { HookTemplateRecord } from "@/data/1000-hooks-template";

export default function HooksTemplateBrowser({
  hooks,
}: {
  hooks: HookTemplateRecord[];
}) {
  const [query, setQuery] = useState("");
  const [framework, setFramework] = useState("All");
  const [niche, setNiche] = useState("All");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const frameworks = useMemo(
    () => [...new Set(hooks.map((hook) => hook.framework))].sort(),
    [hooks],
  );
  const niches = useMemo(
    () => [...new Set(hooks.map((hook) => hook.niche))].sort(),
    [hooks],
  );
  const visibleHooks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return hooks.filter(
      (hook) =>
        (framework === "All" || hook.framework === framework) &&
        (niche === "All" || hook.niche === niche) &&
        (!normalizedQuery ||
          `${hook.id} ${hook.framework} ${hook.niche} ${hook.hook} ${hook.visualCue ?? ""}`
            .toLowerCase()
            .includes(normalizedQuery)),
    );
  }, [framework, hooks, niche, query]);

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setMessage("Copied to your clipboard.");
    } catch (error) {
      console.error("[1000 hooks template] unable to copy:", error);
      setCopied(false);
      setMessage("Could not copy. Check clipboard permissions and try again.");
    }
  }

  return (
    <section aria-labelledby="hooks-template-unlocked" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-200">
            <Check aria-hidden="true" className="size-4" /> 1000 Hooks Template unlocked
          </p>
          <h2 className="mt-2 text-lg font-bold text-white" id="hooks-template-unlocked">
            {visibleHooks.length} of {hooks.length.toLocaleString()} hooks
          </h2>
        </div>
        <button
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white"
          onClick={() =>
            void copyText(
              visibleHooks
                .map(
                  (hook) =>
                    `${hook.id}\n${hook.hook}${hook.visualCue ? `\nVisual cue: ${hook.visualCue}` : ""}`,
                )
                .join("\n\n"),
            )
          }
          type="button"
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          Copy filtered hooks
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="sm:col-span-1">
          <span className="sr-only">Search hooks</span>
          <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/50 px-3">
            <Search aria-hidden="true" className="size-4 text-slate-400" />
            <input
              className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-white outline-none"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search hooks..."
              value={query}
            />
          </div>
        </label>
        <label>
          <span className="sr-only">Framework</span>
          <select
            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
            onChange={(event) => setFramework(event.target.value)}
            value={framework}
          >
            <option>All</option>
            {frameworks.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Niche</span>
          <select
            className="min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white"
            onChange={(event) => setNiche(event.target.value)}
            value={niche}
          >
            <option>All</option>
            {niches.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-3">
        {visibleHooks.map((hook) => (
          <article
            className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
            key={hook.id}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-violet-200">
                {hook.id} · {hook.framework}
              </p>
              <button
                className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 text-xs font-semibold text-slate-300"
                onClick={() =>
                  void copyText(
                    `${hook.hook}${hook.visualCue ? `\nVisual cue: ${hook.visualCue}` : ""}`,
                  )
                }
                type="button"
              >
                <Copy aria-hidden="true" className="size-3.5" /> Copy
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-white">{hook.hook}</p>
            {hook.visualCue && (
              <p className="mt-2 text-xs leading-5 text-cyan-200">
                Visual cue: {hook.visualCue}
              </p>
            )}
            <p className="mt-2 text-xs text-slate-500">{hook.niche}</p>
          </article>
        ))}
      </div>
      {message && (
        <p
          aria-live="polite"
          className={copied ? "text-sm text-emerald-300" : "text-sm text-amber-200"}
          role={copied ? "status" : "alert"}
        >
          {message}
        </p>
      )}
    </section>
  );
}
