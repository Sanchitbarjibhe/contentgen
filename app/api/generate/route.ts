import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateHooks } from "@/lib/groq";
import {
    ANON_COOKIE_MAX_AGE,
    ANON_ID_COOKIE,
    FREE_CREDITS,
    newAnonId,
    usageSnapshot,
} from "@/lib/anonymous";
import { NICHES, PLATFORMS } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requestSchema = z.preprocess((value) => {
    if (!value || typeof value !== "object") return value;

    const input = value as Record<string, unknown>;
    const niche = typeof input.niche === "string" ? input.niche.trim().toUpperCase() : input.niche;
    const platformText = typeof input.platform === "string" ? input.platform.trim().toUpperCase() : "";
    const platform = platformText.includes("REEL") ? "REELS" : platformText.includes("SHORT") ? "SHORTS" : platformText.includes("TIKTOK") ? "TIKTOK" : input.platform;

    return {
        ...input,
        topic: input.topic ?? input.prompt,
        niche,
        platform,
    };
}, z.object({
    topic: z.string().trim().min(10, "Give me at least a sentence about the video so the hooks have something to work with.").max(1200, "Keep the topic/script summary under 1200 characters."),
    niche: z.enum(NICHES),
    platform: z.enum(PLATFORMS),
}));

export async function POST(req: NextRequest) {
    let existingAnonId: string | undefined;
    let userId: string | undefined;
    let consumedCredit = false;
    try {
        existingAnonId = req.cookies.get(ANON_ID_COOKIE)?.value;
        userId = existingAnonId ?? newAnonId();

        let body: unknown;
        try {
            body = await req.json();
        } catch {
            return respond({ error: "Request body must be JSON." }, 400, !existingAnonId, userId);
        }

        const parsed = requestSchema.safeParse(body);
        if (!parsed.success) {
            return respond({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, 422, !existingAnonId, userId);
        }

        const { topic, niche, platform } = parsed.data;
        const usage = await reserveCredit(userId);
        consumedCredit = usage.consumed;

        if (!usage.allowed) {
            return respond(
                {
                    error: "LIMIT_REACHED",
                    message: "Daily free generations limit reached.",
                    usage: usageSnapshot(usage.record.freeCreditsLeft, usage.record.isPremium),
                },
                403,
                !existingAnonId,
                userId
            );
        }

        const result = await generateHooks({ topic, niche, platform });
        const generation = await prisma.generatedHook.create({
            data: {
                userId,
                topic,
                niche,
                platform,
                generatedHooks: {
                    hooks: result.hooks.map((hook) => ({
                        framework: hook.framework,
                        hook: hook.hook,
                        retentionScore: hook.retentionScore,
                        rationale: hook.rationale,
                    })),
                    description: result.description,
                    hashtags: {
                        broad: result.hashtags.broad,
                        medium: result.hashtags.medium,
                        lowCompetition: result.hashtags.lowCompetition,
                    },
                },
                avgRetentionScore: result.avgRetentionScore,
            },
        });
        const latestUsage = await prisma.userUsage.findUniqueOrThrow({ where: { userId } });

        return respond(
            {
                id: generation.id,
                createdAt: generation.createdAt,
                topic,
                niche,
                platform,
                ...result,
                usage: usageSnapshot(latestUsage.freeCreditsLeft, latestUsage.isPremium),
            },
            200,
            !existingAnonId,
            userId
        );
    } catch (error) {
        console.error("API Generate Error:", error);
        if (userId) await refundCredit(userId, consumedCredit);
        const message = error instanceof Error ? error.message : String(error);
        return respond({ error: message }, 500, !!userId && !existingAnonId, userId ?? "");
    }
}

async function refundCredit(userId: string, consumed: boolean) {
    if (!consumed) return;

    try {
        await prisma.userUsage.update({
            where: { userId },
            data: { freeCreditsLeft: { increment: 1 } },
        });
    } catch (error) {
        console.error("[generate] failed to refund generation credit:", error);
    }
}

async function reserveCredit(userId: string) {
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        let record = await tx.userUsage.upsert({
            where: { userId },
            update: {},
            create: { userId },
        });

        const now = new Date();
        if (record.isPremium && record.premiumExpiresAt && record.premiumExpiresAt <= now) {
            record = await tx.userUsage.update({
                where: { id: record.id },
                data: {
                    isPremium: false,
                    premiumExpiresAt: null,
                    freeCreditsLeft: FREE_CREDITS,
                    lastResetDate: now,
                },
            });
        } else if (!record.isPremium && now.getTime() - record.lastResetDate.getTime() >= 24 * 60 * 60 * 1000) {
            record = await tx.userUsage.update({
                where: { id: record.id },
                data: { freeCreditsLeft: FREE_CREDITS, lastResetDate: now },
            });
        }

        if (record.isPremium) return { allowed: true, consumed: false, record };

        const consumed = await tx.userUsage.updateMany({
            where: { id: record.id, isPremium: false, freeCreditsLeft: { gt: 0 } },
            data: { freeCreditsLeft: { decrement: 1 } },
        });
        const latest = await tx.userUsage.findUniqueOrThrow({ where: { id: record.id } });
        return { allowed: consumed.count === 1, consumed: consumed.count === 1, record: latest };
    });
}

function respond(body: unknown, status: number, setCookie: boolean, userId: string) {
    const response = NextResponse.json(body, { status });
    if (setCookie) {
        response.cookies.set({
            name: ANON_ID_COOKIE,
            value: userId,
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: ANON_COOKIE_MAX_AGE,
            path: "/",
        });
    }
    return response;
}
