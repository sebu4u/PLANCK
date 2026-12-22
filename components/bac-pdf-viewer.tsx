"use client"

import { useState } from "react"
import { ExternalLink, X } from "lucide-react"
import type { BacSubjectSummary } from "@/lib/supabase-bac"

interface BacPdfViewerProps {
  paper: BacSubjectSummary
  startWithBarem: boolean
  onClose: () => void
}

export function BacPdfViewer({ paper, startWithBarem, onClose }: BacPdfViewerProps) {
  const [document, setDocument] = useState<"subiect" | "barem">(startWithBarem ? "barem" : "subiect")

  const url = paper.source
    ? `/simulari-bac/pdf/${paper.id}/${document}`
    : document === "barem" ? paper.barem_url : paper.pdf_url

  return (
    <section aria-label="Cititor PDF" className="flex h-full flex-col overflow-hidden bg-white pb-[calc(5rem+env(safe-area-inset-bottom))] burger:pb-0">
      <div className="flex items-center justify-between gap-3 px-4 py-2 sm:px-6 sm:pt-4">
        <h1 className="text-sm font-bold sm:text-lg">{paper.year} · {paper.name.replace(/^Subiect /, "")}</h1>
        <button onClick={onClose} aria-label="Închide documentul" className="grid size-11 shrink-0 place-items-center rounded-full bg-gray-100 hover:bg-gray-200">
          <X size={20} />
        </button>
      </div>
      {url ? (
        <>
          <div className="flex items-center justify-between gap-2 px-3 pb-3 text-sm font-semibold sm:px-6">
            {(paper.source || paper.barem_url) && (
              <div className="flex rounded-2xl bg-gray-100 p-1">
                {(["subiect", "barem"] as const).map(type => (
                  <button key={type} aria-pressed={document === type} onClick={() => setDocument(type)}
                    className="rounded-xl px-3 py-2.5 capitalize transition aria-pressed:bg-[#0074c9] aria-pressed:text-white sm:px-6">
                    {type}
                  </button>
                ))}
              </div>
            )}
            <a href={paper.source?.[document] || url} target="_blank" rel="noopener noreferrer"
              className="ml-auto flex items-center gap-1.5 py-3 text-[#0074c9] hover:underline" aria-label="Deschide PDF-ul într-o filă nouă">
              <span className="hidden sm:inline">Deschide</span> PDF <ExternalLink size={16} />
            </a>
          </div>
          <iframe key={url} src={`${url}#toolbar=0&view=FitH`} title={`${paper.name} · ${document}`}
            className="min-h-0 w-full flex-1 border-t border-gray-200 bg-gray-50" />
        </>
      ) : (
        <p role="alert" className="m-auto">Documentul nu este disponibil.</p>
      )}
    </section>
  )
}
