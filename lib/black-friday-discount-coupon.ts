import "server-only"

import type Stripe from "stripe"

import { logger } from "@/lib/logger"
import { getStripeClient } from "@/lib/stripe"
import {
  BLACK_FRIDAY_AMOUNT_OFF_RON,
  isBlackFridayActive,
} from "@/lib/black-friday-discount"

const BLACK_FRIDAY_COUPON = {
  id: "blackfriday_month_35",
  amountOffRon: BLACK_FRIDAY_AMOUNT_OFF_RON,
  name: "PLANCK Black Friday first month 35 RON",
} as const

function isAlreadyExistsError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      String(error.code) === "resource_already_exists",
  )
}

export async function ensureBlackFridayStripeCoupon(
  stripe: Stripe = getStripeClient(),
): Promise<string | null> {
  if (!isBlackFridayActive()) return null

  const envId = process.env.STRIPE_BLACKFRIDAY_COUPON_ID?.trim()
  if (envId) return envId

  try {
    const existing = await stripe.coupons.retrieve(BLACK_FRIDAY_COUPON.id)
    if (existing.valid) return existing.id
  } catch {
    // Create below.
  }

  try {
    const created = await stripe.coupons.create({
      id: BLACK_FRIDAY_COUPON.id,
      amount_off: BLACK_FRIDAY_COUPON.amountOffRon * 100,
      currency: "ron",
      duration: "once",
      name: BLACK_FRIDAY_COUPON.name,
      metadata: { campaign: "blackfriday", interval: "month" },
    })
    return created.id
  } catch (error) {
    if (isAlreadyExistsError(error)) {
      return (await stripe.coupons.retrieve(BLACK_FRIDAY_COUPON.id)).id
    }
    logger.error("[blackfriday-coupon] Failed to create Stripe coupon:", error)
    return null
  }
}
