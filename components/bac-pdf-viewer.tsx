'use client'

import { BacSubject } from '@/lib/supabase-bac'
import { Skeleton } from '@/components/ui/skeleton'
import { useState } from 'react'
import { ExternalLink, FileText } from 'lucide-react'

interface BacPdfViewerProps {
    subject: BacSubject | null
    isLoading?: boolean
}

export function BacPdfViewer({
    subject,
    isLoading = false
}: BacPdfViewerProps) {
    const [document, setDocument] = useState<'subiect' | 'barem'>('subiect')
    if (isLoading) {
        return <BacPdfViewerSkeleton />
    }

    if (!subject) {
        return (
            <div className="flex-1 h-full flex items-center justify-center bg-[#323232] rounded-l-2xl">
                <div className="text-center text-white/60 p-8">
                    <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <h3 className="text-xl font-semibold mb-2">Selectează un subiect</h3>
                    <p className="text-sm">Alege un subiect din sidebar pentru a-l vizualiza</p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex-1 h-full flex flex-col bg-[#323232] rounded-l-2xl overflow-hidden">
            {subject.source && (
                <div className="px-4 pt-4 lg:px-6">
                    <h2 className="pr-14 text-sm font-medium lg:pr-0">{subject.year} · {subject.name}</h2>
                    <div className="flex items-center gap-2 mt-3 text-sm">
                        {(['subiect', 'barem'] as const).map(type => (
                            <button key={type} aria-pressed={document === type}
                                onClick={() => setDocument(type)}
                                className="rounded-lg px-3 py-2 capitalize hover:bg-white/20 aria-pressed:bg-white aria-pressed:text-black">
                                {type}
                            </button>
                        ))}
                        <a href={subject.source[document]} target="_blank" rel="noopener noreferrer"
                            className="ml-auto flex items-center gap-1 text-white/80 hover:text-white"
                            aria-label="Deschide PDF-ul original într-o filă nouă">
                            PDF <ExternalLink size={16} />
                        </a>
                    </div>
                </div>
            )}
            <div className="flex-1 overflow-hidden p-4 lg:p-6">
                <div className="w-full h-full bg-white rounded-lg overflow-hidden shadow-lg">
                    <iframe
                        src={`${document === 'barem' ? subject.barem_url : subject.pdf_url}#view=FitH`}
                        className="w-full h-full border-0"
                        title={`${subject.name} · ${document}`}
                    />
                </div>
            </div>
        </div>
    )
}

function BacPdfViewerSkeleton() {
    return (
        <div className="flex-1 h-full flex flex-col bg-[#323232] rounded-l-2xl overflow-hidden">
            {/* PDF skeleton */}
            <div className="flex-1 overflow-hidden p-4 lg:p-6">
                <Skeleton className="w-full h-full bg-white/10 rounded-lg" />
            </div>
        </div>
    )
}
