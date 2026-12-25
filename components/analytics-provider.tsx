"use client"

import { guestRoute } from "@/lib/guest-mode"
import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"

import { createClient } from "@/lib/supabase/client"
import { useAuth } from "@/components/auth-provider"
import { useAnalytics } from "@/lib/analytics"
import { useCookieManager } from "@/lib/cookie-management"
import { landingKey, trackFunnelEvent } from "@/lib/funnel-analytics"
import { persistMetaClickId, metaPixel } from "@/lib/meta-pixel"
import { capturePosthogEvent, optOutPosthog, syncPosthogUser } from "@/lib/posthog-client"
import { persistTikTokClickId, tiktokPixel } from "@/lib/tiktok-pixel"

const viewedActivation = new Set<string>()

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const analytics = useAnalytics()
  const cookieManager = useCookieManager()
  const { user, userType, loading, subscriptionPlan } = useAuth()
  // Mirror explicit account-level withdrawals so subsequent Stripe renewals stop too.
  const consent = cookieManager.preferences?.analytics
  const previous = useRef<{ id: string; consent?: boolean } | null>(null)
  useEffect(() => {
    if (loading || !user) return
    const before = previous.current
    previous.current = { id: user.id, consent }
    const changed = before?.id === user.id && before.consent !== consent
    const revoked = user.user_metadata.analytics_revoked === true
    if (!changed && (consent !== false || revoked)) return
    void createClient().auth.updateUser({ data: { analytics_revoked: !consent } })
      .then(({ error }) => { if (error) console.warn("Analytics preference sync failed") })
      .catch(() => console.warn("Analytics preference sync failed"))
  }, [loading, user?.id, consent])

  const lastPath = useRef<string | null>(null)

  useEffect(() => {
    if (!cookieManager.hasAnalyticsConsent) {
      optOutPosthog()
      lastPath.current = null
      viewedActivation.clear()
      return
    }
    if (loading) return
    syncPosthogUser(user?.id ?? null, userType, subscriptionPlan)
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    trackFunnelEvent("$pageview", { path: pathname })
    if (!user && guestRoute(pathname)) capturePosthogEvent("guest_content_viewed", { section: pathname.split("/")[1] })
    const landing = landingKey(pathname)
    if (landing) trackFunnelEvent("landing_viewed", { page: landing })
    if (pathname === "/rezerva") trackFunnelEvent("premium_offer_viewed", { placement: "reservation" })
    if (pathname === "/dashboard") trackFunnelEvent("dashboard_viewed")
    if (pathname === "/insight" || pathname.startsWith("/insight/")) trackFunnelEvent("insight_viewed")
    if (pathname === "/pricing" || pathname.startsWith("/pricing/")) {
      trackFunnelEvent("pricing_viewed")
      trackFunnelEvent("premium_offer_viewed", { placement: "pricing" })
    }
    const checkout = new URLSearchParams(location.search).get("checkout")
    if (checkout === "success") trackFunnelEvent("checkout_returned")
    if (checkout === "canceled") trackFunnelEvent("checkout_canceled")
  }, [cookieManager.hasAnalyticsConsent, loading, pathname, user?.id, userType, subscriptionPlan])

  useEffect(() => {
    let cancelled = false

    const syncAnalytics = async () => {
      if (typeof window === "undefined" || !cookieManager.hasAnalyticsConsent) {
        return
      }

      await analytics.initialize()

      if (!cancelled) {
        analytics.trackPageView(window.location.href, document.title)
      }
    }

    syncAnalytics().catch(console.error)

    return () => {
      cancelled = true
    }
  }, [pathname, cookieManager.hasAnalyticsConsent, analytics])

  useEffect(() => {
    if (process.env.NODE_ENV === "development") return
    if (typeof window === "undefined" || !cookieManager.hasMarketingConsent) {
      return
    }

    const syncMarketingPixels = async () => {
      persistTikTokClickId()
      persistMetaClickId()
      tiktokPixel.initialize()
      metaPixel.initialize()
      await tiktokPixel.identify({
        email: user?.email,
        phone: user?.phone,
        externalId: user?.id,
      })
      metaPixel.identify({
        email: user?.email,
        phone: user?.phone,
        externalId: user?.id,
      })
      tiktokPixel.page()
      metaPixel.page()
      tiktokPixel.trackViewContentForPath(window.location.pathname)
      metaPixel.trackViewContentForPath(window.location.pathname)

      if (user?.email_confirmed_at) {
        tiktokPixel.trackApplicationApproval("account", "Cont Planck confirmat", user.id)
      }

      const params = new URLSearchParams(window.location.search)
      if (params.get("checkout") === "success") {
        const sessionId = params.get("session_id")
        tiktokPixel.trackCheckoutSuccess(sessionId, params.get("trial") === "1")
        metaPixel.trackCheckoutSuccess(sessionId, params.get("trial") === "1")
      }
    }

    void syncMarketingPixels()
  }, [pathname, cookieManager.hasMarketingConsent, user?.id, user?.email, user?.phone])

  useEffect(() => {
    if (!cookieManager.hasAnalyticsConsent || loading) return
    if (!user && pathname === "/" && !viewedActivation.has("homepage")) {
      viewedActivation.add("homepage")
      trackFunnelEvent("homepage_view", { variant: "physics" })
    }
    if (!user) return
    const days = Math.floor((Date.now() - Date.parse(user.created_at)) / 86_400_000)
    if (days === 7 && !viewedActivation.has("day7:" + user.id)) {
      viewedActivation.add("day7:" + user.id)
      trackFunnelEvent("return_day_7", { $insert_id: "day7:" + user.id })
    }
  }, [cookieManager.hasAnalyticsConsent, loading, user, pathname])

  return <>{children}</>
}
