"use client"

import posthog from "posthog-js"
import { CookieManager } from "@/lib/cookie-management"
import { attributionAsProperties, persistFirstTouchAttribution } from "@/lib/attribution"

const key = process.env.NEXT_PUBLIC_PLANCK_POSTHOG_KEY
const host = process.env.NEXT_PUBLIC_PLANCK_POSTHOG_HOST
let initialized = false
let ready = false
let identity: string | null = null
const pending: Array<[string, Record<string, unknown>]> = []

export function canUsePosthog(): boolean {
  return typeof window !== "undefined" && process.env.NODE_ENV === "production" &&
    (!process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.NEXT_PUBLIC_VERCEL_ENV === "production") &&
    Boolean(key && host) && CookieManager.getInstance().hasAnalyticsConsent()
}

// Avoid sending callback codes, checkout IDs, invite links or paths to private boards.
function safePath(path: string) {
  return path.split(/[?#]/)[0].replace(/(\/(?:auth|invite|reset-password|sketch\/board))\/.*/, "$1/:private")
    .replace(/\/[\da-f-]{32,}(?=\/|$)/gi, "/:id")
}

function cleanProperties(props: Record<string, unknown>, projectToken?: string) {
  for (const [k, v] of Object.entries(props)) {
    // PostHog transports the public project token in the top-level properties.
    if (k === "token" && projectToken && v === projectToken) continue
    if (/^(email|phone|name|password|(?:.*_)?token|gclid|fbclid|ttclid|\$title)$/i.test(k)) delete props[k]
    else if (typeof v === "string" && /url|referrer|pathname|landing_page|^path$|destination/i.test(k)) {
      props[k] = safePath(v)
    } else if (v && typeof v === "object" && !Array.isArray(v)) cleanProperties(v as Record<string, unknown>)
  }
}

export function optInPosthog() {
  if (!canUsePosthog() || !key || !host) return
  try {
    if (!initialized) {
      posthog.init(key, {
        api_host: host,
        ui_host: host.replace(".i.posthog.com", ".posthog.com"),
        person_profiles: "identified_only",
        autocapture: false,
        save_campaign_params: false,
        save_referrer: false,
        capture_pageview: false,
        capture_pageleave: true,
        capture_performance: false,
        persistence: "localStorage+cookie",
        disable_session_recording: true,
        disable_surveys: true,
        before_send: event => {
          if (!event || !canUsePosthog()) return null
          cleanProperties(event.properties, key)
          if (event.$set) cleanProperties(event.$set)
          if (event.$set_once) cleanProperties(event.$set_once)
          return event
        },
      })
      initialized = true
    }
    if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing()
  } catch { /* Analytics must never interrupt registration or checkout. */ }
}

export function optOutPosthog() {
  pending.length = 0
  ready = false
  identity = null
  if (typeof document !== "undefined") document.cookie = "planck_attribution=; Path=/; Max-Age=0; SameSite=Lax"
  if (initialized && !posthog.has_opted_out_capturing()) posthog.opt_out_capturing()
}

export function syncPosthogUser(userId: string | null, userType: string, plan: string) {
  optInPosthog()
  if (!initialized || !canUsePosthog()) return
  try {
    // Includes logout in another tab followed by a full reload.
    if ((identity && identity !== userId) ||
        (posthog.get_property("$user_id") && posthog.get_distinct_id() !== userId)) posthog.reset()
    if (userId && identity !== userId) posthog.identify(userId)
    identity = userId
    posthog.register({
      ...attributionAsProperties(persistFirstTouchAttribution()),
      user_type: userId ? userType : "guest",
      subscription_plan: userId ? plan : "guest",
      tracking_version: 2,
    })
    ready = true
    for (const [event, properties] of pending.splice(0)) capturePosthogEvent(event, properties)
  } catch { /* Browser storage can be blocked. */ }
}

export function capturePosthogEvent(event: string, properties: Record<string, unknown> = {}) {
  if (!canUsePosthog()) return
  // Child effects run before AnalyticsProvider. Buffer only after consent.
  if (!ready) {
    if (pending.length < 50) pending.push([event, properties])
    return
  }
  try {
    posthog.capture(event, properties, event === "onboarding_abandoned" ? { transport: "sendBeacon", send_instantly: true } : undefined)
  } catch { /* A capture failure must never block the product. */ }
}
