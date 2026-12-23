"use client"

import { useEffect, useEffectEvent, useState } from "react"
import Image from "next/image"
import dynamic from "next/dynamic"
import { ArrowRight, Gift, Snowflake } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { supabase } from "@/lib/supabaseClient"
import { startPremiumCheckout } from "@/lib/stripe-checkout-client"
import { loginPath } from "@/lib/auth-next"

const ShareGift = dynamic(() => import("./share-gift"), { ssr: false })
const button = "flex w-full items-center justify-center gap-2 rounded-2xl bg-[#bc183a] p-4 text-base font-bold text-white shadow-[0_4px_0_#87122b] transition hover:bg-[#a31431] active:translate-y-1 disabled:opacity-60"

async function sessionHeaders() {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error("Autentifică-te din nou.")
  return session.access_token
}

export default function GiftCampaign({ open }: { open: boolean }) {
  const { user, loading, refreshProfile, subscriptionPlan, isParent } = useAuth()
  const [token, setToken] = useState<string>()
  const [owned, setOwned] = useState<{ id: string, gifts: (string | null)[] }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [expires, setExpires] = useState("")
  const [pending, setPending] = useState(false)
  const gifts = owned?.id === user?.id ? owned?.gifts : undefined
  const id = user?.id
  const refreshAfterCheckout = useEffectEvent(refreshProfile)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const incoming = new URLSearchParams(location.hash.slice(1)).get("dar")
    const returning = Number(sessionStorage.getItem("giftReturn")) > Date.now()
    const dar = incoming ?? history.state?.gift ?? (returning ? sessionStorage.getItem("giftToken") : null)
    if (!returning && !incoming) sessionStorage.removeItem("giftToken")
    if (dar) {
      sessionStorage.setItem("giftToken", dar)
      sessionStorage.setItem("giftReturn", String(Date.now() + 3600000))
      history.replaceState({ ...history.state, gift: dar }, "", "/cadou")
    }
    setToken(dar || "")
    if (params.get("checkout") === "canceled") setError("Ai anulat plata. Poți relua comanda.")
  }, [])

  useEffect(() => {
    if (!id || token === undefined) return
    sessionStorage.removeItem("giftReturn")
    sessionStorage.removeItem("giftToken")
    if (token) return
    let canceled = false
    async function load() {
      const session = new URLSearchParams(location.search).get("session_id")
      if (session) {
        const access = await sessionHeaders()
        const result = await fetch("/api/stripe/sync", {
          method: "POST", headers: { Authorization: "Bearer " + access, "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: session }),
        })
        if (!result.ok) throw new Error("Plata încă nu a fost confirmată. Reîncarcă pagina înainte de a încerca o altă plată.")
        if (canceled) return
        void refreshAfterCheckout()
      }
      const res = await fetch("/api/cadou", { cache: "no-store" })
      if (!res.ok) throw new Error("Nu am putut încărca darurile. Reîncarcă pagina.")
      const data = await res.json()
      if (canceled) return
      setOwned({ id: id!, gifts: data.gifts })
      setPending(Boolean(session && !data.gifts.length))
      if (session && data.gifts.length) history.replaceState(history.state, "", "/cadou")
    }
    load().catch(e => { if (!canceled) setError(e.message) })
    return () => { canceled = true }
  }, [id, token])

  async function proceed() {
    if (!user) {
      sessionStorage.setItem("giftReturn", String(Date.now() + 3600000))
      window.location.assign(loginPath("/cadou"))
      return
    }
    setBusy(true)
    setError("")
    try {
      if (token) {
        const res = await fetch("/api/cadou", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        history.replaceState({ ...history.state, gift: null }, "", "/cadou")
        setExpires(new Date(data.expires).toLocaleDateString("ro-RO", { dateStyle: "long", timeZone: "Europe/Bucharest" }))
        void refreshProfile()
      } else {
        const result = await startPremiumCheckout({ accessToken: await sessionHeaders(), interval: "month", christmas: true })
        if (!result.ok) throw new Error(result.error)
        if ("url" in result) window.location.assign(result.url)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Încearcă din nou.")
    } finally { setBusy(false) }
  }

  const waiting = loading || token === undefined || (user && !token && !gifts)
  const sharing = !!gifts?.length && !token
  const active = subscriptionPlan !== "free" && !!user
  return <main className="min-h-dvh bg-[#fff9ef] px-5 pb-12 text-[#133b32]">
    <nav className="mx-auto flex max-w-6xl items-center justify-between py-6">
      <a href="/" className="text-xl font-black tracking-tight">PLANCK</a>
      <a href="/dashboard" className="flex items-center gap-2 text-sm font-bold">Contul meu <ArrowRight size={16}/></a>
    </nav>
    <div className="relative mx-auto grid max-w-6xl items-center gap-6 overflow-hidden rounded-[2rem] bg-[radial-gradient(ellipse_at_25%_70%,#1f6954,#07372f_75%)] p-4 sm:p-10 lg:grid-cols-[1.15fr_1fr] lg:p-16">
      <header className="relative pt-4 text-center text-[#fff9ef] lg:text-left">
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.17em] text-[#ffdb91]"><Snowflake size={16}/> Crăciun 2026</p>
        <h1 className="mt-4 text-balance text-5xl font-black leading-[1.02] tracking-[-.055em] sm:text-7xl">
          {token ? "Ai primit un cadou!" : <>Dăruiește <em className="font-serif font-medium text-[#ffda91]">progres.</em></>}
        </h1>
        <p className="mx-auto mt-5 max-w-sm text-pretty leading-relaxed text-emerald-50 sm:text-lg lg:mx-0">
          {token ? "Un prieten ți-a oferit o lună de PLANCK Premium. Înveți fizică în ritmul tău, fără limite." :
            "O lună de Premium pentru tine și încă una pentru un prieten. Pregătiți-vă împreună pentru BAC la fizică."}
        </p>
        <Image src="/dashboard-trial-gift.svg" width={230} height={213} priority alt="" className="mx-auto mt-3 w-28 drop-shadow-xl sm:w-48 lg:ml-12" />
      </header>
      <div className="grid min-w-0 gap-4 rounded-[1.5rem] bg-white p-6 text-center shadow-xl sm:p-9" aria-live="polite">
        {waiting ? !error ? <p>Verificăm contul…</p> : <button onClick={() => location.reload()}>Reîncarcă pagina</button> :
          expires ? <>
            <h2 className="text-2xl font-black">Premium este activ!</h2>
            <p>Ai acces până pe {expires}. Nu vei fi taxat.</p>
            <a className={button} href="/dashboard">Începe să înveți</a>
          </> : sharing ? <>
            <h2 className="text-2xl font-black">Cadoul tău</h2>
            {gifts.some(Boolean) && <p>Trimite linkul în privat sau arată codul QR. Prima persoană care îl activează primește luna gratuită.</p>}
            {gifts.map((key, index) => key ? <ShareGift key={key} token={key}/> : <p key={index}>Cadou revendicat ✓</p>)}
          </> : pending ? <>
            <p>Așteptăm confirmarea plății de la Stripe. Cadoul va apărea aici.</p>
            <button className={button} onClick={() => location.reload()}>Verifică plata</button>
          </> : token ? <>
            <Gift className="mx-auto text-rose-700" size={36}/>
            <h2 className="text-2xl font-black">O lună gratuită</h2>
            <p>Fără card și fără reînnoire automată. Luna începe când activezi cadoul pe contul tău gratuit.</p>
            {user && <p className="break-all font-bold">{user.email}</p>}
            <button className={button} disabled={busy} onClick={proceed}>{busy ? "Se activează…" : user ? "Activează cadoul" : "Intră în cont pentru a primi cadoul"}</button>
          </> : !open ? <p>Campania s-a încheiat. Cadourile deja emise pot fi revendicate în continuare.</p> :
          active || isParent ? <p>Oferta este destinată conturilor personale gratuite. Dacă ai început perioada de probă în campanie, revino după prima plată lunară de 59 lei.</p> : <>
            <h2 className="text-xl font-bold">PLANCK Premium lunar</h2>
            <p><strong className="text-5xl font-black tracking-tight">59 lei</strong> / lună</p>
            <p className="rounded-2xl bg-[#fff2eb] p-4 font-bold text-[#a51a37]">+ o lună gratuită pentru un prieten</p>
            <p className="text-sm leading-relaxed">Plătești azi, fără perioada de probă. Abonamentul tău se reînnoiește lunar la 59 lei până îl anulezi.</p>
            <button className={button} disabled={busy} onClick={proceed}>{busy ? "Se deschide Stripe…" : user ? "Cumpără cu 59 lei" : "Intră în cont și oferă cadoul"} <ArrowRight size={18}/></button>
            <p className="text-xs leading-relaxed text-stone-600">23–31 decembrie 2026 · Un cadou la prima plată, fără reduceri. Reînnoirile nu includ alte cadouri.</p>
          </>}
        {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
      </div>
    </div>
    {!token && <ol className="mx-auto mt-9 grid max-w-5xl gap-6 sm:grid-cols-3">
      {["Cumperi Premium lunar", "Trimiți linkul sau codul QR", "Prietenul activează cadoul"].map((item, i) =>
        <li key={item}><span className="mr-2 font-serif text-xl italic text-rose-800">0{i+1}</span><strong>{item}</strong>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">{["Ai acces la lecții nelimitate, exerciții personalizate și simulări BAC.", "După confirmarea plății, găsești cadoul aici, pe /cadou, chiar dacă închizi pagina.", "O lună de Premium pe un cont gratuit, fără card. La final, contul revine automat la planul gratuit."][i]}</p>
        </li>)}
    </ol>}
  </main>
}
