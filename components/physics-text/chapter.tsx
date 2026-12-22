"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Check, ChevronRight } from "lucide-react"
import { textHref, type Chapter } from "@/lib/physics-text/catalog"
import { finished } from "@/lib/physics-text/progress"
import { useTextProgress } from "./use-progress"

export function TextChapter({ chapter }: { chapter: Chapter }) {
  const { progress, warning } = useTextProgress()
  const done = chapter.lessons.filter(([id]) => progress && finished(progress, id))
  const next = chapter.lessons.find(([id]) => !progress || !finished(progress, id))
  const count = chapter.lessons.length
  return (
    <>
      <header className="mb-5 flex items-center rounded-3xl p-5 sm:p-8" style={{ background: chapter.tint, color: chapter.color }}>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{chapter.area} · {done.length} din {count} lecții</p>
          <h1 className="my-3 text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl">{chapter.title}</h1>
          <Link className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-2xl bg-white px-4 font-bold" href={textHref((next ?? chapter.lessons[0])[0])}>
            {!next ? "Reia capitolul" : done.length ? "Continuă" : "Începe"}<ArrowRight size={17} />
          </Link>
        </div>
        <Image src={chapter.image} alt="" width={180} height={180} className="ml-2 w-[29%] max-w-44 mix-blend-multiply" />
      </header>
      {warning && <p className="mb-3 text-sm text-amber-800">{warning}</p>}
      <ol className="divide-y divide-slate-100 rounded-3xl bg-white px-4 sm:px-7">
        {chapter.lessons.map(([id, title], index) => {
          const complete = progress && finished(progress, id)
          const answers = progress?.answers.filter(a => a.lesson_slug === id) ?? []
          const mistakes = answers.filter(a => !a.correct).length
          return (
            <li key={id}>
              <Link href={textHref(id)} prefetch={false} className="flex items-center gap-3 py-5 hover:text-violet-700 sm:gap-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl font-bold"
                  style={complete ? { background: "#dcfce7", color: "#087248" } : { background: chapter.tint, color: chapter.color }}>
                  {complete ? <Check size={19} aria-label="Parcursă" /> : index + 1}
                </span>
                <span className="flex-1 font-bold leading-snug">{title}
                  <span className="mt-1 block text-sm font-medium text-slate-500">
                    {answers.length === 3 ? (3 - mistakes) + "/3 corecte" : answers.length ? answers.length + "/3 răspunsuri" : "Test cu 3 întrebări"}
                    {mistakes > 0 && <span className="text-orange-800"> · De reluat</span>}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-slate-400" />
              </Link>
            </li>
          )
        })}
      </ol>
    </>
  )
}
