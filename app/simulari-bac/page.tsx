import { Metadata } from "next"
import { Navigation } from "@/components/navigation"
import { BacSimulationsClient } from "@/components/bac-simulations-client"
import { generateMetadata } from "@/lib/metadata"
import { StructuredData } from "@/components/structured-data"
import { breadcrumbStructuredData } from "@/lib/structured-data"
import { physicsPapers } from "@/lib/bac-physics"
import { getAllBacSubjectsGrouped } from "@/lib/supabase-bac"

export const metadata: Metadata = generateMetadata('bac-simulations')

// Enable SSG with ISR (revalidate every 6 hours)
export const revalidate = 21600

export default async function BacSimulationsPage() {
    // Obținem datele din Supabase
    const yearGroups = await getAllBacSubjectsGrouped()
    for (const { id, year, name, order_index, subiect, barem } of physicsPapers) {
        let group = yearGroups.find(group => group.year === year)
        if (!group) {
            group = { year, subjects: [] }
            yearGroups.push(group)
        }
        const existing = group.subjects.find(item => item.name === name)
        const paper = { id, year, name, order_index, source: { subiect, barem } }
        if (existing) Object.assign(existing, paper)
        else group.subjects.push(paper)
    }
    // Supabase stores older imports as separate documents. Only pair exact matches within a year.
    for (const group of yearGroups) {
        const paired = new Set<string>()
        for (const paper of group.subjects) {
            if (paper.source || !paper.name.startsWith("Subiect ")) continue
            const name = paper.name.replace(/^Subiect /, "Barem ")
            const matches = group.subjects.filter(item => item.name === name)
            if (matches.length === 1 && matches[0].pdf_url && !paired.has(matches[0].id)) {
                paper.barem_url = matches[0].pdf_url
                paired.add(matches[0].id)
            }
        }
        group.subjects = group.subjects.filter(item => !paired.has(item.id))
    }
    yearGroups.sort((a, b) => b.year - a.year)

    // Structured Data: Breadcrumbs
    const breadcrumbs = breadcrumbStructuredData([
        { name: "Acasă", url: "https://www.planck.academy/" },
        { name: "Simulări BAC", url: "https://www.planck.academy/simulari-bac" },
    ])

    return (
        <div className="min-h-dvh bg-white text-[#353535]">
            <Navigation />

            <div className="pt-16">
                <StructuredData data={breadcrumbs} />
                <BacSimulationsClient yearGroups={yearGroups} />
            </div>
        </div>
    )
}
