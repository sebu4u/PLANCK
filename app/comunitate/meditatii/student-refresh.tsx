"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export function StudentRefresh() {
  const router = useRouter()
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) router.refresh()
    }
    const timer = window.setInterval(refresh, 15000)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [router])
  return null
}
