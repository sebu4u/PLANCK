"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import type { LessonExercisePublic } from "@/lib/lesson-exercises"

const RichText = dynamic(() => import("@/components/lesson-rich-content").then(m => m.LessonRichContent))
const Exercises = dynamic(() => import("@/components/cursuri/lesson-exercises-tab").then(m => m.LessonExercisesTab))

export function Supplement({ id }: { id: string }) {
  const [material, setMaterial] = useState<{ content: string; exercises: LessonExercisePublic[] }>()
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  async function load() {
    if (busy || material) return
    setBusy(true)
    setFailed(false)
    try {
      const url = "/api/physics/lessons/" + id
      const [text, practice] = await Promise.all([fetch(url), fetch(url + "/exercises")])
      if (!text.ok || !practice.ok) throw new Error()
      setMaterial({ content: (await text.json()).content, exercises: (await practice.json()).exercises ?? [] })
    } catch { setFailed(true) } finally { setBusy(false) }
  }
  return (
    <details className="mt-5" onToggle={e => { if (e.currentTarget.open) void load() }}>
      <summary className="cursor-pointer py-2 font-semibold text-violet-800">Aprofundează cu materialul din bibliotecă</summary>
      {failed && <button className="py-2" onClick={load}>Material indisponibil. Încearcă din nou</button>}
      {busy && <p>Se încarcă…</p>}
      {material && <div className="lesson-content overflow-x-auto">
        <RichText content={material.content} theme="light" />
        <Exercises exercises={material.exercises} />
      </div>}
    </details>
  )
}
