"use client"

import React, { type CSSProperties, Suspense, useEffect, useState } from "react"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, Loader2, X } from "lucide-react"
import { motion, useSpring, useTransform } from "framer-motion"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabaseClient"
import { useAuth } from "@/components/auth-provider"
import { useToast } from "@/hooks/use-toast"
import { canPurchaseSubscriptions } from "@/lib/access-config"
import type { ChildBillingSnapshot } from "@/lib/parent/billing-types"
import { PricingMobileExitSheet } from "@/components/pricing/pricing-mobile-exit-sheet"
import {
  PricingCreatorCodeCard,
  type AppliedPromo,
} from "@/components/pricing/pricing-creator-code-card"
import {
  getPremiumPeriodLabel,
  getPremiumPriceRon,
  PREMIUM_MONTHLY_RON,
  PREMIUM_YEARLY_FULL_RON,
  PREMIUM_YEARLY_SAVE_PERCENT,
  type PremiumBillingInterval,
} from "@/components/pricing/premium-pricing"
import {
  BLACK_FRIDAY_MONTHLY_RON,
  isBlackFridayActive,
} from "@/lib/black-friday-discount"
import { isEarlybirdActive } from "@/lib/landing-earlybird"
import { getCampaignPriceRon, getPricingCampaign } from "@/lib/pricing-campaign"
import { startPremiumCheckout } from "@/lib/stripe-checkout-client"
import { premiumCommerceParams, tiktokPixel } from "@/lib/tiktok-pixel"
import { isPrizeWheelCouponExpired } from "@/lib/prize-wheel/expiry"

const MOBILE_BREAKPOINT_PX = 768

const SPRING = { type: "spring" as const, bounce: 0.2, visualDuration: 0.35 }

const INTERVAL_OPTIONS: Array<{ id: Extract<PremiumBillingInterval, "month" | "year">; label: string }> = [
  { id: "month", label: "Lunar" },
  { id: "year", label: "Anual" },
]

const SUPER_PLANCK_BENEFITS = [
  "Tutor AI cu voce, și offline",
  "Materiale și progres școlar",
  "Simulări și meditații programate",
] as const

type PlanId = "premium" | "super"

type ParentPricingChild = {
  child_id: string
  name: string
  billing: ChildBillingSnapshot
}

function isYear1LeuWheelPromo(promo: AppliedPromo | null): boolean {
  return (
    promo?.source === "prize_wheel" &&
    promo.lockedInterval === "year" &&
    promo.amountOff != null
  )
}

function computeDiscountedPrice(priceRon: number, promo: AppliedPromo | null): number {
  if (!promo) return priceRon
  if (promo.isTrial) return 0
  if (promo.percentOff != null) {
    return Math.max(0, priceRon * (1 - promo.percentOff / 100))
  }
  if (promo.amountOff != null) {
    return Math.max(0, priceRon - promo.amountOff / 100)
  }
  return priceRon
}

function checkoutCampaign(interval: PremiumBillingInterval, promo: AppliedPromo | null) {
  if (promo?.source === "black_friday") {
    return interval === "month" && isBlackFridayActive() ? ("blackfriday" as const) : undefined
  }
  if (promo) return undefined
  if (interval === "month" && isBlackFridayActive()) return "blackfriday" as const
  if (interval === "year" && isEarlybirdActive()) return "earlybird" as const
  return undefined
}

function billingNote(interval: PremiumBillingInterval, promo: AppliedPromo | null): string {
  if (interval === "year") {
    return "*Facturat într-o singură plată. Se reînnoiește anual, poți anula oricând. Poți opri reînnoirea automată din setări."
  }
  if (interval === "week") {
    return "*Facturat săptămânal. Se reînnoiește automat; poți anula oricând din setări."
  }
  if ((!promo || promo.source === "black_friday") && isBlackFridayActive()) {
    return `*Facturat lunar. Prima lună e ${BLACK_FRIDAY_MONTHLY_RON} RON, apoi ${PREMIUM_MONTHLY_RON} RON/lună. Se reînnoiește automat; poți opri reînnoirea din setări.`
  }
  return "*Facturat lunar. Se reînnoiește automat; poți anula oricând din setări."
}

function AnimatedPrice({ value }: { value: number }) {
  const spring = useSpring(value, { mass: 0.8, stiffness: 75, damping: 15 })
  const display = useTransform(spring, (current) => Math.round(current).toLocaleString("ro-RO"))

  useEffect(() => {
    spring.set(value)
  }, [spring, value])

  return <motion.span>{display}</motion.span>
}

function PricingPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, subscriptionPlan, refreshProfile, isParent } = useAuth()
  const { toast } = useToast()
  const [billingInterval, setBillingInterval] = useState<PremiumBillingInterval>("month")
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("premium")
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [portalLoading, setPortalLoading] = useState(false)
  const [syncingSessionId, setSyncingSessionId] = useState<string | null>(null)
  const [mobileExitSheetOpen, setMobileExitSheetOpen] = useState(false)
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null)
  const [parentChildren, setParentChildren] = useState<ParentPricingChild[]>([])
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null)
  const [parentChildrenLoading, setParentChildrenLoading] = useState(false)

  const selectedChild =
    parentChildren.find((child) => child.child_id === selectedChildId) ?? parentChildren[0] ?? null

  const purchasesEnabled = canPurchaseSubscriptions()
  const hasPaidSubscription = isParent
    ? Boolean(selectedChild?.billing.can_manage)
    : subscriptionPlan === "plus" || subscriptionPlan === "premium"
  const isCurrentPremium = isParent
    ? selectedChild?.billing.plan === "premium"
    : subscriptionPlan === "premium"
  const shouldManageInPortal = isParent
    ? Boolean(selectedChild?.billing.can_manage)
    : hasPaidSubscription
  const parentNeedsChild = isParent && !parentChildrenLoading && parentChildren.length === 0
  const parentCannotAct =
    isParent &&
    Boolean(selectedChild) &&
    !selectedChild?.billing.can_purchase &&
    !selectedChild?.billing.can_manage
  const isPurchaseDisabled =
    (!purchasesEnabled && !hasPaidSubscription) || parentNeedsChild || parentCannotAct
  const isActionLoading = checkoutLoading || portalLoading || (isParent && parentChildrenLoading)
  const isSuperPlan = selectedPlan === "super"
  const isCtaDisabled =
    isSuperPlan ||
    isActionLoading ||
    (isPurchaseDisabled && !parentNeedsChild) ||
    (isCurrentPremium && !shouldManageInPortal)

  const blackFriday = isBlackFridayActive()
  const listPriceRon = getPremiumPriceRon(billingInterval)
  const campaignPriceRon = getCampaignPriceRon(billingInterval)
  const displayPriceRon = appliedPromo
    ? computeDiscountedPrice(listPriceRon, appliedPromo)
    : campaignPriceRon
  const showStrike = appliedPromo
    ? displayPriceRon < listPriceRon
    : campaignPriceRon < listPriceRon || billingInterval === "year"
  const strikeRon = billingInterval === "year" && !appliedPromo ? PREMIUM_YEARLY_FULL_RON : listPriceRon
  const periodLabel = getPremiumPeriodLabel(billingInterval)
  const showBlackFriday =
    !appliedPromo && billingInterval === "month" && getPricingCampaign("month") === "blackfriday"

  useEffect(() => {
    if (!isParent || !user) {
      setParentChildren([])
      setSelectedChildId(null)
      return
    }

    let cancelled = false
    const loadChildren = async () => {
      setParentChildrenLoading(true)
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        const accessToken = sessionData.session?.access_token
        if (!accessToken) return
        const response = await fetch("/api/parent/children-billing", {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        if (!response.ok) throw new Error("children_failed")
        const payload = await response.json()
        const nextChildren = Array.isArray(payload.children) ? payload.children : []
        if (cancelled) return
        setParentChildren(nextChildren)
        const requestedChildId = searchParams?.get("child")
        setSelectedChildId((current) => {
          if (requestedChildId && nextChildren.some((child: ParentPricingChild) => child.child_id === requestedChildId)) {
            return requestedChildId
          }
          if (current && nextChildren.some((child: ParentPricingChild) => child.child_id === current)) {
            return current
          }
          return nextChildren[0]?.child_id ?? null
        })
      } catch {
        if (!cancelled) {
          toast({
            title: "Nu am putut încărca copiii",
            description: "Reîncarcă pagina sau deschide dashboard-ul de părinte.",
            variant: "destructive",
          })
        }
      } finally {
        if (!cancelled) setParentChildrenLoading(false)
      }
    }

    void loadChildren()
    return () => {
      cancelled = true
    }
  }, [isParent, user, searchParams, toast])

  useEffect(() => {
    if (!user || isParent) return
    let cancelled = false
    const loadPersonalPromo = async () => {
      try {
        if (searchParams?.get("checkout") === "success") {
          if (!cancelled) setAppliedPromo(null)
          return
        }
        const { data: sessionData } = await supabase.auth.getSession()
        const accessToken = sessionData.session?.access_token
        if (!accessToken) return
        const response = await fetch("/api/prize-wheel", {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        if (response.ok) {
          const payload = await response.json()
          const prize = payload?.user?.prize
          if (!cancelled && prize && !prize.redeemedAt && !isPrizeWheelCouponExpired(prize.expiresAt)) {
            setBillingInterval(prize.interval)
            setAppliedPromo({
              promotionCodeId: `wheel:${prize.id}`,
              code: prize.code,
              percentOff: prize.percentOff,
              amountOff: prize.amountOff,
              currency: prize.currency,
              source: "prize_wheel",
              lockedInterval: prize.interval,
              isTrial: prize.isTrial,
            })
            return
          }
        }

        const selectedShopCouponId =
          searchParams?.get("source") === "shop" ? searchParams.get("shop_coupon") : null
        if (!selectedShopCouponId) return
        const shopResponse = await fetch("/api/shop", {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        if (!shopResponse.ok) return
        const shopPayload = await shopResponse.json()
        const coupon = shopPayload?.activeCoupons?.find(
          (item: { id?: string }) => item.id === selectedShopCouponId
        )
        if (cancelled || !coupon) return
        setBillingInterval(coupon.interval)
        setAppliedPromo({
          promotionCodeId: `shop:${coupon.id}`,
          shopCouponId: coupon.id,
          code: coupon.code,
          percentOff: coupon.percentOff,
          amountOff: null,
          currency: null,
          source: "shop",
          lockedInterval: coupon.interval,
        })
      } catch {
        // Pricing remains usable without a personal promotion.
      }
    }
    void loadPersonalPromo()
    return () => {
      cancelled = true
    }
  }, [user, isParent, searchParams])

  useEffect(() => {
    const status = searchParams?.get("checkout")
    const sessionId = searchParams?.get("session_id")

    if (status === "success") {
      toast({
        title: "Plată reușită",
        description: isParent
          ? "Abonamentul copilului va fi activat în câteva secunde."
          : "Abonamentul va fi activat în câteva secunde.",
      })
    } else if (status === "canceled") {
      toast({
        title: "Plata a fost anulată",
        description: "Poți relua comanda oricând.",
      })
    }

    if (!sessionId || !user) return
    if (syncingSessionId === sessionId) return
    if (status !== "success") return

    const syncSubscription = async () => {
      try {
        setSyncingSessionId(sessionId)
        const { data: sessionData } = await supabase.auth.getSession()
        const accessToken = sessionData.session?.access_token
        if (!accessToken) return

        const response = await fetch("/api/stripe/sync", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ session_id: sessionId }),
        })

        const payload = await response.json()
        if (!response.ok) {
          throw new Error(payload?.error || "Nu am putut sincroniza abonamentul.")
        }

        await refreshProfile()
        setAppliedPromo(null)
      } catch (error: unknown) {
        toast({
          title: "Sincronizare eșuată",
          description: error instanceof Error ? error.message : "Încearcă din nou.",
          variant: "destructive",
        })
      }
    }

    syncSubscription()
  }, [searchParams, toast, user, syncingSessionId, refreshProfile, isParent])

  const startCheckout = async (interval: PremiumBillingInterval = billingInterval) => {
    if (!user) {
      router.push("/login")
      return
    }
    if (isParent && !selectedChild) {
      router.push("/dashboard/parent")
      return
    }

    try {
      setCheckoutLoading(true)
      const { data: sessionData } = await supabase.auth.getSession()
      const accessToken = sessionData.session?.access_token
      if (!accessToken) {
        router.push("/login")
        return
      }

      const result = await startPremiumCheckout({
        accessToken,
        interval,
        promotionCodeId: appliedPromo?.promotionCodeId,
        shopCouponId: appliedPromo?.shopCouponId,
        campaign: checkoutCampaign(interval, appliedPromo),
        ...(isParent && selectedChild ? { childId: selectedChild.child_id } : {}),
      })

      if (!result.ok) {
        throw new Error(result.error)
      }

      if ("applied" in result && result.applied) {
        toast({
          title: "Reducerea a fost aplicată",
          description: "Abonamentul tău a fost actualizat cu premiul de la roată.",
        })
        await refreshProfile()
        return
      }

      if ("url" in result) {
        window.location.assign(result.url)
      }
    } catch (error: unknown) {
      toast({
        title: "Eroare la checkout",
        description: error instanceof Error ? error.message : "Încearcă din nou.",
        variant: "destructive",
      })
    } finally {
      setCheckoutLoading(false)
    }
  }

  const openBillingPortal = async () => {
    if (!user) {
      router.push("/login")
      return
    }

    try {
      setPortalLoading(true)
      const { data: sessionData } = await supabase.auth.getSession()
      const accessToken = sessionData.session?.access_token
      if (!accessToken) {
        router.push("/login")
        return
      }

      const response = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(
          isParent && selectedChild ? { childId: selectedChild.child_id } : {}
        ),
      })
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error || "Nu am putut deschide portalul.")
      }
      if (payload?.url) {
        window.location.assign(payload.url)
      } else {
        throw new Error("Portal URL lipsă.")
      }
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description: error instanceof Error ? error.message : "Încearcă din nou.",
        variant: "destructive",
      })
    } finally {
      setPortalLoading(false)
    }
  }

  const ctaLabel = (() => {
    if (isSuperPlan) return "În curând"
    if (isActionLoading) return "Se deschide..."
    if (parentNeedsChild) return "Conectează un copil"
    if (parentCannotAct) return "Are deja Premium"
    if (isPurchaseDisabled) return "Indisponibil momentan"
    if (appliedPromo?.isTrial) return "Începe 7 zile gratuite"
    if (appliedPromo?.source === "prize_wheel") return "Folosește premiul"
    if (appliedPromo?.source === "shop") return "Folosește cuponul din magazin"
    if (shouldManageInPortal && isCurrentPremium) {
      return isParent && selectedChild
        ? `Gestionează planul lui ${selectedChild.name}`
        : "Gestionează planul"
    }
    if (shouldManageInPortal) return "Upgrade din portal"
    if (isParent && selectedChild) return `Abonează-te acum pentru ${selectedChild.name}`
    return "Abonează-te acum"
  })()

  const handlePrimaryCta = async () => {
    if (isSuperPlan) return
    if (parentNeedsChild) {
      router.push("/dashboard/parent")
      return
    }
    if (isCtaDisabled) return
    if (appliedPromo?.source === "prize_wheel" || appliedPromo?.source === "shop") {
      await startCheckout()
      return
    }
    if (shouldManageInPortal) {
      await openBillingPortal()
      return
    }
    await startCheckout()
  }

  const handleClosePricing = () => {
    setMobileExitSheetOpen(false)
    router.push("/")
  }

  const handleCloseButtonClick = () => {
    const isMobileViewport =
      typeof window !== "undefined" && window.innerWidth < MOBILE_BREAKPOINT_PX

    if (isMobileViewport && subscriptionPlan !== "premium") {
      setMobileExitSheetOpen(true)
      return
    }

    handleClosePricing()
  }

  const handleMobileExitCheckout = async (interval: "month" | "year") => {
    setSelectedPlan("premium")
    if (appliedPromo?.lockedInterval && appliedPromo.lockedInterval !== interval) {
      await startCheckout(appliedPromo.lockedInterval)
      return
    }
    if (appliedPromo?.source === "prize_wheel" || appliedPromo?.source === "shop") {
      await startCheckout(appliedPromo.lockedInterval ?? interval)
      return
    }
    if (shouldManageInPortal) {
      await openBillingPortal()
      return
    }
    await startCheckout(interval)
  }

  const selectInterval = (interval: Extract<PremiumBillingInterval, "month" | "year">) => {
    if (appliedPromo?.lockedInterval && appliedPromo.lockedInterval !== interval) return
    setBillingInterval(interval)
    tiktokPixel.trackCustomizeProduct(
      premiumCommerceParams(interval, {
        value: appliedPromo
          ? computeDiscountedPrice(getPremiumPriceRon(interval), appliedPromo)
          : getCampaignPriceRon(interval),
        campaign: checkoutCampaign(interval, appliedPromo),
      }),
    )
  }

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-white text-gray-900 lg:h-dvh lg:overflow-y-auto">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[min(72vh,640px)] bg-[linear-gradient(180deg,#efe4ff_0%,#f5e8f8_18%,#fde8f4_34%,#fff0e8_48%,rgba(255,255,255,0.55)_62%,rgba(255,255,255,0.88)_76%,#ffffff_92%)]"
      />

      <p className="absolute left-4 top-[max(0.85rem,env(safe-area-inset-top))] z-30 text-xl font-black tracking-tight text-gray-900 sm:left-6 sm:text-2xl lg:top-5">
        PLANCK
      </p>
      <button
        type="button"
        onClick={handleCloseButtonClick}
        className="absolute right-3 top-[max(0.65rem,env(safe-area-inset-top))] z-30 p-2 text-gray-800/55 transition hover:text-gray-900 lg:right-5 lg:top-5 lg:text-gray-400 lg:hover:text-gray-700"
        aria-label="Înapoi acasă"
        title="Înapoi acasă"
      >
        <X className="h-5 w-5" strokeWidth={1.75} strokeLinecap="round" />
      </button>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center px-4 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))] lg:min-h-dvh lg:justify-center lg:px-6 lg:py-3">
        <Image
          src="/streak-icon.png"
          alt=""
          width={160}
          height={160}
          priority
          className="h-16 w-16 object-contain sm:h-[4.5rem] sm:w-[4.5rem]"
        />
        {blackFriday ? (
          <span className="mt-2 inline-flex items-center rounded-full bg-gradient-to-r from-[#f7b4e0] to-[#ffe08a] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#5c2d4a]">
            Black Friday
          </span>
        ) : null}

        <h1 className="mt-4 text-center text-[1.7rem] font-black leading-tight tracking-tight text-gray-900 sm:text-4xl">
          Deblochează experiența completă PLANCK
        </h1>
        <p className="mt-2 max-w-md text-center text-sm text-gray-600 sm:text-base">
          Premium îți dă învățare nelimitată, tutor personalizat și mai mult.
        </p>

        <div
          role="tablist"
          aria-label="Perioadă de facturare"
          className="mt-5 flex items-end justify-center gap-10 border-b border-gray-200/80 sm:gap-12"
        >
          {INTERVAL_OPTIONS.map((option) => {
            const isActive = billingInterval === option.id
            const isLockedOut = Boolean(
              appliedPromo?.lockedInterval && appliedPromo.lockedInterval !== option.id,
            )
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                disabled={isLockedOut}
                onClick={() => selectInterval(option.id)}
                className={cn(
                  "relative flex items-center gap-2.5 px-1 pb-3.5 text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:text-[1.0625rem]",
                  isActive ? "text-gray-900" : "text-gray-400 hover:text-gray-600",
                )}
              >
                {option.label}
                {option.id === "year" ? (
                  <span className="rounded-full bg-[#EBE8FF] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#5B47D6] sm:text-xs">
                    Redus {PREMIUM_YEARLY_SAVE_PERCENT}%
                  </span>
                ) : null}
                {isActive ? (
                  <motion.span
                    layoutId="billing-tab-underline"
                    className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-[#5B47D6]"
                    transition={SPRING}
                  />
                ) : null}
              </button>
            )
          })}
        </div>

        <div className="mt-6 grid w-full grid-cols-1 items-stretch gap-4 sm:grid-cols-2">
          <motion.button
            type="button"
            onClick={() => setSelectedPlan("premium")}
            aria-pressed={selectedPlan === "premium"}
            animate={{ scale: selectedPlan === "premium" ? 1 : 0.985 }}
            transition={SPRING}
            className="relative h-full text-left"
          >
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute -inset-px rounded-[22px]",
                selectedPlan === "premium"
                  ? "bg-gradient-to-r from-[#8b7cff] via-[#e38ad8] to-[#f6c15b]"
                  : "bg-[#f0e6d8]",
              )}
            />
            <span className="relative m-[2px] flex h-[calc(100%-4px)] flex-col items-center justify-center rounded-[20px] bg-white px-5 py-6 text-center">
              <span className="text-lg font-bold tracking-tight text-gray-900">PLANCK PREMIUM</span>
              <span className="mt-3 flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1">
                {showStrike ? (
                  <span className="text-sm text-gray-400 line-through tabular-nums">
                    {strikeRon.toLocaleString("ro-RO")}
                  </span>
                ) : null}
                <span className="text-3xl font-black tabular-nums tracking-tight text-gray-900">
                  <AnimatedPrice value={displayPriceRon} />
                </span>
                <span className="text-sm font-medium text-gray-500">RON{periodLabel}</span>
              </span>
              {showBlackFriday ? (
                <>
                  <span className="mt-2 text-sm font-semibold text-[#9a3412]">Ofertă Black Friday</span>
                  <span className="mt-0.5 text-xs text-gray-500">
                    prima lună, apoi {PREMIUM_MONTHLY_RON} RON/lună
                  </span>
                </>
              ) : null}
              {appliedPromo ? (
                <span className="mt-2 text-xs font-semibold text-[#16a34a]">
                  {appliedPromo.isTrial
                    ? "7 zile gratuite"
                    : appliedPromo.source === "black_friday"
                      ? "Cod acceptat pentru Black Friday"
                      : `cod ${appliedPromo.code} aplicat`}
                </span>
              ) : null}
              {isYear1LeuWheelPromo(appliedPromo) ? (
                <span className="mt-1 text-xs text-gray-500">Plătești prețul premiului, azi.</span>
              ) : null}
              {isCurrentPremium && selectedPlan === "premium" ? (
                <span className="mt-2 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                  Planul tău
                </span>
              ) : null}
            </span>
          </motion.button>

          <motion.button
            type="button"
            onClick={() => setSelectedPlan("super")}
            aria-pressed={selectedPlan === "super"}
            animate={{ scale: selectedPlan === "super" ? 1 : 0.985 }}
            transition={SPRING}
            className="relative h-full text-left"
          >
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute -inset-px rounded-[22px]",
                selectedPlan === "super"
                  ? "bg-gradient-to-r from-[#8b7cff] via-[#e38ad8] to-[#f6c15b]"
                  : "bg-[#f0e6d8]",
              )}
            />
            <span className="relative m-[2px] flex h-[calc(100%-4px)] flex-col justify-center rounded-[20px] bg-white px-5 py-6">
              <span className="text-center text-lg font-bold tracking-tight text-gray-900">
                SUPER PLANCK
              </span>
              <ul className="mt-3 space-y-2">
                {SUPER_PLANCK_BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2 text-left text-sm text-gray-700">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EBE8FF]">
                      <Check className="h-2.5 w-2.5 text-[#5B47D6]" strokeWidth={3} aria-hidden />
                    </span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </span>
          </motion.button>
        </div>

        <p className="mt-4 max-w-xl text-center text-xs leading-relaxed text-gray-500">
          {billingNote(billingInterval, appliedPromo)}
        </p>

        <div className="mt-3 w-full max-w-md">
          <PricingCreatorCodeCard
            appliedPromo={appliedPromo}
            onApply={(promo) => {
              setAppliedPromo(promo)
              setSelectedPlan("premium")
              if (promo.lockedInterval) setBillingInterval(promo.lockedInterval)
            }}
            onClear={() => setAppliedPromo(null)}
          />
        </div>

        <button
          type="button"
          onClick={() => void handlePrimaryCta()}
          disabled={isCtaDisabled}
          className={cn(
            "mt-4 inline-flex min-h-12 w-full max-w-xs items-center justify-center rounded-full bg-[#383838] px-8 text-base font-semibold text-white shadow-[0_4px_0_#1c1c1c]",
            isCtaDisabled
              ? "cursor-not-allowed opacity-60"
              : "dashboard-start-glow transition-[transform,box-shadow] hover:translate-y-1 hover:shadow-[0_1px_0_#1c1c1c] active:translate-y-1 active:shadow-[0_1px_0_#1c1c1c]",
          )}
          style={
            !isCtaDisabled
              ? ({ "--start-glow-tint": "rgba(255, 255, 255, 0.55)" } as CSSProperties)
              : undefined
          }
        >
          <span className="relative z-[1] inline-flex items-center justify-center gap-2">
            {isActionLoading && !isSuperPlan ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Se deschide...
              </>
            ) : (
              ctaLabel
            )}
          </span>
        </button>
      </div>

      <PricingMobileExitSheet
        isOpen={mobileExitSheetOpen}
        isCheckoutLoading={checkoutLoading || portalLoading}
        isCheckoutDisabled={isPurchaseDisabled}
        onCheckout={handleMobileExitCheckout}
        onDismiss={handleClosePricing}
      />
    </div>
  )
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-white">
          <Loader2 className="h-8 w-8 animate-spin text-[#7C5CFC]" />
        </div>
      }
    >
      <PricingPageContent />
    </Suspense>
  )
}
