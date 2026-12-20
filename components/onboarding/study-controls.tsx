"use client"

import { useRef, useState, type CSSProperties } from "react"
import { ArrowLeft, ArrowRight, BookOpen, Quote, Sparkles, TrendingUp } from "lucide-react"
import { dailyOptions, grade, moods, targetFeedback, type Answers } from "@/lib/physics-onboarding"
import { STUDENT_TESTIMONIALS } from "@/lib/student-testimonials"
import { PlanckGuide } from "./planck-guide"
import s from "./study.module.css"

export type QuestionProps = { a: Answers; update: (patch: Partial<Answers>) => void }

function Arrow({ next, onClick, disabled }: { next?: boolean; onClick: () => void; disabled?: boolean }) {
  const Icon = next ? ArrowRight : ArrowLeft
  return <button type="button" className={s.arrow} aria-label={next ? "Înainte" : "Înapoi"} onClick={onClick} disabled={disabled}><Icon size={20}/></button>
}

export function EmotionWheel({ a, update }: QuestionProps) {
  const [position, setPosition] = useState(a.mood)
  const drag = useRef<number | null>(null)
  const mood = moods[a.mood]
  const move = (offset: number) => {
    setPosition(position + offset)
    update({ mood: ((position + offset) % moods.length + moods.length) % moods.length })
  }
  return <div>
    <p className={s.caption}>Starea mea</p>
    <div className={s.picker}>
      <Arrow onClick={() => move(-1)}/>
      <strong aria-live="polite" style={{ color: mood.color }}>{mood.title}</strong>
      <Arrow next onClick={() => move(1)}/>
    </div>
    <svg viewBox="0 0 500 284" className={s.wheel} role="slider" aria-label="Nivel de stres" tabIndex={0}
      aria-valuemin={1} aria-valuemax={5} aria-valuenow={a.mood + 1} aria-valuetext={mood.title}
      onKeyDown={e => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault()
          move(e.key === "ArrowRight" ? 1 : -1)
        }
      }}
      onPointerDown={e => { drag.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerCancel={() => { drag.current = null }}
      onPointerUp={e => {
        if (drag.current == null) return
        const delta = drag.current - e.clientX
        drag.current = null
        const box = e.currentTarget.getBoundingClientRect()
        const fraction = (e.clientX - box.left) / box.width
        if (Math.abs(delta) > 18) move(Math.sign(delta))
        else if (fraction < .33 || fraction > .67) move(fraction < .33 ? -1 : 1)
      }}>
      <g className={s.spin} style={{ transform: `rotate(${-position * 36}deg)` }}>
        {Array.from({ length: 10 }, (_, i) => <g key={i} transform={`rotate(${i * 36} 250 370)`}>
          <path d="M140.3 32.4 A355 355 0 0 1 359.7 32.4 L304.5 202.6 A176 176 0 0 0 195.5 202.6Z" fill={moods[i % 5].fill}/>
          <path d="M191 188 A191 191 0 0 1 309 188 L304.5 202.6 A176 176 0 0 0 195.5 202.6Z" fill="#351955" opacity=".09"/>
          <circle cx="250" cy="99" r="67" fill="white" opacity=".34"/>
          <svg x="185" y="37" width="130" height="124"><PlanckGuide mood={i % 5}/></svg>
        </g>)}
      </g>
      <path d="M242 170 Q250 153 258 170 L275 222 A26 26 0 1 1 225 222Z" fill="#342959" stroke="white" strokeWidth="5"/>
      <circle cx="250" cy="228" r="8" fill="white"/>
    </svg>
    <p className={s.caption}>Glisează roata sau apasă pe săgeți.</p>
  </div>
}

export function Reviews() {
  const [index, setIndex] = useState(0)
  const review = STUDENT_TESTIMONIALS[index]
  const count = STUDENT_TESTIMONIALS.length
  return <div className={s.reviews}>
    <blockquote key={index} aria-live="polite">
      <Quote size={30} fill="currentColor"/>
      {review.quote}
    </blockquote>
    <div className={s.picker}>
      <Arrow onClick={() => setIndex((index + count - 1) % count)}/>
      <div className={s.avatar}>{review.name[0]}</div>
      <Arrow next onClick={() => setIndex((index + 1) % count)}/>
    </div>
    <strong>{review.name}</strong>
    <p className={s.caption}>{review.role}</p>
    <div className={s.dots}>{STUDENT_TESTIMONIALS.map((item, i) => <i key={item.id} data-active={index === i}/>)}</div>
  </div>
}

export function CurrentGrade({ a, update }: QuestionProps) {
  return <div className={s.controls}>
    <output className={s.number}>{a.current === 4 ? "≤ 4" : grade(a.current)}</output>
    <h2>{a.current < 6 ? "Pornim de la bază" : a.current < 8.5 ? "Consolidăm ce știi deja" : "Lucrăm la detaliile care fac diferența"}</h2>
    <input type="range" min={4} max={10} step={0.1} value={a.current} aria-label="Nota actuală"
      style={{ "--percent": (a.current - 4) / 6 * 100 + "%" } as CSSProperties}
      onChange={e => {
        const current = e.target.valueAsNumber
        update({ current, target: Math.max(current, a.target) })
      }}/>
    <div className={s.ends}><span>4 sau mai puțin</span><span>7</span><span>10</span></div>
    <p className={s.caption}>Poți folosi nota de la ultimul test sau o estimare.</p>
  </div>
}

const timeLabels = { "15": "Încep cu pași mici", "30": "Îmi formez un obicei", "60": "Îmi fac timp pentru aprofundare" }

export function DailyTime({ a, update }: QuestionProps) {
  const fraction = Number(a.minutes) / 60
  return <div className={s.time}>
    <div className={s.dial}>
      <svg viewBox="0 0 240 240" fill="none" aria-hidden="true">
        <circle cx="120" cy="120" r="102" stroke="#ece7ff" strokeWidth="19"/>
        <circle cx="120" cy="120" r="102" stroke="#8052ec" strokeWidth="19" strokeLinecap="round" transform="rotate(-90 120 120)"
          pathLength="100" strokeDasharray="100" strokeDashoffset={100 - fraction * 100}/>
        {[0, 90, 180, 270].map(angle => <circle key={angle} cx="120" cy="18" r="3" fill="white" transform={`rotate(${angle} 120 120)`}/>)}
        <g style={{ transform: `rotate(${360 * fraction}deg)` }}>
          <circle cx="120" cy="18" r="11" fill="white" stroke="#6b3cd7" strokeWidth="5"/>
        </g>
        <path d="M120 179 Q105 169 73 173 V162 L120 169 L167 162 V173 Q136 169 120 179" fill="#a896ff"/>
        <path d="M120 174 Q101 161 78 165 V150 Q106 146 120 157 Q134 146 162 150 V165 Q139 161 120 174Z" fill="#faf7ff" stroke="#6b3cd7" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M120 170 V144 Q120 120 142 122 Q142 142 120 142 M120 154 Q97 154 96 136 Q117 135 120 154" stroke="#13a98c" strokeWidth="3" fill="#57d8b8" strokeLinejoin="round"/>
        <path d="M82 114l3 8 8 3-8 3-3 8-3-8-8-3 8-3z M159 129l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffc354"/>
      </svg>
      <strong>{a.minutes} <small>min</small></strong>
    </div>
    <h2>{timeLabels[a.minutes]}</h2>
    <div className={s.chips}>{dailyOptions.map(minutes =>
      <button key={minutes} aria-pressed={a.minutes === minutes} onClick={() => update({ minutes })}>{minutes} min</button>)}</div>
    <p className={s.caption}>{Number(a.minutes) * 7} de minute de fizică pe săptămână</p>
  </div>
}

export function TargetGrade({ a, update }: QuestionProps) {
  const { label, tip } = targetFeedback(a)
  const position = (n: number) => (n - 4) / 6 * 100 + "%"
  const min = Math.max(a.current, 5)
  return <div className={s.controls}>
    <output className={s.number}>{grade(a.target)}</output>
    <h2>{a.target === 10 ? "Țintesc nota maximă" : "Obiectivul meu la fizică"}</h2>
    <div className={s.ruler}>
      <div style={{ left: position(a.current), width: ((a.target - a.current) / 6) * 100 + "%" }}/>
      <span style={{ left: `clamp(34px, ${position(a.current)}, 100% - 34px)` }}>Acum {grade(a.current)}</span>
      {Array.from({ length: 61 }, (_, i) => <i key={i}>{i % 10 === 0 && <b>{i / 10 + 4}</b>}</i>)}
      <em style={{ left: position(a.target) }}/>
      <input type="range" aria-label="Nota țintă" min={4} max={10} step={0.1} value={a.target}
        onChange={e => update({ target: Math.max(min, e.target.valueAsNumber) })}/>
    </div>
    <strong className={s.badge} aria-live="polite"><TrendingUp size={18}/>{label} la {a.minutes} min/zi</strong>
    <p className={s.caption}>{tip} Estimare orientativă.</p>
  </div>
}

export function MoodFeedback({ a }: Pick<QuestionProps, "a">) {
  const mood = moods[a.mood]
  return <div className={s.feedback}>
    <div className={s.halo} style={{ backgroundColor: mood.fill }}><PlanckGuide mood={a.mood}/></div>
    <strong style={{ color: mood.color }}>{mood.title}</strong>
    <h2>{mood.heading}</h2>
    <p>{mood.tip}</p>
    <div className={s.path}><BookOpen/><i/><Sparkles/></div>
  </div>
}
