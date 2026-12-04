// components/DashboardGenerator.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { HookGeneratorForm } from "@/components/HookGeneratorForm";
import { OutputCards } from "@/components/OutputCards";
import { PaywallModal } from "@/components/PaywallModal";
import type { GenerationResult, Niche, Platform, UsageInfo } from "@/lib/types";

export type SavedGeneration = GenerationResult & {
  id: string;
  usage: UsageInfo;
  topic: string;
  niche: Niche;
  platform: Platform;
  createdAt: string;
};

interface DashboardGeneratorProps {
  initialUsage: UsageInfo;
  initialPrompt?: string;
  paymentNotice?: "success" | "cancelled";
  onGenerated?: (result: SavedGeneration) => void;
}

export function DashboardGenerator({ initialUsage, initialPrompt, paymentNotice, onGenerated }: DashboardGeneratorProps) {
  const [result, setResult] = useState<(GenerationResult & { id: string }) | null>(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [upgradeNotice, setUpgradeNotice] = useState<string | null>(null);
  const [usage, setUsage] = useState(initialUsage);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!upgradeNotice) return;
    const timeoutId = window.setTimeout(() => setUpgradeNotice(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [upgradeNotice]);

  useEffect(() => {
    if (paymentNotice === "success") {
      setUpgradeNotice("Your Pro payment is confirmed. Pro is now active.");
    } else if (paymentNotice === "cancelled") {
      setUpgradeNotice("Checkout was cancelled. No payment was made.");
    }
  }, [paymentNotice]);

  useEffect(() => {
    if (!result) return;
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);

  return (
    <div className="space-y-8">
      <HookGeneratorForm
        usage={usage}
        onUsageChange={setUsage}
        initialTopic={initialPrompt}
        onGenerated={(data) => {
          setResult(data);
          onGenerated?.(data);
        }}
        onUpgrade={() => setPaywallOpen(true)}
      />
      {result && (
        <div ref={resultsRef} className="scroll-mt-24 min-w-0" id="generated-hooks">
          <OutputCards result={result} />
        </div>
      )}
      {upgradeNotice && (
        <p
          role="status"
          className="fixed right-4 top-4 z-[60] rounded-xl border border-emerald-400/30 bg-emerald-950 px-4 py-3 text-sm font-medium text-emerald-200 shadow-xl"
        >
          {upgradeNotice}
        </p>
      )}
      <PaywallModal
        open={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        onUpgraded={(expiresAt) => {
          setUsage({ plan: "PRO", used: 0, limit: null, remaining: null });
          setPaywallOpen(false);
          setUpgradeNotice(`Pro is active until ${new Date(expiresAt).toLocaleDateString()}.`);
        }}
      />
    </div>
  );
}
