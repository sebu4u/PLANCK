import { unstable_cache } from "next/cache"
import { Navigation } from "@/components/navigation"
import { ExerseazaHub } from "@/components/exerseaza/exerseaza-hub"
import { CatalogThemeProvider } from "@/components/catalog-theme-provider"
import { CatalogThemeBackground } from "@/components/catalog-theme-background"
import { getAssignmentsForUser } from "@/lib/classrooms/server"
import { fetchExerseazaCountsBySubject } from "@/lib/exerseaza-counts"
import { generateMetadata } from "@/lib/metadata"
import { practiceSubjectFromProfile } from "@/lib/practice-subject"
import { getVerifiedRequestUser } from "@/lib/supabase/server"
import type { Metadata } from "next"

export const metadata: Metadata = generateMetadata("exerseaza")
export const revalidate = 21600

const getPublicCounts = unstable_cache(fetchExerseazaCountsBySubject, ["practice-counts"], { revalidate: 300 })

export default async function ExerseazaPage() {
  const { supabase, user } = await getVerifiedRequestUser()

  const [countsBySubject, assignments, { data: initialSubjectProfile }] = await Promise.all([
    getPublicCounts(),
    user ? getAssignmentsForUser(user.id) : [],
    user
      ? supabase.from("profiles").select("preferred_materie, teaching_materie, user_type").eq("user_id", user.id).maybeSingle()
      : { data: null },
  ])

  return (
    <CatalogThemeProvider catalogType="physics">
      <CatalogThemeBackground defaultBackgroundClass="bg-[#ffffff]">
        <Navigation />
        <div className="relative h-[100dvh] overflow-hidden bg-[#ffffff] pt-14 burger:pt-16">
          <ExerseazaHub
            countsBySubject={countsBySubject}
            initialSubject={practiceSubjectFromProfile(initialSubjectProfile)}
            assignments={assignments}
          />
        </div>
      </CatalogThemeBackground>
    </CatalogThemeProvider>
  )
}
