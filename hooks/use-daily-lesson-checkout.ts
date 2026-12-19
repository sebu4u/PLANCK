"use client"

import { useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { startPremiumCheckout } from "@/lib/stripe-checkout-client"

export function useDailyLessonCheckout() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [usedTrial, setUsedTrial] = useState(false)

  async function checkout() {
    if (busy) return
    setBusy(true)
    setError("")
    try {
      const { data } = await supabase.auth.getSession()
      if (!data.session) throw new Error("Autentifică-te din nou pentru a continua.")
      const result = await startPremiumCheckout({
        accessToken: data.session.access_token,
        interval: "week",
        dailyLessonTrial: true,
      })
      if (!result.ok) {
        setUsedTrial(result.code === "TRIAL_USED")
        throw new Error(result.error)
      }
      window.location.assign("url" in result ? result.url : "/premium/welcome")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Încearcă din nou în câteva momente.")
      setBusy(false)
    }
  }

  return { busy, error, usedTrial, checkout }
}
