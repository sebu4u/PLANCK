"use client"

import Link from "next/link"

const primaryButtonClass =
  "inline-flex items-center justify-center rounded-full bg-[#2a2a2a] px-6 py-3 text-sm font-semibold text-[#f5f4f2] shadow-[0_4px_0_#050505] transition-[transform,box-shadow] hover:translate-y-1 hover:shadow-[0_1px_0_#050505]"

export function DiagnosticOffer() {
  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[560px] flex-col justify-center px-4 py-12">
      <h1 className="text-3xl font-bold text-[#111111]">Vrei propriul plan de studiu?</h1>
      <p className="mt-3 text-base leading-relaxed text-[#4b5563]">
        Un test scurt îți arată nota de pornire și îți construiește un plan pe capitolele la care mai ai de lucrat.
        Durează aproximativ 20 de minute.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Link href="/test-initial?start=1" className={primaryButtonClass}>
          Da, vreau să dau testul
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold text-[#6b7280] underline-offset-4 hover:underline"
        >
          Nu acum
        </Link>
      </div>
    </div>
  )
}
