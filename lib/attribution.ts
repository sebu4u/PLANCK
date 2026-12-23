"use client"

export const ATTRIBUTION_COOKIE = "planck_attribution"
const ATTRIBUTION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const
const CLICK_ID_KEYS = ["gclid", "fbclid", "ttclid"] as const

export type Attribution = {
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  utm_content?: string
  utm_term?: string
  gclid?: string
  fbclid?: string
  ttclid?: string
  landing_page?: string
  referrer?: string
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null
  const prefix = `${name}=`
  const match = document.cookie.split("; ").find((part) => part.startsWith(prefix))
  if (!match) return null
  return decodeURIComponent(match.slice(prefix.length))
}

function writeCookie(name: string, value: string): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${ATTRIBUTION_MAX_AGE_SECONDS}; SameSite=Lax`
}

export function readAttribution(): Attribution | null {
  try {
    const raw = readCookie(ATTRIBUTION_COOKIE)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Attribution
    return parsed && typeof parsed === "object" ? parsed : null
  } catch {
    return null
  }
}

export function persistFirstTouchAttribution(): Attribution | null {
  if (typeof window === "undefined") return null

  const existing = readAttribution()
  if (existing) return existing

  const params = new URLSearchParams(window.location.search)
  const attribution: Attribution = {}

  for (const key of UTM_KEYS) {
    const value = params.get(key)?.trim()
    if (value && !value.includes("@")) attribution[key] = value.slice(0, 120)
  }
  for (const key of CLICK_ID_KEYS) {
    const value = params.get(key)?.trim()
    if (value) attribution[key] = "present"
  }

  attribution.landing_page = window.location.pathname || "/"
  const referrer = document.referrer?.trim()
  if (referrer) attribution.referrer = new URL(referrer).hostname

  writeCookie(ATTRIBUTION_COOKIE, JSON.stringify(attribution))
  return attribution
}

export function attributionAsProperties(attribution: Attribution | null): Record<string, string> {
  const source = attribution ?? {}
  let referrer = source.referrer
  if (referrer?.includes("/")) {
    try { referrer = new URL(referrer).hostname } catch { referrer = undefined }
  }
  const campaign: Record<string, string> = {}
  for (const key of UTM_KEYS) {
    const value = source[key]
    if (value && !value.includes("@")) campaign[key] = value.slice(0, 120)
  }
  const channel = source.gclid ? "google" : source.ttclid ? "tiktok" : source.fbclid ? "meta" : referrer
  return {
    ...campaign,
    acquisition_source: campaign.utm_source?.toLowerCase() || channel || "direct",
    ...(source.landing_page && { landing_page: source.landing_page }),
  }
}
