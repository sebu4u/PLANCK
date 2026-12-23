import { CookieManager } from "@/lib/cookie-management"
import { subscriptionPlacement } from "@/lib/subscription-analytics"
import type { PremiumBillingInterval } from "@/components/pricing/premium-pricing"
import { metaPixel } from "@/lib/meta-pixel"
import { trackFunnelEvent } from "@/lib/funnel-analytics"
import { premiumCheckoutValue, tiktokPixel, type TikTokCheckoutOffer } from "@/lib/tiktok-pixel"

export type StartPremiumCheckoutInput = {
  christmas?: boolean
  accessToken: string
  interval: PremiumBillingInterval
  promotionCodeId?: string
  shopCouponId?: string
  childId?: string
  successPath?: string
  cancelPath?: string
  campaign?: "earlybird" | "back2school" | "blackfriday"
  onboardingTrial?: boolean
  dashboardTrial?: boolean
  dailyLessonTrial?: boolean
  placement?: "reservation" | "banner"
  confirmPaidRenewal?: boolean
}

export type StartPremiumCheckoutResult =
  | { ok: true; url: string }
  | { ok: true; applied: true }
  | { ok: false; error: string; code?: string }

export async function startPremiumCheckout(
  input: StartPremiumCheckoutInput,
): Promise<StartPremiumCheckoutResult> {
  const offer: TikTokCheckoutOffer = {
    interval: input.interval,
    value: premiumCheckoutValue(input.interval, input.campaign),
    contentName:
      input.campaign === "earlybird"
        ? "Planck Premium anual earlybird"
        : input.campaign === "back2school"
          ? "Planck Premium lunar Back2School"
          : input.campaign === "blackfriday"
            ? "Planck Premium lunar Black Friday"
            : "Planck Premium",
    campaign: input.campaign,
  }
  tiktokPixel.trackCheckoutStart(offer)
  metaPixel.trackCheckoutStart(offer)
  const context = { interval: input.interval, placement: subscriptionPlacement(input), campaign: input.campaign }
  trackFunnelEvent("checkout_started", context)

  const response = await fetch("/api/stripe/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.accessToken}`,
    },
    body: JSON.stringify({
      plan: "premium",
      christmas: input.christmas,
      analyticsConsent: CookieManager.getInstance().hasAnalyticsConsent(),
      placement: input.placement,
      interval: input.interval,
      confirmPaidRenewal: input.confirmPaidRenewal,
      promotionCodeId: input.promotionCodeId,
      shopCouponId: input.shopCouponId,
      ...(input.childId ? { childId: input.childId } : {}),
      ...(input.successPath ? { successPath: input.successPath } : {}),
      ...(input.cancelPath ? { cancelPath: input.cancelPath } : {}),
      ...(input.campaign ? { campaign: input.campaign } : {}),
      ...(input.dashboardTrial ? { dashboardTrial: true } : {}),
      ...(input.dailyLessonTrial ? { dailyLessonTrial: true } : {}),
      ...(input.onboardingTrial ? { onboardingTrial: true } : {}),
    }),
  }).catch((error: unknown) => {
    trackFunnelEvent("checkout_failed", { ...context, reason: "network" })
    throw error
  })

  const payload = (await response.json().catch(() => null)) as {
    error?: string
    url?: string
    applied?: boolean
    code?: string
  } | null

  if (!response.ok) {
    trackFunnelEvent("checkout_failed", { ...context, reason: payload?.code || String(response.status) })
    return { ok: false, error: payload?.error || "Nu am putut iniția checkout-ul.", code: payload?.code }
  }

  if (payload?.applied) {
    tiktokPixel.trackCheckoutSuccess(`applied_${input.interval}`)
    metaPixel.trackCheckoutSuccess(`applied_${input.interval}`)
    trackFunnelEvent("checkout_applied", context)
    return { ok: true, applied: true }
  }

  if (payload?.url) {
    trackFunnelEvent("checkout_redirected", context)
    tiktokPixel.trackCheckoutPaymentInfo(offer)
    metaPixel.trackCheckoutPaymentInfo(offer)
    return { ok: true, url: payload.url }
  }

  trackFunnelEvent("checkout_failed", { ...context, reason: "missing_url" })
  return { ok: false, error: "Checkout URL lipsă." }
}
