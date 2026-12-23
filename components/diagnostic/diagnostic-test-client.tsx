"use client"

import { trackFunnelEvent } from "@/lib/funnel-analytics"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { LatexRichText } from "@/components/classrooms/latex-rich-text"
import type { DiagnosticAnswer, DiagnosticPublicItem } from "@/lib/diagnostic/types"

const primaryButtonClass =
  "inline-flex items-center justify-center rounded-full bg-[#2a2a2a] px-6 py-3 text-sm font-semibold text-[#f5f4f2] shadow-[0_4px_0_#050505] transition-[transform,box-shadow] hover:translate-y-1 hover:shadow-[0_1px_0_#050505] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-[0_4px_0_#050505]"

interface DiagnosticTestClientProps {
  title: string
  description: string
  items: DiagnosticPublicItem[]
  submitUrl?: string
  extraBody?: Record<string, unknown>
  successHref?: string
  initialAnswers?: Record<string, DiagnosticAnswer>
  initialIndex?: number
  persistProgress?: boolean
}

export function DiagnosticTestClient({
  title,
  description,
  items,
  submitUrl = "/api/diagnostic/submit",
  extraBody,
  successHref = "/test-initial/rezultat",
  initialAnswers,
  initialIndex = 0,
  persistProgress = false,
}: DiagnosticTestClientProps) {
  const router = useRouter()
  const diagnostic = submitUrl === "/api/diagnostic/submit"
  useEffect(() => {
    if (diagnostic) trackFunnelEvent("diagnostic_started", { resumed: initialIndex > 0, questions: items.length })
  }, [diagnostic, initialIndex, items.length])
  const [index, setIndex] = useState(() =>
    Math.min(Math.max(0, initialIndex), Math.max(0, items.length - 1)),
  )
  const [answers, setAnswers] = useState<Record<string, DiagnosticAnswer>>(() => initialAnswers ?? {})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [savingLeave, setSavingLeave] = useState(false)
  const [leaveSaved, setLeaveSaved] = useState(false)
  const [leaveError, setLeaveError] = useState<string | null>(null)

  const item = items[index]
  const answeredCount = useMemo(
    () => items.filter((entry) => answers[entry.id]).length,
    [answers, items],
  )
  const isLast = index === items.length - 1
  const currentAnswer = item ? answers[item.id] : undefined

  const setGrila = (optionId: string) => {
    if (!item) return
    setAnswers((prev) => ({ ...prev, [item.id]: { type: "grila", optionId } }))
  }

  const setValue = (raw: string) => {
    if (!item) return
    setDrafts((prev) => ({ ...prev, [item.id]: raw }))
    const normalized = raw.replace(",", ".").trim()
    if (!normalized || normalized === "-" || normalized === "." || normalized === "-.") {
      setAnswers((prev) => {
        const next = { ...prev }
        delete next[item.id]
        return next
      })
      return
    }
    const value = Number(normalized)
    if (!Number.isFinite(value)) {
      setAnswers((prev) => {
        const next = { ...prev }
        delete next[item.id]
        return next
      })
      return
    }
    setAnswers((prev) => ({ ...prev, [item.id]: { type: "value", value } }))
  }

  const requestLeave = async () => {
    if (!persistProgress) {
      router.push("/dashboard")
      return
    }
    setLeaveOpen(true)
    setLeaveSaved(false)
    setLeaveError(null)
    setSavingLeave(true)
    try {
      const response = await fetch("/api/diagnostic/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, index }),
      })
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null
        setLeaveError(body?.error ?? "Nu am putut salva progresul.")
        setSavingLeave(false)
        return
      }
      if (diagnostic) trackFunnelEvent("diagnostic_progress_saved", { answered: answeredCount })
      setLeaveSaved(true)
      setSavingLeave(false)
    } catch {
      setLeaveError("Nu am putut salva progresul.")
      setSavingLeave(false)
    }
  }

  const submit = async () => {
    setSubmitting(true)
    setError(null)
    try {
      const response = await fetch(submitUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, ...extraBody }),
      })
      const body = (await response.json().catch(() => null)) as { error?: string; passed?: boolean; message?: string } | null
      if (!response.ok) {
        setError(body?.error ?? "Nu am putut trimite testul.")
        setSubmitting(false)
        return
      }
      if (body?.passed === false) {
        setError(body.message ?? "Mai exersează capitolul și încearcă din nou.")
        setSubmitting(false)
        return
      }
      if (diagnostic) trackFunnelEvent("diagnostic_completed", { answered: answeredCount, questions: items.length })
      router.push(successHref)
      router.refresh()
    } catch {
      setError("Nu am putut trimite testul.")
      setSubmitting(false)
    }
  }

  if (!item) return null

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[640px] flex-col px-4 py-8 sm:py-12">
      <p className="text-sm font-semibold text-[#6b7280]">
        Întrebarea {index + 1} din {items.length}
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#eceae6]">
        <div
          className="h-full rounded-full bg-[#111111]"
          style={{ width: `${((index + 1) / items.length) * 100}%` }}
        />
      </div>

      <div className="flex flex-1 flex-col justify-center py-8">
      <h1 className="text-2xl font-bold text-[#111111]">
        <LatexRichText content={title} />
      </h1>
      <p className="mt-2 text-sm text-[#6b7280]">{description}</p>

      <div className="mt-8 text-lg font-semibold leading-snug text-[#111111] [&_.katex]:text-[1.05em]">
        <LatexRichText content={item.statement} />
      </div>

      {item.answerType === "grila" ? (
        <div className="mt-6 flex flex-col gap-3">
          {(item.options ?? []).map((option) => {
            const selected = currentAnswer?.type === "grila" && currentAnswer.optionId === option.id
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setGrila(option.id)}
                className={`w-full rounded-full border px-5 py-3 text-left text-sm font-semibold transition-colors [&_.katex]:text-inherit ${
                  selected
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#e4e1db] bg-white text-[#111111] hover:border-[#111111]"
                }`}
              >
                <LatexRichText content={option.label} />
              </button>
            )
          })}
        </div>
      ) : (
        <label className="mt-6 block">
          <span className="text-sm font-semibold text-[#6b7280]">
            Răspuns{item.unit ? ` (${item.unit})` : ""}
          </span>
          <input
            inputMode="decimal"
            value={drafts[item.id] ?? (currentAnswer?.type === "value" ? String(currentAnswer.value) : "")}
            onChange={(event) => setValue(event.target.value)}
            className="mt-2 w-full rounded-full border border-[#e4e1db] bg-white px-5 py-3 text-sm font-semibold text-[#111111] outline-none focus:border-[#111111]"
          />
        </label>
      )}
      </div>

      {error ? <p className="text-sm font-medium text-[#b42318]">{error}</p> : null}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
        <button
          type="button"
          onClick={() => void requestLeave()}
          className="text-sm font-semibold text-[#6b7280] underline-offset-4 hover:underline"
        >
          Mai târziu
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={index === 0 || submitting}
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
            className="rounded-full border border-[#e4e1db] px-5 py-3 text-sm font-semibold text-[#111111] disabled:opacity-40"
          >
            Înapoi
          </button>
          {isLast ? (
            <button
              type="button"
              disabled={submitting || answeredCount < items.length}
              onClick={() => void submit()}
              className={primaryButtonClass}
            >
              {submitting ? "Se corectează..." : "Trimite testul"}
            </button>
          ) : (
            <button
              type="button"
              disabled={!currentAnswer}
              onClick={() => setIndex((value) => Math.min(items.length - 1, value + 1))}
              className={primaryButtonClass}
            >
              Continuă
            </button>
          )}
        </div>
      </div>
      {isLast && answeredCount < items.length ? (
        <p className="mt-3 text-right text-xs text-[#6b7280]">
          Mai ai {items.length - answeredCount} {items.length - answeredCount === 1 ? "întrebare" : "întrebări"} fără răspuns.
        </p>
      ) : null}

      {leaveOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-[0_16px_48px_rgba(17,17,17,0.18)]">
            <h2 className="text-xl font-bold text-[#111111]">Sigur vrei să închizi testul?</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4b5563]">
              {savingLeave
                ? "Se salvează progresul..."
                : leaveSaved
                  ? "Progresul tău a fost salvat. Poți continua oricând de pe dashboard."
                  : "Progresul nu a fost salvat. Poți rămâne și încerca din nou."}
            </p>
            {leaveError ? <p className="mt-3 text-sm font-medium text-[#b42318]">{leaveError}</p> : null}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={savingLeave}
                onClick={() => setLeaveOpen(false)}
                className="rounded-full border border-[#e4e1db] px-5 py-3 text-sm font-semibold text-[#111111]"
              >
                Rămân
              </button>
              <button
                type="button"
                disabled={savingLeave || !leaveSaved}
                onClick={() => router.push("/dashboard")}
                className={primaryButtonClass}
              >
                Închide testul
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
