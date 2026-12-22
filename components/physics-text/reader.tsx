import Link from "next/link"
import Image from "next/image"
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react"
import { Navigation } from "@/components/navigation"
import { LatexRichText } from "@/components/classrooms/latex-rich-text"
import { artwork, chapterHref, physicsChapters, textHref, type Chapter, type LessonInfo } from "@/lib/physics-text/catalog"
import { content } from "@/lib/physics-text/content"
import { TextChapter } from "./chapter"
import { TextQuiz } from "./quiz"
import { Supplement } from "./supplement"
import { Diagram } from "./diagram"

export function PhysicsReader({ chapter, lesson, originalId }: {
  chapter: Chapter
  lesson?: LessonInfo
  originalId?: string
}) {
  const chapterIndex = physicsChapters.findIndex(c => c.id === chapter.id)
  const nextChapter = physicsChapters[chapterIndex + 1]
  const index = chapter.lessons.findIndex(([id]) => id === lesson?.[0])
  const previous = chapter.lessons[index - 1]
  const next = chapter.lessons[index + 1]
  const data = lesson && content[lesson[0]]
  const back = lesson ? chapterHref(chapter) : "/invata?tab=lectii"
  return (
    <div className="mobile-bottom-nav-pad min-h-screen">
      <Navigation courseBackHref={back} />
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-20 sm:px-6 sm:pt-24">
        <Link href={back} className="mb-3 hidden burger:inline-flex min-h-11 items-center gap-2 font-semibold text-slate-600 hover:text-violet-800">
          <ArrowLeft size={18} /> {lesson ? chapter.title : "Toate capitolele"}
        </Link>
        {lesson && data ? (
          <>
            <article className="rounded-3xl bg-white p-5 text-base leading-7 text-slate-800 sm:p-8 sm:text-lg sm:leading-8">
              <header className="mb-5 flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold" style={{ color: chapter.color }}><Link href={back} className="burger:hidden">{chapter.title} · </Link>Lecția {index + 1} din {chapter.lessons.length}</p>
                  <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-4xl">{lesson[1]}</h1>
                </div>
                <Image src={artwork(lesson[2])} alt="" width={148} height={148} className="w-[28%] max-w-36" />
              </header>
              <p>{data.intro}</p>
              <div className="my-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 rounded-2xl px-2 py-5 text-[.95em]"
                style={{ background: chapter.tint, color: chapter.color }}>
                {data.rule.split("\\qquad").map(rule =>
                  <div key={rule} className="max-w-full overflow-x-auto py-1"><LatexRichText content={"$\\displaystyle " + rule + "$"} /></div>)}
              </div>
              <p>{data.method}</p>
              <Diagram slug={lesson[0]} />
              <section className="mt-6 rounded-2xl bg-slate-50 p-4 sm:p-6">
                <h2 className="mb-2 font-bold text-slate-950">Exemplu rezolvat</h2>
                <p>{data.example}</p>
              </section>
              {originalId && <Supplement key={originalId} id={originalId} />}
            </article>
            <TextQuiz slug={lesson[0]} originalId={originalId} questions={data.questions}
              nextHref={next ? textHref(next[0]) : nextChapter ? chapterHref(nextChapter) : "/invata?tab=lectii"}
              nextLabel={next ? "Următoarea lecție" : nextChapter ? "Continuă cu " + nextChapter.title : "Toate capitolele"} />
            <nav aria-label="Navigare între lecții" className="mt-6 flex justify-between gap-3 text-sm font-bold text-slate-600">
              <Link href={previous ? textHref(previous[0]) : back} className="flex min-h-11 items-center gap-1">
                <ChevronLeft size={17} />{previous ? "Lecția anterioară" : "Capitol"}
              </Link>
              <Link href={next ? textHref(next[0]) : back} className="flex min-h-11 items-center gap-1">
                {next ? "Lecția următoare" : "Capitol"}<ChevronRight size={17} />
              </Link>
            </nav>
          </>
        ) : <TextChapter chapter={chapter} />}
      </main>
    </div>
  )
}
