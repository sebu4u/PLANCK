"use client"

import { trackFunnelEvent } from "@/lib/funnel-analytics"

import * as RadixDialog from "@radix-ui/react-dialog"
import { ArrowRight, LoaderCircle, Rocket, X } from "lucide-react"
import { useEffect, useState } from "react"
import Image from "next/image"
import { Drawer } from "vaul"
import { useAuth } from "@/components/auth-provider"
import { useSubscriptionPlan } from "@/hooks/use-subscription-plan"
import { usePlanckPassIntro } from "@/components/planckpass/planckpass-season-intro-gate"
import { usePathname } from "next/navigation"
import { TrialDetails } from "@/components/onboarding/trial-details"
import { trialSession } from "@/lib/dashboard-trial-session"
import { PREMIUM_TRIAL_DAYS, PREMIUM_WEEKLY_RON } from "@/lib/premium-billing"
import { startPremiumCheckout } from "@/lib/stripe-checkout-client"
import { supabase } from "@/lib/supabaseClient"
import s from "./dashboard-trial.module.css"

export function useDashboardTrial(userId: string | undefined, ready: boolean) {
  const pathname = usePathname()
  const [offer, setOffer] = useState<{ owner: string; returning: boolean }>()
  const enabled = ready && pathname === "/dashboard"
  useEffect(() => {
    if (!enabled || !userId) return
    const controller = new AbortController()
    async function check() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session || session.user.id !== userId || controller.signal.aborted) return
      const visit = trialSession(session.user)
      if (!visit.canShow()) return
      const response = await fetch("/api/stripe/checkout", {
        headers: { Authorization: `Bearer ${session.access_token}` },
        signal: controller.signal, cache: "no-store",
      })
      if (!response.ok) return
      const { eligible } = await response.json()
      if (controller.signal.aborted || !visit.canShow()) return
      if (!eligible) {
        visit.markSeen()
        return
      }
      setOffer({ owner: session.user.id, returning: visit.recordDisplay() })
    }
    void check().catch(() => { /* An unavailable offer should never block studying. */ })
    return () => controller.abort()
  }, [enabled, userId])
  return {
    open: enabled && !!userId && offer?.owner === userId,
    returning: offer?.returning ?? false,
    dismiss: () => setOffer(undefined),
  }
}

export function TutoringDashboardTrial() {
  const { user, profile, profileSyncedUserId, isStudent, isAdmin, isDev, loading } = useAuth()
  const { isFree } = useSubscriptionPlan()
  const intro = usePlanckPassIntro()
  const trial = useDashboardTrial(user?.id,
    !loading && !!profile && profileSyncedUserId === user?.id && isStudent && isFree && !isAdmin && !isDev &&
    !intro.isOpen && !intro.isPending,
  )
  return trial.open && user ? <DashboardTrial userId={user.id} returning={trial.returning} onClose={trial.dismiss}/> : null
}

type DashboardTrialProps = {
  userId: string
  returning: boolean
  onClose: () => void
}

export function DashboardTrial({ userId, returning, onClose }: DashboardTrialProps) {
  useEffect(() => {
    trackFunnelEvent("premium_offer_viewed", { placement: "dashboard", returning })
  }, [returning])
  const [mobile] = useState(() => window.matchMedia("(max-width: 947px)").matches)
  const Dialog = mobile ? Drawer : RadixDialog
  const [details, setDetails] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function checkout() {
    setBusy(true)
    setError("")
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session || session.user.id !== userId) throw new Error()
      const result = await startPremiumCheckout({
        accessToken: session.access_token, interval: "week", dashboardTrial: true, cancelPath: "/dashboard",
      })
      if (!result.ok) {
        setError(result.error)
        setBusy(false)
        return
      }
      if ("url" in result) window.location.assign(result.url)
      else onClose()
    } catch {
      setError("Nu am putut deschide Stripe. Încearcă din nou.")
      setBusy(false)
    }
  }

  return <Dialog.Root open onOpenChange={open => { if (!open && !busy) {
    trackFunnelEvent("premium_offer_dismissed", { placement: "dashboard", returning, details })
    onClose()
  } }}>
    <Dialog.Portal>
      <Dialog.Overlay className={s.overlay}/>
      <Dialog.Content className={s.card} aria-describedby={undefined}>
        <Dialog.Close disabled={busy} className={s.close} aria-label="Închide"><X size={20}/></Dialog.Close>
        {!details && returning && (
          <div className={s.rocket} aria-hidden="true">
            <Rocket size={56} strokeWidth={1.7} fill="#fdf9ff" />
          </div>
        )}
        {!details && !returning && <Image className={s.gift} src="/dashboard-trial-gift.svg" width={120} height={111} alt="" unoptimized />}
        <Dialog.Title className={s.title} aria-live="polite">
          {details && "Cum funcționează perioada gratuită?"}
          {!details && returning && <>Continuă în ritmul tău cu <span>{PREMIUM_TRIAL_DAYS} zile gratuite</span></>}
          {!details && !returning && <>Ai primit {PREMIUM_TRIAL_DAYS} zile de <span>Premium gratuit</span></>}
        </Dialog.Title>
        {details ? <TrialDetails/> : <>
          <p>
            {returning
              ? "Vrei să mai faci o lecție azi? Cu Premium poți continua traseul de fizică fără să aștepți până mâine."
              : "Ai fost activ pe PLANCK, așa că avem o ofertă specială pentru tine. Timp de o săptămână poți parcurge oricâte lecții vrei."}
          </p>
          <p className={s.price}>0 lei azi, apoi {PREMIUM_WEEKLY_RON} lei/săptămână. Poți anula oricând.</p>
        </>}
        {error && <p role="alert" className={s.error}>{error}</p>}
        <button type="button" className={s.cta} disabled={busy} onClick={() => {
          if (details) return void checkout()
          trackFunnelEvent("premium_offer_details", { placement: "dashboard", returning })
          setDetails(true)
        }}>
          {busy ? "Se deschide Stripe…" : details ? "Începe acum" : `Vreau ${PREMIUM_TRIAL_DAYS} zile de Premium gratuit`}
          {busy ? <LoaderCircle size={18} className="animate-spin"/> : <ArrowRight size={18}/>}
        </button>
        <Dialog.Close disabled={busy} className={s.skip}>Nu acum</Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
