import type { LessonId } from "@/lib/physics-text/catalog"
import type { ReactNode } from "react"

function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="mt-5 rounded-2xl border border-slate-100 p-3">
      <svg viewBox="0 0 320 156" aria-hidden="true" className="mx-auto w-full max-w-[460px]"
        fill="#334155" fontSize="12" fontWeight="600" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
      <figcaption className="mx-auto max-w-md text-center text-sm leading-5 text-slate-600">{caption}</figcaption>
    </figure>
  )
}

const gas = {
  "transformarea-izobara": ["M80 48H260", "Presiunea rămâne fixă. Aria dreptunghiului este lucrul efectuat la destindere."],
  "transformarea-izocora": ["M160 112V26", "Volumul rămâne fix. Segmentul vertical nu delimitează nicio arie sub el."],
  "transformarea-izoterma": ["M80 30C110 80 165 96 260 107", "La destindere izotermă, presiunea scade și gazul primește căldură."],
  "transformarea-adiabatica": ["M80 30C108 91 158 109 260 118", "Adiabata coboară mai repede decât izoterma punctată prin aceeași stare inițială."],
} as const

export function Diagram({ slug }: { slug: LessonId }) {
  if (slug in gas || slug === "lucrul-mecanic-si-energia-interna") {
    const [curve, caption] = gas[slug === "lucrul-mecanic-si-energia-interna" ? "transformarea-izobara" : slug as keyof typeof gas]
    return (
      <Figure caption={caption}>
        <path d="M37 14V132H299" fill="none" stroke="#64748b" strokeWidth="1.5" />
        <text x="20" y="20">p</text><text x="298" y="149">V</text>
        {slug === "transformarea-adiabatica" && <path d={gas["transformarea-izoterma"][0]} stroke="#f97316" strokeDasharray="4 4" strokeWidth="2" fill="none" />}
        {slug !== "transformarea-izocora" && <>
          <path d={curve + "V131H80Z"} fill="#8b5cf6" opacity=".14" />
          <text x="76" y="147">V₁</text><text x="254" y="147">V₂</text>
        </>}
        <path d={curve} strokeWidth="3" stroke="#7039bc" fill="none" />
        {slug === "transformarea-izocora" ? <><text x="170" y="112">1</text><text x="170" y="28">2</text></> :
          <><text x="65" y="37">1</text><text x="269" y={curve.endsWith("H260") ? 50 : 112}>2</text></>}
      </Figure>
    )
  }
  switch (slug) {
    case "miscarea-uniform-variata":
    case "miscarea-rectilinie-uniforma": {
      const braking = slug === "miscarea-uniform-variata"
      return <Figure caption={braking ? "Frânare uniformă. Aria violetă este drumul de 24 m." : "Poziția scade cu 3 m în fiecare secundă. Panta este negativă."}>
        <path d="M45 14V126H296" fill="none" stroke="#64748b" strokeWidth="1.5" />
        <text x="44" y="12">{braking ? "v (m/s)" : "x (m)"}</text><text x="280" y="146">t (s)</text>
        {braking && <path d="M45 30L261 126H45Z" fill="#ede9fe" />}
        <path d="M45 78H153V126" fill="none" stroke="#64748b" strokeDasharray="4 4" />
        <path d="M45 30L261 126" stroke="#7039bc" strokeWidth="3" />
        <text x="22" y="34">12</text><text x="28" y="82">6</text><text x="29" y="141">0</text>
        <text x="150" y="141">2</text><text x="258" y="141">4</text>
      </Figure>
    }
    case "forta-normala":
    case "forta-de-frecare":
    case "legile-lui-newton":
    case "notiunea-de-forta": {
      const vertical = slug === "forta-normala"
      return <Figure caption={vertical ? "Tracțiunea în sus reduce apăsarea pe masă. În repaus, N + T = G." : "Corpul alunecă spre dreapta. Frecarea se opune mișcării, iar pe verticală forțele se echilibrează."}>
        <path d="M23 100H298" stroke="#cbd5e1" strokeWidth="5" />
        <rect x="121" y="50" width="78" height="48" rx="6" fill="#e0e7ff" />
        <g fill="none" strokeWidth="2.5">
          <path d="M160 74V135m-5 -6 5 6 5 -6" stroke="#db2777" />
          <path d={vertical ? "M145 98V61m-5 6 5 -6 5 6" : "M160 98V37m-5 6 5 -6 5 6"} stroke="#059669" />
          {vertical ? <path d="M175 50V26m-5 6 5 -6 5 6" stroke="#2563eb" /> :
            <><path d="M199 74H289m-6 -5 6 5 -6 5" stroke="#2563eb" /><path d="M121 98H66m6 -5 -6 5 6 5" stroke="#ea580c" /></>}
        </g>
        <text x="168" y="141">G</text><text x={vertical ? 129 : 154} y={vertical ? 60 : 27}>N</text>
        {vertical ? <text x="184" y="28">T</text> : <><text x="270" y="65">F</text><text x="62" y="85">Ff</text></>}
      </Figure>
    }
    case "planul-inclinat":
      return <Figure caption="Pe o rampă la 30°, greutatea se descompune într-o componentă paralelă cu planul și una perpendiculară.">
        <path d="M58 141L282 12V141Z" fill="#e0e7ff" />
        <path d="M58 141L282 12M58 141H282" stroke="#64748b" strokeWidth="2" />
        <path d="M96 141A38 38 0 0 0 91 122" stroke="#475569" fill="none" />
        <text x="100" y="133">30°</text>
        <rect x="134" y="47" width="52" height="32" transform="rotate(-30 160 63)" fill="#c4b5fd" rx="4" />
        <path d="M131 80L160 130L189 113" stroke="#64748b" strokeDasharray="3 4" fill="none" />
        <g strokeWidth="2.5" fill="none">
          <path d="M160 63V130m-4 -6 4 6 4 -6" stroke="#e11d48" />
          <path d="M160 63L131 80m3 -7 -3 7 8 1" stroke="#0f766e" />
          <path d="M160 63L189 113m-7 -3 7 3 1 -8" stroke="#2563eb" />
        </g>
        <text x="149" y="145">G</text><text x="65" y="79">mg sin α</text><text x="196" y="118">mg cos α</text>
      </Figure>
    case "lentile-subtiri":
      return <Figure caption="Pentru obiectul la −30 cm și focala de 10 cm, razele se intersectează la +15 cm. Imaginea este răsturnată și are jumătate din înălțimea obiectului.">
        <path d="M12 80H306" stroke="#94a3b8" strokeWidth="1.5" />
        <path d="M182 7Q158 80 182 151Q206 80 182 7" fill="#bae6fd" stroke="#0284c7" />
        <g fill="none" strokeWidth="1.8">
          <path d="M32 30H182L287 135" stroke="#d97706" />
          <path d="M32 30L302 120" stroke="#7c3aed" />
          <path d="M32 80V30m-4 6 4 -6 4 6" stroke="#059669" strokeWidth="3" />
          <path d="M257 80V105m-4 -6 4 6 4 -6" stroke="#e11d48" strokeWidth="3" />
        </g>
        <circle cx="132" cy="80" r="3" /><circle cx="232" cy="80" r="3" />
        <text x="127" y="99">F</text><text x="228" y="71">F′</text><text x="169" y="97">O</text>
        <text x="14" y="18">Obiect</text><text x="207" y="145">Imagine</text>
      </Figure>
    case "motoare-termice":
    case "ciclul-carnot":
      return <Figure caption="Din căldura primită, o parte devine lucru mecanic, iar restul ajunge la sursa rece.">
        <rect x="36" y="3" width="140" height="30" fill="#ffe4e6" rx="8" />
        <rect x="36" y="123" width="140" height="30" fill="#dbeafe" rx="8" />
        <rect x="53" y="63" width="106" height="30" fill="#ede9fe" rx="8" />
        <path d="M106 34V61m-4 -5 4 5 4 -5M106 94V121m-4 -5 4 5 4 -5M160 78H223m-5 -4 5 4 -5 4" stroke="#6d28d9" strokeWidth="2" fill="none" />
        <g textAnchor="middle"><text x="106" y="22">Sursă caldă</text><text x="106" y="82">Motor</text><text x="106" y="143">Sursă rece</text></g>
        <text x="118" y="52">Q primit</text><text x="118" y="112">|Q cedat|</text><text x="230" y="82">Lucru (L)</text>
      </Figure>
    case "gruparea-rezistoarelor":
    case "legile-lui-kirchhoff":
      return <Figure caption="La stânga curentul are o singură cale. La dreapta se împarte între două ramuri cu aceleași noduri la capete.">
        <path d="M8 73H146M172 73H198V42H282V105H198V73M282 73H310" fill="none" stroke="#475569" strokeWidth="2" />
        <circle cx="198" cy="73" r="4" /><circle cx="282" cy="73" r="4" />
        {[[29,73],[88,73],[222,42],[222,105]].map(([x,y],i) =>
          <g key={i}><rect x={x} y={y-12} width="36" height="24" rx="3" fill={i%2 ? "#ddd6fe" : "#bae6fd"} stroke="#475569" />
            <text x={x+10} y={y+4}>{i%2 ? "R₂" : "R₁"}</text></g>)}
        <text x="60" y="140">Serie</text><text x="218" y="140">Paralel</text>
      </Figure>
    case "reflexia-luminii":
    case "refractia-luminii": {
      const reflection = slug === "reflexia-luminii"
      return <Figure caption={reflection ? "Razele formează unghiuri egale cu normala punctată." : "La intrarea din aer în sticlă raza se apropie de normală, deci r < i."}>
        <rect x="12" y="79" width="296" height={reflection ? 7 : 71} fill="#dbeafe" />
        <path d="M12 79H308M160 9V151" stroke="#475569" strokeDasharray="4 3" />
        <g strokeWidth="2.5" fill="none">
          <path d="M78 14L160 79M116 44l-9 -1m9 1 -3 -9" stroke="#e11d48" />
          <path d={reflection ? "M160 79L242 14M207 42l-9 1m9 -1 -3 9" : "M160 79L200 144M184 118l-8 -4m8 4 0 -9"} stroke="#2563eb" />
        </g>
        <text x="141" y="50">i</text><text x="170" y={reflection ? 50 : 129}>r</text>
        <text x="167" y="14">normală</text>{!reflection && <><text x="24" y="64">aer</text><text x="24" y="106">sticlă</text></>}
      </Figure>
    }
    case "interferenta-luminii":
    case "dispozitivul-young":
      return <Figure caption="Maximul central este la ordinul 0. Distanța între centrele a două benzi luminoase vecine este interfranja i.">
        <rect x="20" y="40" width="280" height="75" rx="10" fill="#101c3b" />
        {[-2,-1,0,1,2].map(n => <g key={n} transform={"translate(" + (160+54*n) + " 0)"}>
          <rect y="40" x="-13" width="26" height="75" fill="#4338ca" />
          <rect y="40" x="-6" width="12" height="75" fill="#b5ecff" />
          <text y="135" textAnchor="middle">{n}</text>
        </g>)}
        <path d="M160 18V32M160 25H214M214 18V32" stroke="#475569" strokeWidth="2" />
        <text x="186" y="17">i</text>
      </Figure>
    default: return null
  }
}
