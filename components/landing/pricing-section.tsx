"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { FunnelCtaLink } from "@/components/funnel-cta-link"
import { FadeInUp } from "@/components/scroll-animations"
import { LANDING_PREMIUM_BULLETS } from "@/lib/landing-campaign"
import {
  getPremiumPeriodLabel,
  getPremiumPriceRon,
  PREMIUM_MONTHLY_SAVINGS_RON,
  PREMIUM_YEARLY_FULL_RON,
  PREMIUM_YEARLY_RON,
  type PremiumBillingInterval,
} from "@/components/pricing/premium-pricing"
import { premiumCommerceParams, tiktokPixel } from "@/lib/tiktok-pixel"
import { cn } from "@/lib/utils"

export function LandingPricingSection({
  bullets = LANDING_PREMIUM_BULLETS,
  guardianHref,
}: { bullets?: readonly string[]; guardianHref?: string }) {
  const [interval, setBillingInterval] = useState<PremiumBillingInterval>("month")
  return (
    <section id="pricing" className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        <FadeInUp className="mb-6 text-center">
          <h2 className="text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">
            Primele 7 zile de Premium sunt gratuite
          </h2>
          <p className="mt-2 text-sm text-gray-600">Alegi cât de des plătești după perioada gratuită. Anulezi oricând.</p>
        </FadeInUp>
        <FadeInUp delay={0.12}>
          <div className="relative rounded-[22px] bg-gradient-to-br from-[#7aaeff] via-[#d39bff] to-[#ffb35c] p-[2px] shadow-[0_10px_28px_rgba(124,58,237,0.14)]">
            <div className="rounded-[20px] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#c77bff] px-2.5 py-0.5 text-[11px] font-bold text-white">
                  ✦ PLANCK Premium
                </div>
                <div className="inline-flex rounded-full bg-gray-100 p-0.5">
                  {([
                    { id: "week", label: "Săptămânal" },
                    { id: "month", label: "Lunar" },
                    { id: "year", label: "Anual" },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={interval === opt.id}
                      onClick={() => {
                        setBillingInterval(opt.id)
                        tiktokPixel.trackCustomizeProduct(premiumCommerceParams(opt.id))
                      }}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors sm:px-3",
                        interval === opt.id
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-500 hover:text-gray-700",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-4xl font-black tracking-tight text-gray-900">{getPremiumPriceRon(interval)}</span>
                <span className="text-base font-semibold text-gray-500">RON{getPremiumPeriodLabel(interval)}</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-[#6242cf]">
                {interval === "year"
                  ? `Economisești ${PREMIUM_YEARLY_FULL_RON - PREMIUM_YEARLY_RON} lei față de 12 plăți lunare.`
                  : `Cu plata lunară economisești ${PREMIUM_MONTHLY_SAVINGS_RON} lei în 12 luni față de 52 de plăți săptămânale.`}
              </p>

              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {bullets.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <div className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7C5CFC] to-[#ffb35c]">
                      <Check className="h-2.5 w-2.5 text-white" />
                    </div>
                    <span className="text-xs leading-snug text-gray-600">{f}</span>
                  </li>
                ))}
              </ul>

              <FunnelCtaLink
                href={guardianHref ?? `/pricing?interval=${interval}`}
                ctaId={guardianHref ? "parinti_pricing_enroll" : "landing_pricing_trial"}
                placement={guardianHref ? "parinti_pricing" : "landing_pricing"}
                className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#c77bff] text-sm font-bold text-white shadow-[0_3px_0_#5B47D6] transition-[filter] duration-200 hover:brightness-110"
              >
                {guardianHref ? "Creează cont de părinte" : "Începe 7 zile gratuit"}
              </FunnelCtaLink>
            </div>
          </div>
        </FadeInUp>
      </div>
    </section>
  )
}
