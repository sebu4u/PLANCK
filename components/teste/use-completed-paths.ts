"use client"

import { activity } from "@/lib/guest-mode"
import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { pathComplete, type PathLesson } from "@/lib/progress-test"

async function loadPaths(uid: string) {
  const db = createClient()
  if (uid === "guest") {
    const guest = activity()
    if (guest.owner || !guest.demos.length) return []
    return completedContent(guest.demos, new Set<string>(), new Set(guest.items))
  }
  const [lessons, items] = await Promise.all([
    db.from("user_learning_path_lesson_progress").select("lesson_id").eq("user_id", uid),
    db.from("user_learning_path_item_progress").select("item_id,learning_path_lesson_items(lesson_id)").eq("user_id", uid),
  ])
  if (lessons.error || items.error) throw lessons.error ?? items.error
  const done = new Set<string>(lessons.data.map(l => l.lesson_id))
  const checked = new Set<string>(items.data.map(i => i.item_id))
  const ids = [...new Set([...done, ...items.data.flatMap(i => i.learning_path_lesson_items)
    .flatMap(item => item ? [item.lesson_id] : [])])]
  return completedContent(ids, done, checked)
}

async function completedContent(ids: string[], done: Set<string>, checked: Set<string>) {
  const db = createClient()
  const batches = []
  const quiz = "quiz_questions(statement,answers,correct_answer,correct_answers,image_url,description,materie)"
  for (let i = 0; i < ids.length; i += 80) {
    batches.push(db.from("learning_path_lessons")
      .select(`id,title,slug,cursuri_lesson_slug,learning_path_chapters!inner(materie),${quiz},learning_path_lesson_items(id,cursuri_lesson_slug,${quiz})`)
      .in("id", ids.slice(i, i + 80))
      .or("materie.eq.fizica,materie.is.null", { referencedTable: "learning_path_chapters" })
      .eq("learning_path_lesson_items.is_active", true)
      .returns<PathLesson[]>())
  }
  const results = await Promise.all(batches)
  return results.flatMap(({ data, error }) => {
    if (error) throw error
    return data.filter(l => pathComplete(l, done, checked))
  })
}

export function useCompletedPaths(scope: string) {
  const [snapshot, setSnapshot] = useState<{ uid: string; paths: PathLesson[]; error: boolean }>()
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    loadPaths(scope).then(paths => {
      if (active) setSnapshot({ uid: scope, paths, error: false })
    }).catch(() => {
      if (active) setSnapshot({ uid: scope, paths: [], error: true })
    })
    return () => { active = false }
  }, [scope, attempt])
  const state = snapshot?.uid === scope ? snapshot : undefined
  return { paths: state?.paths ?? [], loaded: !!state, error: state?.error,
    retry() { setSnapshot(undefined); setAttempt(n => n + 1) } }
}
