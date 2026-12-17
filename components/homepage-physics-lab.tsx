"use client"

import { useState } from "react"
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react"
import { trackFunnelEvent } from "@/lib/funnel-analytics"

const violet = "#7049ef"
const ink = "#25213f"
const coral = "#cd5038"
const radians = (angle: number) => angle * Math.PI / 180
const number = new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 2 })

function Incline({ value }: { value: number }) {
  const x = 119 * Math.cos(radians(value))
  const y = 119 * Math.sin(radians(value))
  return <>
    <path d={`M${220-x} ${125+y} L${220+x} ${125-y} v${2*y} Z`} fill="#e5dfff" stroke="#ada0eb" strokeWidth="2"/>
    <path d={`M42 ${125+y} H398`} stroke={ink} strokeWidth="2"/>
    <path d={`M${278-x} ${125+y} a58 58 0 0 0 ${58*Math.cos(radians(value))-58} ${-58*Math.sin(radians(value))}`} stroke={violet} fill="none" strokeWidth="2"/>
    <text x={296-x} y={value < 13 ? 148+y : 130+y-76*Math.tan(radians(value/2))} fill={violet}>{value}°</text>
    <g transform={`translate(220 125) rotate(${-value})`}>
      <path d="M-119 0 H119" stroke={ink} strokeWidth="3" />
      <rect x="-32" y="-46" width="64" height="45" rx="6" fill={violet}/>
      <text x="0" y="-18" fill="white" textAnchor="middle">2 kg</text>
      <path d="M-40 -23 H-100" stroke={coral} strokeWidth="3" markerEnd="url(#lab-arrow)" />
      <text x="-78" y="-34" fill={coral}>a</text>
    </g>
    <text x="26" y="34" fill={ink}>g = 10 m/s²</text>
  </>
}

function Gas({ value }: { value: number }) {
  const height = 22 * value
  const curve = Array.from({ length: 61 }, (_, i) => {
    const v = 2 + i / 10
    return `${i ? "L" : "M"}${230 + 22*v} ${202-320/v}`
  }).join(" ")
  return <>
    <rect x="38" y={205-height} width="134" height={height} fill="#e1dcff"/>
    {Array.from({ length: 20 }, (_, i) =>
      <circle key={i} cx={49 + (i*47)%113} cy={198 - (height-14)*((i*7)%20)/19} r="3.5" fill={violet}/>
    )}
    <path d="M38 22 V205 H172 V22" stroke={ink} strokeWidth="3" fill="none"/>
    <path d={`M105 8 V${201-height}`} stroke="#958bb9" strokeWidth="12"/>
    <rect x="39" y={195-height} width="132" height="10" rx="3" fill={ink}/>
    <text x="105" y="230" textAnchor="middle">T constantă</text>
    <path d="M230 26 V202 H418" fill="none" stroke={ink} strokeWidth="2"/>
    <text x="204" y="34">p</text><text x="405" y="226">V</text>
    <path d={curve} stroke={violet} strokeWidth="3" fill="none"/>
    <path d={`M230 ${202-320/value} H${230+22*value} V202`} stroke={coral} strokeDasharray="5 4" strokeWidth="2" fill="none"/>
    <circle cx={230+22*value} cy={202-320/value} r="6" fill={coral}/>
  </>
}

function Circuit({ value }: { value: number }) {
  const current = 12 / value
  return <>
    <path d="M70 115 V55 H370 V193 H70 V130" stroke={ink} strokeWidth="3" fill="none" strokeLinejoin="round"/>
    <path d="M48 115 H92 M59 130 H81" stroke={ink} strokeWidth="4"/>
    <text x="36" y="105">+</text><text x="37" y="146">−</text>
    <text x="98" y="128">12 V</text>
    <rect x="172" y="36" width="96" height="38" fill="#e6dfff" stroke={violet} strokeWidth="3" rx="4"/>
    <text x="220" y="61" fill={violet} textAnchor="middle">{value} Ω</text>
    <circle cx="370" cy="123" r="25" fill="white" stroke={ink} strokeWidth="3"/>
    <text x="370" y="129" textAnchor="middle">A</text>
    <path d="M138 193 H94" stroke={coral} strokeWidth="3" markerEnd="url(#lab-arrow)"/>
    <text x="110" y="182" fill={coral}>I</text>
    <path d="M175 160 A55 55 0 0 1 285 160" fill="none" stroke="#ddd6fe" strokeWidth="9" strokeLinecap="round"/>
    <path d="M230 160 h-51" transform={`rotate(${180*current/6} 230 160)`} stroke={coral} strokeWidth="4" strokeLinecap="round"/>
    <circle cx="230" cy="160" r="6" fill={ink}/>
    <text x="166" y="182" textAnchor="middle">0</text><text x="293" y="182" textAnchor="middle">6 A</text>
  </>
}

function Mirror({ value }: { value: number }) {
  const s = Math.sin(radians(value))
  const c = Math.cos(radians(value))
  return <>
    <rect x="28" y="194" width="384" height="12" rx="3" fill="#cabffd"/>
    <path d="M28 194 H412" stroke={ink} strokeWidth="3"/>
    <path d="M220 29 V194" stroke={ink} strokeWidth="1.5" strokeDasharray="5 5"/>
    <text x="220" y="20" textAnchor="middle">Normală</text>
    <text x="220" y="231" textAnchor="middle">Oglindă plană</text>
    <path d={`M${220-164*s} ${194-164*c} L220 194 L${220+164*s} ${194-164*c}`} stroke={violet} strokeWidth="3" fill="none"/>
    <circle cx={220-164*s} cy={194-164*c} r="7" fill={violet}/>
    {[-1, 1].map(side => <g key={side}>
      <path d={`M220 138 A56 56 0 0 ${side > 0 ? 1 : 0} ${220+side*56*s} ${194-56*c}`} fill="none" stroke={coral} strokeWidth="2"/>
      <path d="M-6 6 L0 -5 L6 6 Z" fill={violet} transform={`translate(${220+side*115*s} ${194-115*c}) rotate(${side === 1 ? value : 180-value})`}/>
      <text x={220+side*84*Math.sin(radians(value/2))} y={199-84*Math.cos(radians(value/2))} fill={coral} textAnchor="middle">{side === 1 ? "r" : "i"}</text>
    </g>)}
  </>
}

const labs = [
  {
    label: "Mecanică", title: "Planul înclinat", diagram: Incline,
    input: "Unghiul planului", unit: "°", min: 5, max: 60, initial: 15,
    output: "Accelerația", outputUnit: "m/s²", calculate: (x: number) => 10*Math.sin(radians(x)),
    task: "Un corp alunecă fără frecare. La ce unghi ajunge accelerația la jumătate din accelerația gravitațională?",
    tip: "Modifică înclinarea până când accelerația ajunge la 5 m/s².",
    hints: ["Mărește unghiul. Pe un plan mai înclinat, corpul accelerează mai mult.", "Micșorează unghiul. Accelerația trebuie să scadă la 5 m/s²."],
    answer: 30, formula: "a = g · sin α",
    why: "Pe direcția planului acționează componenta mg · sin α. Împarți la masă și obții a = g · sin α. La 30°, sin α = ½, deci a = 5 m/s².",
  },
  {
    label: "Termodinamică", title: "Gazul ideal", diagram: Gas,
    input: "Volumul gazului", unit: " L", min: 2, max: 8, initial: 3,
    output: "Presiunea", outputUnit: "kPa", calculate: (x: number) => 600/x,
    task: "Gazul ocupă 3 L la 200 kPa. La ce volum scade presiunea la jumătate dacă temperatura rămâne constantă?",
    tip: "Deplasează pistonul și urmărește punctul de pe grafic până la 100 kPa.",
    hints: ["Presiunea e prea mare. Mărește volumul ca să o reduci.", "Presiunea a scăzut sub 100 kPa. Comprimă puțin gazul."],
    answer: 6, formula: "p₁V₁ = p₂V₂",
    why: "Pentru aceeași cantitate de gaz la temperatură constantă, produsul pV rămâne constant. V₂ = 200 · 3 / 100 = 6 L.",
  },
  {
    label: "Electricitate", title: "Legea lui Ohm", diagram: Circuit,
    input: "Rezistența", unit: " Ω", min: 2, max: 24, initial: 4,
    output: "Intensitatea curentului", outputUnit: "A", calculate: (x: number) => 12/x,
    task: "Ai o sursă ideală de 12 V. Ce rezistență alegi pentru ca ampermetrul ideal să indice 2 A?",
    tip: "Modifică rezistența și urmărește cum se schimbă indicația ampermetrului.",
    hints: ["Intensitatea depășește 2 A. Încearcă o rezistență mai mare.", "Intensitatea e sub 2 A. Ce se întâmplă dacă micșorezi rezistența?"],
    answer: 6, formula: "I = U / R",
    why: "La tensiune constantă, curentul este invers proporțional cu rezistența. Din relația lui Ohm rezultă R = U / I = 12 / 2 = 6 Ω.",
  },
  {
    label: "Optică", title: "Reflexia luminii", diagram: Mirror,
    input: "Unghiul de incidență", unit: "°", min: 10, max: 80, initial: 35,
    output: "Unghiul dintre raze", outputUnit: "°", calculate: (x: number) => 2*x,
    task: "Cum orientezi raza incidentă astfel încât raza reflectată să fie perpendiculară pe ea?",
    tip: "Măsoară unghiurile față de normală. Caută poziția în care suma lor este 90°.",
    hints: ["Razele formează un unghi ascuțit. Îndepărtează raza incidentă de normală.", "Razele formează un unghi obtuz. Apropie raza incidentă de normală."],
    answer: 45, formula: "i = r",
    why: "Unghiul de reflexie este egal cu cel de incidență. Între cele două raze ai i + r = 2i. Pentru 90° ai nevoie de i = 45°.",
  },
]

function Experiment({ lab, onNext }: { lab: typeof labs[number]; onNext: () => void }) {
  const [value, setValue] = useState(lab.initial)
  const [checked, setChecked] = useState(false)
  const solved = checked && value === lab.answer
  const Diagram = lab.diagram
  const result = number.format(lab.calculate(value)) + (lab.outputUnit === "°" ? "" : " ") + lab.outputUnit

  return (
    <div className="grid items-center gap-6 rounded-[28px] border border-violet-100 bg-white p-4 shadow-[0_20px_60px_-32px_#5031aa45] sm:p-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
      <div className="lg:col-start-2 lg:row-start-1">
        <p className="mb-2 text-sm font-bold text-violet-700">Provocare de BAC</p>
        <h3 className="text-2xl font-black tracking-tight sm:text-3xl">{lab.title}</h3>
        <p className="mt-3 text-lg leading-snug">{lab.task}</p>
      </div>
      <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <div className="relative overflow-hidden rounded-2xl bg-[#f7f6fc]">
          <svg viewBox="0 0 440 246" className="w-full font-semibold" role="img"
            aria-label={lab.title + ". " + lab.input + " " + value + lab.unit + ". " + lab.output + " " + result}>
            <defs>
              <marker id="lab-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
                <path d="M0 0 L6 3 L0 6Z" fill={coral}/>
              </marker>
            </defs>
            <Diagram value={value}/>
          </svg>
          <div className="flex items-center justify-between gap-2 bg-[#ede9ff] px-4 py-3 text-sm font-medium">
            {lab.output}
            <output className="shrink-0 text-lg font-bold tabular-nums text-violet-800">{result}</output>
          </div>
        </div>
        <label className="mt-5 block text-sm font-semibold">
          <span className="flex justify-between">{lab.input} <span className="text-violet-700">{value}{lab.unit}</span></span>
          <input type="range" min={lab.min} max={lab.max} value={value} aria-label={lab.input}
            aria-valuetext={value + lab.unit} className="h-10 w-full cursor-pointer accent-violet-600"
            onChange={event => { setValue(event.target.valueAsNumber); setChecked(false) }}/>
        </label>
        <div className="flex justify-between text-xs text-zinc-500">
          <span>{lab.min}{lab.unit}</span><span>{lab.max}{lab.unit}</span>
        </div>
      </div>
      <div className="space-y-4 lg:col-start-2 lg:row-start-2 lg:self-start">
        <div role="status" className="rounded-2xl bg-violet-50 p-4 text-sm leading-relaxed text-violet-950">
          {solved ? <><strong className="mb-1 flex items-center gap-2"><CheckCircle2 size={18}/> Corect! {lab.formula}</strong>{lab.why}</>
            : checked ? <><strong>Mai încearcă. </strong>{lab.hints[value < lab.answer ? 0 : 1]}</> : lab.tip}
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => {
            if (solved) return onNext()
            setChecked(true)
            trackFunnelEvent("physics_lab_checked", { topic: lab.label, correct: value === lab.answer })
          }} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#6944e9] px-3 text-sm font-bold text-white hover:bg-[#5733d2]">
            {solved ? "Următoarea simulare" : "Verifică răspunsul"} <ArrowRight size={17}/>
          </button>
          <button type="button" title="Resetează simularea" aria-label="Resetează simularea"
            className="grid size-12 place-items-center rounded-full border border-zinc-200 hover:bg-zinc-50"
            onClick={() => { setChecked(false); setValue(lab.initial) }}><RotateCcw size={17}/></button>
        </div>
      </div>
    </div>
  )
}

export function HomepagePhysicsLab() {
  const [index, setIndex] = useState(0)
  return (
    <section id="simulari" className="scroll-mt-14 sm:scroll-mt-16 bg-[#f7f6fc]">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-24">
        <h2 className="text-balance text-center text-3xl font-black tracking-tight sm:text-5xl">Ce se schimbă dacă modifici o singură mărime?</h2>
        <p className="mx-auto mt-4 max-w-xl text-center text-lg text-zinc-600">
          Încearcă o simulare de fizică. Fă o predicție, mișcă glisorul și verifică prin calcul ce ai observat.
        </p>
        <div className="mx-auto my-7 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Alege simularea">
          {labs.map((lab, i) => <button key={lab.label} type="button" aria-pressed={index === i}
            className="min-h-11 rounded-full border border-violet-100 bg-white px-2 text-sm font-bold text-violet-800 hover:border-violet-400 aria-pressed:bg-[#282347] aria-pressed:text-white"
            onClick={() => setIndex(i)}>{lab.label}</button>)}
        </div>
        <Experiment key={index} lab={labs[index]} onNext={() => {
          setIndex((index + 1) % labs.length)
          document.getElementById("simulari")?.scrollIntoView({ block: "start" })
        }}/>
      </div>
    </section>
  )
}
