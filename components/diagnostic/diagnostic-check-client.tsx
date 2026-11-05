"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { DiagnosticTestClient } from "@/components/diagnostic/diagnostic-test-client"
import { LatexRichText } from "@/components/classrooms/latex-rich-text"
import type { DiagnosticPublicItem } from "@/lib/diagnostic/types"

type CheckState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "locked"; title: string; message: string; lessonHref: string | null }
  | { status: "passed"; title: string; scoreCorrect: number; scoreTotal: number }
  | { status: "ready"; title: string; description: string; items: DiagnosticPublicItem[] }

export function DiagnosticCheckClient({ stepId }: { stepId: string }) {
  const [state, setState] = useState<CheckState>({ status: "loading" })

  useEffect(() => {
    let cancelled = false
    void fetch("/api/diagnostic/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stepId }),
    })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as CheckState & { error?: string }
        if (cancelled) return
        if (response.status === 401) {
          window.location.assign(`/login?redirect=${encodeURIComponent(`/test-initial/verificare?capitol=${encodeURIComponent(stepId)}`)}`)
          return
        }
        if (!response.ok || !body || body.status === "loading") {
          setState({ status: "error", message: body?.error ?? "Nu am putut deschide testul." })
          return
        }
        setState(body)
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error", message: "Nu am putut deschide testul." })
      })

    return () => {
      cancelled = true
    }
  }, [stepId])

  if (state.status === "loading") {
    return <p className="px-4 py-16 text-center text-sm text-[#6b7280]">Se pregătește testul...</p>
  }

  if (state.status === "error") {
    return <p className="px-4 py-16 text-center text-sm font-medium text-[#b42318]">{state.message}</p>
  }

  if (state.status === "locked") {
    return (
      <div className="mx-auto w-full max-w-[640px] px-4 py-16">
        <h1 className="text-2xl font-bold text-[#111111]">
          <LatexRichText content={state.title} />
        </h1>
        <p className="mt-3 text-sm text-[#6b7280]">{state.message}</p>
        {state.lessonHref ? (
          <Link
            href={state.lessonHref}
            className="mt-6 inline-flex rounded-full bg-[#2a2a2a] px-5 py-3 text-sm font-semibold text-white"
          >
            Mergi la lecție
          </Link>
        ) : null}
      </div>
    )
  }

  if (state.status === "passed") {
    return (
      <div className="mx-auto w-full max-w-[640px] px-4 py-16">
        <h1 className="text-2xl font-bold text-[#111111]">
          <LatexRichText content={state.title} />
        </h1>
        <p className="mt-3 text-sm text-[#6b7280]">
          Ai promovat testul: {state.scoreCorrect} din {state.scoreTotal}.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex rounded-full bg-[#2a2a2a] px-5 py-3 text-sm font-semibold text-white"
        >
          Înapoi la plan
        </Link>
      </div>
    )
  }

  return (
    <DiagnosticTestClient
      title={state.title}
      description={state.description}
      items={state.items}
      submitUrl="/api/diagnostic/check/submit"
      extraBody={{ stepId }}
      successHref="/dashboard"
    />
  )
}
