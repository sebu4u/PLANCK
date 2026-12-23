import { christmasOpen } from "@/lib/christmas"
import { todayPathLesson } from "@/lib/daily-path-lesson"
import { getLearningPathActor } from "@/lib/learning-path-keys"
import { NextRequest, NextResponse } from "next/server"

import { createServerClientWithToken } from "@/lib/supabaseServer"
import { getStripeClient } from "@/lib/stripe"
import { getStripeConfig } from "@/lib/stripe-config"
import { normalizeSubscriptionPlan } from "@/lib/subscription-plan"
import { parseAccessToken } from "@/lib/subscription-plan-server"
import { canPurchaseSubscriptions } from "@/lib/access-config"
import {
  PARENT_FOR_CHILD_PURCHASE_TYPE,
  getOrCreateStripeCustomerId,
  getSupabaseAdmin,
  hasPortalManagedSubscription,
  isStripeMissingCustomerError,
} from "@/lib/stripe-subscription"
import {
  ParentChildBillingError,
  assertParentCanPurchaseForChild,
  childHasEntitledParentGrant,
} from "@/lib/parent/billing"
import { normalizeUserType } from "@/lib/user-types"
import { getUnusedPrizeForUser } from "@/lib/prize-wheel/server"
import {
  applyPrizeToExistingSubscription,
  buildPrizeCheckoutDiscounts,
  resolveIntervalForPrize,
  withPrizeMetadata,
} from "@/lib/prize-wheel/checkout"
import { ensureShopStripeCoupon } from "@/lib/shop/coupons"
import { getShopCouponByIdForUser } from "@/lib/shop/server"
import type { ShopCouponView } from "@/lib/shop/types"
import { logger } from "@/lib/logger"
import { ensureBackToSchoolStripeCoupon } from "@/lib/back-to-school-discount-coupon"
import { isBackToSchoolActive } from "@/lib/back-to-school-discount"
import { ensureBlackFridayStripeCoupon } from "@/lib/black-friday-discount-coupon"
import { isBlackFridayActive } from "@/lib/black-friday-discount"
import { blackFridayErikCodeFromPromotionId } from "@/lib/black-friday-erik-code"
import { ensureEarlybirdStripeCoupon } from "@/lib/landing-earlybird-coupon"
import { isEarlybirdActive } from "@/lib/landing-earlybird"
import { ensureLaunch20StripeCoupon } from "@/lib/launch-20-discount-coupon"
import { isLaunch20Active } from "@/lib/launch-20-discount"
import { getPremiumPriceRon, PREMIUM_TRIAL_DAYS } from "@/lib/premium-billing"
import { resolvePremiumPrice } from "@/lib/stripe-premium-price"
import {
  DEFAULT_CHECKOUT_CANCEL_PATH,
  DEFAULT_CHECKOUT_SUCCESS_PATH,
  buildCheckoutCancelUrl,
  buildCheckoutSuccessUrl,
  parseAllowedCheckoutPath,
} from "@/lib/stripe-checkout-paths"

import { subscriptionPlacement } from "@/lib/subscription-analytics"

export const runtime = "nodejs"

type BillingInterval = "week" | "month" | "year"

type CheckoutBody = {
  analyticsConsent?: boolean
  placement?: string
  christmas?: boolean
  plan?: string
  interval?: BillingInterval
  promotionCodeId?: string
  childId?: string
  shopCouponId?: string
  successPath?: string
  cancelPath?: string
  campaign?: string
  onboardingTrial?: boolean
  dashboardTrial?: boolean
  dailyLessonTrial?: boolean
  confirmPaidRenewal?: boolean
}

const FORBIDDEN_CARD_FIELDS = new Set([
  "card",
  "number",
  "exp_month",
  "exp_year",
  "cvc",
  "card_number",
  "cardnumber",
  "payment_method_data",
  "source",
])

const hasRawCardData = (value: unknown): boolean => {
  if (value === null || value === undefined) return false
  if (Array.isArray(value)) return value.some(hasRawCardData)
  if (typeof value !== "object") return false

  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_CARD_FIELDS.has(key.toLowerCase())) return true
    if (hasRawCardData(nested)) return true
  }
  return false
}

const configuredPriceId = (interval: BillingInterval) => {
  const { prices } = getStripeConfig()
  if (interval === "week") return prices.premium.weekly
  if (interval === "year") return prices.premium.yearly
  return prices.premium.monthly
}

const parseBillingInterval = (value: unknown): BillingInterval | null => {
  if (value === "week" || value === "month" || value === "year") return value
  return null
}

async function subscriptionHistory(customer: string, childId: string) {
  let usedTrial = false
  for await (const sub of getStripeClient().subscriptions.list({ customer, status: "all", limit: 100 })) {
    if ((sub.metadata.beneficiary_user_id || "") !== childId) continue
    if (sub.status !== "incomplete_expired" && hasPortalManagedSubscription(sub.status)) {
      return { active: true, usedTrial }
    }
    if (sub.trial_start) usedTrial = true
  }
  return { active: false, usedTrial }
}

// Read-only preflight. POST repeats the check immediately before creating a session.
export async function GET(req: NextRequest) {
  const unavailable = () => NextResponse.json({ eligible: false })
  const token = parseAccessToken(req)
  if (!token || !canPurchaseSubscriptions()) return unavailable()
  try {
    const { data: { user } } = await createServerClientWithToken(token).auth.getUser()
    if (!user) return unavailable()
    const { data } = await getSupabaseAdmin().from("profiles")
      .select("stripe_customer_id, plan, user_type").eq("user_id", user.id).single()
    if (!data || normalizeUserType(data.user_type) !== "elev" || normalizeSubscriptionPlan(data.plan) !== "free") {
      return unavailable()
    }
    if (!data.stripe_customer_id) return NextResponse.json({ eligible: true })
    const history = await subscriptionHistory(data.stripe_customer_id, "")
    return NextResponse.json({ eligible: !history.active && !history.usedTrial })
  } catch {
    return unavailable()
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!canPurchaseSubscriptions()) {
      return NextResponse.json(
        { error: "Achiziția abonamentelor este dezactivată temporar." },
        { status: 403 }
      )
    }

    const accessToken = parseAccessToken(req)
    if (!accessToken) {
      return NextResponse.json({ error: "Necesită autentificare." }, { status: 401 })
    }

    const supabase = createServerClientWithToken(accessToken)
    const { data: userData, error: userErr } = await supabase.auth.getUser()
    if (userErr || !userData?.user) {
      return NextResponse.json({ error: "Sesiune invalidă." }, { status: 401 })
    }

    let body: CheckoutBody
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: "Payload invalid." }, { status: 400 })
    }

    // Compliance guard: card data must never pass through our API.
    // Payments are collected only on Stripe-hosted Checkout/Billing pages.
    if (hasRawCardData(body)) {
      return NextResponse.json(
        { error: "Datele cardului nu pot fi transmise către server. Folosește checkout-ul Stripe." },
        { status: 400 }
      )
    }

    const normalizedPlan = normalizeSubscriptionPlan(body?.plan)
    if (normalizedPlan === "plus") {
      return NextResponse.json(
        { error: "Planul Plus+ nu mai poate fi cumpărat. Alege Premium." },
        { status: 400 }
      )
    }
    if (normalizedPlan !== "premium") {
      return NextResponse.json({ error: "Plan invalid." }, { status: 400 })
    }

    const parsedInterval = parseBillingInterval(body?.interval)
    if (!parsedInterval) {
      return NextResponse.json(
        { error: "Interval invalid. Folosește week, month sau year." },
        { status: 400 }
      )
    }

    const childId = typeof body?.childId === "string" ? body.childId.trim() : ""
    const dailyTrial = body?.dailyLessonTrial === true && !childId
    const dashboardTrial = body?.dashboardTrial === true && !childId
    const weeklyOffer = dashboardTrial || dailyTrial || (body?.onboardingTrial === true && !childId)
    const christmas = body.christmas === true
    if (christmas && (!christmasOpen() || parsedInterval !== "month" || childId || weeklyOffer ||
      body.shopCouponId || body.promotionCodeId || getPremiumPriceRon("month") !== 59)) {
      return NextResponse.json({ error: "Oferta este disponibilă doar pentru Premium lunar la 59 lei în perioada campaniei." }, { status: 400 })
    }
    const user = userData.user

    if (dailyTrial) {
      const actor = await getLearningPathActor(supabase, user)
      if (actor.isPaid || actor.isAdmin || actor.isDev || !(await todayPathLesson(user.id))) {
        return NextResponse.json({ error: "Oferta necesită o lecție gratuită finalizată azi." }, { status: 403 })
      }
    }

    const supabaseAdmin = getSupabaseAdmin()
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select(
        "stripe_customer_id, stripe_subscription_id, stripe_subscription_status, stripe_price_id, user_type"
      )
      .eq("user_id", user.id)
      .maybeSingle()

    const wheelPrize =
      childId || weeklyOffer || christmas
        ? null
        : await getUnusedPrizeForUser(user.id)
    const requestedShopCouponId =
      typeof body?.shopCouponId === "string" ? body.shopCouponId.trim() : ""
    let shopCoupon: ShopCouponView | null = null
    if (!childId && !weeklyOffer && !wheelPrize && requestedShopCouponId) {
      shopCoupon = await getShopCouponByIdForUser(user.id, requestedShopCouponId)
      if (!shopCoupon) {
        return NextResponse.json(
          { error: "Cuponul din magazin nu este valid sau a expirat." },
          { status: 400 }
        )
      }
    }
    const requestedPromotionCodeId =
      typeof body?.promotionCodeId === "string" ? body.promotionCodeId.trim() : ""
    const erikCode = blackFridayErikCodeFromPromotionId(requestedPromotionCodeId)
    if (erikCode && !isBlackFridayActive()) {
      return NextResponse.json(
        { error: `Codul ${erikCode} nu mai este valabil.` },
        { status: 400 },
      )
    }

    let interval: BillingInterval = weeklyOffer
      ? "week"
      : shopCoupon?.interval ?? resolveIntervalForPrize(parsedInterval, wheelPrize)
    if (erikCode && !weeklyOffer && !childId && !wheelPrize && !shopCoupon) {
      interval = "month"
    }

    const userType = normalizeUserType(profile?.user_type)

    if (childId) {
      if (userType !== "parinte") {
        return NextResponse.json(
          { error: "Doar un părinte poate cumpăra Premium pentru un copil." },
          { status: 403 }
        )
      }
      await assertParentCanPurchaseForChild(user.id, childId)
    } else if (userType === "parinte") {
      return NextResponse.json(
        { error: "Alege un copil pentru care cumperi Premium." },
        { status: 400 }
      )
    } else if (await childHasEntitledParentGrant(supabaseAdmin, user.id)) {
      return NextResponse.json(
        { error: "Ai deja Premium prin părinte. Nu poți cumpăra un al doilea abonament." },
        { status: 409 }
      )
    }

    const stripe = getStripeClient()
    const { siteUrl } = getStripeConfig()

    // Re-validate the promotion code server-side; never trust the client value.
    // Wheel prizes take precedence and are applied as Stripe coupons, not shareable promo codes.
    let validPromotionCodeId: string | null = null
    if (
      !weeklyOffer &&
      !childId &&
      requestedPromotionCodeId.startsWith("wheel:") &&
      !wheelPrize
    ) {
      return NextResponse.json(
        { error: "Cuponul de la roată a expirat sau a fost folosit." },
        { status: 400 },
      )
    }
    const hasPersonalDiscount =
      requestedPromotionCodeId.startsWith("wheel:") ||
      requestedPromotionCodeId.startsWith("shop:") ||
      Boolean(erikCode) ||
      Boolean(wheelPrize) ||
      Boolean(shopCoupon)
    if (requestedPromotionCodeId && !hasPersonalDiscount && !weeklyOffer) {
      try {
        const promotionCode = await stripe.promotionCodes.retrieve(requestedPromotionCodeId, {
          expand: ["promotion.coupon"],
        })
        const coupon = promotionCode.promotion?.coupon
        const isRedeemable =
          promotionCode.active &&
          typeof coupon !== "string" &&
          coupon?.valid !== false &&
          !(
            typeof promotionCode.max_redemptions === "number" &&
            promotionCode.times_redeemed >= promotionCode.max_redemptions
          )
        if (isRedeemable) {
          validPromotionCodeId = promotionCode.id
        }
      } catch (error) {
        logger.warn("[stripe/checkout] Invalid promotion code id, ignoring:", error)
      }
    }

    const prizeDiscounts = await buildPrizeCheckoutDiscounts(wheelPrize, stripe)
    const shopCouponStripeId = shopCoupon
      ? await ensureShopStripeCoupon(shopCoupon, stripe)
      : null

    const canApplyCampaignCoupon =
      !christmas && !weeklyOffer && !wheelPrize && !shopCoupon && !validPromotionCodeId
    const wantsEarlybird = interval === "year" && isEarlybirdActive()
    const wantsBlackFriday = interval === "month" && isBlackFridayActive()
    const wantsBackToSchool = interval === "month" && isBackToSchoolActive() && !wantsBlackFriday
    const wantsLaunch20 =
      (interval === "week" || interval === "month") && isLaunch20Active() && !wantsBlackFriday
    const campaignCouponId = canApplyCampaignCoupon
      ? wantsEarlybird
        ? await ensureEarlybirdStripeCoupon(stripe)
        : wantsBlackFriday
          ? await ensureBlackFridayStripeCoupon(stripe)
          : wantsBackToSchool
            ? await ensureBackToSchoolStripeCoupon(stripe)
            : wantsLaunch20 && (interval === "week" || interval === "month")
              ? await ensureLaunch20StripeCoupon(interval, stripe)
              : null
      : null

    if (wantsBlackFriday && !campaignCouponId && canApplyCampaignCoupon) {
      logger.error("[stripe/checkout] Black Friday coupon missing; refusing full-price checkout.")
      return NextResponse.json(
        { error: "Nu am putut aplica oferta Black Friday. Încearcă din nou." },
        { status: 500 }
      )
    }

    if (wantsBackToSchool && !campaignCouponId && canApplyCampaignCoupon) {
      logger.error("[stripe/checkout] Back2School coupon missing; refusing full-price checkout.")
      return NextResponse.json(
        { error: "Nu am putut aplica oferta Back2School. Încearcă din nou." },
        { status: 500 }
      )
    }

    if (wantsLaunch20 && !campaignCouponId && canApplyCampaignCoupon) {
      logger.error("[stripe/checkout] Launch 20% coupon missing; refusing full-price checkout.")
      return NextResponse.json(
        { error: "Nu am putut aplica reducerea de 20%. Încearcă din nou." },
        { status: 500 }
      )
    }

    let existingCustomerId = profile?.stripe_customer_id ?? null
    const existingStatus = profile?.stripe_subscription_status ?? null
    const existingSubscriptionId = profile?.stripe_subscription_id ?? null
    const isParentForChild = Boolean(childId)

    if (
      weeklyOffer &&
      !isParentForChild &&
      existingCustomerId &&
      existingSubscriptionId &&
      hasPortalManagedSubscription(existingStatus)
    ) {
      return NextResponse.json(
        { error: "Ai deja un abonament activ. Trial-ul de 7 zile nu se mai aplică." },
        { status: 409 }
      )
    }

    if (
      shopCoupon &&
      !isParentForChild &&
      existingCustomerId &&
      existingSubscriptionId &&
      hasPortalManagedSubscription(existingStatus)
    ) {
      return NextResponse.json(
        {
          error:
            "Cuponul din magazin nu poate fi aplicat unui abonament activ gestionat din portal.",
        },
        { status: 409 }
      )
    }

    if (
      !isParentForChild &&
      wheelPrize &&
      existingCustomerId &&
      existingSubscriptionId &&
      hasPortalManagedSubscription(existingStatus)
    ) {
      if (wheelPrize.isTrial) {
        return NextResponse.json(
          { error: "Ai deja un abonament activ. Trial-ul de 7 zile nu se mai aplică." },
          { status: 409 }
        )
      }
      await applyPrizeToExistingSubscription({
        stripe,
        subscriptionId: existingSubscriptionId,
        prize: wheelPrize,
        priceId: await resolvePremiumPrice(stripe, configuredPriceId(interval), interval, getPremiumPriceRon(interval)),
      })
      return NextResponse.json({
        applied: true,
        flow: "subscription_update",
      })
    }

    if (!isParentForChild && existingCustomerId && hasPortalManagedSubscription(existingStatus)) {
      try {
        const portalSession = await stripe.billingPortal.sessions.create({
          customer: existingCustomerId,
          return_url: `${siteUrl}/pricing`,
        })

        return NextResponse.json({
          url: portalSession.url,
          flow: "portal",
        })
      } catch (error) {
        if (!isStripeMissingCustomerError(error)) {
          throw error
        }

        logger.warn(
          `[stripe/checkout] Stored customer ${existingCustomerId} not found in current mode; recreating customer.`
        )
        existingCustomerId = null

        const { error: cleanupError } = await supabaseAdmin
          .from("profiles")
          .update({
            plan: "free",
            stripe_customer_id: null,
            stripe_subscription_id: null,
            stripe_price_id: null,
            stripe_subscription_status: null,
            stripe_current_period_end: null,
          })
          .eq("user_id", user.id)

        if (cleanupError) {
          logger.warn("[stripe/checkout] Failed to clear stale Stripe references:", cleanupError.message)
        }
      }
    }

    const stripeCustomerId = await getOrCreateStripeCustomerId({
      stripe,
      userId: user.id,
      email: user.email,
      existingCustomerId,
    })

    if (stripeCustomerId !== existingCustomerId) {
      const { error: updateError } = await supabaseAdmin
        .from("profiles")
        .update({ stripe_customer_id: stripeCustomerId })
        .eq("user_id", user.id)
      if (updateError) {
        logger.warn("[stripe/checkout] Failed to persist customer ID:", updateError.message)
      }
    }

    const successUrl = isParentForChild
      ? `${siteUrl}/dashboard/parent?checkout=success&session_id={CHECKOUT_SESSION_ID}`
      : buildCheckoutSuccessUrl(
          siteUrl,
          parseAllowedCheckoutPath(body?.successPath) ?? DEFAULT_CHECKOUT_SUCCESS_PATH,
        )
    const cancelUrl = isParentForChild
      ? `${siteUrl}/dashboard/parent?checkout=canceled`
      : buildCheckoutCancelUrl(
          siteUrl,
          parseAllowedCheckoutPath(body?.cancelPath) ?? DEFAULT_CHECKOUT_CANCEL_PATH,
        )

    const prizeMetadata = withPrizeMetadata(
      isParentForChild
        ? {
            user_id: user.id,
            payer_user_id: user.id,
            beneficiary_user_id: childId,
            purchase_type: PARENT_FOR_CHILD_PURCHASE_TYPE,
            plan: normalizedPlan,
            interval,
          }
        : {
            user_id: user.id,
            plan: normalizedPlan,
            interval,
          },
      isParentForChild ? null : wheelPrize
    )
    // A canceled trial counts across all intervals. Parent purchases are scoped to the child.
    const { active, usedTrial } = await subscriptionHistory(stripeCustomerId, childId)
    if (active) {
      return NextResponse.json({ error: "Ai deja un abonament. Gestionează-l din cont." }, { status: 409 })
    }
    if (!christmas && usedTrial && (weeklyOffer || wheelPrize?.isTrial || body.confirmPaidRenewal !== true)) {
      return NextResponse.json(
        { code: "TRIAL_USED", error: "Ai folosit deja cele 7 zile gratuite. Nu ai fost taxat." },
        { status: 409 },
      )
    }

    const priceId = await resolvePremiumPrice(stripe, configuredPriceId(interval), interval, getPremiumPriceRon(interval))
    const trial = !christmas && !usedTrial
    const sharedMetadata = {
      ...(christmasOpen() && interval === "month" && !childId
        ? { christmas: "2026", christmas_price: priceId } : {}),
      analytics_consent: body.analyticsConsent === true ? "yes" : "no",
      analytics_placement: subscriptionPlacement(body),
      ...(shopCoupon
        ? {
            ...prizeMetadata,
            shop_coupon_id: shopCoupon.id,
            shop_product_key: shopCoupon.productKey,
          }
        : prizeMetadata),
      ...(campaignCouponId && wantsEarlybird ? { campaign: "earlybird" } : {}),
      ...(campaignCouponId && wantsBlackFriday ? { campaign: "blackfriday" } : {}),
      ...(erikCode ? { promo_code: erikCode } : {}),
      ...(campaignCouponId && wantsBackToSchool ? { campaign: "back2school" } : {}),
      ...(campaignCouponId && wantsLaunch20 ? { campaign: "launch_20" } : {}),
      ...(trial ? { premium_trial: "true" } : {}),
      ...(weeklyOffer ? { campaign: dashboardTrial ? "dashboard_trial" : dailyTrial ? "daily_lesson_trial" : "onboarding_trial" } : {}),
    }

    const discountConfig = christmas || weeklyOffer
      ? {}
      : prizeDiscounts.couponId
        ? { discounts: [{ coupon: prizeDiscounts.couponId }] }
        : shopCouponStripeId
          ? { discounts: [{ coupon: shopCouponStripeId }] }
        : validPromotionCodeId
          ? { discounts: [{ promotion_code: validPromotionCodeId }] }
          : campaignCouponId
            ? { discounts: [{ coupon: campaignCouponId }] }
          : { allow_promotion_codes: true }

    // We only create hosted Checkout sessions here; sensitive card input stays on Stripe.
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_collection: "always",
      customer: stripeCustomerId,
      line_items: [{ price: priceId, quantity: 1 }],
      ...discountConfig,
      success_url: christmas ? buildCheckoutSuccessUrl(siteUrl, "/cadou") : trial ? `${successUrl}&trial=1` : successUrl,
      cancel_url: christmas ? buildCheckoutCancelUrl(siteUrl, "/cadou") : cancelUrl,
      client_reference_id: user.id,
      metadata: sharedMetadata,
      subscription_data: {
        metadata: sharedMetadata,
        ...(trial ? { trial_period_days: PREMIUM_TRIAL_DAYS } : {}),
      },
    })

    if (!session.url) {
      return NextResponse.json({ error: "Nu am putut crea sesiunea Stripe." }, { status: 500 })
    }

    if (erikCode) {
      const { error: codeUseError } = await supabaseAdmin
        .from("black_friday_code_uses")
        .upsert(
          {
            user_id: user.id,
            code: erikCode,
            stripe_checkout_session_id: session.id,
          },
          { onConflict: "user_id,code" },
        )
      if (codeUseError) {
        logger.error("[stripe/checkout] Failed to record Black Friday code:", codeUseError.message)
      }
    }

    return NextResponse.json({ url: session.url })
  } catch (error: unknown) {
    if (error instanceof ParentChildBillingError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status })
    }
    logger.error("[stripe/checkout] Error:", error)
    return NextResponse.json({ error: "Eroare internă." }, { status: 500 })
  }
}
