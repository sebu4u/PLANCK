"use client"

import { useLayoutEffect, useState } from "react"
import { getDailyLessonStatus } from "@/app/invata/daily-lesson-status"

const key = (id: string) => "planck:daily-lesson:" + id
const changed = "planck:daily-lesson-updated"
const memory = new Map<string, { used: boolean; expires: number }>()
const pending = new Map<string, ReturnType<typeof getDailyLessonStatus>>()

function read(id: string) {
  try {
    const expires = Number(localStorage.getItem(key(id)))
    if (expires > Date.now()) return { used: true, expires }
  } catch { /* Storage may be disabled. */ }
  const entry = memory.get(id)
  return entry && entry.expires > Date.now() ? entry : null
}

// Completion always bypasses the dashboard cache. Only persist confirmed finishes.
export async function refreshDailyLesson() {
  const status = await getDailyLessonStatus()
  if (!status) return null
  const { userId, lessonId, resetAt } = status
  if (lessonId) {
    memory.set(userId, { used: true, expires: resetAt })
    try { localStorage.setItem(key(userId), String(resetAt)) } catch { /* In-memory fallback. */ }
    window.dispatchEvent(new Event(changed))
  } else if (!read(userId)?.used) {
    // Briefly reuse an unused result, allowing for completion on another device.
    memory.set(userId, { used: false, expires: Math.min(resetAt, Date.now() + 300_000) })
  }
  return status
}

export function useDailyLessonUsed(userId?: string) {
  const [state, setState] = useState<{ id: string; used: boolean } | null>(null)

  useLayoutEffect(() => {
    if (!userId) return
    const id = userId
    let disposed = false
    let timer: number | undefined
    function sync() {
      if (disposed) return
      window.clearTimeout(timer)
      const entry = read(id)
      setState({ id, used: entry?.used ?? false })
      if (entry?.used) timer = window.setTimeout(sync, entry.expires - Date.now() + 10)
    }
    function check() {
      if (read(id)) return sync()
      let request = pending.get(id)
      if (!request) {
        request = refreshDailyLesson().finally(() => pending.delete(id))
        pending.set(id, request)
      }
      request.catch(error => console.error("Daily lesson status unavailable", error)).then(sync)
    }
    function storage(event: StorageEvent) {
      if (event.key === key(id)) sync()
    }
    function visible() {
      if (!document.hidden) check()
    }
    check()
    window.addEventListener(changed, sync)
    window.addEventListener("storage", storage)
    document.addEventListener("visibilitychange", visible)
    return () => {
      disposed = true
      window.clearTimeout(timer)
      window.removeEventListener(changed, sync)
      window.removeEventListener("storage", storage)
      document.removeEventListener("visibilitychange", visible)
    }
  }, [userId])

  return !userId ? false : state?.id === userId ? state.used : null
}
