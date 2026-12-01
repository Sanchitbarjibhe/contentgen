import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { PREMIUM_PROMPT_PACK } from "@/data/resources";
import { getRazorpayCredentials } from "@/lib/razorpay-config";

export const PREMIUM_PROMPT_PACK_SLUG = PREMIUM_PROMPT_PACK.slug;
export const PREMIUM_PROMPT_PACK_COOKIE =
  "hooktos_premium_ultimate_viral_hooks_pack";
export const PREMIUM_PROMPT_PACK_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const PREMIUM_PROMPT_PACK_PROMPTS = [
  {
    title: "Hook Lab: Ten Distinct Openings",
    content:
      "Act as a senior short-form video hook editor. Before drafting, ask me for the topic, the exact viewer I want to reach, the useful takeaway, the platform, and any facts or examples I can substantiate. If I have already supplied any of those details, do not ask for them again. Create ten spoken opening lines under 18 words each, using genuinely different angles: a specific problem, a surprising but supportable observation, a practical result, a common mistake, a myth worth qualifying, a quick comparison, a tiny experiment, a behind-the-scenes moment, a viewer question, and a visual demonstration. For every line, add a first-frame visual and the next sentence that begins delivering the promise. Keep the language natural to say aloud, avoid generic hype and fabricated numbers, and label any claim that needs a source. Finish by ranking the three clearest audience-hook-payoff matches and explaining the trade-off in each.",
  },
  {
    title: "AI Tool or SaaS Demo Script",
    content:
      "You are a product educator writing a concise, trustworthy short-form demo for an AI tool or SaaS product. First ask for the target user's job-to-be-done, the real starting input, the steps actually performed, the resulting output, the plan or feature limits that matter, and the intended platform. Build a 25-to-40-second script with timestamps, spoken lines, on-screen text, and a matching screen-recording or camera direction for each beat. Open with the task and a visible result or useful question, show the real workflow in no more than three steps, explain what a human still needs to review, then close with one relevant CTA. Do not imply the software did work that was not shown, invent performance improvements, expose private data, or describe an unavailable feature. Mark anything that needs product-team fact-checking.",
  },
  {
    title: "Retention Re-Hooks and Beat Map",
    content:
      "Act as an editor focused on comprehension and audience retention, not tricks. Ask for the full script or transcript, intended viewer, target duration, opening promise, and any timestamped retention observations. If analytics are not provided, explicitly treat your diagnosis as a script-based hypothesis rather than measured audience behavior. Map the script into beats and identify where context, proof, a visual change, or a useful question should arrive. Suggest five short re-hook lines that truthfully renew interest between beats without restarting the video or withholding an already-promised answer. For each, give its placement, the information it bridges to, and a visual cue. Then produce a tighter beat order, preserving the actual takeaway, resolving the opening promise, and flagging any edit that would remove necessary context.",
  },
  {
    title: "Short-Form Script Outline and Draft",
    content:
      "You are a short-form scriptwriter for TikTok, Instagram Reels, and YouTube Shorts. Ask for the audience, topic, one specific takeaway, platform, desired duration, creator point of view, and available proof or demonstration. Use the supplied context only; if an essential detail is missing, ask a concise follow-up instead of filling the gap with a guess. Return a script with timed beats: opening line and visual, minimum context, three escalating value beats, a concrete example or demonstration, a payoff that answers the opening, and one natural CTA. Include spoken copy, concise on-screen text, shot or screen directions, and optional caption. Keep every line speakable, remove repeated setup, and distinguish verified facts from opinions or hypotheses. Do not promise reach, income, or outcomes.",
  },
  {
    title: "Creator Economy Story With Credible Proof",
    content:
      "Act as an ethical creator-economy story editor. Ask me for the real moment or decision behind the story, who it may help, what changed, the timeframe, relevant constraints, and which details I have permission to share. Shape the material into three short-form story options: a lesson learned, a behind-the-scenes decision, and a practical breakdown. Each option needs an opening that creates a fair question, a concise context beat, the specific action, a truthful result with appropriate timeframe and caveats, and a useful takeaway for another creator. If the result is anecdotal, label it as one person's experience rather than a typical outcome. Exclude private client details, invented revenue or growth metrics, false scarcity, and implied guarantees. End each version with a low-pressure CTA that fits the story.",
  },
  {
    title: "Hook and Draft Rewrite Clinic",
    content:
      "You are a precise editor reviewing a short-form video draft. Ask for the current hook, full script, intended viewer, actual video payoff, platform, and any claims that require sourcing. Diagnose the draft in this order: audience clarity, specificity, time-to-value, curiosity gap, credibility, spoken rhythm, and whether the ending fulfills the opening. Quote the exact line behind each diagnosis. Rewrite the opening in six styles—direct, curiosity-led, demo-first, personal observation, useful contrast, and audience question—without changing the facts. Then provide one revised script that removes unnecessary setup, includes a meaningful visual beat, and answers its opening promise. Keep the creator's point of view, explain edits that would change the meaning, and reject clickbait that the footage cannot pay off.",
  },
  {
    title: "One Idea, Three Platform-Native Treatments",
    content:
      "Act as a cross-platform short-form producer. Ask me for one source idea or transcript, the audience, intended takeaway, creator voice, available footage, and factual or usage constraints. Preserve the central meaning, then develop distinct treatments for TikTok, Instagram Reels, and YouTube Shorts rather than copying the same cut three times. For each platform, give a hook, first-frame visual, timed three-to-five beat outline, pacing/edit notes, caption direction, and a CTA matched to the viewer's next useful step. Point out which changes are creative hypotheses rather than guaranteed platform best practices. Do not imitate a named creator, invent platform algorithm rules, add unsupported claims, or recommend using music or footage without checking its rights.",
  },
  {
    title: "High-Intent CTA and Conversion Path",
    content:
      "You are a conversion copy editor for creator-led products and services. Ask me what the video genuinely teaches, who it is for, the single action I want next, where that action leads, what the offer includes, and any price, eligibility, or availability limits viewers should know. Write 15 short CTAs grouped by intent: continue the conversation, save or share a useful resource, follow for a clearly described series, view a product demo, join a newsletter, or consider a purchase. Give each CTA one primary action, a natural spoken version, and a concise on-screen version. Match the request to the value already delivered; state required conditions plainly; avoid pressure, invented urgency, guaranteed results, or implying an endorsement. Select the three best fits and explain what audience signal would help decide between them.",
  },
] as const;

function createEntitlementSignature(slug: string, expiresAt: number, secret: string) {
  return createHmac("sha256", secret)
    .update(`${slug}:${expiresAt}`)
    .digest("hex");
}

export function createPremiumPackEntitlementToken(
  slug: string,
  expiresAt: number,
  secret: string,
) {
  return `${expiresAt}.${createEntitlementSignature(slug, expiresAt, secret)}`;
}

export function hasPremiumPackEntitlement(
  token: string | undefined,
  slug: string,
  secret: string | undefined,
  now = Date.now(),
) {
  if (!token || !secret) return false;
  const [expiresAtText, signature, extra] = token.split(".");
  if (
    extra !== undefined ||
    typeof expiresAtText !== "string" ||
    typeof signature !== "string" ||
    !/^\d+$/.test(expiresAtText) ||
    !/^[a-f0-9]{64}$/.test(signature)
  ) {
    return false;
  }

  const expiresAt = Number(expiresAtText);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;

  const expected = createEntitlementSignature(slug, expiresAt, secret);
  return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"));
}

export async function isPremiumPackUnlockedForRequest() {
  const cookieStore = await cookies();
  const credentials = getRazorpayCredentials();
  return hasPremiumPackEntitlement(
    cookieStore.get(PREMIUM_PROMPT_PACK_COOKIE)?.value,
    PREMIUM_PROMPT_PACK_SLUG,
    credentials?.keySecret,
  );
}
