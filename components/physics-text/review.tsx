"use client"

import Link from "next/link"
import { ArrowRight, RotateCcw } from "lucide-react"
import { textHref, textLessons } from "@/lib/physics-text/catalog"
import { useTextProgress } from "./use-progress"

export function TextReview({ children, empty }: { children?: React.ReactNode; empty?: React.ReactNode }) {
  const { progress, warning } = useTextProgress()
  const wrong = progress?.answers.filter(row => !row.correct) ?? []
  return (
    <>
      {warning && <p className="mb-3 text-sm text-amber-800">{warning}</p>}
      {wrong.length > 0 && (
        <section className="mb-6">
          <h3 className="mb-3 font-bold">Întrebări greșite din lecții · {wrong.length}</h3>
          <ul className="grid gap-2">
            {wrong.map(({ lesson_slug, question }) => (
              <li key={lesson_slug + question}>
                <Link prefetch={false} href={textHref(lesson_slug) + "?intrebare=" + (question + 1) + "#test"}
                  className="flex items-center gap-3 rounded-2xl bg-violet-50 p-4 text-violet-900 hover:bg-violet-100">
                  <RotateCcw size={18} className="shrink-0" />
                  <span className="font-semibold">{textLessons.find(([id]) => id === lesson_slug)?.[1]}
                    <span className="mt-1 block text-xs">Reia întrebarea {question + 1}</span>
                  </span>
                  <ArrowRight size={18} className="ml-auto shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {children || (progress && !wrong.length ? empty : null)}
    </>
  )
}
