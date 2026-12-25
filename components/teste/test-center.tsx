"use client"

import { GuestCard } from "@/components/guest-mode"
import { useAuth } from "@/components/auth-provider"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { ArrowUpRight, Plus } from "lucide-react"
import { SimulationCalendar } from "./simulation-calendar"
import { CustomTest } from "./custom-test"

const destinations = [
  { href: "/simulari-bac", title: "Subiecte BAC", description: "Exersează cu subiectele din anii anteriori.", image: "/images/lessons/chapters/cinematica.webp", background: "#fff6df", tint: "#ffe59d" },
  { href: "/teste/catalog", title: "Teste PLANCK", description: "Alege un test cronometrat pe capitole.", image: "/images/learning-path/magnetism-si-fenomene-magnetice/traseu.webp", background: "#e8f4ff", tint: "#c9e6ff" },
]

export function TestCenter() {
  const { user } = useAuth()
  const result = user?.user_metadata.guest_last_test
  const [open, setOpen] = useState(false)
  return (
    <div className="mx-auto max-w-5xl px-4 pt-4 pb-8 burger:px-8 burger:pt-10">
      <h1 className="mb-4 text-2xl font-bold tracking-tight burger:mb-6 burger:text-4xl">Centru de teste</h1>
      <GuestCard />
      {Number.isInteger(result?.score) && Number.isInteger(result?.total) && <p className="mb-4 text-sm">Ultimul test salvat înainte de conectare · {result.score}/{result.total} răspunsuri corecte</p>}
      <div className="grid items-start gap-3 burger:grid-cols-[1.2fr_1fr] burger:gap-5">
        <button onClick={() => setOpen(true)}
          className="group relative flex min-h-[120px] items-center gap-3 overflow-hidden rounded-3xl bg-[#0074c9] px-4 py-5 text-left text-white transition hover:bg-[#0069bb] active:scale-[.99] burger:min-h-[176px] burger:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-black/15 burger:size-12"><Plus /></span>
          <span className="relative z-10 w-[49%]">
            <span className="block text-2xl font-bold burger:text-3xl">Test nou</span>
            <span className="mt-1 block text-sm leading-snug burger:text-base">Test personalizat, adaptat nevoilor tale</span>
          </span>
          <span className="absolute -right-[13%] aspect-square w-[53%] rounded-full bg-[#0c94ea]" />
          <Image alt="" src="/images/invata/header-character.png" width={1024} height={683}
            className="pointer-events-none absolute -right-[12%] bottom-[-5%] h-[105%] w-[60%] object-cover transition-transform group-hover:scale-105" />
        </button>
        <div className="burger:col-start-2 burger:row-span-2 burger:row-start-1"><SimulationCalendar /></div>
        <div className="grid grid-cols-2 gap-3 burger:gap-5">
          {destinations.map(card => (
            <Link href={card.href} key={card.href} style={{ backgroundColor: card.background }} className="group relative flex flex-col overflow-hidden rounded-3xl p-4 pb-0 transition hover:-translate-y-1 hover:shadow-sm burger:p-5 burger:pb-0">
              <h2 className="text-lg font-bold leading-tight burger:text-xl">{card.title}</h2>
              <p className="mt-1.5 mb-3 text-sm leading-snug text-neutral-600">{card.description}</p>
              <div className="relative mx-auto mt-auto h-24 w-full max-w-44 rounded-t-full burger:h-32" style={{ backgroundColor: card.tint }}>
                <Image src={card.image} alt="" fill sizes="176px" className="object-contain mix-blend-multiply transition group-hover:scale-105" />
              </div>
              <ArrowUpRight className="absolute right-3 bottom-3 size-8 rounded-full bg-white p-1.5" />
            </Link>
          ))}
        </div>
      </div>
      {open && <CustomTest close={() => setOpen(false)} />}
    </div>
  )
}
