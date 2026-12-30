import { webPath } from "@hooktos/config/site";

export type LinkRule = {
  keywords: string[];
  href: string;
  anchors?: string[];
  priority: number;
};

export const LINK_RULES: LinkRule[] = [
  { keywords: ["viral hooks for reels", "reel hooks", "instagram reels hooks"], href: webPath("/hooks/instagram-reels"), priority: 10 },
  { keywords: ["tiktok hooks", "tiktok hook"], href: webPath("/hooks/tiktok"), priority: 10 },
  { keywords: ["youtube shorts hooks", "shorts hooks"], href: webPath("/hooks/youtube-shorts"), priority: 10 },
  { keywords: ["curiosity gap", "curiosity hooks"], href: webPath("/hooks/instagram-reels/curiosity"), priority: 8 },
  { keywords: ["hook generator", "ai hook generator"], href: webPath("/hooks"), priority: 9 },
  { keywords: ["creator marketplace", "influencer marketplace", "hire creators"], href: webPath("/marketplace"), priority: 9 },
  { keywords: ["youtube creators", "youtube influencers"], href: webPath("/marketplace/youtube-creators"), priority: 8 },
];
