"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { ArrowRight, Atom, ChevronLeft, ChevronRight } from "lucide-react"
import styles from "./despre.module.css"

const chapters = [
  { name: "Mecanică", path: "dinamica", formula: "F = ma", color: "#ede7ff" },
  { name: "Termodinamică", path: "termodinamica", formula: "pV = νRT", color: "#ffead3" },
  { name: "Circuite electrice", path: "circuite-electrice", formula: "U = RI", color: "#d5f7ea" },
  { name: "Optică", path: "optica-geometrica", formula: "n = c/v", color: "#dff1ff" },
]

function ChapterCube() {
  const [turns, setTurns] = useState(0)
  const current = chapters[((turns % 4) + 4) % 4]
  const next = () => setTurns(t => t + 1)

  return (
    <div className={styles.lab}>
      <button type="button" className={styles.scene} onClick={next} aria-label="Rotește cubul la următorul capitol">
        <span className={styles.cube} aria-hidden style={{ transform: `rotateX(-14deg) rotateY(${-24 - turns * 90}deg)` }}>
          {chapters.map(({ path, color, formula }, index) => (
            <span key={path} className={styles.face} style={{ backgroundColor: color, transform: `rotateY(${90 * index}deg) translateZ(var(--radius))` }}>
              <Image src={`/images/learning-path/${path}/traseu.webp`} alt="" width={180} height={180}
                loading="eager" className="size-[70%] object-contain mix-blend-multiply" />
              <span>{formula}</span>
            </span>
          ))}
          <span className={styles.lid}><Atom size="45%" strokeWidth={1.5} /></span>
        </span>
      </button>
      <div className="relative flex items-center justify-center">
        <button type="button" className={styles.arrow} aria-label="Capitolul anterior" onClick={() => setTurns(t => t - 1)}><ChevronLeft /></button>
        <span aria-live="polite" className="w-44 text-center font-bold">{current.name}</span>
        <button type="button" className={styles.arrow} aria-label="Capitolul următor" onClick={next}><ChevronRight /></button>
      </div>
    </div>
  )
}

export function DespreHeroSection() {
  return (
    <section id="hero-section" className="mx-auto grid max-w-7xl items-center gap-4 px-5 pb-10 pt-24 sm:px-8 lg:grid-cols-2 lg:gap-10 lg:pb-20 lg:pt-36">
      <div className="mx-auto max-w-xl text-center lg:text-left">
        <p className="mb-4 text-sm font-bold uppercase tracking-[0.16em] text-violet-700">Despre PLANCK</p>
        <h1 className="text-[clamp(2.4rem,5.2vw,4.6rem)] font-black leading-[1.05] tracking-[-0.05em]">
          Cum se vede fizica <span className="text-violet-600">dincolo de formule?</span>
        </h1>
        <p className="mt-5 text-base leading-relaxed text-zinc-600 sm:text-lg">
          Am creat PLANCK ca să poți vedea ce se întâmplă într-o problemă de fizică. Aici experimentezi, primești explicații și exersezi în ritmul tău pentru BAC.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 lg:justify-start">
          <Link href="/register" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-violet-700 bg-violet-600 px-5 font-semibold text-white shadow-[0_3px_0_#5b21b6] hover:bg-violet-700 active:translate-y-0.5">
            Creează-mi planul de studiu <ArrowRight size={17} />
          </Link>
          <a href="#despre-echipa" className="py-2 font-semibold text-violet-700 hover:underline">Cunoaște echipa</a>
        </div>
      </div>
      <ChapterCube />
    </section>
  )
}
