import { MobileTabPage } from "@/components/mobile-tab-pages"
import { unstable_cache } from "next/cache"
import { Navigation } from "@/components/navigation"
import { ExerseazaHub } from "@/components/exerseaza/exerseaza-hub"
import { CatalogThemeProvider } from "@/components/catalog-theme-provider"
import { CatalogThemeBackground } from "@/components/catalog-theme-background"
import { getAssignmentsForUser } from "@/lib/classrooms/server"
import { fetchExerseazaCountsBySubject } from "@/lib/exerseaza-counts"
import { generateMetadata } from "@/lib/metadata"
import { PracticePathMenu } from "@/components/exerseaza/practice-path-menu"
import { DailyProblem } from "@/components/exerseaza/daily-problem"
import { DailyProblemSkeleton } from "@/components/study-loading"
import { Suspense } from "react"
import { getVerifiedRequestUser } from "@/lib/supabase/server"
import type { Metadata } from "next"

export const metadata: Metadata = generateMetadata("exerseaza")
export const revalidate = 21600

const getPublicCounts = unstable_cache(fetchExerseazaCountsBySubject, ["practice-counts"], { revalidate: 300 })

export default async function ExerseazaPage() {
  const { user } = await getVerifiedRequestUser()

  const [countsBySubject, assignments] = await Promise.all([
    getPublicCounts(),
    user ? getAssignmentsForUser(user.id) : [],
  ])

  return (
    <MobileTabPage href="/exerseaza">
      <CatalogThemeProvider catalogType="physics">
        <CatalogThemeBackground defaultBackgroundClass="bg-[#ffffff]">
          <Navigation mobileStudyMenu={user && <PracticePathMenu />} />
          <div className="relative h-[100dvh] overflow-hidden bg-[#ffffff] pt-16">
            <ExerseazaHub
              countsBySubject={countsBySubject}
              dailyProblem={
                <Suspense fallback={<DailyProblemSkeleton />}>
                  <DailyProblem />
                </Suspense>
              }
              assignments={assignments}
            />
          </div>
        </CatalogThemeBackground>
      </CatalogThemeProvider>
    </MobileTabPage>
  )
}
