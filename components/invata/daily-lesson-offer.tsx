"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { Check, Crown, Loader2, LockKeyhole, Sparkles } from "lucide-react"
import { Drawer } from "vaul"
import { PREMIUM_WEEKLY_RON } from "@/components/pricing/premium-pricing"
import { supabase } from "@/lib/supabaseClient"
import { startPremiumCheckout } from "@/lib/stripe-checkout-client"

function OfferContent({ sheet, onClose }: { sheet?: boolean; onClose: () => void }) {
  const reduce = useReducedMotion()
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

  const Icon = sheet ? LockKeyhole : Check
  const heading = sheet ? "Ai folosit lecția gratuită de azi" : "Ai terminat lecția de azi!"
  const description = sheet
    ? "Pentru încă o lecție azi, treci la PLANCK Premium. Cu planul Free poți continua mâine."
    : "Ai folosit lecția gratuită de azi. Deblochează întreaga experiență PLANCK și lecții nelimitate cu Premium."
  return (
    <motion.div
      className="mx-auto w-full max-w-md px-6 py-7 text-center text-[#321b35]"
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <motion.div
        initial={reduce ? false : { scale: 0.6, rotate: -12 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 240, damping: 15 }}
        className="relative mx-auto mb-6 grid size-20 place-items-center rounded-full bg-white text-pink-600 shadow-lg shadow-pink-200/60"
      >
        <Icon size={38} strokeWidth={3} />
        <Sparkles className="absolute -right-4 -top-1 text-pink-500" />
      </motion.div>
      <div className="mb-3 text-xs font-bold uppercase tracking-widest text-pink-700">Plan Free · 1 din 1</div>
      <div className="text-balance text-3xl font-extrabold tracking-tight">
        {sheet ? <Drawer.Title>{heading}</Drawer.Title> : <h1>{heading}</h1>}
      </div>
      <div className="mt-4 text-pretty leading-relaxed text-[#68536a]">
        {sheet ? <Drawer.Description>{description}</Drawer.Description> : <p>{description}</p>}
      </div>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="mt-7"
      >
        {usedTrial ? (
          <a href="/pricing" className="block rounded-full bg-pink-700 p-4 font-bold text-white">Vezi abonamentele Premium</a>
        ) : (
          <>
            <button type="button" disabled={busy} onClick={checkout}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#b31365] px-4 py-3 font-bold text-white shadow-[0_4px_0_#80104a] transition-transform active:translate-y-1 disabled:opacity-70">
              {busy ? <Loader2 className="animate-spin" /> : <Crown size={21} />}
              {busy ? "Se deschide Stripe…" : "Încearcă Premium gratuit 7 zile"}
            </button>
            <p className="mt-4 text-xs leading-5 text-[#68536a]">
              Apoi {PREMIUM_WEEKLY_RON} lei/săptămână, cu reînnoire automată. Poți anula oricând.
            </p>
          </>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <button type="button" onClick={onClose} className="mt-3 p-3 font-semibold text-[#68536a]">
          {sheet ? "Am înțeles" : "Continui mâine"}
        </button>
      </motion.div>
    </motion.div>
  )
}

export function DailyLessonOffer({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[510] flex flex-col overflow-y-auto bg-white py-8"
      style={{ backgroundImage: "linear-gradient(165deg, #ffcce6, #fff1f8 42%, white 78%)" }}>
      <div className="my-auto"><OfferContent onClose={onClose} /></div>
    </div>
  )
}

export function DailyLessonDrawer() {
  const params = useSearchParams()
  const open = params.get("dailyLimit") === "1"
  function close() {
    const url = new URL(window.location.href)
    url.searchParams.delete("dailyLimit")
    window.history.replaceState(null, "", url)
  }
  return (
    <Drawer.Root open={open} onOpenChange={value => { if (!value) close() }}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[600] bg-black/40 backdrop-blur-sm" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-[601] mx-auto max-h-[92dvh] max-w-lg overflow-y-auto rounded-t-[32px] bg-white pb-[env(safe-area-inset-bottom)] outline-none"
          style={{ backgroundImage: "linear-gradient(#ffe1ef, white 65%)" }}>
          <div className="mx-auto mt-3 h-1 w-12 rounded-full bg-black/20" />
          <OfferContent sheet onClose={close} />
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
