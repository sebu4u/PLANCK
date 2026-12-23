"use client"

import { trackFunnelEvent } from "@/lib/funnel-analytics"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { useOnboardingFunnel } from "@/hooks/use-onboarding-funnel"
import { getPostOnboardingDiscountStorageKey } from "@/hooks/use-post-onboarding-discount-window"
import { signUpWithEmailPassword } from "@/lib/onboarding-email-signup"
import { clearGuestDemo, consumePostOnboardingRedirect, getDashboardPathForUserType } from "@/lib/onboarding"
import { canPurchaseSubscriptions } from "@/lib/access-config"
import { firstWeek, stepNames, type Answers } from "@/lib/physics-onboarding"
import { startPremiumCheckout } from "@/lib/stripe-checkout-client"
import { trialSession } from "@/lib/dashboard-trial-session"
import { finalizeStudentOnboarding } from "@/lib/student-onboarding-complete"
import { supabase } from "@/lib/supabaseClient"
import { tiktokPixel } from "@/lib/tiktok-pixel"
import { metaPixel } from "@/lib/meta-pixel"
import type { OAuthPopupResult } from "@/lib/oauth-popup"

export const draftKey = "planck_physics_onboarding_v1"

function clearDraft() {
  try {
    sessionStorage.removeItem(draftKey)
    localStorage.removeItem("planck_register_onboarding")
    localStorage.removeItem("planck_onboarding_after_oauth")
    clearGuestDemo()
    consumePostOnboardingRedirect()
  } catch { /* Storage is optional. */ }
}

export function useStudentEnrollment(a: Answers, step: number, freeSignup: boolean, gift = false) {
  const router = useRouter()
  const { user, loading, profile, profileSyncedUserId, needsOnboarding, userType, refreshProfile, subscriptionPlan } = useAuth()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState<"google" | "email" | "saving" | null>(null)
  const [intent, setIntent] = useState<"free" | "trial" | null>(null)
  const method = useRef<"email" | "google" | null>(null)
  const registered = useRef(false)
  function startSignup(provider: "email" | "google") {
    method.current = provider
    trackFunnelEvent("signup_started", { method: provider, trial: !freeSignup })
    setError("")
    setBusy(provider)
  }
  const saving = useRef(false)
  const completed = useRef(false)
  const ready = !loading && (!user || profileSyncedUserId === user.id)
  const eligible = !gift && canPurchaseSubscriptions() && (!user || subscriptionPlan === "free")
  const { markCompleted } = useOnboardingFunnel({
    flow: "student", enabled: ready || !!busy,
    step: freeSignup ? "account" : step, stepName: freeSignup ? "account" : stepNames[step - 1],
    extra: { subject: "fizica", grade: a.school, goal: a.exam },
  })

  function fail(message: string) {
    if (method.current && !registered.current) {
      trackFunnelEvent(message ? "signup_failed" : "signup_canceled", { method: method.current })
      method.current = null
    }
    setError(message)
    setBusy(null)
    setIntent(null)
    saving.current = false
  }

  async function emailSignup(email: string, password: string) {
    startSignup("email")
    try {
      const result = await signUpWithEmailPassword(email, password)
      if (!result.ok) return fail(result.message)
      setIntent(freeSignup ? "free" : "trial")
    } catch {
      fail("Nu am putut crea contul. Verifică conexiunea și încearcă din nou.")
    }
  }

  function googleResult(result: OAuthPopupResult) {
    if (result.cancelled) return fail("")
    if (result.error) return fail(result.error.message)
    setIntent(freeSignup ? "free" : "trial")
  }

  useEffect(() => {
    if (!ready || !user || saving.current) return
    if (profile && (userType !== "elev" || (!needsOnboarding && !completed.current && !busy && !intent))) {
      clearDraft()
      router.replace(gift ? "/cadou" : getDashboardPathForUserType(userType))
      return
    }
    if (!intent) return
    if (!profile) return fail("Nu am putut încărca profilul. Încearcă din nou.")
    if (method.current && !registered.current && needsOnboarding) {
      registered.current = true
      trackFunnelEvent("signup_completed", { method: method.current, trial: intent === "trial" })
    }
    saving.current = true
    setBusy("saving")
    setError("")
    const account = user

    async function finish() {
      if (!completed.current && needsOnboarding) {
        const { error: saveError } = await supabase.auth.updateUser({ data: {
          physics_study_plan: {
            exam: a.exam, admission: a.admission, school: a.school,
            current: a.current, target: a.target, minutes: a.minutes, week: firstWeek(a),
          },
        } })
        if (saveError) throw new Error("Nu am putut salva planul. Încearcă din nou.")
        const { error } = await finalizeStudentOnboarding(supabase, {
          userId: account.id, name: a.name.trim(), subject: "fizica", schoolGrade: a.school,
          selfGrade: a.current, targetGrade: a.target, dailyTime: a.minutes,
          // The existing general physics diagnostic covers the four BAC modules.
          learningGoal: a.exam === "clasa" ? "clasa" : "bac",
        })
        if (error) throw new Error("Nu am putut salva profilul. Încearcă din nou.")
        completed.current = true
        clearDraft()
        try {
          localStorage.setItem(getPostOnboardingDiscountStorageKey(account.id), String(Date.now()))
        } catch { /* Storage is optional. */ }
        trialSession(account).markSeen()
        markCompleted({ trial: intent === "trial" })
        const identity = { externalId: account.id, email: account.email, phone: account.phone }
        void tiktokPixel.identify(identity)
        metaPixel.identify(identity)
        const content = { content_id: "account_elev", content_type: "product" as const, content_name: "Cont elev Planck" }
        tiktokPixel.trackCompleteRegistration({ contents: [content], value: 0, currency: "RON" }, account.id)
        metaPixel.trackCompleteRegistration({ content_ids: [content.content_id], content_type: "product", content_name: content.content_name, value: 0, currency: "RON" }, account.id)
        await refreshProfile()
      }
      clearDraft()
      if (gift) return router.replace("/cadou")
      if (intent === "free") {
        router.replace("/test-initial")
        return
      }
      if (!eligible) {
        completed.current = true
        return fail("Perioada de probă nu este disponibilă pentru acest cont. Poți continua fără plată.")
      }
      const { data: { session } } = await supabase.auth.getSession()
      if (!session || session.user.id !== account.id) throw new Error("Sesiunea a expirat. Autentifică-te din nou.")
      const result = await startPremiumCheckout({
        accessToken: session.access_token, interval: "week", onboardingTrial: true,
        successPath: "/test-initial", cancelPath: "/test-initial",
      })
      if (!result.ok) throw new Error(result.error)
      if ("url" in result) window.location.assign(result.url)
      else router.replace("/test-initial")
    }

    void finish().catch(reason => {
      if (!completed.current) trackFunnelEvent("onboarding_save_failed")
      fail(reason instanceof Error ? reason.message : "Încearcă din nou.")
    })
  }, [a, busy, eligible, gift, intent, markCompleted, needsOnboarding, profile, ready, refreshProfile, router, user, userType])

  return {
    user, busy, error, ready, eligible, emailSignup, googleResult,
    googleStart: () => startSignup("google"),
    clearError: () => setError(""),
    finish: (trial: boolean) => setIntent(trial ? "trial" : "free"),
  }
}
