import Link from "next/link"
import { ArrowRight, FlaskConical, ListChecks, Video } from "lucide-react"

const steps = [
  { title: "Testezi o idee", Icon: FlaskConical, color: "bg-violet-100 text-violet-700",
    body: "Ce se întâmplă cu accelerația când înclini mai mult un plan? Schimbi unghiul în simulare și urmărești mișcarea corpului.",
    href: "/#simulari", link: "Încearcă simularea" },
  { title: "Rezolvi singur", Icon: ListChecks, color: "bg-emerald-100 text-emerald-700",
    body: "În traseul tău alternezi lecțiile cu grile și probleme. Dacă te blochezi, îi poți cere lui Insight, asistentul AI, un indiciu pentru pasul următor.",
    href: "/probleme", link: "Alege o problemă" },
  { title: "Lucrezi cu un profesor", Icon: Video, color: "bg-orange-100 text-orange-700",
    body: "La meditațiile online discuți rezolvarea cu profesorul pe Google Meet. După ședință găsești pe PLANCK materialele, tema și feedbackul.",
    href: "/contact#meditatii", link: "Află mai multe despre meditații" },
]

export function DespreMethodSection() {
  return (
    <section id="despre-misiune" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
      <h2 className="text-center text-3xl font-black tracking-tight sm:text-4xl">Cum înveți fizică pe PLANCK</h2>
      <div className="mt-9 grid gap-5 md:grid-cols-3">
        {steps.map(({ title, Icon, color, body, href, link }) => (
          <Link key={href} href={href} className="group flex flex-col rounded-3xl border border-violet-100 bg-white p-6 transition-colors hover:border-violet-300 lg:p-8">
            <span className={`mb-5 grid size-14 place-items-center rounded-2xl motion-safe:transition-transform motion-safe:group-hover:[transform:perspective(200px)_rotateY(-25deg)_rotateX(15deg)_scale(1.12)] ${color}`}><Icon size={28} /></span>
            <h3 className="text-xl font-bold">{title}</h3>
            <p className="mb-6 mt-3 flex-1 leading-relaxed text-zinc-600">{body}</p>
            <span className="flex items-center justify-between gap-3 text-sm font-bold text-violet-700">{link}<ArrowRight size={17} className="shrink-0" /></span>
          </Link>
        ))}
      </div>
    </section>
  )
}
