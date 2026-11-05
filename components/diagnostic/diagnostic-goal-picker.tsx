"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import type { LearningGoal } from "@/lib/diagnostic/types"

const primaryButtonClass =
  "inline-flex items-center justify-center rounded-full bg-[#2a2a2a] px-6 py-3 text-sm font-semibold text-[#f5f4f2] shadow-[0_4px_0_#050505] transition-[transform,box-shadow] hover:translate-y-1 hover:shadow-[0_1px_0_#050505] disabled:cursor-not-allowed disabled:opacity-40"

export function DiagnosticGoalPicker() {
  const router = useRouter()
  const [goal, setGoal] = useState<LearningGoal | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    if (!goal) return
    setSaving(true)
    setError(null)
    try {
      const response = await fetch("/api/diagnostic/goal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ learningGoal: goal }),
      })
      const body = (await response.json().catch(() => null)) as { error?: string } | null
      if (!response.ok) {
        setError(body?.error ?? "Nu am putut salva alegerea.")
        setSaving(false)
        return
      }
      router.refresh()
    } catch {
      setError("Nu am putut salva alegerea.")
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[560px] flex-col justify-center px-4 py-12">
      <h1 className="text-3xl font-bold text-[#111111]">Pentru ce vrei să lucrezi?</h1>
      <p className="mt-3 text-sm text-[#6b7280]">
        Testul de fizică diferă: materia clasei tale sau toate cele patru module de bac.
      </p>
      <div className="mt-8 flex flex-col gap-3">
        {(
          [
            { id: "clasa", label: "Pentru clasă" },
            { id: "bac", label: "Pentru bac" },
          ] as const
        ).map((option) => {
          const selected = goal === option.id
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setGoal(option.id)}
              className={`w-full rounded-full border px-5 py-3 text-left text-sm font-semibold ${
                selected
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[#e4e1db] bg-white text-[#111111]"
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
      {error ? <p className="mt-4 text-sm font-medium text-[#b42318]">{error}</p> : null}
      <div className="mt-8 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard")}
          className="text-sm font-semibold text-[#6b7280] underline-offset-4 hover:underline"
        >
          Mai târziu
        </button>
        <button type="button" disabled={!goal || saving} onClick={() => void save()} className={primaryButtonClass}>
          {saving ? "Se salvează..." : "Începe testul"}
        </button>
      </div>
    </div>
  )
}
