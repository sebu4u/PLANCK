import type { SupabaseClient, User } from "@supabase/supabase-js"
import { loadDiagnosticRoadmap } from "@/lib/diagnostic/roadmap-load"
import { getInvataSubjectForChapter, onboardingMaterieToInvataSubject } from "@/lib/invata-config"
import { resolveLearningPathHubChapterSplit } from "@/lib/learning-path-free-plan"
import { getCachedPublicLearningPathHubCatalog } from "@/lib/learning-path-hub-cache"
import { getInvataPreferredSubjectForUser, loadSsrPersonalizedLearningPathHub, sortLearningPathChaptersForHub } from "@/lib/learning-path-hub-ssr"
import { getLearningPathKeySnapshot, lockedOfficialChapterIds } from "@/lib/learning-path-keys"
import {
  getCompletedLearningPathItemIdsForUser, getCompletedLearningPathLessonIdsForUser,
  getLearningPathItemHref, getLearningPathLessonHref, getStartedLearningPathChapterLastActivityById,
  type LearningPathHubChapter, type LearningPathHubLesson,
} from "@/lib/supabase-learning-paths"
import type { PlanckResourceReference } from "./types"

// Read ordered IDs in one batch instead of loading each lesson's full content.
async function resume(db: SupabaseClient, userId: string, chapter: LearningPathHubChapter,
  lessons: LearningPathHubLesson[]): Promise<PlanckResourceReference | null> {
  const ids = lessons.map(l => l.id)
  const [items, completedLessons] = await Promise.all([
    db.from("learning_path_lesson_items").select("id,lesson_id").in("lesson_id", ids)
      .eq("is_active", true).order("order_index"),
    getCompletedLearningPathLessonIdsForUser(db, userId, ids),
  ])
  if (items.error) return null
  const done = new Set(await getCompletedLearningPathItemIdsForUser(db, userId, items.data.map(i => i.id)))
  for (const lesson of lessons) {
    const rows = items.data.filter(i => i.lesson_id === lesson.id)
    const index = rows.findIndex(i => !done.has(i.id))
    if (rows.length ? index < 0 : completedLessons.includes(lesson.id)) continue
    return {
      type: "lesson", id: lesson.id, title: lesson.title, subtitle: chapter.title,
      url: index < 0 ? getLearningPathLessonHref(chapter, lesson) : getLearningPathItemHref(chapter, lesson, index),
      metadata: { completed: rows.filter(i => done.has(i.id)).length, total: rows.length, current: true },
    }
  }
  return null
}

const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

export async function mobileStudy(db: SupabaseClient, user: User, input: string, filter: unknown, dashboardChapter?: unknown) {
  const [catalog, personal, preferred, activity, keys, roadmap] = await Promise.all([
    getCachedPublicLearningPathHubCatalog(), loadSsrPersonalizedLearningPathHub(db, user),
    getInvataPreferredSubjectForUser(db, user), getStartedLearningPathChapterLastActivityById(db, user.id),
    getLearningPathKeySnapshot(db, user), loadDiagnosticRoadmap(db, user.id).catch(() => null),
  ])
  const lessons = { ...catalog.lessonsByChapter, ...personal.lessonsByChapter }
  const { visibleChapters } = resolveLearningPathHubChapterSplit([...personal.chapters, ...catalog.chapters])
  const locked = new Set(lockedOfficialChapterIds(visibleChapters, keys, true))
  const paths = sortLearningPathChaptersForHub(visibleChapters.filter(c => lessons[c.id]?.length), preferred,
    activity, { lockedChapterIds: locked })
  const selected = filter === "mate" || filter === "info" ? filter : onboardingMaterieToInvataSubject(filter)
  const relevant = paths.filter(c => !selected || getInvataSubjectForChapter(c) === selected)
  const active = relevant.find(c => c.id === dashboardChapter && !locked.has(c.id))
    ?? relevant.find(c => !locked.has(c.id))
  const step = (selected ?? preferred) === "fizica" ? roadmap?.current : null
  const current: PlanckResourceReference | null = step && roadmap ? {
    type: step.href.includes("/probleme/") ? "problem" : "lesson",
    title: step.title, subtitle: step.chapterTitle, id: step.href, url: step.href,
    metadata: { current: true, completed: roadmap.doneCount, total: roadmap.totalCount, plan: true },
  } : active ? await resume(db, user.id, active, lessons[active.id]) : null
  const subject = step ? "fizica" : active ? getInvataSubjectForChapter(active) : selected ?? preferred
  const query = normalize(input).trim().replace(/[.!?]+$/, "")
  const wantsPath = /\btraseu(l|ri)?\b/.test(query) && /recomand|sugere|alt traseu|aleg|incep/.test(query)
  const next = /^(recomanda-mi o lectie|ce (sa )?(fac|studiez|invat) (in continuare|mai departe|azi)|da-mi o lectie|continua|de unde incep)$|urmatoarea lectie|unde am ramas|urmatorul pas|continui traseul/.test(query)
  const genericProblem = /^(da-mi|vreau|recomanda-mi) (o problema|un exercitiu)( (usor|usoara|greu|grea|din traseul meu))?$/.test(query)
  let direct: PlanckResourceReference | undefined
  if (next && current) direct = current
  else if (wantsPath || next) {
    const choices = relevant.filter(c => !active || c.id !== active.id)
    const match = choices.find(c => normalize(c.title).split(/\W+/).some(t => t.length > 4 && query.includes(t)))
    const other = match ?? choices[0] ?? (wantsPath ? paths.find(c => c !== active) : undefined)
    if (other) direct = {
      type: "learning_path", title: other.title, id: other.id,
      subtitle: locked.has(other.id) ? "Necesită deblocare" : lessons[other.id][0].title,
      url: locked.has(other.id) ? "/invata" : getLearningPathLessonHref(other, lessons[other.id][0]),
      metadata: { locked: locked.has(other.id), path: true },
    }
  }
  return {
    direct, genericProblem,
    subject: subject === "info" ? "informatica" as const : subject === "mate" ? "matematica" as const : "fizica" as const,
    context: {
      materie: subject, traseu: step?.chapterTitle ?? active?.title, inceput: step ? !!roadmap?.doneCount : !!(active && activity[active.id]),
      pas: current?.title, progres: current?.metadata, alteTrasee: paths.filter(c => !locked.has(c.id) && c !== active).slice(0, 5).map(c => c.title),
    },
  }
}
