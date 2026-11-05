import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { unstable_cache } from "next/cache"
import { loadCursuriCatalog } from "@/lib/cursuri-catalog"
import { cursuriSubjectHref, type CursuriSubjectId } from "@/lib/cursuri-subjects"
import { logger } from "@/lib/logger"
import { slugify } from "@/lib/slug"

export type HomepagePickerSubject = "fizica" | "mate" | "info"

export interface HomepagePickerLesson {
  title: string
  subject: HomepagePickerSubject
  subjectLabel: string
  href: string
}

export interface HomepagePickerProblem extends HomepagePickerLesson {
  difficulty: string
}

export interface HomepagePickerPayload {
  lessons: HomepagePickerLesson[]
  problems: HomepagePickerProblem[]
}

const PICKER_SUBJECTS: {
  id: HomepagePickerSubject
  label: string
  cursuriSubject: CursuriSubjectId
}[] = [
  { id: "fizica", label: "Fizică", cursuriSubject: "fizica" },
  { id: "mate", label: "Matematică", cursuriSubject: "mate" },
  { id: "info", label: "Informatică", cursuriSubject: "info-cpp" },
]

const PROBLEM_DIFFICULTIES = ["Inițiere", "Ușor", "Mediu", "Avansat"] as const
const PROBLEMS_PER_DIFFICULTY = 24

function interleave<T>(groups: T[][]): T[] {
  const max = groups.reduce((length, group) => Math.max(length, group.length), 0)
  const mixed: T[] = []
  for (let index = 0; index < max; index++) {
    for (const group of groups) {
      const item = group[index]
      if (item) mixed.push(item)
    }
  }
  return mixed
}

function anonClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) {
    throw new Error("Missing Supabase env vars")
  }
  return createClient(url, key)
}

async function loadLessonsForSubject(
  subject: (typeof PICKER_SUBJECTS)[number],
): Promise<HomepagePickerLesson[]> {
  const catalog = await loadCursuriCatalog(subject.cursuriSubject)
  const lessons: HomepagePickerLesson[] = []

  for (const grade of catalog.grades) {
    for (const chapter of catalog.chapters[grade.id] ?? []) {
      for (const lesson of catalog.lessons[chapter.id] ?? []) {
        if (!lesson.is_active || !lesson.title.trim()) continue
        lessons.push({
          title: lesson.title,
          subject: subject.id,
          subjectLabel: subject.label,
          href: cursuriSubjectHref(subject.cursuriSubject, slugify(lesson.title)),
        })
      }
    }
  }

  return lessons
}

async function loadProblemsForDifficulty(
  supabase: SupabaseClient,
  subject: (typeof PICKER_SUBJECTS)[number],
  difficulty: (typeof PROBLEM_DIFFICULTIES)[number],
): Promise<HomepagePickerProblem[]> {
  if (subject.id === "fizica") {
    const { data, error } = await supabase
      .from("problems")
      .select("id, title, difficulty")
      .eq("difficulty", difficulty)
      .order("id", { ascending: true })
      .limit(PROBLEMS_PER_DIFFICULTY)

    if (error) {
      logger.error("homepage-picker physics problems", error)
      return []
    }

    return (data ?? []).flatMap((row) => {
      if (!row.id || !row.title) return []
      return [{
        title: row.title,
        subject: subject.id,
        subjectLabel: subject.label,
        href: `/probleme/${encodeURIComponent(String(row.id))}`,
        difficulty,
      }]
    })
  }

  if (subject.id === "mate") {
    const { data, error } = await supabase
      .from("math_problems")
      .select("id, title, difficulty")
      .eq("is_active", true)
      .eq("difficulty", difficulty)
      .order("id", { ascending: true })
      .limit(PROBLEMS_PER_DIFFICULTY)

    if (error) {
      logger.error("homepage-picker math problems", error)
      return []
    }

    return (data ?? []).flatMap((row) => {
      if (!row.id || !row.title) return []
      return [{
        title: row.title,
        subject: subject.id,
        subjectLabel: subject.label,
        href: `/matematica/probleme/${encodeURIComponent(String(row.id))}`,
        difficulty,
      }]
    })
  }

  const { data, error } = await supabase
    .from("coding_problems")
    .select("slug, title, difficulty")
    .eq("is_active", true)
    .eq("difficulty", difficulty)
    .order("slug", { ascending: true })
    .limit(PROBLEMS_PER_DIFFICULTY)

  if (error) {
    logger.error("homepage-picker coding problems", error)
    return []
  }

  return (data ?? []).flatMap((row) => {
    if (!row.slug || !row.title) return []
    return [{
      title: row.title,
      subject: subject.id,
      subjectLabel: subject.label,
      href: `/informatica/probleme/${encodeURIComponent(String(row.slug))}`,
      difficulty,
    }]
  })
}

async function loadHomepagePicker(): Promise<HomepagePickerPayload> {
  const supabase = anonClient()

  const [lessonGroups, problemGroups] = await Promise.all([
    Promise.all(PICKER_SUBJECTS.map((subject) => loadLessonsForSubject(subject))),
    Promise.all(
      PICKER_SUBJECTS.map(async (subject) => {
        const byDifficulty = await Promise.all(
          PROBLEM_DIFFICULTIES.map((difficulty) =>
            loadProblemsForDifficulty(supabase, subject, difficulty),
          ),
        )
        return interleave(byDifficulty)
      }),
    ),
  ])

  return {
    lessons: interleave(lessonGroups),
    problems: interleave(problemGroups),
  }
}

export const getHomepagePickerData = unstable_cache(
  loadHomepagePicker,
  ["homepage-picker-v1"],
  { revalidate: 21600 },
)
