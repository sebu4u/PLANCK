import Link from "next/link"
import { formatGrade } from "@/lib/parent/grade-estimate"
import { DiagnosticRoadmapCard } from "@/components/diagnostic/diagnostic-roadmap-card"
import { LatexRichText } from "@/components/classrooms/latex-rich-text"
import { getPhysicsDiagnosticTest } from "@/lib/diagnostic/physics/tests"
import type { DiagnosticAttemptRecord } from "@/lib/diagnostic/types"

export function DiagnosticResult({ attempt }: { attempt: DiagnosticAttemptRecord }) {
  const test = getPhysicsDiagnosticTest(attempt.testKey)
  const mastered = attempt.chapterResults.filter((chapter) => chapter.mastered)

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-10 sm:py-14">
      <p className="text-sm font-semibold text-[#6b7280]">{test.title}</p>
      <h1 className="mt-3 text-4xl font-bold text-[#111111]">{formatGrade(attempt.grade)}</h1>
      <p className="mt-2 text-sm text-[#6b7280]">
        {attempt.scoreCorrect} din {attempt.scoreTotal} răspunsuri corecte. Nota asta pornește graficul de pe dashboard.
      </p>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-[#111111]">Capitole stăpânite</h2>
        {mastered.length === 0 ? (
          <p className="mt-2 text-sm text-[#6b7280]">Niciun capitol nu e încă stăpânit. Planul de mai jos le acoperă în ordine.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {mastered.map((chapter) => (
              <li key={chapter.id} className="rounded-full bg-[#eef6ef] px-3 py-1 text-sm font-semibold text-[#1f6f3a] [&_.katex]:text-[0.95em]">
                <LatexRichText content={chapter.label} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <DiagnosticRoadmapCard />
      </section>

      <Link
        href="/dashboard"
        className="mt-10 inline-flex items-center justify-center rounded-full bg-[#2a2a2a] px-6 py-3 text-sm font-semibold text-[#f5f4f2] shadow-[0_4px_0_#050505]"
      >
        Mergi la dashboard
      </Link>
    </div>
  )
}
