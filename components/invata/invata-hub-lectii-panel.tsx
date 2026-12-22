"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, CheckCircle2 } from "lucide-react"
import { chapterHref, physicsChapters } from "@/lib/physics-text/catalog"
import { finished } from "@/lib/physics-text/progress"
import { useTextProgress } from "@/components/physics-text/use-progress"

export function InvataHubLectiiPanel({ className, compact }: { className?: string; compact?: boolean }) {
  const { progress, warning } = useTextProgress()
  return (
    <div className={className}>
      <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">Fizică pentru BAC</h1>
      <p className="mb-5 mt-1 text-sm text-slate-600 sm:mb-7 sm:text-base">
        Alege un capitol. La finalul fiecărei lecții ai 3 întrebări grilă.
      </p>
      {warning && <p className="mb-4 text-sm text-amber-800">{warning}</p>}
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        {physicsChapters.map(chapter => {
          const count = chapter.lessons.length
          const done = progress ? chapter.lessons.filter(([id]) => finished(progress, id)).length : 0
          const percent = Math.round(done / count * 100)
          return (
            <li key={chapter.id}>
              <Link href={chapterHref(chapter)} prefetch={false}
                className="group relative flex h-full min-h-40 items-center overflow-hidden rounded-3xl p-4 outline-offset-4 transition-transform motion-safe:hover:-translate-y-1 motion-safe:active:scale-[.98] sm:min-h-48 sm:p-5"
                style={{ backgroundColor: chapter.tint, color: chapter.color }}>
                <div className="relative z-10 flex min-w-0 flex-1 flex-col items-start">
                  <span className="rounded-lg bg-white/70 px-2 py-1 text-xs font-bold">{chapter.area}</span>
                  <h2 className="my-2 text-lg font-bold leading-tight tracking-tight text-slate-950 sm:text-xl">{chapter.title}</h2>
                  <div className="mt-1 flex w-full max-w-52 justify-between gap-1 text-xs font-semibold sm:text-sm">
                    <span>{progress ? done + " din " : ""}{count} lecții</span>
                    {progress && <span>{percent}%</span>}
                  </div>
                  <div className="mt-2 h-2 w-full max-w-52 overflow-hidden rounded-full bg-white/90"
                    role="progressbar" aria-label={chapter.title} aria-valuenow={progress ? percent : undefined}>
                    <div className="h-full rounded-full bg-current transition-[width]" style={{ width: percent + "%" }} />
                  </div>
                </div>
                <Image width={144} height={144} src={chapter.image} alt="" sizes={compact ? "112px" : "144px"}
                  className="ml-2 w-[33%] max-w-36 shrink-0 mix-blend-multiply transition-transform motion-safe:group-hover:scale-105" />
                {done === count ? <CheckCircle2 className="absolute right-4 top-4 size-5" /> :
                  <ArrowUpRight className="absolute right-4 top-4 size-4" />}
              </Link>
            </li>
          )
        })}
      </ul>
      <Link href="/invata/cursuri/fizica" className="mt-6 inline-block py-2 text-sm font-semibold text-slate-600 underline underline-offset-4">
        Vezi și biblioteca de fizică pe clase
      </Link>
    </div>
  )
}
