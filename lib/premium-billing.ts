export type PremiumBillingInterval = "week" | "month" | "year"

export const PREMIUM_WEEKLY_RON = 19
export const PREMIUM_MONTHLY_RON = 59
export const PREMIUM_YEARLY_RON = 499
export const PREMIUM_TRIAL_DAYS = 7

// Compare whole billing cycles, without treating a calendar month as four weeks.
export const PREMIUM_YEARLY_FULL_RON = PREMIUM_MONTHLY_RON * 12
export const PREMIUM_MONTHLY_SAVINGS_RON = PREMIUM_WEEKLY_RON * 52 - PREMIUM_YEARLY_FULL_RON
export const PREMIUM_MONTHLY_VS_WEEKLY_SAVE_PERCENT = Math.round(
  (100 * PREMIUM_MONTHLY_SAVINGS_RON) / (PREMIUM_WEEKLY_RON * 52),
)
export const PREMIUM_YEARLY_SAVE_PERCENT = Math.round(
  (100 * (PREMIUM_YEARLY_FULL_RON - PREMIUM_YEARLY_RON)) / PREMIUM_YEARLY_FULL_RON,
)

export function getPremiumPriceRon(interval: PremiumBillingInterval): number {
  if (interval === "week") return PREMIUM_WEEKLY_RON
  if (interval === "year") return PREMIUM_YEARLY_RON
  return PREMIUM_MONTHLY_RON
}
