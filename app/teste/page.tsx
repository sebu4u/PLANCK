import { MobileTabPage } from "@/components/mobile-tab-pages"
import { Navigation } from "@/components/navigation"
import { PracticePathMenu } from "@/components/exerseaza/practice-path-menu"
import { TestCenter } from "@/components/teste/test-center"
import { generateMetadata, pageTitle } from "@/lib/metadata"

const title = "Centru de teste și simulări BAC"
const description = "Creează un test de fizică, rezolvă subiecte BAC și consultă calendarul simulărilor PLANCK."
export const metadata = generateMetadata("teste", {
  title: pageTitle(title), description, openGraph: { title, description }, twitter: { title, description },
})

export default function TestePage() {
  return (
    <MobileTabPage href="/teste">
      <Navigation mobileStudyMenu={<PracticePathMenu />} />
      <main className="mobile-bottom-nav-pad min-h-dvh bg-white pt-16 text-[#353535]">
        <TestCenter />
      </main>
    </MobileTabPage>
  )
}
