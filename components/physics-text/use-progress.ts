"use client"

import { rememberText } from "@/lib/guest-mode"
import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { createClient } from "@/lib/supabase/client"
import { slugify } from "@/lib/slug"
import { mergeAnswers, type Answer, type Progress } from "@/lib/physics-text/progress"

const change = "planck:text-answers"
const key = (scope: string) => "physics-text:v1:" + scope
const empty: Progress = { answers: [], completed: [] }
type Snapshot = Progress & { scope: string; localOnly: boolean }
const loading = new Map<string, Promise<Snapshot>>()

function cached(scope: string): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(key(scope)) ?? "null")
    if (Array.isArray(data?.answers) && Array.isArray(data.completed)) {
      return { answers: mergeAnswers(data.answers), completed: data.completed }
    }
  } catch { /* Storage may be disabled. */ }
  return empty
}

function cache(scope: string, data: Progress) {
  try {
    localStorage.setItem(key(scope), JSON.stringify(data))
    return true
  } catch { return false }
}

async function load(scope: string): Promise<Snapshot> {
  const db = createClient()
  const [results, legacy] = await Promise.all([
    db.from("physics_text_answers").select("lesson_slug,question,choice,correct,answered_at").eq("user_id", scope),
    db.from("user_lesson_progress").select("lessons!inner(title,chapters!inner(grades!inner(subject)))")
      .eq("user_id", scope).eq("lessons.chapters.grades.subject", "fizica"),
  ])
  const local = cached(scope)
  const remote = (results.data ?? []) as Answer[]
  const answers = mergeAnswers(local.answers, remote)
  const lessons = (legacy.data ?? []).flatMap(row => row.lessons)
  const completed = legacy.error ? local.completed : lessons.map(lesson => slugify(lesson.title))
  cache(scope, { answers, completed })
  // Retry answers written while offline, without replacing newer remote answers.
  const pending = answers.filter(a => !remote.includes(a))
  let localOnly = !!results.error
  if (pending.length && !localOnly) {
    const { error } = await db.from("physics_text_answers")
      .upsert(pending.map(a => ({ ...a, user_id: scope })), { onConflict: "user_id,lesson_slug,question" })
    localOnly = !!error
  }
  return { scope, answers: mergeAnswers(answers, cached(scope).answers), completed, localOnly }
}

export function useTextProgress() {
  const { user, loading: authLoading } = useAuth()
  const scope = user?.id ?? "guest"
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [warning, setWarning] = useState("")
  useEffect(() => {
    if (authLoading) return
    let active = true
    function refresh() {
      setSnapshot({ scope, ...cached(scope), localOnly: false })
      if (scope === "guest") return
      // The hub mounts both responsive layouts. Share their request.
      const request = loading.get(scope) ?? load(scope).finally(() => loading.delete(scope))
      loading.set(scope, request)
      void request.then(data => { if (active) setSnapshot(data) }).catch(() => {
        if (active) setSnapshot({ scope, ...cached(scope), localOnly: true })
      })
    }
    function onStorage(e: StorageEvent) {
      if (e.key === key(scope)) setSnapshot({ scope, ...cached(scope), localOnly: false })
    }
    function onAnswer(e: Event) {
      const updated = (e as CustomEvent<Snapshot>).detail
      if (updated.scope === scope) setSnapshot(updated)
    }
    setWarning("")
    refresh()
    window.addEventListener(change, onAnswer)
    window.addEventListener("storage", onStorage)
    function afterMigration() {
      const current = loading.get(scope)
      if (current) void current.finally(() => { if (active) refresh() }).catch(() => {})
      else refresh()
    }
    window.addEventListener("planck:guest-migrated", afterMigration)
    window.addEventListener("pageshow", refresh)
    return () => {
      active = false
      window.removeEventListener(change, onAnswer)
      window.removeEventListener("storage", onStorage)
      window.removeEventListener("planck:guest-migrated", afterMigration)
      window.removeEventListener("pageshow", refresh)
    }
  }, [scope, authLoading])

  const progress = snapshot?.scope === scope ? snapshot : null
  async function record(row: Answer, originalId?: string) {
    const existing = progress ?? cached(scope)
    const answers = mergeAnswers(existing.answers, cached(scope).answers, [row])
    const next = { scope, answers, completed: existing.completed, localOnly: false }
    const saved = cache(scope, next)
    window.dispatchEvent(new CustomEvent(change, { detail: next }))
    if (scope === "guest") {
      if (saved) rememberText()
      setWarning(saved ? "Progresul este salvat pe acest dispozitiv." : "Progresul nu a putut fi salvat.")
      return
    }
    try {
      const db = createClient()
      const { error } = await db.from("physics_text_answers").upsert({ user_id: scope, ...row },
        { onConflict: "user_id,lesson_slug,question" })
      if (error) throw error
      setWarning("")
      if (originalId && answers.filter(a => a.lesson_slug === row.lesson_slug).length === 3) {
        await db.from("user_lesson_progress").upsert({ user_id: scope, lesson_id: originalId },
          { onConflict: "user_id,lesson_id", ignoreDuplicates: true })
      }
    } catch {
      setWarning(saved ? "Răspuns salvat doar pe acest dispozitiv." : "Răspunsul nu a putut fi salvat.")
    }
  }
  return { progress, record, ready: !authLoading && !!progress, scope,
    warning: warning || (progress?.localOnly ? "Sincronizarea nu este disponibilă. Vezi progresul local." : "") }
}
