import type { Metadata } from "next";
import Link from "next/link";
import HomeLanding from "@/components/HomeLanding";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Free AI Hook Generator for Reels, TikTok & Shorts",
  description:
    "Turn ideas into scroll-stopping hooks, captions, and short-form content with HookTos AI. Create stronger Reels, TikTok, and YouTube Shorts openings.",
  path: "/",
});

export default async function HomePage() {

  return (
    <HomeLanding />
  );
}
