"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { ArrowRight, Images, Trophy } from "lucide-react"
import { HomePageNavbar } from "@/components/homepage-navbar"
import { LandingTeachersSection } from "@/components/landing/teachers-section"
import { platformStats } from "@/lib/despre-constants"
import { DespreHeroSection } from "./despre-hero-section"
import { DespreMethodSection } from "./despre-method-section"
import styles from "./despre.module.css"

const photos = ["/premiu/premiu-1.jpg", "/premiu/premiu-2.jpg", "/premiu/premiu-3.jpg"]

function AwardSection() {
  const [active, setActive] = useState(0)
  return (
    <section id="despre-premiu" className="bg-violet-50">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-2 md:gap-16 lg:py-24">
        <div>
          <p className="mb-4 flex items-center gap-2 font-bold text-violet-700"><Trophy size={20} /> Start Your StartUp 2025</p>
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">De unde a pornit PLANCK?</h2>
          <p className="mt-5 leading-relaxed text-zinc-700">Sebastian Mițurcă, fondatorul PLANCK și medaliat la Olimpiada Națională de Fizică, a început proiectul în liceu. A vrut să aducă în același loc explicațiile, problemele și îndrumarea de care avea nevoie ca elev.</p>
          <p className="mt-4 leading-relaxed text-zinc-700">În 2025, PLANCK a câștigat premiul I la Start Your StartUp, la Politehnica București. Astăzi, elevii pot trece direct de la o explicație la un experiment interactiv, apoi la o problemă de BAC.</p>
        </div>
        <button type="button" className={styles.deck} onClick={() => setActive(i => (i + 1) % photos.length)} aria-label="Arată fotografia următoare de la Start Your StartUp">
          {photos.map((src, index) => (
            <span key={src} data-depth={(index - active + photos.length) % photos.length}>
              <Image src={src} fill sizes="(min-width: 768px) 460px, 85vw" alt="" className="object-cover" />
            </span>
          ))}
          <strong aria-live="polite" className="absolute bottom-4 right-4 z-10 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm"><Images size={17} />{active + 1} / {photos.length}</strong>
        </button>
      </div>
    </section>
  )
}

export function DesprePageClient() {
  return (
    <div className="relative overflow-x-clip bg-white text-[#19172d]">
      <HomePageNavbar physicsHome variant="light" barClassName="h-16 md:h-24" />
      <main>
        <DespreHeroSection />
        <section id="despre-stats" aria-label="PLANCK în cifre" className="bg-violet-50">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-7 px-3 py-9 text-center md:grid-cols-4 md:py-12">
            {platformStats.map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse justify-end gap-2 px-2">
                <dt className="text-sm font-medium text-zinc-600 sm:text-base">{label}</dt>
                <dd className="text-3xl font-black tracking-tight text-violet-700 sm:text-4xl lg:text-5xl">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <DespreMethodSection />
        <AwardSection />
        <div id="despre-echipa"><LandingTeachersSection /></div>
        <section id="despre-cta" className="bg-violet-700 px-5 py-16 text-center text-white">
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Ce ai de recapitulat pentru BAC?</h2>
          <Link href="/register" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 font-bold text-violet-800 hover:bg-violet-50">
            Creează-mi planul de studiu <ArrowRight size={17} />
          </Link>
        </section>
      </main>
    </div>
  )
}
