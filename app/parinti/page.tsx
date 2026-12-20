import { Metadata } from "next"
import ScrollAnimationProvider from "@/components/scroll-animation-provider"
import { LandingParintiPageContent } from "@/components/landing-parinti-page-content"

import { pageTitle } from "@/lib/metadata"

export const metadata: Metadata = {
  title: pageTitle("Pentru părinți — economisește la meditații, salvează nota la BAC"),
  description: "Încearcă PLANCK Premium gratuit 7 zile. Lecții de fizică, probleme și explicații cu Insight. Alege plata săptămânală, lunară sau anuală.",
}

export default function ParintiLandingPage() {
  return (
    <ScrollAnimationProvider enableSmoothScroll={false}>
      <LandingParintiPageContent />
    </ScrollAnimationProvider>
  )
}
