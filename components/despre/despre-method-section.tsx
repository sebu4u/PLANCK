import Link from "next/link"
import {
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Lightbulb,
  Route,
} from "lucide-react"
import {
  DESPRE_METHOD_HEADING,
  DESPRE_METHOD_INTRO,
  DESPRE_METHOD_PILLARS,
} from "@/lib/despre-constants"

const pillarIcons: Record<(typeof DESPRE_METHOD_PILLARS)[number]["id"], React.ReactNode> = {
  interactive: <Route className="h-6 w-6" aria-hidden />,
  clarity: <Lightbulb className="h-6 w-6" aria-hidden />,
  structure: <BookOpen className="h-6 w-6" aria-hidden />,
  practice: <CheckCircle2 className="h-6 w-6" aria-hidden />,
  insight: <BrainCircuit className="h-6 w-6" aria-hidden />,
}

export function DespreMethodSection() {
  return (
    <section
      id="despre-metoda"
      className="relative overflow-hidden px-4 py-24"
      aria-labelledby="despre-metoda-heading"
    >
      <div className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-purple-500/5 blur-[100px]" />

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="mb-14 text-center">
          <h2
            id="despre-metoda-heading"
            className="mb-6 text-3xl font-bold text-white sm:text-4xl lg:text-5xl"
          >
            {DESPRE_METHOD_HEADING}
          </h2>
          <div className="mx-auto mb-8 h-1 w-16 rounded-full bg-gradient-to-r from-purple-500 to-violet-400" />
          <p className="mx-auto max-w-3xl text-lg leading-relaxed text-white/60 sm:text-xl">
            {DESPRE_METHOD_INTRO}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {DESPRE_METHOD_PILLARS.map((pillar) => (
            <article
              key={pillar.id}
              className="group relative rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-xl transition-all duration-300 hover:border-purple-500/30 hover:bg-white/[0.06] sm:p-8"
            >
              <div className="pointer-events-none absolute inset-0 rounded-2xl bg-purple-500/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <div className="relative z-10">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 transition-colors group-hover:bg-purple-500/20">
                  {pillarIcons[pillar.id]}
                </div>
                <h3 className="mb-3 text-xl font-semibold text-white">{pillar.title}</h3>
                <p className="leading-relaxed text-white/60">{pillar.description}</p>
                {"href" in pillar && pillar.href ? (
                  <Link
                    href={pillar.href}
                    className="mt-4 inline-flex text-sm font-medium text-purple-400 transition-colors hover:text-purple-300"
                  >
                    {pillar.linkLabel}
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
