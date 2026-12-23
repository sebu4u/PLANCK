"use client"

import { useState } from "react"
import { Copy, Share2 } from "lucide-react"
import GiftQr from "@/components/cadou/gift-qr"
import { giftRedemptionUrl } from "@/lib/christmas"

export default function ShareGift({ token }: { token: string }) {
  const url = giftRedemptionUrl(window.location.origin, token)
  const [status, setStatus] = useState("")
  async function send(share: boolean) {
    try {
      if (share) await navigator.share({ title: "O lună de PLANCK Premium pentru tine", url })
      else {
        await navigator.clipboard.writeText(url)
        setStatus("Link copiat!")
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) setStatus("Selectează și copiază manual linkul.")
    }
  }
  return <section className="grid gap-3 border-t border-stone-200 pt-4">
    <GiftQr url={url} className="mx-auto w-52 bg-white" />
    <input data-ph-no-capture="" aria-label="Link cadou" readOnly value={url} onFocus={e => e.target.select()} className="ph-no-capture w-full min-w-0 rounded-xl bg-stone-100 p-3 text-sm" />
    <div className="flex flex-wrap justify-center gap-4 font-bold text-rose-800">
      <button onClick={() => send(false)} className="flex items-center gap-2 py-2"><Copy size={18}/>Copiază</button>
      {typeof navigator.share === "function" && <button onClick={() => send(true)} className="flex items-center gap-2 py-2"><Share2 size={18}/>Trimite</button>}
    </div>
    <span role="status">{status}</span>
  </section>
}
