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
    yearGroups.sort((a, b) => b.year - a.year)

    // Structured Data: Breadcrumbs
    const breadcrumbs = breadcrumbStructuredData([
        { name: "Acasă", url: "https://www.planck.academy/" },
        { name: "Simulări BAC", url: "https://www.planck.academy/simulari-bac" },
    ])

    return (
        <div className="h-screen overflow-hidden bg-[#101010] text-white">
            <Navigation />

            <div className="pt-16 h-full relative z-10">
                <StructuredData data={breadcrumbs} />
                <BacSimulationsClient yearGroups={yearGroups} />
            </div>
        </div>
    )
}
