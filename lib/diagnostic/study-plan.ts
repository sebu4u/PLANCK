import type { SupabaseClient } from "@supabase/supabase-js"
import { learningPathHasArchiveTag } from "@/lib/learning-path-tags"
import { getLearningPathItemHref, getLearningPathLessonHref } from "@/lib/learning-path-routes"
import { getLatestSubmittedDiagnostic } from "@/lib/diagnostic/load"
import { FIZICA_ROUTE_TITLES } from "@/lib/diagnostic/physics/syllabus"
import { getPhysicsDiagnosticTest } from "@/lib/diagnostic/physics/tests"
import { studyPlanSeeds, type PlanChapterSeed } from "@/lib/diagnostic/score"
import type { StudyPlanProblem, StudyPlanStep } from "@/lib/diagnostic/types"
import type { FizicaRouteSlug } from "@/lib/supabase-fizica-learning-map"

const PROBLEMS_PER_STEP = 3
const AI_CHECK_LIMIT = 2

interface TextMatch {
  itemId: string
  href: string
  title: string
}

interface ProblemRow {
  id: string
  title: string
  category: string
  class: number | null
  difficulty: string | null
}

interface PathLesson {
  lessonId: string
  lessonSlug: string | null
  title: string
  foldedTitle: string
  orderIndex: number
  chapterId: string
  chapterSlug: string | null
  chapterTitle: string
  foldedPath: string
  categoryKey: string
  href: string
  text: TextMatch | null
}

/**
 * Capitolele de început din trasee, când testul pică pe materia de clasa a 9-a.
 * „Viteză medie” e capitol în traseul de cinematică, nu titlul din catalog.
 */
const LESSON_HINTS: Array<{ when: string[]; lesson: string[]; path: string[] }> = [
  {
    when: ["miscare si repaus", "rectilinie si uniforma", "viteza medie", "punctului material"],
    lesson: ["viteza medie", "viteza"],
    path: ["cinematica"],
  },
  {
    when: ["uniform variata", "accelerat"],
    lesson: ["accelerat", "uniform variat"],
    path: ["cinematica"],
  },
  {
    when: ["greutatii", "cadere libera", "potentiala gravitationala"],
    lesson: ["cadere", "gravitat"],
    path: ["cinematica", "dinamica"],
  },
  {
    when: ["principiul", "principiile mecanicii", "newton"],
    lesson: ["principi", "newton"],
    path: ["dinamica", "mecanica"],
  },
  {
    when: ["frecare"],
    lesson: ["frecare"],
    path: ["dinamica", "mecanica"],
  },
  {
    when: ["hooke", "elastica", "tensiunea"],
    lesson: ["elastic", "hooke", "resort"],
    path: ["dinamica", "mecanica"],
  },
  {
    when: ["lucrul mecanic", "puterea mecanica"],
    lesson: ["lucru mecanic", "putere"],
    path: ["energie", "mecanica"],
  },
  {
    when: ["energie", "cinetice"],
    lesson: ["energie"],
    path: ["energie", "mecanica"],
  },
  {
    when: ["impuls", "ciocniri"],
    lesson: ["impuls", "ciocnir"],
    path: ["mecanica", "dinamica"],
  },
  {
    when: ["statica"],
    lesson: ["static"],
    path: ["mecanica", "statica"],
  },
  {
    when: ["gaz", "termica de stare", "transformari"],
    lesson: ["gaz", "stare"],
    path: ["termodinam"],
  },
  {
    when: ["calorimetrie", "caldura"],
    lesson: ["calor", "caldura"],
    path: ["termodinam"],
  },
  {
    when: ["termodinam"],
    lesson: ["principi", "termodinam"],
    path: ["termodinam"],
  },
  {
    when: ["ohm", "rezistent", "curentul electric", "intensitatea"],
    lesson: ["ohm", "curent", "intensitat"],
    path: ["electric"],
  },
  {
    when: ["kirchhoff"],
    lesson: ["kirchhoff"],
    path: ["electric"],
  },
  {
    when: ["gruparea rezistoarelor", "grupare"],
    lesson: ["grupar", "rezistor"],
    path: ["electric"],
  },
  {
    when: ["puterea electrica", "energia si puterea"],
    lesson: ["putere", "energie electrica"],
    path: ["electric"],
  },
  {
    when: ["reflexia", "refractia", "opticii geometrice"],
    lesson: ["reflex", "refract", "optica"],
    path: ["optica"],
  },
  {
    when: ["lentile"],
    lesson: ["lentil"],
    path: ["optica"],
  },
  {
    when: ["instrumente optice"],
    lesson: ["instrument"],
    path: ["optica"],
  },
]

const PATH_TOKENS_BY_ROUTE: Record<FizicaRouteSlug, string[]> = {
  mecanica: ["cinematica", "dinamica", "energie", "mecanica"],
  termodinamica: ["termodinam"],
  electricitate: ["electric"],
  optica: ["optica"],
}

export async function buildDiagnosticStudyPlan(
  client: SupabaseClient,
  seeds: PlanChapterSeed[],
  preferredClass: number | null,
): Promise<StudyPlanStep[]> {
  if (seeds.length === 0) return []

  const categories = [...new Set(seeds.flatMap((seed) => seed.catalogCategories))]
  const [lessons, problemsByCategory, mapChapters] = await Promise.all([
    loadPathLessons(client),
    loadProblemsByCategory(client, categories, preferredClass),
    loadMapChapters(client),
  ])

  return assembleStudyPlan(seeds, lessons, problemsByCategory, mapChapters)
}

/** Planurile salvate înainte de pașii „capitol / probleme / lecție” sunt rescrise o dată. */
export async function upgradeLegacyDiagnosticStudyPlan(
  client: SupabaseClient,
  userId: string,
): Promise<void> {
  const attempt = await getLatestSubmittedDiagnostic(client, userId)
  if (!attempt || attempt.studyPlan.length === 0 || attempt.studyPlan.some((step) => step.kind)) return

  const test = getPhysicsDiagnosticTest(attempt.testKey)
  const studyPlan = await buildDiagnosticStudyPlan(
    client,
    studyPlanSeeds(test, attempt.chapterResults),
    test.classYear,
  )

  const { error } = await client
    .from("diagnostic_attempts")
    .update({ study_plan: studyPlan })
    .eq("id", attempt.id)
  if (error) throw error

  const { data: checks } = await client
    .from("diagnostic_chapter_checks")
    .select("id, step_id")
    .eq("attempt_id", attempt.id)

  for (const row of checks ?? []) {
    const next = studyPlan.find((step) => step.kind === "check" && step.topicId === row.step_id)
    if (!next || next.id === row.step_id) continue
    await client.from("diagnostic_chapter_checks").update({ step_id: next.id }).eq("id", row.id)
  }
}

function assembleStudyPlan(
  seeds: PlanChapterSeed[],
  lessons: PathLesson[],
  problemsByCategory: Map<string, StudyPlanProblem[]>,
  mapChapters: MapChapter[],
): StudyPlanStep[] {
  const usedLessons = new Set<string>()
  const usedProblems = new Set<string>()
  const groups: StudyPlanStep[][] = []

  for (const seed of seeds) {
    const lesson = pickLesson(seed, lessons, usedLessons)
    const mapChapter = lesson ? null : firstMapChapter(seed, mapChapters)
    const problems = takeProblems(seed.catalogCategories, problemsByCategory, usedProblems)
    const group: StudyPlanStep[] = []

    if (lesson) {
      usedLessons.add(lesson.lessonId)
      group.push({
        id: `${seed.id}::chapter`,
        kind: "chapter",
        topicId: seed.id,
        title: lesson.title,
        routeHref: pathHref(lesson),
        routeTitle: lesson.chapterTitle,
        lessonId: lesson.lessonId,
        lessonHref: lesson.href,
        lessonTitle: lesson.title,
        itemId: null,
        problems: [],
      })
    } else if (mapChapter) {
      group.push({
        id: `${seed.id}::chapter`,
        kind: "chapter",
        topicId: seed.id,
        title: mapChapter.title,
        routeHref: mapChapter.href,
        routeTitle: seed.routeSlug ? FIZICA_ROUTE_TITLES[seed.routeSlug] : null,
        lessonId: null,
        lessonHref: mapChapter.href,
        lessonTitle: mapChapter.title,
        itemId: null,
        problems: [],
      })
    }

    if (problems.length > 0) {
      group.push({
        id: `${seed.id}::problems`,
        kind: "problems",
        topicId: seed.id,
        title: seed.title,
        routeHref: lesson ? pathHref(lesson) : mapChapter?.href ?? null,
        routeTitle: lesson?.chapterTitle ?? (seed.routeSlug ? FIZICA_ROUTE_TITLES[seed.routeSlug] : null),
        lessonId: null,
        lessonHref: problems[0]?.href ?? null,
        lessonTitle: null,
        itemId: null,
        problems,
      })
    }

    if (lesson?.text) {
      group.push({
        id: `${seed.id}::text`,
        kind: "text",
        topicId: seed.id,
        title: lesson.text.title,
        routeHref: pathHref(lesson),
        routeTitle: lesson.chapterTitle,
        lessonId: lesson.lessonId,
        lessonHref: lesson.text.href,
        lessonTitle: lesson.text.title,
        itemId: lesson.text.itemId,
        problems: [],
      })
    }

    if (group.length > 0) groups.push(group)
  }

  const steps: StudyPlanStep[] = []
  let checks = 0
  groups.forEach((group, index) => {
    steps.push(...group)
    const isCheckpoint = index === 0 || index === groups.length - 1
    if (!isCheckpoint || checks >= AI_CHECK_LIMIT) return
    const anchor = group.find((step) => step.kind === "chapter") ?? group[0]
    checks += 1
    steps.push({
      id: `check-${checks}`,
      kind: "check",
      topicId: anchor.topicId,
      title: anchor.lessonTitle ?? anchor.title,
      routeHref: anchor.routeHref,
      routeTitle: anchor.routeTitle,
      lessonId: anchor.lessonId,
      lessonHref: anchor.lessonHref,
      lessonTitle: anchor.lessonTitle,
      itemId: group.find((step) => step.kind === "text")?.itemId ?? null,
      problems: [],
    })
  })

  return steps
}

function pathHref(lesson: PathLesson): string {
  return `/invata/${encodeURIComponent(lesson.chapterSlug || lesson.chapterId)}`
}

function pickLesson(
  seed: PlanChapterSeed,
  lessons: PathLesson[],
  usedLessons: Set<string>,
): PathLesson | null {
  let best: PathLesson | null = null
  let bestScore = 0
  for (const lesson of lessons) {
    if (usedLessons.has(lesson.lessonId)) continue
    const score = scoreLesson(seed, lesson)
    if (score > bestScore || (score === bestScore && best && lesson.orderIndex < best.orderIndex)) {
      best = lesson
      bestScore = score
    }
  }
  return bestScore >= 6 ? best : null
}

function scoreLesson(seed: PlanChapterSeed, lesson: PathLesson): number {
  const blob = fold(`${seed.title} ${seed.catalogCategories.join(" ")}`)
  let score = 0
  if (lesson.categoryKey && seed.catalogCategories.some((category) => fold(category) === lesson.categoryKey)) {
    score += 8
  }
  if (seed.routeSlug) {
    const tokens = PATH_TOKENS_BY_ROUTE[seed.routeSlug]
    if (tokens.some((token) => lesson.foldedPath.includes(token))) score += 3
  }
  score += hintScore(blob, lesson)
  score += tokenOverlap(blob, lesson.foldedTitle) * 3
  score += tokenOverlap(blob, lesson.foldedPath)
  return score
}

function hintScore(blob: string, lesson: PathLesson): number {
  let best = 0
  for (const hint of LESSON_HINTS) {
    const matched = hint.when.some((needle) => blob.includes(fold(needle)))
    if (!matched) continue
    const onPath = hint.path.some((token) => lesson.foldedPath.includes(fold(token)))
    const onLesson = hint.lesson.some((token) => lesson.foldedTitle.includes(fold(token)))
    if (onPath && onLesson) best = Math.max(best, 24)
    else if (onLesson) best = Math.max(best, 14)
    else if (onPath) best = Math.max(best, 4)
  }
  return best
}

function tokenOverlap(left: string, right: string): number {
  const rightTokens = new Set(right.split(" ").filter((token) => token.length >= 5))
  let count = 0
  for (const token of left.split(" ")) {
    if (token.length >= 5 && rightTokens.has(token)) count += 1
  }
  return count
}

function takeProblems(
  categories: string[],
  problemsByCategory: Map<string, StudyPlanProblem[]>,
  usedProblems: Set<string>,
): StudyPlanProblem[] {
  const problems: StudyPlanProblem[] = []
  for (const category of categories) {
    for (const problem of problemsByCategory.get(category) ?? []) {
      if (usedProblems.has(problem.id)) continue
      usedProblems.add(problem.id)
      problems.push(problem)
      if (problems.length >= PROBLEMS_PER_STEP) return problems
    }
  }
  return problems
}

function firstMapChapter(seed: PlanChapterSeed, chapters: MapChapter[]): MapChapter | null {
  const needles = seed.catalogCategories.map(fold)
  const sameRoute = chapters.filter((chapter) => !seed.routeSlug || chapter.routeSlug === seed.routeSlug)
  return (
    sameRoute.find((chapter) =>
      needles.some((needle) => chapter.folded.includes(needle) || needle.includes(chapter.folded)),
    ) ?? null
  )
}

async function loadPathLessons(client: SupabaseClient): Promise<PathLesson[]> {
  const { data: chapters, error } = await client
    .from("learning_path_chapters")
    .select("id, slug, title, problem_category, order_index, is_hidden, is_personalized, tags")
    .eq("is_active", true)
    .eq("materie", "fizica")
    .order("order_index", { ascending: true })

  if (error || !chapters?.length) return []

  const chapterById = new Map<
    string,
    { slug: string | null; title: string; categoryKey: string; orderIndex: number }
  >()
  for (const chapter of chapters) {
    if (chapter.is_hidden || chapter.is_personalized || learningPathHasArchiveTag(chapter.tags)) continue
    chapterById.set(chapter.id, {
      slug: chapter.slug,
      title: chapter.title,
      categoryKey: fold(typeof chapter.problem_category === "string" ? chapter.problem_category : ""),
      orderIndex: chapter.order_index ?? 0,
    })
  }

  const chapterIds = [...chapterById.keys()]
  if (chapterIds.length === 0) return []

  const { data: lessons, error: lessonsError } = await client
    .from("learning_path_lessons")
    .select("id, slug, title, chapter_id, order_index")
    .in("chapter_id", chapterIds)
    .eq("is_active", true)
    .order("order_index", { ascending: true })

  if (lessonsError || !lessons?.length) return []

  const lessonIds = lessons.map((lesson) => lesson.id as string)
  const itemsByLesson = await loadItemsByLesson(client, lessonIds)

  return lessons.flatMap((lesson) => {
    const chapter = chapterById.get(lesson.chapter_id)
    if (!chapter) return []
    const items = itemsByLesson.get(lesson.id) ?? []
    const route = { id: lesson.chapter_id, slug: chapter.slug }
    const lessonRoute = { id: lesson.id, slug: lesson.slug }
    const href = items.length
      ? getLearningPathItemHref(route, lessonRoute, 0)
      : getLearningPathLessonHref(route, lessonRoute)
    const textItem = pickTextItem(items)
    const text = textItem
      ? {
          itemId: textItem.id,
          href: getLearningPathItemHref(route, lessonRoute, textItem.index),
          title: textItem.title || lesson.title,
        }
      : null
    return [{
      lessonId: lesson.id,
      lessonSlug: lesson.slug,
      title: lesson.title,
      foldedTitle: fold(lesson.title),
      orderIndex: (chapter.orderIndex ?? 0) * 1000 + (lesson.order_index ?? 0),
      chapterId: lesson.chapter_id,
      chapterSlug: chapter.slug,
      chapterTitle: chapter.title,
      foldedPath: fold(`${chapter.title} ${chapter.slug ?? ""}`),
      categoryKey: chapter.categoryKey,
      href,
      text: text && text.href !== href ? text : null,
    }]
  })
}

interface ItemRow {
  id: string
  title: string
  itemType: string
  index: number
}

async function loadItemsByLesson(
  client: SupabaseClient,
  lessonIds: string[],
): Promise<Map<string, ItemRow[]>> {
  const grouped = new Map<string, Array<{ id: string; title: string; itemType: string; orderIndex: number }>>()
  for (let offset = 0; offset < lessonIds.length; offset += 80) {
    const slice = lessonIds.slice(offset, offset + 80)
    const { data, error } = await client
      .from("learning_path_lesson_items")
      .select("id, lesson_id, item_type, title, order_index")
      .in("lesson_id", slice)
      .eq("is_active", true)
    if (error || !data) continue
    for (const row of data) {
      const list = grouped.get(row.lesson_id) ?? []
      list.push({
        id: row.id,
        title: typeof row.title === "string" ? row.title : "",
        itemType: row.item_type,
        orderIndex: row.order_index ?? 0,
      })
      grouped.set(row.lesson_id, list)
    }
  }

  const result = new Map<string, ItemRow[]>()
  for (const [lessonId, rows] of grouped) {
    rows.sort((a, b) => a.orderIndex - b.orderIndex)
    result.set(
      lessonId,
      rows.map((row, index) => ({
        id: row.id,
        title: row.title,
        itemType: row.itemType,
        index,
      })),
    )
  }
  return result
}

function pickTextItem(items: ItemRow[]): ItemRow | null {
  const texts = items.filter((item) => item.itemType === "custom_text" || item.itemType === "text")
  if (texts.length === 0) return null
  return texts.find((item) => item.index > 0) ?? texts[0]
}

async function loadProblemsByCategory(
  client: SupabaseClient,
  categories: string[],
  preferredClass: number | null,
): Promise<Map<string, StudyPlanProblem[]>> {
  const grouped = new Map<string, ProblemRow[]>()
  if (categories.length === 0) return new Map()

  const { data, error } = await client
    .from("problems")
    .select("id, title, category, class, difficulty")
    .in("category", categories)
    .limit(400)

  if (error || !data) return new Map()

  for (const row of data) {
    if (!row.category || !row.id) continue
    const list = grouped.get(row.category) ?? []
    list.push({
      id: row.id,
      title: row.title || "Problemă",
      category: row.category,
      class: typeof row.class === "number" ? row.class : null,
      difficulty: typeof row.difficulty === "string" ? row.difficulty : null,
    })
    grouped.set(row.category, list)
  }

  const result = new Map<string, StudyPlanProblem[]>()
  for (const [category, rows] of grouped) {
    rows.sort((a, b) => rankProblem(a, preferredClass) - rankProblem(b, preferredClass))
    result.set(
      category,
      rows.slice(0, PROBLEMS_PER_STEP).map((problem) => ({
        id: problem.id,
        title: problem.title,
        href: `/probleme/${problem.id}`,
      })),
    )
  }
  return result
}

function rankProblem(problem: ProblemRow, preferredClass: number | null): number {
  const difficultyRank =
    problem.difficulty === "Ușor" ? 0 : problem.difficulty === "Mediu" ? 1 : problem.difficulty === "Avansat" ? 2 : 3
  const classPenalty = preferredClass != null && problem.class !== preferredClass ? 10 : 0
  return classPenalty + difficultyRank
}

interface MapChapter {
  routeSlug: string
  chapterSlug: string
  title: string
  folded: string
  href: string
}

async function loadMapChapters(client: SupabaseClient): Promise<MapChapter[]> {
  const [{ data: routes }, { data: chapters }] = await Promise.all([
    client.from("fizica_routes").select("id, slug, title, is_active"),
    client.from("fizica_chapters").select("id, route_id, slug, title, is_active, order_index"),
  ])

  if (!routes?.length || !chapters?.length) return []

  const routeSlugById = new Map(
    routes.filter((route) => route.is_active !== false).map((route) => [route.id, route.slug as string]),
  )

  return chapters
    .filter((chapter) => chapter.is_active !== false && routeSlugById.has(chapter.route_id))
    .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
    .map((chapter) => {
      const routeSlug = routeSlugById.get(chapter.route_id) ?? ""
      return {
        routeSlug,
        chapterSlug: chapter.slug,
        title: chapter.title,
        folded: fold(chapter.title),
        href: fizicaMapHref(routeSlug, chapter.slug),
      }
    })
}

function fizicaMapHref(routeSlug: string, chapterSlug: string): string {
  return `/invata/fizica?traseu=${encodeURIComponent(routeSlug)}&capitol=${encodeURIComponent(chapterSlug)}`
}

function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}
