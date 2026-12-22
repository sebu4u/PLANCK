import { physicsPapers } from '@/lib/bac-physics'

export async function GET(_request: Request, context: {
    params: Promise<{ id: string, document: string }>
}) {
    const { id, document } = await context.params
    const paper = physicsPapers.find(item => item.id === id)
    if (!paper || (document !== 'subiect' && document !== 'barem')) {
        return new Response(null, { status: 404 })
    }

    // Serve only the PDFs in our catalogue, inline even if the archive forces downloads.
    const url = paper[document]
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(12000) })
        if (response.ok) {
            const bytes = await response.arrayBuffer()
            if (new TextDecoder().decode(bytes.slice(0, 5)) === '%PDF-') {
                return new Response(bytes, { headers: {
                    'Content-Type': 'application/pdf',
                    'Content-Disposition': `inline; filename="${id}-${document}.pdf"`,
                    'X-Content-Type-Options': 'nosniff',
                    'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
                } })
            }
        }
    } catch (error) {
        console.warn('BAC PDF unavailable', id, document, error)
    }
    return Response.redirect(url, 307)
}
