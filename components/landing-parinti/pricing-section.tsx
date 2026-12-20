import { LandingPricingSection } from "@/components/landing/pricing-section"
import { PARENT_LANDING_CTA_HREF, PARENT_PREMIUM_BULLETS } from "@/lib/landing-parinti"

export function ParentPricingSection() {
  return <LandingPricingSection bullets={PARENT_PREMIUM_BULLETS} guardianHref={PARENT_LANDING_CTA_HREF} />
}
