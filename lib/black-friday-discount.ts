import { PREMIUM_MONTHLY_RON } from "@/components/pricing/premium-pricing"

/** First month of Premium at 35 RON (catalog stays 199). */
export const BLACK_FRIDAY_DEADLINE = new Date("2026-11-13T23:59:59+02:00")
export const BLACK_FRIDAY_MONTHLY_RON = 35
export const BLACK_FRIDAY_DEADLINE_LABEL = "13 noiembrie"
export const BLACK_FRIDAY_AMOUNT_OFF_RON =
  PREMIUM_MONTHLY_RON - BLACK_FRIDAY_MONTHLY_RON

export function isBlackFridayActive(now = new Date()): boolean {
  return now.getTime() < BLACK_FRIDAY_DEADLINE.getTime()
}
