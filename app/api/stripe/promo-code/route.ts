import { NextRequest, NextResponse } from "next/server"

import { getAccessTokenFromRequest } from "@/lib/admin-check"
import { isJwtExpired } from "@/lib/auth-validate"
import {
  BLACK_FRIDAY_AMOUNT_OFF_RON,
  isBlackFridayActive,
} from "@/lib/black-friday-discount"
import {
  blackFridayErikCodeFromInput,
  blackFridayErikPromotionCodeId,
} from "@/lib/black-friday-erik-code"
import { logger } from "@/lib/logger"
import { getPrizeByCodeForUser } from "@/lib/prize-wheel/server"
import { getShopCouponByCodeForUser } from "@/lib/shop/server"
import { getStripeClient } from "@/lib/stripe"
import { createServerClientWithToken } from "@/lib/supabaseServer"

export const runtime = "nodejs"

export async function POST(req: NextRequest) {
  const accessToken = getAccessTokenFromRequest(req.headers.get("authorization"))
  if (!accessToken) {
    return NextResponse.json({ error: "Necesită autentificare." }, { status: 401 })
  }
  if (isJwtExpired(accessToken)) {
    return NextResponse.json({ error: "Sesiune expirată." }, { status: 401 })
  }

  const supabaseUser = createServerClientWithToken(accessToken)
  const {
    data: { user },
    error: userError,
  } = await supabaseUser.auth.getUser()
  if (userError || !user) {
    return NextResponse.json({ error: "Sesiune invalidă." }, { status: 401 })
  }

  let body: { code?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Codul nu este valid sau a expirat." }, { status: 400 })
  }

  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : ""
  if (!code) {
    return NextResponse.json({ error: "Codul nu este valid sau a expirat." }, { status: 400 })
  }

  const erikCode = blackFridayErikCodeFromInput(code)
  if (erikCode) {
    if (!isBlackFridayActive()) {
      return NextResponse.json({ error: "Codul nu este valid sau a expirat." }, { status: 400 })
    }
    return NextResponse.json({
      promotion_code_id: blackFridayErikPromotionCodeId(erikCode),
      code: erikCode,
      percent_off: null,
      amount_off: BLACK_FRIDAY_AMOUNT_OFF_RON * 100,
      currency: "ron",
      source: "black_friday",
      interval: "month",
    })
  }

  try {
    const wheelPrize = await getPrizeByCodeForUser(user.id, code)
    if (wheelPrize) {
      return NextResponse.json({
        promotion_code_id: `wheel:${wheelPrize.id}`,
        code: wheelPrize.code,
        percent_off: wheelPrize.percentOff,
        amount_off: wheelPrize.amountOff,
        currency: wheelPrize.currency,
        prize_type: wheelPrize.type,
        interval: wheelPrize.interval,
        is_trial: wheelPrize.isTrial,
        source: "prize_wheel",
      })
    }

    const shopCoupon = await getShopCouponByCodeForUser(user.id, code)
    if (shopCoupon) {
      return NextResponse.json({
        promotion_code_id: `shop:${shopCoupon.id}`,
        code: shopCoupon.code,
        percent_off: shopCoupon.percentOff,
        amount_off: null,
        currency: null,
        interval: shopCoupon.interval,
        source: "shop",
      })
    }

    const stripe = getStripeClient()
    const listed = await stripe.promotionCodes.list({
      code,
      active: true,
      limit: 1,
      expand: ["data.promotion.coupon"],
    })
    const promotionCode = listed.data[0]
    let coupon = promotionCode?.promotion?.coupon
    if (typeof coupon === "string") {
      coupon = await stripe.coupons.retrieve(coupon)
    }
    const isRedeemable =
      promotionCode?.active &&
      typeof coupon !== "string" &&
      coupon?.valid !== false &&
      !(
        typeof promotionCode.max_redemptions === "number" &&
        promotionCode.times_redeemed >= promotionCode.max_redemptions
      )
    if (!promotionCode || !isRedeemable || typeof coupon === "string" || !coupon) {
      return NextResponse.json({ error: "Codul nu este valid sau a expirat." }, { status: 400 })
    }

    return NextResponse.json({
      promotion_code_id: promotionCode.id,
      code: promotionCode.code,
      percent_off: coupon.percent_off,
      amount_off: coupon.amount_off,
      currency: coupon.currency,
      source: "creator",
    })
  } catch (error) {
    logger.warn("[stripe/promo-code] Lookup failed:", error)
    return NextResponse.json({ error: "Nu am putut valida codul. Încearcă din nou." }, { status: 500 })
  }
}
