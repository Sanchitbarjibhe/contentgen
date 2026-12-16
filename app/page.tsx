import type { Metadata } from "next";
import HomeLanding from "@/components/HomeLanding";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "HookTos AI: Viral Hook Generator for Reels & Shorts",
  description:
    "Generate niche-specific viral hooks for Instagram Reels, YouTube Shorts and TikTok in seconds with HookTos AI. Try it now.",
  path: "/",
});

export default async function HomePage() {

  return (
    <HomeLanding />
  );
}
