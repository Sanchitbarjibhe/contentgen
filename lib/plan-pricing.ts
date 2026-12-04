import { PLAN_LIMITS } from "@/lib/types";

export const USD_TO_INR_RATE = 90;
export const PRO_MONTHLY_PRICE_INR = Math.round(
  PLAN_LIMITS.PRO.priceMonthly * USD_TO_INR_RATE,
);
export const PRO_MONTHLY_AMOUNT_PAISE = PRO_MONTHLY_PRICE_INR * 100;
export const PRO_MONTHLY_PRICE_USD = 9.99;
export const PRO_MONTHLY_AMOUNT_USD_CENTS = 999;
