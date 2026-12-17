"use client"

import Link from "next/link"
import { ChevronLeft, Rocket } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { BacCheck } from "@/components/bac-check"
import { labels, parsePlan, PLAN_KEY, type Subject } from "@/lib/bac-check"

export function BacLanding({ subject, review }: { subject?: Subject; review: boolean }) {
  const { user, loading } = useAuth()
  if (loading && review) return <p className="p-8 text-center">Se încarcă planul…</p>
  const plan = review ? parsePlan(user?.user_metadata?.[PLAN_KEY]) : null
  const fixedSubject = review ? undefined : subject
  return (
    <main className="min-h-svh bg-[radial-gradient(ellipse_at_top,#eee9ff,#faf9ff_64%,#fff)] px-4 pb-12 text-[#19172d]">
      <header className="mx-auto flex h-16 max-w-4xl items-center justify-between sm:h-20">
        <Link className="flex min-h-11 items-center gap-1 font-semibold" href={user ? "/profil" : "/"}>
          <ChevronLeft size={18}/> Înapoi
        </Link>
        <span className="title-font flex items-center gap-2 font-black"><Rocket size={20}/> PLANCK</span>
      </header>
      <div className="mx-auto mb-6 max-w-lg text-center sm:mb-8 sm:mt-6">
        <h1 className="text-2xl font-black tracking-tight sm:text-4xl">{plan ? "Rezultatul evaluării" : fixedSubject ? `Evaluare pentru BAC la ${labels[fixedSubject].toLowerCase()}` : "Evaluare rapidă pentru BAC"}</h1>
        {!plan && <p className="mt-2 text-sm text-zinc-600 sm:text-base">Rezolvă trei exerciții și primești un plan de recapitulare.</p>}
      </div>
      <BacCheck fixedSubject={!!fixedSubject} key={subject ?? "bac"} initialSubject={plan?.subject ?? subject} initialPlan={plan} />
    </main>
  )
}
