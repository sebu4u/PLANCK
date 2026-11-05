import type { ChapterStat, DiagnosticTestKey, StudyPlanStep } from "@/lib/diagnostic/types"

export interface LessonProgressSnapshot {
  completed: number
  total: number
  done: boolean
}

export type RoadmapNodeKind = "chapter" | "problems" | "text" | "check"
export type RoadmapNodeStatus = "done" | "current" | "upcoming"

export interface RoadmapNode {
  id: string
  stepId: string
  /** Capitolul din rezultat, ca să calculăm cât poate urca nota. */
  topicId: string
  kind: RoadmapNodeKind
  title: string
  href: string
  status: RoadmapNodeStatus
  /** 0–1, cât din nod e deja parcurs. */
  fraction: number
  locked: boolean
  /** Nodul ține locul „pasului curent” până e terminat. */
  blocks: boolean
}

export interface RoadmapCurrentStep {
  title: string
  chapterTitle: string
  href: string
  buttonLabel: string
  gradeLift: number
}

export interface DiagnosticRoadmap {
  nodes: RoadmapNode[]
  doneCount: number
  totalCount: number
  /** 0–1, media fracțiilor, ca să se vadă și lecția începută. */
  progress: number
  current: RoadmapCurrentStep | null
}

const COVERED_HREF: Record<DiagnosticTestKey, { title: string; href: string }> = {
  "fizica-clasa-9": { title: "Traseul de mecanică", href: "/invata/fizica?traseu=mecanica" },
  "fizica-clasa-10": { title: "Traseul de termodinamică", href: "/invata/fizica?traseu=termodinamica" },
  "fizica-clasa-11": { title: "Traseul de electricitate", href: "/invata/fizica?traseu=electricitate" },
  "fizica-clasa-12": { title: "Traseul de optică", href: "/invata/fizica?traseu=optica" },
  "fizica-bac": { title: "Traseul de mecanică", href: "/invata/fizica?traseu=mecanica" },
}

/** Cât poate urca nota dacă elevul acoperă greșelile din capitolul ăsta. */
export function chapterGradeLift(
  chapter: ChapterStat | undefined,
  scoreTotal: number,
  grade: number,
): number {
  if (!chapter || scoreTotal <= 0) return 0
  const wrong = Math.max(0, chapter.total - chapter.correct)
  if (wrong <= 0) return 0
  const raw = 6 * (wrong / scoreTotal)
  const room = Math.max(0, 10 - grade)
  const capped = Math.min(raw, room)
  const rounded = Math.round(capped * 10) / 10
  if (rounded === 0 && capped > 0) return 0.1
  return rounded
}

export function checkHref(stepId: string): string {
  return `/test-initial/verificare?capitol=${encodeURIComponent(stepId)}`
}

export function buildDiagnosticRoadmap(input: {
  plan: StudyPlanStep[]
  chapterResults: ChapterStat[]
  grade: number
  scoreTotal: number
  testKey: DiagnosticTestKey
  lessonProgress: Record<string, LessonProgressSnapshot>
  passedStepIds: ReadonlySet<string>
  solvedProblemIds?: ReadonlySet<string>
  completedItemIds?: ReadonlySet<string>
}): DiagnosticRoadmap {
  const stats = new Map(input.chapterResults.map((chapter) => [chapter.id, chapter]))
  const drafted: Array<Omit<RoadmapNode, "status">> = []

  if (input.plan.length === 0) {
    const covered = COVERED_HREF[input.testKey]
    drafted.push({
      id: "covered",
      stepId: "covered",
      topicId: "covered",
      kind: "chapter",
      title: covered.title,
      href: covered.href,
      fraction: 0,
      locked: false,
      blocks: true,
    })
  }

  const modern = input.plan.some((step) => step.kind)
  if (modern) {
    for (const step of input.plan) {
      drafted.push(nodeForStep(step, input))
    }
  } else {
    const checkAt = legacyCheckIndexes(input.plan.length)
    input.plan.forEach((step, index) => {
      const progress = step.lessonId ? input.lessonProgress[step.lessonId] : undefined
      const passed = input.passedStepIds.has(step.id)
      const lessonDone = progress?.done === true
      const problem = step.problems[0]
      const chapterHref = step.lessonHref ?? problem?.href ?? step.routeHref ?? "/invata/fizica"

      drafted.push({
        id: `${step.id}::chapter`,
        stepId: step.id,
        topicId: step.topicId,
        kind: "chapter",
        title: step.lessonTitle ?? step.title,
        href: chapterHref,
        fraction: chapterFractionFor(step, progress, passed),
        locked: false,
        blocks: Boolean(step.lessonId),
      })
      if (!checkAt.has(index)) return
      const checkLocked = Boolean(step.lessonId) && !lessonDone && !passed
      drafted.push({
        id: `${step.id}::check`,
        stepId: step.id,
        topicId: step.topicId,
        kind: "check",
        title: step.title,
        href: checkLocked ? chapterHref : checkHref(step.id),
        fraction: passed ? 1 : 0,
        locked: checkLocked,
        blocks: true,
      })
    })
  }

  if (modern) {
    let waitingHref: string | null = null
    for (const node of drafted) {
      if (waitingHref && node.fraction < 1) {
        node.locked = true
        node.href = waitingHref
      } else if (!waitingHref && node.blocks && node.fraction < 1) {
        waitingHref = node.href
      }
    }
  }

  let foundCurrent = false
  const nodes: RoadmapNode[] = drafted.map((node) => {
    const complete = node.fraction >= 1
    let status: RoadmapNodeStatus
    if (complete) status = "done"
    else if (node.blocks && !foundCurrent) {
      status = "current"
      foundCurrent = true
    } else status = "upcoming"
    return { ...node, status }
  })

  const currentNode = nodes.find((node) => node.status === "current") ?? null
  const doneCount = nodes.filter((node) => node.fraction >= 1).length
  const progress = nodes.length === 0 ? 0 : nodes.reduce((sum, node) => sum + node.fraction, 0) / nodes.length
  const currentStep = input.plan.find((step) => step.id === currentNode?.stepId)

  return {
    nodes,
    doneCount,
    totalCount: nodes.length,
    progress,
    current: currentNode
      ? {
          title: currentNode.title,
          chapterTitle: currentStep?.title ?? currentNode.title,
          href: currentNode.href,
          buttonLabel: buttonLabel(currentNode, currentStep),
          gradeLift: chapterGradeLift(stats.get(currentNode.topicId), input.scoreTotal, input.grade),
        }
      : null,
  }
}

function chapterFractionFor(
  step: StudyPlanStep,
  progress: LessonProgressSnapshot | undefined,
  checkPassed: boolean,
): number {
  if (!step.lessonId) return checkPassed ? 1 : 0
  if (progress?.done) return 1
  if (progress && progress.total > 0) return Math.min(1, progress.completed / progress.total)
  return 0
}

function legacyCheckIndexes(stepCount: number): Set<number> {
  if (stepCount <= 0) return new Set()
  if (stepCount === 1) return new Set([0])
  return new Set([0, stepCount - 1])
}

function nodeForStep(
  step: StudyPlanStep,
  input: {
    lessonProgress: Record<string, LessonProgressSnapshot>
    passedStepIds: ReadonlySet<string>
    solvedProblemIds?: ReadonlySet<string>
    completedItemIds?: ReadonlySet<string>
  },
): Omit<RoadmapNode, "status"> {
  const progress = step.lessonId ? input.lessonProgress[step.lessonId] : undefined
  const solved = input.solvedProblemIds ?? new Set<string>()
  const completedItems = input.completedItemIds ?? new Set<string>()
  const passed = input.passedStepIds.has(step.id)

  if (step.kind === "problems") {
    const solvedCount = step.problems.filter((problem) => solved.has(problem.id)).length
    const next = step.problems.find((problem) => !solved.has(problem.id)) ?? step.problems[0]
    return {
      id: step.id,
      stepId: step.id,
      topicId: step.topicId,
      kind: "problems",
      title: step.title,
      href: next?.href ?? step.lessonHref ?? "/probleme",
      fraction: step.problems.length === 0 ? 1 : solvedCount / step.problems.length,
      locked: false,
      blocks: step.problems.length > 0,
    }
  }

  if (step.kind === "text") {
    const done = step.itemId ? completedItems.has(step.itemId) : progress?.done === true
    return {
      id: step.id,
      stepId: step.id,
      topicId: step.topicId,
      kind: "text",
      title: step.lessonTitle ?? step.title,
      href: step.lessonHref ?? step.routeHref ?? "/invata/fizica",
      fraction: done ? 1 : 0,
      locked: false,
      blocks: true,
    }
  }

  if (step.kind === "check") {
    return {
      id: step.id,
      stepId: step.id,
      topicId: step.topicId,
      kind: "check",
      title: step.title,
      href: checkHref(step.id),
      fraction: passed ? 1 : 0,
      locked: false,
      blocks: true,
    }
  }

  const chapterRatio =
    progress && progress.total > 0 ? progress.completed / progress.total : 0
  const chapterFraction = !step.lessonId
    ? 0
    : progress?.done || chapterRatio >= 0.5
      ? 1
      : chapterRatio
  return {
    id: step.id,
    stepId: step.id,
    topicId: step.topicId,
    kind: "chapter",
    title: step.lessonTitle ?? step.title,
    href: step.lessonHref ?? step.routeHref ?? "/invata/fizica",
    fraction: chapterFraction,
    locked: false,
    blocks: Boolean(step.lessonId),
  }
}

function buttonLabel(node: Omit<RoadmapNode, "status">, step: StudyPlanStep | undefined): string {
  if (node.kind === "check") return "Dă testul"
  if (node.kind === "problems") return "Rezolvă problemele"
  if (node.kind === "text") return node.fraction > 0 ? "Continuă lecția" : "Citește lecția"
  if (node.fraction > 0 && node.fraction < 1) return "Continuă capitolul"
  if (step?.lessonHref || node.kind === "chapter") return "Deschide capitolul"
  return "Deschide traseul"
}
