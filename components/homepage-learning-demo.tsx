"use client"

import { useEffect, useRef, useState, type PointerEvent } from "react"
import {
  BatteryFull, ChartNoAxesCombined, Check, CirclePlay, ListChecks,
  Pause, Play, Rocket, RotateCcw, Signal, Wifi, X,
} from "lucide-react"
import styles from "./homepage-learning-demo.module.css"

const steps = [
  {
    title: "Răspunzi la o grilă",
    copy: "Alegi o variantă și afli pe loc dacă ai răspuns corect.",
    icon: ListChecks,
    color: "bg-violet-100 text-violet-700",
    duration: 6500,
    screen: Quiz,
  },
  {
    title: "Urmărești simularea",
    copy: "Vezi ce se întâmplă cu viteza mingii în punctul cel mai înalt.",
    icon: CirclePlay,
    color: "bg-orange-100 text-orange-700",
    duration: 6000,
    screen: Simulation,
  },
  {
    title: "Îți vezi progresul",
    copy: "Vezi scorul la finalul testului și afli ce subiecte să repeți.",
    icon: ChartNoAxesCombined,
    color: "bg-emerald-100 text-emerald-700",
    duration: 5000,
    screen: Results,
  },
]

function BallFlight({ simulation = false }: { simulation?: boolean }) {
  const height = simulation ? 254 : 104
  return (
    <svg viewBox={`0 0 224 ${height}`} className="w-full rounded-2xl bg-gradient-to-b from-[#c9c4ff] to-[#fff2e4]">
      <circle cx="185" cy="31" r="16" fill="#ffdb83" />
      <path d="M12 37a9 9 0 0 1 11-9 13 13 0 0 1 25 3 8 8 0 0 1 11 6Z M147 61a7 7 0 0 1 10-7 11 11 0 0 1 21 3 6 6 0 0 1 9 4Z" fill="white" opacity=".8" />
      <g transform={`translate(0 ${height})`}>
        <path d="M0 -34Q32 -58 95 -23T224 -44V0H0Z" fill="#ada1f5" />
        <path d="M0 -30Q47 -16 76 -19T160 -21L224 -30V0H0Z" fill="#7666d6" />
        <path d="M0 -12Q63 -24 224 -13V0H0Z" fill="#5042a2" />
        <ellipse cx="112" cy="-14" rx="21" ry="3" fill="#332465" opacity=".56" />
        <path d={`M112 -27V${simulation ? -199 : -55}`} stroke="#fff" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />
        <g className={simulation ? styles.flight : styles.preview}>
          <circle cx="112" cy="-32" r="16" fill="#fb772a" stroke="#8f381a" strokeWidth="1.5" />
          <path d="M98 -37Q108 -51 124 -41Q114 -49 102 -42Z" fill="#ffc16b" />
          <path d="M100 -42L124 -22M102 -20L122 -44M96 -32Q110 -32 111 -16M113 -48Q113 -33 128 -32" fill="none" stroke="#83371e" strokeWidth="1.6" />
        </g>
      </g>
      {simulation ? (
        <g className={styles.apex}>
          <path d="M12 55H86M138 55H212" stroke="#6041af" strokeDasharray="4 4" />
          <rect x="73" y="6" width="78" height="25" rx="12.5" fill="#3c287d" />
          <text x="112" y="23" textAnchor="middle" fill="white" fontSize="13" fontWeight="800">v = 0 m/s</text>
        </g>
      ) : (
        <path d="M139 55V22M133 28L139 22L145 28" stroke="#5435bd" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      )}
    </svg>
  )
}

function Quiz() {
  return (
    <>
      <div className="mb-3 flex items-center justify-between text-xs font-bold text-violet-700">
        Mecanică <span className="text-zinc-500">Grila 10/10</span>
      </div>
      <BallFlight />
      <p className="my-3 text-[16px] font-extrabold leading-tight tracking-tight">
        Arunci o minge vertical în sus. Ce viteză are la înălțimea maximă?
      </p>
      <div className="space-y-2">
        {["5 m/s", "0 m/s", "10 m/s"].map((answer, i) => (
          <div key={answer} className={`${styles.answer} ${[styles.wrong, styles.correct, ""][i]}`}>
            <span className="grid size-6 place-items-center rounded-lg bg-black/5 text-xs">{"ABC"[i]}</span>
            {answer}
            {i === 0 && <X size={18} strokeWidth={3} />}
            {i === 1 && <Check size={18} strokeWidth={3} />}
          </div>
        ))}
      </div>
      <div className="relative mt-3 text-center text-sm font-bold">
        <div className={`${styles.submit} rounded-xl bg-[#7049ef] py-3 text-white`}>Verifică răspunsul</div>
        <div className={`${styles.feedback} absolute inset-0 grid place-items-center rounded-xl bg-emerald-50 text-emerald-800`}>
          Răspuns corect · B
        </div>
      </div>
    </>
  )
}

function Simulation() {
  return (
    <>
      <p className="text-xs font-bold text-violet-700">Simulare</p>
      <p className="mb-4 mt-1 text-[19px] font-extrabold tracking-tight">Aruncarea verticală</p>
      <BallFlight simulation />
      <p className="mt-4 rounded-2xl bg-violet-50 p-3 text-[14px] font-semibold leading-snug text-violet-950">
        La vârf, viteza este zero pentru o clipă. Gravitația continuă să acționeze.
      </p>
    </>
  )
}

function Results() {
  return (
    <div className="text-center">
      <p className="text-xs font-bold text-violet-700">Mecanică</p>
      <p className="mt-1 text-xl font-extrabold tracking-tight">Progresul tău</p>
      <div className="relative mx-auto my-5 grid size-40 place-items-center">
        <svg viewBox="0 0 160 160" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="13">
          <circle cx="80" cy="80" r="71" stroke="#e9e5fb" />
          <circle cx="80" cy="80" r="71" stroke="#7049ef" pathLength="100" strokeDasharray="80 100" strokeLinecap="round" className={styles.score} />
        </svg>
        <div className="text-xs font-semibold text-zinc-500">
          <strong className="block text-4xl font-black tracking-tighter text-[#19172d]">8/10</strong>
          grile corecte
        </div>
      </div>
      <div className="flex justify-between">
        {Array.from({ length: 10 }, (_, i) => {
          const missed = i === 3 || i === 9
          const Icon = missed ? X : Check
          return <Icon key={i} size={19} strokeWidth={3} className={`rounded-full p-0.5 ${missed ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`} />
        })}
      </div>
      <div className="mt-7 flex items-center gap-3 rounded-2xl bg-orange-50 p-4 text-left">
        <RotateCcw className="shrink-0 text-orange-600" size={20} />
        <div className="text-xs font-semibold text-orange-800">
          De repetat
          <strong className="mt-1 block text-sm text-orange-950">Aruncarea verticală</strong>
        </div>
      </div>
    </div>
  )
}

function Phone({ step }: { step: number }) {
  const Screen = steps[step].screen
  return (
    <div className={styles.phone} aria-hidden="true">
      <div className={styles.edge} />
      <div className={styles.frame}>
        <div className={styles.glass}>
          <div className="flex h-9 items-center justify-between px-6 text-[12px] font-extrabold">
            9:41
            <div className={styles.camera} />
            <div className="flex items-center gap-1"><Signal size={14} /><Wifi size={13} /><BatteryFull size={17} /></div>
          </div>
          <div className="mx-5 mb-4 mt-2 flex items-center gap-1.5 text-[14px] font-black tracking-tight">
            <Rocket size={20} /> PLANCK
          </div>
          <div key={step} className={`${styles.scene} mx-5`}><Screen /></div>
          <div className="absolute inset-x-0 bottom-2 mx-auto h-1 w-24 rounded-full bg-zinc-900" />
        </div>
      </div>
    </div>
  )
}

export function HomepageLearningDemo() {
  const stage = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(0)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [showStill, setShowStill] = useState(false)

  function chooseStep(index: number) {
    if (index === step) return
    setShowStill(paused)
    setStep(index)
  }

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updateMotion = () => setReduced(motion.matches)
    updateMotion()
    motion.addEventListener("change", updateMotion)

    const element = stage.current!
    const mobile = window.matchMedia("(max-width: 767px) and (prefers-reduced-motion: no-preference)")
    let frame = 0
    let intersection = 0
    let inView = false

    function updateTilt() {
      frame = 0
      const { top, height } = element.getBoundingClientRect()
      // Zero at the viewport center, opposite angles on entry and exit.
      const offset = (2 * top + height - window.innerHeight) / (window.innerHeight + height)
      const t = Math.max(-1, Math.min(1, offset * 1.4))
      element.style.setProperty("--scroll-tilt", `rotateX(${12 * t}deg) rotateY(${-24 * t}deg) rotateZ(${-8 * t}deg)`)
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(updateTilt)
    }

    function stop() {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
      frame = 0
    }

    function sync() {
      stop()
      setVisible(intersection >= 0.35 && !document.hidden)
      if (!mobile.matches || !inView || document.hidden || paused) return
      schedule()
      window.addEventListener("scroll", schedule, { passive: true })
      window.addEventListener("resize", schedule)
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      intersection = entry.intersectionRatio
      sync()
    }, { threshold: [0, 0.35] })
    observer.observe(element)
    mobile.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    return () => {
      stop()
      observer.disconnect()
      motion.removeEventListener("change", updateMotion)
      mobile.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [paused])

  function tilt(event: PointerEvent<HTMLElement>) {
    if (!stage.current || event.pointerType !== "mouse" || reduced || paused) return
    const { left, top, width, height } = stage.current.getBoundingClientRect()
    const x = Math.max(-1, Math.min(1, (event.clientX - left) / width * 2 - 1))
    const y = Math.max(-1, Math.min(1, (event.clientY - top) / height * 2 - 1))
    stage.current.style.setProperty("--tilt", `rotateX(${-y * 10}deg) rotateY(${x * 18}deg) rotateZ(${x * 3}deg)`)
  }

  return (
    <section id="home-learning-demo" aria-labelledby="learning-demo-title"
      className="scroll-mt-14 bg-white pt-7 pb-4 text-[#19172d] md:scroll-mt-16 md:pt-8 md:pb-16"
      onPointerMove={tilt} onPointerLeave={() => stage.current?.style.removeProperty("--tilt")}>
      <div className="mx-auto grid max-w-6xl items-center gap-y-7 px-5 md:grid-cols-2 md:gap-x-8 md:gap-y-9 lg:gap-x-16 lg:px-8">
        <div className="text-center md:col-start-2 md:self-end md:text-left">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.16em] text-violet-700">Cum înveți pe PLANCK</p>
          <h2 id="learning-demo-title" className="text-4xl font-black leading-[1.07] tracking-[-0.05em] sm:text-5xl lg:text-[56px]">
            Fizica prinde{" "}
            <span className="bg-gradient-to-r from-[#6843e9] via-[#944acb] to-[#dc6248] bg-clip-text text-transparent">viață.</span>
          </h2>
        </div>

        <div className={`${styles.demo} max-md:order-first md:col-start-1 md:row-span-2 md:row-start-1`} data-running={visible && !paused} data-still={reduced || showStill}>
          <p className="sr-only">
            La aruncarea verticală în sus, elevul alege 5 m/s. La înălțimea maximă viteza este de fapt zero.
            Elevul răspunde corect la 8 din 10 grile și primește recomandarea să repete aruncarea verticală.
          </p>
          <div ref={stage} className={styles.stage}>
            <div className={styles.orbit} aria-hidden="true"><i /><i /><i /></div>
            <Phone step={step} />
          </div>
          <div className="mt-4 flex items-center justify-center gap-1.5" role="group" aria-label="Demonstrație de învățare">
            {!reduced && (
              <button type="button" className="grid size-10 place-items-center rounded-full bg-violet-50 text-violet-700 hover:bg-violet-100"
                onClick={() => { setShowStill(false); setPaused(!paused) }} aria-label={paused ? "Reia animația" : "Pune animația pe pauză"}>
                {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
              </button>
            )}
            {steps.map(({ title, duration }, i) => (
              <button type="button" key={title} aria-label={title} aria-pressed={i === step} onClick={() => chooseStep(i)}
                className="flex h-11 w-9 items-center">
                <span className="block h-1.5 w-full overflow-hidden rounded-full bg-[#e6e1f6]">
                  {i === step && <span className={styles.timer} style={{ animationDuration: `${duration}ms` }}
                    onAnimationEnd={() => setStep((i + 1) % steps.length)} />}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto grid max-w-md gap-5 md:col-start-2 md:mx-0 md:self-start lg:gap-7">
          {steps.map(({ title, copy, icon: Icon, color }, i) => (
            <button type="button" key={title} className="group flex gap-4 rounded-xl text-left lg:gap-5"
              aria-pressed={i === step} onClick={() => chooseStep(i)}>
              <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${color}`}><Icon size={25} /></span>
              <span>
                <span className={`block text-xl font-extrabold tracking-tight group-hover:text-violet-700 ${i === step ? "text-violet-700" : ""}`}>{title}</span>
                <span className="mt-1 block text-pretty leading-relaxed text-zinc-600 lg:text-lg">{copy}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
