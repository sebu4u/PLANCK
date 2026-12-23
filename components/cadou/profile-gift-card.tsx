"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Gift } from "lucide-react"
import { giftRedemptionUrl } from "@/lib/christmas"

const GiftQr = dynamic(() => import("./gift-qr"))

export function ProfileGiftCard({ userId }: { userId: string }) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    const mobile = window.matchMedia("(width < 948px)")
    let controller: AbortController | undefined

    function loadGift() {
      controller?.abort()
      if (!mobile.matches) return

      const request = new AbortController()
      controller = request
      void fetch("/api/cadou", { cache: "no-store", signal: request.signal })
        .then(async response => {
          if (!response.ok) return
          const { gifts } = await response.json() as { gifts: (string | null)[] }
          if (request.signal.aborted) return
          const token = gifts.find((gift): gift is string => Boolean(gift))
          setUrl(token ? giftRedemptionUrl(window.location.origin, token) : null)
        })
        .catch(() => {
          if (!request.signal.aborted) setUrl(null)
        })
    }

    loadGift()
    mobile.addEventListener("change", loadGift)
    return () => {
      controller?.abort()
      mobile.removeEventListener("change", loadGift)
    }
  }, [userId])

  if (!url) return null

  return (
    <Link
      href="/cadou"
      className="mx-4 flex min-w-0 items-center gap-3 rounded-2xl border border-emerald-100 bg-[#f0f8f3] p-3 text-[#133b32] transition-colors hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 burger:hidden"
    >
      <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-white">
        <GiftQr url={url} className="size-full bg-white" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-bold">
          <Gift size={16} className="shrink-0 text-rose-700" aria-hidden />
          Cadoul tău Premium
        </p>
        <p className="ph-no-capture mt-1 truncate text-xs text-emerald-950/70" data-ph-no-capture="">
          {url.replace(/^https?:\/\//, "")}
        </p>
        <p className="mt-2 flex items-center gap-1 text-xs font-bold">
          Deschide cadoul <ArrowRight size={14} aria-hidden />
        </p>
      </div>
    </Link>
  )
}
