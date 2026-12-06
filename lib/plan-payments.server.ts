import "server-only";
import { Prisma } from "@prisma/client";
import { FREE_CREDITS } from "@/lib/anonymous";
import { prisma } from "@/lib/prisma";

function addOneMonth(date: Date) {
  const expiresAt = new Date(date);
  const day = expiresAt.getUTCDate();
  expiresAt.setUTCDate(1);
  expiresAt.setUTCMonth(expiresAt.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(
    expiresAt.getUTCFullYear(),
    expiresAt.getUTCMonth() + 1,
    0,
  )).getUTCDate();
  expiresAt.setUTCDate(Math.min(day, lastDay));
  return expiresAt;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function applyPlanPayment(
  userId: string,
  orderId: string,
  paymentId: string,
  now: Date,
) {
  const existing = await prisma.planPayment.findUnique({
    where: { razorpayPaymentId: paymentId },
  });
  if (existing) {
    if (existing.userId !== userId || existing.razorpayOrderId !== orderId) {
      return null;
    }
    return existing.expiresAt;
  }

  const expiresAt = addOneMonth(now);
  try {
    await prisma.$transaction(async (tx) => {
      await tx.planPayment.create({
        data: {
          userId,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          expiresAt,
        },
      });
      await tx.userUsage.upsert({
        where: { userId },
        create: {
          userId,
          isPremium: true,
          premiumExpiresAt: expiresAt,
        },
        update: {
          isPremium: true,
          premiumExpiresAt: expiresAt,
          freeCreditsLeft: FREE_CREDITS,
          lastResetDate: now,
        },
      });
    });
    return expiresAt;
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;

    const duplicate = await prisma.planPayment.findUnique({
      where: { razorpayPaymentId: paymentId },
    });
    if (
      duplicate?.userId === userId &&
      duplicate.razorpayOrderId === orderId
    ) {
      return duplicate.expiresAt;
    }
    return null;
  }
}
