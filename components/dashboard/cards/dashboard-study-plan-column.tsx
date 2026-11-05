"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, Atom, Calculator, Code2 } from "lucide-react"
import { DashboardGradeChart } from "@/components/dashboard/cards/dashboard-grade-chart"
import { DashboardLeagueStreakCard } from "@/components/dashboard/cards/dashboard-league-streak-card"
import { DashboardStartedPathCard } from "@/components/dashboard/cards/dashboard-learning-paths-carousel"
import { createClient } from "@/lib/supabase/client"
import { getStartedLearningPathChapterLastActivityById } from "@/lib/supabase-learning-paths"
import type { LearningPathChapter, LearningPathLesson } from "@/lib/supabase-learning-paths"
import {
  CLASS_LABEL_TO_NUM,
  mapNumericClassToLabel,
  mapProfileGradeToCatalogClass,
} from "@/lib/catalog-class-labels"
import {
  getPracticeSubjectLabel,
  type PracticeSubjectId,
} from "@/lib/practice-subject"
import { cn } from "@/lib/utils"

type TabId = "progress" | "problems" | "review"
type SubjectFilter = "toate" | PracticeSubjectId
type ClassFilter = "toate" | 9 | 10 | 11 | 12
type DifficultyFilter = "toate" | "Inițiere" | "Ușor" | "Mediu" | "Avansat" | "Concurs"

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "progress", label: "Progresul tău" },
  { id: "problems", label: "Probleme" },
  { id: "review", label: "Recapitulare" },
]

const DIFFICULTY_ORDER = ["Inițiere", "Ușor", "Mediu", "Avansat", "Concurs"] as const

const DIFFICULTY_TONE: Record<string, string> = {
  "Inițiere": "border-sky-200 bg-sky-50 text-sky-700",
  "Ușor": "border-emerald-200 bg-emerald-50 text-emerald-700",
  Mediu: "border-amber-200 bg-amber-50 text-amber-700",
  Avansat: "border-rose-200 bg-rose-50 text-rose-700",
  Concurs: "border-indigo-200 bg-indigo-50 text-indigo-700",
}

const SUBJECT_ICON = {
  fizica: Atom,
  matematica: Calculator,
  informatica: Code2,
} as const

interface RecommendedProblem {
  id: string
  title: string
  preview: string
  href: string
  subject: PracticeSubjectId
  classYear: number | null
  difficulty: string
  topicRank: number
  classMatch: number
  difficultyDistance: number
}

interface DashboardStudyPlanColumnProps {
  userId: string
  profileGrade?: string | number | null
  preferredSubject: PracticeSubjectId
  rank: string
  elo: number
  streak: number
  studentName: string
  showPremiumCta: boolean
  onExploreClick: () => void
  chapters: LearningPathChapter[]
  lessonsByChapter: Record<string, LearningPathLesson[]>
  startHrefByChapter: Record<string, string>
  levelByChapter: Record<string, number>
  hasStartedByChapter: Record<string, boolean>
  lessonProgressByChapter: Record<string, { completed: number; total: number }>
}

function fold(value: string): string {
  return value.trim().toLowerCase()
}

function asClassYear(value: unknown): number | null {
  const numeric = typeof value === "number" ? value : Number(value)
  if (numeric === 9 || numeric === 10 || numeric === 11 || numeric === 12) return numeric
  return null
}

function previewText(value: string | null | undefined): string {
  const clean = (value ?? "")
    .replace(/\$[^$]*\$/g, " ")
    .replace(/[#*_`>\[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (!clean) return ""
  const words = clean.split(" ")
  if (words.length <= 16) return clean
  return `${words.slice(0, 16).join(" ")}...`
}

function difficultyDistance(value: string, target: string): number {
  const left = DIFFICULTY_ORDER.indexOf(value as (typeof DIFFICULTY_ORDER)[number])
  const right = DIFFICULTY_ORDER.indexOf(target as (typeof DIFFICULTY_ORDER)[number])
  if (left < 0 || right < 0) return 2
  return Math.abs(left - right)
}

function profileClassYear(grade: string | number | null | undefined): ClassFilter {
  const label = mapProfileGradeToCatalogClass(grade)
  if (!label) return "toate"
  return CLASS_LABEL_TO_NUM[label]
}

export function DashboardStudyPlanColumn({
  userId,
  profileGrade,
  preferredSubject,
  rank,
  elo,
  streak,
  studentName,
  showPremiumCta,
  onExploreClick,
  chapters,
  lessonsByChapter,
  startHrefByChapter,
  levelByChapter,
  hasStartedByChapter,
  lessonProgressByChapter,
}: DashboardStudyPlanColumnProps) {
  const [tab, setTab] = useState<TabId>("progress")

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="mb-3 shrink-0 border-b border-[#ececec]">
        <div role="tablist" aria-label="Coloana de studiu" className="flex items-end gap-5">
          {TABS.map((item) => {
            const selected = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(item.id)}
                className={cn(
                  "-mb-px border-b-2 pb-2 text-[15px] transition-colors",
                  selected
                    ? "border-[#111111] font-semibold text-[#111111]"
                    : "border-transparent font-medium text-[#8a8a8a] hover:text-[#111111]",
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {tab === "progress" ? (
          <div className="flex h-full min-h-0 flex-col gap-4">
            <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch gap-4 sm:grid-cols-2">
              <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[1.75rem] border border-[#e6e6e6] bg-white p-4 shadow-[0_8px_20px_rgba(0,0,0,0.03)]">
                <DashboardGradeChart fill className="h-full min-h-0" />
              </div>
              <DashboardLeagueStreakCard
                rank={rank}
                elo={elo}
                streak={streak}
                studentName={studentName}
                showPremiumCta={showPremiumCta}
                onExploreClick={onExploreClick}
              />
            </div>
            <div className="min-h-0 flex-1">
              <DashboardStartedPathCard
                chapters={chapters}
                lessonsByChapter={lessonsByChapter}
                startHrefByChapter={startHrefByChapter}
                levelByChapter={levelByChapter}
                hasStartedByChapter={hasStartedByChapter}
                lessonProgressByChapter={lessonProgressByChapter}
              />
            </div>
          </div>
        ) : null}

        {tab === "problems" ? (
          <StudyPlanProblemsPanel
            userId={userId}
            profileGrade={profileGrade}
            preferredSubject={preferredSubject}
          />
        ) : null}

        {tab === "review" ? <StudyPlanReviewPanel /> : null}
      </div>
    </div>
  )
}

function StudyPlanReviewPanel() {
  return (
    <div className="flex h-full min-h-0 flex-col items-center justify-center px-6 text-center">
      <img
        src="/images/icons/Untitled%20design%20(45).webp"
        alt=""
        className="h-36 w-36 object-contain sm:h-44 sm:w-44"
        draggable={false}
      />
      <p className="mt-5 text-xl font-bold text-[#111111]">Ești la zi</p>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5f5f5f]">
        Nu se pierde nimic momentan. Continuă să înveți, iar noi îți vom readuce în atenție conceptele pe măsură ce încep să se șteargă.
      </p>
    </div>
  )
}

function StudyPlanProblemsPanel({
  userId,
  profileGrade,
  preferredSubject,
}: {
  userId: string
  profileGrade?: string | number | null
  preferredSubject: PracticeSubjectId
}) {
  const [subject, setSubject] = useState<SubjectFilter>(preferredSubject)
  const [classYear, setClassYear] = useState<ClassFilter>(() => profileClassYear(profileGrade))
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("toate")
  const [problems, setProblems] = useState<RecommendedProblem[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setProblems(null)
    setError(false)

    void loadRecommendedProblems(userId, profileClassYear(profileGrade))
      .then((next) => {
        if (!cancelled) setProblems(next)
      })
      .catch(() => {
        if (!cancelled) {
          setProblems([])
          setError(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [userId, profileGrade])

  const visible = useMemo(() => {
    if (!problems) return []
    return problems
      .filter((problem) => subject === "toate" || problem.subject === subject)
      .filter((problem) => classYear === "toate" || problem.classYear === classYear)
      .filter((problem) => difficulty === "toate" || problem.difficulty === difficulty)
      .slice(0, 15)
  }, [problems, subject, classYear, difficulty])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-3 grid shrink-0 grid-cols-3 gap-2">
        <FilterSelect
          label="Materie"
          value={subject}
          onChange={(value) => setSubject(value as SubjectFilter)}
          options={[
            { value: "toate", label: "Toate" },
            { value: "fizica", label: "Fizică" },
            { value: "matematica", label: "Matematică" },
            { value: "informatica", label: "Informatică" },
          ]}
        />
        <FilterSelect
          label="Clasă"
          value={String(classYear)}
          onChange={(value) => setClassYear(value === "toate" ? "toate" : (Number(value) as ClassFilter))}
          options={[
            { value: "toate", label: "Toate" },
            { value: "9", label: "Clasa a 9-a" },
            { value: "10", label: "Clasa a 10-a" },
            { value: "11", label: "Clasa a 11-a" },
            { value: "12", label: "Clasa a 12-a" },
          ]}
        />
        <FilterSelect
          label="Dificultate"
          value={difficulty}
          onChange={(value) => setDifficulty(value as DifficultyFilter)}
          options={[
            { value: "toate", label: "Toate" },
            ...DIFFICULTY_ORDER.map((item) => ({ value: item, label: item })),
          ]}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {problems === null ? (
          <div className="flex flex-col gap-2.5">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-[4.25rem] animate-pulse rounded-lg border border-[#ececec] bg-[#f7f6f4]" />
            ))}
          </div>
        ) : error ? (
          <p className="px-2 py-8 text-center text-sm text-[#6b6b6b]">
            Nu am putut încărca problemele. Încearcă din nou.
          </p>
        ) : visible.length === 0 ? (
          <p className="px-2 py-8 text-center text-sm leading-relaxed text-[#6b6b6b]">
            {problems.length === 0
              ? "Nu avem încă probleme legate de ce ai lucrat. Continuă un traseu și revenim cu recomandări din aceleași capitole."
              : "Nicio problemă pentru filtrele alese."}
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {visible.map((problem) => (
              <ProblemRow key={`${problem.subject}-${problem.id}`} problem={problem} showSubject={subject === "toate"} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (value: string) => void
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9aa0b4]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full truncate rounded-full border border-[#e5e5e5] bg-white px-3 text-sm font-semibold text-[#1c1c1c] outline-none focus:border-[#111111]"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function ProblemRow({ problem, showSubject }: { problem: RecommendedProblem; showSubject: boolean }) {
  const Icon = SUBJECT_ICON[problem.subject]
  const classLabel = mapNumericClassToLabel(problem.classYear)

  return (
    <Link
      href={problem.href}
      className="group flex w-full items-center gap-3 rounded-lg border border-[#0b0c0f]/10 bg-white px-3 py-3 shadow-[0px_8px_20px_-18px_rgba(11,12,15,0.5)] transition-all hover:border-[#0b0c0f]/20 hover:shadow-[0px_12px_24px_-18px_rgba(11,12,15,0.45)]"
    >
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#0b0c0f]/10 bg-[#f7f6f4]">
        <Icon className="h-[18px] w-[18px] text-[#2c2f33]" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold leading-snug text-[#0b0c0f]">{problem.title}</p>
        {problem.preview ? (
          <p className="line-clamp-1 text-xs leading-relaxed text-[#2c2f33]/70">{problem.preview}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {showSubject ? (
          <span className="hidden text-[11px] font-semibold text-[#2c2f33]/55 xl:inline">
            {getPracticeSubjectLabel(problem.subject)}
          </span>
        ) : null}
        <span
          className={cn(
            "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
            DIFFICULTY_TONE[problem.difficulty] ?? "border-[#0b0c0f]/15 bg-[#f5f4f2] text-[#2c2f33]/75",
          )}
        >
          {problem.difficulty || "Problemă"}
        </span>
        {classLabel ? (
          <span className="hidden whitespace-nowrap text-[11px] font-semibold text-[#2c2f33]/65 sm:inline">
            {classLabel}
          </span>
        ) : null}
        <ArrowRight className="h-4 w-4 shrink-0 text-[#2c2f33]/40 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </div>
    </Link>
  )
}

async function loadRecommendedProblems(
  userId: string,
  preferredClass: ClassFilter,
): Promise<RecommendedProblem[]> {
  const supabase = createClient()
  const classTarget = preferredClass === "toate" ? null : preferredClass

  const [solvedPhysics, studyPlanIds, codingWorked, startedTopics, itemTopics] = await Promise.all([
    loadSolvedPhysics(supabase, userId),
    loadStudyPlanProblemIds(supabase, userId),
    loadWorkedCoding(supabase, userId),
    loadStartedChapterTopics(supabase, userId),
    loadWorkedItemTopics(supabase, userId),
  ])

  const solvedPhysicsIds = new Set(solvedPhysics.map((row) => row.id))
  const studyPlanIdSet = new Set(studyPlanIds)
  const topicOrder = new Map<string, { rank: number; label: string }>()
  const difficultyTarget: Record<PracticeSubjectId, string> = {
    fizica: modeDifficulty(solvedPhysics.map((row) => row.difficulty)) ?? "Mediu",
    matematica: "Mediu",
    informatica: modeDifficulty(codingWorked.map((row) => row.difficulty)) ?? "Mediu",
  }

  const remember = (subject: PracticeSubjectId, topic: string | null | undefined) => {
    const label = topic?.trim()
    if (!label) return
    const mapKey = `${subject}:${fold(label)}`
    if (topicOrder.has(mapKey)) return
    topicOrder.set(mapKey, { rank: topicOrder.size, label })
  }

  for (const row of solvedPhysics) remember("fizica", row.category)
  for (const row of codingWorked) remember("informatica", row.chapter)
  for (const topic of itemTopics) remember(topic.subject, topic.topic)
  for (const topic of startedTopics) remember(topic.subject, topic.topic)

  if (studyPlanIds.length > 0) {
    const { data } = await supabase
      .from("problems")
      .select("category")
      .in("id", studyPlanIds.slice(0, 60))
    for (const row of data ?? []) remember("fizica", row.category as string)
  }

  const mathChapters = uniqueTopics("matematica", topicOrder)
  const codingChapters = uniqueTopics("informatica", topicOrder)
  const physicsTopics = uniqueTopics("fizica", topicOrder)

  const [physicsRows, mathRows, codingRows] = await Promise.all([
    physicsTopics.length
      ? supabase
          .from("problems")
          .select("id, title, statement, description, category, class, difficulty")
          .in("category", physicsTopics.slice(0, 20))
          .limit(40)
          .then(({ data }) => data ?? [])
      : Promise.resolve([]),
    mathChapters.length
      ? supabase
          .from("math_problems")
          .select("id, title, statement, chapter, class, difficulty")
          .eq("is_active", true)
          .in("chapter", mathChapters.slice(0, 20))
          .limit(40)
          .then(({ data }) => data ?? [])
      : Promise.resolve([]),
    codingChapters.length
      ? supabase
          .from("coding_problems")
          .select("id, slug, title, statement_markdown, chapter, class, difficulty")
          .eq("is_active", true)
          .in("chapter", codingChapters.slice(0, 20))
          .limit(40)
          .then(({ data }) => data ?? [])
      : Promise.resolve([]),
  ])

  const solvedCoding = new Set(codingWorked.filter((row) => row.accepted).map((row) => row.id))
  const solvedMath = new Set(itemTopics.filter((topic) => topic.subject === "matematica" && topic.problemId).map((topic) => topic.problemId as string))

  const ranked: RecommendedProblem[] = []

  for (const row of physicsRows) {
    const id = String(row.id)
    if (solvedPhysicsIds.has(id)) continue
    ranked.push(
      toProblem({
        id,
        title: row.title,
        preview: previewText(row.statement || row.description),
        href: `/probleme/${encodeURIComponent(id)}`,
        subject: "fizica",
        topic: row.category,
        classYear: asClassYear(row.class),
        difficulty: typeof row.difficulty === "string" ? row.difficulty : "",
        topicOrder,
        classTarget,
        difficultyTarget: difficultyTarget.fizica,
      }),
    )
  }

  for (const row of mathRows) {
    const id = String(row.id)
    if (solvedMath.has(id)) continue
    ranked.push(
      toProblem({
        id,
        title: row.title,
        preview: previewText(row.statement),
        href: `/matematica/probleme/${encodeURIComponent(id)}`,
        subject: "matematica",
        topic: row.chapter,
        classYear: asClassYear(row.class),
        difficulty: typeof row.difficulty === "string" ? row.difficulty : "",
        topicOrder,
        classTarget,
        difficultyTarget: difficultyTarget.matematica,
      }),
    )
  }

  for (const row of codingRows) {
    const id = String(row.id)
    const slug = typeof row.slug === "string" ? row.slug.trim() : ""
    if (!slug || solvedCoding.has(id)) continue
    ranked.push(
      toProblem({
        id,
        title: row.title,
        preview: previewText(row.statement_markdown),
        href: `/informatica/probleme/${encodeURIComponent(slug)}`,
        subject: "informatica",
        topic: row.chapter,
        classYear: asClassYear(row.class),
        difficulty: typeof row.difficulty === "string" ? row.difficulty : "",
        topicOrder,
        classTarget,
        difficultyTarget: difficultyTarget.informatica,
      }),
    )
  }

  ranked.sort((a, b) =>
    a.topicRank - b.topicRank ||
    Number(studyPlanIdSet.has(b.id)) - Number(studyPlanIdSet.has(a.id)) ||
    a.classMatch - b.classMatch ||
    a.difficultyDistance - b.difficultyDistance ||
    a.title.localeCompare(b.title, "ro"),
  )

  const seen = new Set<string>()
  return ranked.filter((problem) => {
    const key = `${problem.subject}:${problem.id}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function toProblem(input: {
  id: string
  title: string | null
  preview: string
  href: string
  subject: PracticeSubjectId
  topic: string | null
  classYear: number | null
  difficulty: string
  topicOrder: Map<string, { rank: number; label: string }>
  classTarget: number | null
  difficultyTarget: string
}): RecommendedProblem {
  const topicKey = input.topic?.trim() ? `${input.subject}:${fold(input.topic)}` : ""
  return {
    id: input.id,
    title: input.title?.trim() || "Problemă",
    preview: input.preview,
    href: input.href,
    subject: input.subject,
    classYear: input.classYear,
    difficulty: input.difficulty,
    topicRank: topicKey ? input.topicOrder.get(topicKey)?.rank ?? 80 : 80,
    classMatch: input.classTarget != null && input.classYear !== input.classTarget ? 1 : 0,
    difficultyDistance: difficultyDistance(input.difficulty, input.difficultyTarget),
  }
}

function uniqueTopics(
  subject: PracticeSubjectId,
  topicOrder: Map<string, { rank: number; label: string }>,
): string[] {
  return [...topicOrder.entries()]
    .filter(([key]) => key.startsWith(`${subject}:`))
    .sort((a, b) => a[1].rank - b[1].rank)
    .map(([, value]) => value.label)
}

function modeDifficulty(values: string[]): string | null {
  const counts = new Map<string, number>()
  for (const value of values) {
    if (!value) continue
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  let best: string | null = null
  let bestCount = 0
  for (const [value, count] of counts) {
    if (count > bestCount) {
      best = value
      bestCount = count
    }
  }
  return best
}

async function loadSolvedPhysics(
  supabase: ReturnType<typeof createClient>,
  userId: string,
): Promise<Array<{ id: string; category: string | null; difficulty: string }>> {
  const { data: solved } = await supabase
    .from("solved_problems")
    .select("problem_id, solved_at")
    .eq("user_id", userId)
    .order("solved_at", { ascending: false })
    .limit(40)

  const ids = (solved ?? []).map((row) => String(row.problem_id)).filter(Boolean)
  if (ids.length === 0) return []

  const { data } = await supabase
    .from("problems")
    .select("id, category, difficulty")
    .in("id", ids)

  const byId = new Map((data ?? []).map((row) => [String(row.id), row]))
  return ids.flatMap((id) => {
    const row = byId.get(id)
    if (!row) return []
    return [{
      id,
      category: typeof row.category === "string" ? row.category : null,
      difficulty: typeof row.difficulty === "string" ? row.difficulty : "",
    }]
  })
}

async function loadStudyPlanProblemIds(
  supabase: ReturnType<typeof createClient>,
  userId: string,
): Promise<string[]> {
  const { data } = await supabase
    .from("diagnostic_attempts")
    .select("study_plan")
    .eq("user_id", userId)
    .not("submitted_at", "is", null)
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  const plan = data?.study_plan
  if (!Array.isArray(plan)) return []
  const ids: string[] = []
  for (const step of plan) {
    if (!step || typeof step !== "object") continue
    const problems = (step as { problems?: unknown }).problems
    if (!Array.isArray(problems)) continue
    for (const problem of problems) {
      if (!problem || typeof problem !== "object") continue
      const id = (problem as { id?: unknown }).id
      if (typeof id === "string" && id) ids.push(id)
    }
  }
  return ids
}

async function loadWorkedCoding(
  supabase: ReturnType<typeof createClient>,
  userId: string,
): Promise<Array<{ id: string; chapter: string | null; difficulty: string; accepted: boolean }>> {
  const { data: submissions } = await supabase
    .from("coding_submissions")
    .select("problem_id, status")
    .eq("user_id", userId)
    .limit(60)

  const ids = [...new Set((submissions ?? []).map((row) => String(row.problem_id)).filter(Boolean))]
  if (ids.length === 0) return []

  const accepted = new Set(
    (submissions ?? [])
      .filter((row) => row.status === "accepted")
      .map((row) => String(row.problem_id)),
  )

  const { data } = await supabase
    .from("coding_problems")
    .select("id, chapter, difficulty")
    .in("id", ids.slice(0, 40))

  return (data ?? []).map((row) => ({
    id: String(row.id),
    chapter: typeof row.chapter === "string" ? row.chapter : null,
    difficulty: typeof row.difficulty === "string" ? row.difficulty : "",
    accepted: accepted.has(String(row.id)),
  }))
}

async function loadStartedChapterTopics(
  supabase: ReturnType<typeof createClient>,
  userId: string,
): Promise<Array<{ subject: PracticeSubjectId; topic: string }>> {
  const activity = await getStartedLearningPathChapterLastActivityById(supabase, userId)
  const ids = Object.entries(activity)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id)
    .slice(0, 12)
  if (ids.length === 0) return []

  const { data } = await supabase
    .from("learning_path_chapters")
    .select("id, materie, problem_category, title")
    .in("id", ids)

  const byId = new Map((data ?? []).map((row) => [String(row.id), row]))
  return ids.flatMap((id) => {
    const row = byId.get(id)
    if (!row) return []
    const subject = row.materie === "matematica" || row.materie === "informatica" ? row.materie : "fizica"
    const topic = typeof row.problem_category === "string" ? row.problem_category.trim() : ""
    if (!topic) return []
    return [{ subject, topic }]
  })
}

async function loadWorkedItemTopics(
  supabase: ReturnType<typeof createClient>,
  userId: string,
): Promise<Array<{ subject: PracticeSubjectId; topic: string; problemId?: string }>> {
  const { data: progress } = await supabase
    .from("user_learning_path_item_progress")
    .select("item_id, completed_at")
    .eq("user_id", userId)
    .order("completed_at", { ascending: false })
    .limit(60)

  const itemIds = (progress ?? []).map((row) => String(row.item_id)).filter(Boolean)
  if (itemIds.length === 0) return []

  const { data: items } = await supabase
    .from("learning_path_lesson_items")
    .select("id, item_type, problem_id")
    .in("id", itemIds)

  const ordered = new Map(itemIds.map((id, index) => [id, index]))
  const relevant = (items ?? [])
    .filter((item) => item.item_type === "problem" || item.item_type === "math_problem" || item.item_type === "coding_problem")
    .filter((item) => typeof item.problem_id === "string" && item.problem_id)
    .sort((a, b) => (ordered.get(String(a.id)) ?? 99) - (ordered.get(String(b.id)) ?? 99))

  const physicsIds = relevant.filter((item) => item.item_type === "problem").map((item) => String(item.problem_id))
  const mathIds = relevant.filter((item) => item.item_type === "math_problem").map((item) => String(item.problem_id))
  const codingIds = relevant.filter((item) => item.item_type === "coding_problem").map((item) => String(item.problem_id))

  const [physics, math, coding] = await Promise.all([
    physicsIds.length
      ? supabase.from("problems").select("id, category").in("id", physicsIds.slice(0, 30))
      : Promise.resolve({ data: [] as Array<{ id: string; category: string | null }> }),
    mathIds.length
      ? supabase.from("math_problems").select("id, chapter").in("id", mathIds.slice(0, 30))
      : Promise.resolve({ data: [] as Array<{ id: string; chapter: string | null }> }),
    codingIds.length
      ? supabase.from("coding_problems").select("id, chapter").in("id", codingIds.slice(0, 30))
      : Promise.resolve({ data: [] as Array<{ id: string; chapter: string | null }> }),
  ])

  const physicsById = new Map((physics.data ?? []).map((row) => [String(row.id), row.category]))
  const mathById = new Map((math.data ?? []).map((row) => [String(row.id), row.chapter]))
  const codingById = new Map((coding.data ?? []).map((row) => [String(row.id), row.chapter]))

  return relevant.flatMap((item) => {
    const problemId = String(item.problem_id)
    const subject: PracticeSubjectId =
      item.item_type === "math_problem" ? "matematica" : item.item_type === "coding_problem" ? "informatica" : "fizica"
    const topic =
      subject === "matematica"
        ? mathById.get(problemId)
        : subject === "informatica"
          ? codingById.get(problemId)
          : physicsById.get(problemId)
    if (typeof topic !== "string" || !topic.trim()) return []
    return [{ subject, topic, problemId }]
  })
}
