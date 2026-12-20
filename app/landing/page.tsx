import { Metadata } from "next"
import ScrollAnimationProvider from "@/components/scroll-animation-provider"
import { LandingPageContent } from "@/components/landing-page-content"

import { pageTitle } from "@/lib/metadata"

export const metadata: Metadata = {
  title: pageTitle("PLANCK Premium — 7 zile gratuite"),
  description: "Încearcă PLANCK Premium gratuit 7 zile. Lecții de fizică, probleme și explicații cu Insight. Alege plata săptămânală, lunară sau anuală.",
}

export default function LandingPage() {
  return (
    <ScrollAnimationProvider enableSmoothScroll={false}>
      <LandingPageContent />
    </ScrollAnimationProvider>
  )
}
