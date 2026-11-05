import {
  getPremiumPriceRon,
  type PremiumBillingInterval,
} from "@/components/pricing/premium-pricing"
import {
  BACK_TO_SCHOOL_MONTHLY_RON,
  isBackToSchoolActive,
} from "@/lib/back-to-school-discount"
import {
  BLACK_FRIDAY_MONTHLY_RON,
  isBlackFridayActive,
} from "@/lib/black-friday-discount"
import {
  EARLYBIRD_YEARLY_RON,
  isEarlybirdActive,
} from "@/lib/landing-earlybird"
import {
  getLaunch20PriceRon,
  isLaunch20Active,
} from "@/lib/launch-20-discount"

export type PricingCampaignKind = "earlybird" | "launch20" | "back2school" | "blackfriday"

export function getCampaignPriceRon(
  interval: PremiumBillingInterval,
  now = new Date(),
): number {
  if (interval === "year" && isEarlybirdActive(now)) return EARLYBIRD_YEARLY_RON
  if (interval === "month" && isBlackFridayActive(now)) return BLACK_FRIDAY_MONTHLY_RON
  if (interval === "month" && isBackToSchoolActive(now)) return BACK_TO_SCHOOL_MONTHLY_RON
  if ((interval === "week" || interval === "month") && isLaunch20Active(now)) {
    return getLaunch20PriceRon(getPremiumPriceRon(interval))
  }
  return getPremiumPriceRon(interval)
}

export function getPricingCampaign(
  interval: PremiumBillingInterval,
  now = new Date(),
): PricingCampaignKind | null {
  if (interval === "year" && isEarlybirdActive(now)) return "earlybird"
  if (interval === "month" && isBlackFridayActive(now)) return "blackfriday"
  if (interval === "month" && isBackToSchoolActive(now)) return "back2school"
  if ((interval === "week" || interval === "month") && isLaunch20Active(now)) return "launch20"
  return null
}
