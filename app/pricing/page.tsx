"use client"

import React, { type CSSProperties, Suspense, useEffect, useState } from "react"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { Check, Loader2, X } from "lucide-react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { supabase } from "@/lib/supabaseClient"
import { useAuth } from "@/components/auth-provider"
import { useToast } from "@/hooks/use-toast"
import { canPurchaseSubscriptions } from "@/lib/access-config"
import type { ChildBillingSnapshot } from "@/lib/parent/billing-types"
import { loginPath } from "@/lib/auth-next"
import { christmasOpen } from "@/lib/christmas"
import { PremiumComparison } from "@/components/pricing/premium-comparison"
import { PricingMobileExitSheet } from "@/components/pricing/pricing-mobile-exit-sheet"
import {
  PricingCreatorCodeCard,
  type AppliedPromo,
} from "@/components/pricing/pricing-creator-code-card"
import {
  getPremiumPeriodLabel,
  getPremiumPriceRon,
  PREMIUM_MONTHLY_RON,
  PREMIUM_MONTHLY_SAVINGS_RON,
  PREMIUM_MONTHLY_VS_WEEKLY_SAVE_PERCENT,
  PREMIUM_YEARLY_RON,
  PREMIUM_YEARLY_FULL_RON,
  PREMIUM_YEARLY_SAVE_PERCENT,
  type PremiumBillingInterval,
} from "@/components/pricing/premium-pricing"
import { isBlackFridayActive } from "@/lib/black-friday-discount"
import { isEarlybirdActive } from "@/lib/landing-earlybird"
import { getCampaignPriceRon, getPricingCampaign } from "@/lib/pricing-campaign"
import { startPremiumCheckout } from "@/lib/stripe-checkout-client"
import { premiumCommerceParams, tiktokPixel } from "@/lib/tiktok-pixel"
import { isPrizeWheelCouponExpired } from "@/lib/prize-wheel/expiry"

const MOBILE_BREAKPOINT_PX = 768

const SPRING = { type: "spring" as const, bounce: 0.2, visualDuration: 0.35 }

const INTERVAL_OPTIONS: Array<{ id: PremiumBillingInterval; label: string }> = [
  { id: "week", label: "Săptămânal" },
  { id: "month", label: "Lunar" },
  { id: "year", label: "Anual" },
]

type ParentPricingChild = {
  child_id: string
  name: string
  billing: ChildBillingSnapshot
}

function computeDiscountedPrice(priceRon: number, promo: AppliedPromo | null): number {
  if (!promo) return priceRon
  if (promo.isTrial) return priceRon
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

function PricingPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, subscriptionPlan, refreshProfile, isParent } = useAuth()
  const { toast } = useToast()
  const [billingInterval, setBillingInterval] = useState<PremiumBillingInterval>(() => {
    const interval = searchParams.get("interval")
    return interval === "week" || interval === "year" ? interval : "month"
  })
  const [usedTrialFor, setUsedTrialFor] = useState<string | null>(null)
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
  const beneficiary = selectedChild?.child_id ?? user?.id
  const trialUsed = !!beneficiary && usedTrialFor === beneficiary
  const showTrial = !trialUsed && !shouldManageInPortal && !isPurchaseDisabled
  const isCtaDisabled =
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
  const priceLabel = `${displayPriceRon.toLocaleString("ro-RO", { maximumFractionDigits: 2 })} lei${periodLabel}`
  const checkoutSummary = showTrial
    ? `0 lei azi · Reînnoire la ${priceLabel}`
    : trialUsed ? `Trial folosit. Plătești acum ${priceLabel}.` : ""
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
        title: "Abonament confirmat",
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
      router.push(loginPath(`/pricing?interval=${billingInterval}`))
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
        router.push(loginPath(`/pricing?interval=${billingInterval}`))
        return
      }

      const result = await startPremiumCheckout({
        accessToken,
        interval,
        confirmPaidRenewal: trialUsed,
        cancelPath: `/pricing?interval=${interval}`,
        promotionCodeId: appliedPromo?.promotionCodeId,
        shopCouponId: appliedPromo?.shopCouponId,
        campaign: checkoutCampaign(interval, appliedPromo),
        ...(isParent && selectedChild ? { childId: selectedChild.child_id } : {}),
      })

      if (!result.ok) {
        if (result.code === "TRIAL_USED" && beneficiary) {
          setUsedTrialFor(beneficiary)
          setMobileExitSheetOpen(false)
          return
        }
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
      router.push(loginPath(`/pricing?interval=${billingInterval}`))
      return
    }

    try {
      setPortalLoading(true)
      const { data: sessionData } = await supabase.auth.getSession()
      const accessToken = sessionData.session?.access_token
      if (!accessToken) {
        router.push(loginPath(`/pricing?interval=${billingInterval}`))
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
    if (isActionLoading) return "Se deschide..."
    if (parentNeedsChild) return "Conectează un copil"
    if (parentCannotAct) return "Are deja Premium"
    if (isPurchaseDisabled) return "Indisponibil momentan"
    if (showTrial) return "Începe 7 zile gratuit"
    if (trialUsed) return "Continuă la plată"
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

    if (isMobileViewport && showTrial && !appliedPromo) {
      setMobileExitSheetOpen(true)
      return
    }

    handleClosePricing()
  }

  const selectInterval = (interval: PremiumBillingInterval) => {
    if (isActionLoading || (appliedPromo?.lockedInterval && appliedPromo.lockedInterval !== interval)) return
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

      <div className="relative z-10 mx-auto flex w-full max-w-3xl lg:max-w-5xl flex-col items-center px-4 pb-[calc(9rem+env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] md:pb-8 lg:min-h-dvh lg:justify-center lg:px-6 lg:py-3">
        <Image
          src="/streak-icon.png"
          alt=""
          width={160}
          height={160}
          priority
          className="h-14 w-14 object-contain"
        />
        {blackFriday ? (
          <span className="mt-2 inline-flex items-center rounded-full bg-gradient-to-r from-[#f7b4e0] to-[#ffe08a] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#5c2d4a]">
            Black Friday
          </span>
        ) : null}

        <h1 className="mt-1 text-balance text-center text-[1.55rem] font-black leading-tight tracking-tight text-gray-900 sm:text-4xl">
          {showTrial ? "Încearcă Premium gratuit 7 zile" : "PLANCK Premium"}
        </h1>
        <p className="mt-1 max-w-xl text-center text-sm text-gray-600 sm:text-base">
          Lecții nelimitate pentru BAC la fizică.
        </p>

        {!isParent && christmasOpen() && (
          <a href="/cadou" className="mt-4 flex items-center gap-3 rounded-2xl bg-[#fff1ed] px-5 py-3 text-sm text-[#90213a] hover:bg-rose-100">
            <Image src="/dashboard-trial-gift.svg" alt="" width={46} height={42} />
            <span><strong>Dăruiește progres →</strong><br />Premium lunar la 59 lei + o lună cadou pentru un prieten.</span>
          </a>
        )}
        <PremiumComparison />

        {isParent && parentChildren.length > 0 && (
          <label className="mt-4 flex max-w-full items-center gap-2 text-sm font-medium">
            Pentru
            <select className="min-w-0 rounded-xl border bg-white px-3 py-2"
              value={selectedChild?.child_id} disabled={isActionLoading}
              onChange={(event) => setSelectedChildId(event.target.value)}>
              {parentChildren.map(child => <option key={child.child_id} value={child.child_id}>{child.name}</option>)}
            </select>
          </label>
        )}

        <div
          role="group"
          aria-label="Perioadă de facturare"
          className="mt-4 grid w-full max-w-lg grid-cols-3 border-b border-gray-200/80 md:mt-6 md:max-w-none md:gap-4 md:border-0"
        >
          {INTERVAL_OPTIONS.map((option) => {
            const isActive = billingInterval === option.id
            const price = isActive ? displayPriceRon : getCampaignPriceRon(option.id)
            const detail = option.id === "month"
              ? `Economisești ≈${PREMIUM_MONTHLY_VS_WEEKLY_SAVE_PERCENT}%`
              : option.id === "year"
                ? `${(price / 12).toLocaleString("ro-RO", { maximumFractionDigits: 2 })} lei/lună în medie`
                : "Plată la fiecare 7 zile"
            const isLockedOut = Boolean(
              appliedPromo?.lockedInterval && appliedPromo.lockedInterval !== option.id,
            )
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                disabled={isLockedOut || isActionLoading}
                onClick={() => selectInterval(option.id)}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 pb-2 pt-1 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:text-base",
                  "md:rounded-[22px] md:border-2 md:bg-white md:px-2 md:py-5 md:text-gray-900 md:enabled:hover:border-[#ab9df7]",
                  isActive
                    ? "text-gray-900 md:border-[#6952de] md:bg-[#faf9ff] md:enabled:hover:border-[#6952de]"
                    : "text-gray-500 hover:text-gray-700 md:border-gray-200",
                )}
              >
                <span aria-hidden className={cn(
                  "absolute right-3 top-3 hidden size-5 items-center justify-center rounded-full border md:flex",
                  isActive ? "border-[#6952de] bg-[#6952de] text-white" : "border-gray-300",
                )}>
                  {isActive && <Check size={13} strokeWidth={3} />}
                </span>
                <span className="hidden text-[10px] font-bold tracking-widest text-gray-500 md:block">PREMIUM</span>
                <span className="md:text-lg md:font-bold">{option.label}</span>
                <span className="hidden text-3xl font-black tracking-tight tabular-nums md:block">
                  {price.toLocaleString("ro-RO", { maximumFractionDigits: 2 })} <span className="text-sm font-semibold">lei</span>
                </span>
                <span className={cn("mt-1 hidden rounded-full px-2 py-1 text-xs md:block",
                  option.id === "month" ? "bg-[#EBE8FF] font-bold text-[#5B47D6]" : "text-gray-500")}>
                  {detail}
                </span>
                <span className={cn("rounded-full px-2 py-0.5 text-xs tabular-nums sm:text-sm md:hidden",
                  option.id === "month" && "bg-[#EBE8FF] font-bold text-[#5B47D6]")}>
                  {getCampaignPriceRon(option.id)} lei
                  {option.id === "month" && !appliedPromo && !getPricingCampaign("month") && (
                    <span className="ml-1 hidden sm:inline">· −{PREMIUM_MONTHLY_VS_WEEKLY_SAVE_PERCENT}%</span>
                  )}
                </span>
                {isActive ? (
                  <motion.span
                    layoutId="billing-tab-underline"
                    className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-[#5B47D6] md:hidden"
                    transition={SPRING}
                  />
                ) : null}
              </button>
            )
          })}
        </div>

        <p className="mt-2 text-center text-xs font-medium leading-relaxed text-[#523bc8] sm:text-sm">
          {billingInterval === "year" ? (
            <><strong>Economisești {PREMIUM_YEARLY_FULL_RON - PREMIUM_YEARLY_RON} lei</strong> față de 12 plăți lunare (≈{PREMIUM_YEARLY_SAVE_PERCENT}%).</>
          ) : (
            <><strong>Cu planul lunar economisești {PREMIUM_MONTHLY_SAVINGS_RON} lei (≈{PREMIUM_MONTHLY_VS_WEEKLY_SAVE_PERCENT}%)</strong>
              <span className="block text-xs text-gray-600">12 plăți lunare în loc de 52 de plăți săptămânale</span></>
          )}
        </p>

        <div className="mt-4 w-full max-w-md md:hidden">
          <div className="relative h-full text-left">
            <span aria-hidden className="pointer-events-none absolute -inset-px rounded-[22px] bg-gradient-to-r from-[#8b7cff] via-[#e38ad8] to-[#f6c15b]" />
            <span className="relative m-[2px] flex h-[calc(100%-4px)] flex-col items-center justify-center rounded-[20px] bg-white px-4 py-4 text-center">
              <span className="text-lg font-bold tracking-tight text-gray-900">PLANCK PREMIUM</span>
              <span className="mt-3 flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1">
                {showStrike ? (
                  <span className="text-sm text-gray-400 line-through tabular-nums">
                    {strikeRon.toLocaleString("ro-RO")}
                  </span>
                ) : null}
                <span className="text-3xl font-black tabular-nums tracking-tight text-gray-900">
                  <motion.span key={displayPriceRon} initial={{ opacity: 0.6 }} animate={{ opacity: 1 }}>
                    {displayPriceRon.toLocaleString("ro-RO", { maximumFractionDigits: 2 })}
                  </motion.span>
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
              {isCurrentPremium ? (
                <span className="mt-2 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                  Premium activ
                </span>
              ) : null}
            </span>
          </div>
        </div>

        <p className="mt-3 max-w-xl text-center text-xs leading-relaxed text-gray-500">
          {showTrial && "Adaugi cardul în Stripe. Anulează în primele 7 zile ca să nu plătești. "}
          {displayPriceRon < listPriceRon && `Preț standard după reducere: ${listPriceRon} lei${periodLabel}. `}
          {!showTrial && "Reînnoire automată. Poți anula oricând din cont."}
        </p>

        <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 border-t border-gray-100 bg-white/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(40,25,70,0.06)] backdrop-blur-md md:static md:mt-3 md:w-full md:border-0 md:bg-transparent md:p-0 md:shadow-none">
          <p aria-live="polite" className="text-center text-[13px] font-semibold text-gray-800 empty:hidden">{checkoutSummary}</p>
          <button
            type="button"
            onClick={() => void handlePrimaryCta()}
            disabled={isCtaDisabled}
            className={cn(
              "inline-flex min-h-12 w-full max-w-md md:max-w-xs items-center justify-center rounded-full bg-[#383838] px-8 text-base font-semibold text-white shadow-[0_4px_0_#1c1c1c]",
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
              {isActionLoading ? (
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

        <div className="mt-3 w-full max-w-md">
          <PricingCreatorCodeCard
            appliedPromo={appliedPromo}
            onApply={(promo) => {
              setAppliedPromo(promo)
              if (promo.lockedInterval) setBillingInterval(promo.lockedInterval)
            }}
            onClear={() => setAppliedPromo(null)}
          />
        </div>
      </div>

      <PricingMobileExitSheet
        isOpen={mobileExitSheetOpen}
        isCheckoutLoading={checkoutLoading || portalLoading}
        isCheckoutDisabled={isPurchaseDisabled}
        selectedInterval={billingInterval}
        onSelect={selectInterval}
        onCheckout={handlePrimaryCta}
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
