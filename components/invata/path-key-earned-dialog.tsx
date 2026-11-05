"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { KeyRound } from "lucide-react"
import { PLANCK_PATH_KEY_EARNED_EVENT } from "@/lib/learning-path-key-events"

export function PathKeyEarnedDialog() {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onEarned = () => setOpen(true)
    window.addEventListener(PLANCK_PATH_KEY_EARNED_EVENT, onEarned)
    return () => window.removeEventListener(PLANCK_PATH_KEY_EARNED_EVENT, onEarned)
  }, [])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/45 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="path-key-earned-title"
        className="w-full max-w-sm rounded-[28px] bg-white p-6 text-center shadow-[0_24px_60px_rgba(17,17,17,0.18)]"
      >
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f6f0ff] text-[#7c3aed]">
          <KeyRound className="h-7 w-7" aria-hidden />
        </span>
        <h2 id="path-key-earned-title" className="mt-4 text-xl font-bold text-[#111111]">
          Ai primit o cheie
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5c5670]">
          Ai terminat traseul. Cheia deblochează un traseu nou, cu toți itemii.
        </p>
        <button
          type="button"
          onClick={() => router.push("/invata")}
          className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-[#7c3aed] px-4 py-3 text-sm font-semibold text-white"
        >
          Alege un traseu
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-2 inline-flex w-full items-center justify-center rounded-full px-4 py-2 text-sm font-semibold text-[#6b6578]"
        >
          Continuă aici
        </button>
      </div>
    </div>
  )
}
