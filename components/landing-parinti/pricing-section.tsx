"use client"

import { useState } from "react"
import Link from "next/link"
import { FunnelCtaLink } from "@/components/funnel-cta-link"
import { Check, Clock } from "lucide-react"
import { FadeInUp } from "@/components/scroll-animations"
import { CountdownUnit } from "@/components/landing/countdown-unit"
import {
  EARLYBIRD_DEADLINE_LABEL,
  EARLYBIRD_SAVE_PERCENT,
  EARLYBIRD_YEARLY_RON,
  FULL_YEARLY_RON,
  LANDING_DEADLINE,
  useCountdown,
  type CountdownState,
} from "@/lib/landing-campaign"
import {
  PREMIUM_MONTHLY_RON,
  PREMIUM_WEEKLY_RON,
} from "@/components/pricing/premium-pricing"
import {
  BACK_TO_SCHOOL_DEADLINE,
  BACK_TO_SCHOOL_DEADLINE_LABEL,
  BACK_TO_SCHOOL_MONTHLY_RON,
  BACK_TO_SCHOOL_SAVE_PERCENT,
  isBackToSchoolActive,
} from "@/lib/back-to-school-discount"
import {
  LAUNCH_20_DEADLINE_LABEL,
  LAUNCH_20_PERCENT,
  isLaunch20Active,
} from "@/lib/launch-20-discount"
import {
  BLACK_FRIDAY_MONTHLY_RON,
  isBlackFridayActive,
} from "@/lib/black-friday-discount"
import { getCampaignPriceRon } from "@/lib/pricing-campaign"
import {
  PARENT_CTA_LABEL_ENROLL,
  PARENT_LANDING_CTA_HREF,
  PARENT_PREMIUM_BULLETS,
  PARENT_TUTORING_MONTHLY_MAX_RON,
  PARENT_TUTORING_MONTHLY_MIN_RON,
} from "@/lib/landing-parinti"
import { cn } from "@/lib/utils"

type Interval = "year" | "month" | "week"

function priceFor(interval: Interval) {
  if (interval === "year") {
    return {
      display: EARLYBIRD_YEARLY_RON,
      struck: FULL_YEARLY_RON,
      unit: "RON/an",
      note: `Earlybird până pe ${EARLYBIRD_DEADLINE_LABEL}`,
    }
  }
  if (interval === "month") {
    const blackFriday = isBlackFridayActive()
    const back2school = isBackToSchoolActive()
    const launch20 = isLaunch20Active()
    return {
      display: getCampaignPriceRon("month"),
      struck: blackFriday || back2school || launch20 ? PREMIUM_MONTHLY_RON : null,
      unit: "RON/lună",
      note: blackFriday
        ? `Ofertă Black Friday: prima lună ${BLACK_FRIDAY_MONTHLY_RON} RON, apoi ${PREMIUM_MONTHLY_RON} RON/lună`
        : back2school
          ? `Prima lună ${BACK_TO_SCHOOL_MONTHLY_RON} RON, apoi ${PREMIUM_MONTHLY_RON} RON/lună`
          : launch20
            ? `Cupon −${LAUNCH_20_PERCENT}% până pe ${LAUNCH_20_DEADLINE_LABEL}`
            : "Facturare lunară",
    }
  }
  const launch20 = isLaunch20Active()
  return {
    display: getCampaignPriceRon("week"),
    struck: launch20 ? PREMIUM_WEEKLY_RON : null,
    unit: "RON/săptămână",
    note: launch20
      ? `Cupon −${LAUNCH_20_PERCENT}% până pe ${LAUNCH_20_DEADLINE_LABEL}`
      : "Ideal ca să testezi Premium",
  }
}

export function ParentPricingSection({ countdown }: { countdown?: CountdownState }) {
  const back2school = isBackToSchoolActive()
  const local = useCountdown(back2school ? BACK_TO_SCHOOL_DEADLINE : LANDING_DEADLINE)
  const { days, hours, minutes, seconds } = countdown && !back2school ? countdown : local
  const [interval, setBillingInterval] = useState<Interval>(back2school ? "month" : "year")
  const price = priceFor(interval)
  const isYear = interval === "year"

  return (
    <section id="pricing" className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        <FadeInUp className="mb-6 text-center">
          {back2school ? (
            <>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#7C5CFC]">
                Ofertă Back2School
              </p>
              <h2 className="text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">
                Prima lună de Premium pentru copil, doar{" "}
                <span className="bg-gradient-to-r from-[#9a7bff] to-[#ffb56b] bg-clip-text text-transparent">
                  {BACK_TO_SCHOOL_MONTHLY_RON} RON
                </span>
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                În loc de {PREMIUM_MONTHLY_RON} RON/lună. Prima lună e{" "}
                {BACK_TO_SCHOOL_MONTHLY_RON} RON, apoi {PREMIUM_MONTHLY_RON} RON/lună. Valabil
                până pe{" "}
                <strong className="text-gray-700">{BACK_TO_SCHOOL_DEADLINE_LABEL}</strong>.
              </p>
            </>
          ) : (
            <>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#7C5CFC]">
                Ofertă earlybird
              </p>
              <h2 className="text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">
                1 an de Premium pentru copil, doar{" "}
                <span className="bg-gradient-to-r from-[#9a7bff] to-[#ffb56b] bg-clip-text text-transparent">
                  {EARLYBIRD_YEARLY_RON} RON
                </span>
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Prețul de campanie pentru tot anul — nu {FULL_YEARLY_RON} RON. Față de{" "}
                {PARENT_TUTORING_MONTHLY_MIN_RON}–{PARENT_TUTORING_MONTHLY_MAX_RON} RON/lună la
                meditații private, pe o singură materie. Valabil până pe{" "}
                <strong className="text-gray-700">{EARLYBIRD_DEADLINE_LABEL}</strong>.
              </p>
            </>
          )}
        </FadeInUp>

        <FadeInUp delay={0.08} className="mb-5 flex justify-center">
          <div className="inline-flex items-center gap-3 rounded-xl bg-[#F8F7FF] px-4 py-2.5 ring-1 ring-[#EBE8FF]">
            <span className="hidden items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-orange-500 sm:inline-flex">
              <Clock className="h-3 w-3" />
              Expiră în
            </span>
            <div className="flex items-end gap-1.5">
              <CountdownUnit value={days} label="zile" size="sm" />
              <span className="mb-3 text-sm font-black text-[#7C5CFC]">:</span>
              <CountdownUnit value={hours} label="ore" size="sm" />
              <span className="mb-3 text-sm font-black text-[#7C5CFC]">:</span>
              <CountdownUnit value={minutes} label="min" size="sm" />
              <span className="mb-3 text-sm font-black text-[#7C5CFC]">:</span>
              <CountdownUnit value={seconds} label="sec" size="sm" />
            </div>
          </div>
        </FadeInUp>

        <FadeInUp delay={0.12}>
          <div className="relative rounded-[22px] bg-gradient-to-br from-[#7aaeff] via-[#d39bff] to-[#ffb35c] p-[2px] shadow-[0_10px_28px_rgba(124,58,237,0.14)]">
            <div className="rounded-[20px] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#c77bff] px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {back2school ? "✦ Premium lunar" : "✦ Premium anual"}
                </div>
                {back2school ? null : (
                <div className="inline-flex rounded-full bg-gray-100 p-0.5">
                  {(
                    [
                      { id: "year" as const, label: "Anual" },
                      { id: "month" as const, label: "Lunar" },
                      { id: "week" as const, label: "Săptămânal" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBillingInterval(opt.id)}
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
                )}
              </div>

              <div className="mt-4">
                {price.struck != null && (
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-medium text-gray-400 line-through">
                      {price.struck} {price.unit}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-bold",
                        isYear
                          ? "bg-[#FFE566] text-[#7A6000]"
                          : "bg-[#dcfce7] text-[#166534]",
                      )}
                    >
                      {isYear
                        ? `−${EARLYBIRD_SAVE_PERCENT}% earlybird`
                        : back2school
                          ? `−${BACK_TO_SCHOOL_SAVE_PERCENT}% prima lună`
                          : `−${LAUNCH_20_PERCENT}% până pe ${LAUNCH_20_DEADLINE_LABEL}`}
                    </span>
                  </div>
                )}
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="text-4xl font-black tracking-tight text-gray-900 sm:text-[2.75rem]">
                    {price.display}
                  </span>
                  <span className="text-base font-semibold text-gray-500">{price.unit}</span>
                </div>
                {isYear ? (
                  <p className="mt-1 text-sm font-semibold text-[#7C5CFC]">
                    Doar {EARLYBIRD_YEARLY_RON} RON pentru tot anul — vs mii de lei pe an la
                    meditații.
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-gray-400">{price.note}</p>
                )}
              </div>

              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {PARENT_PREMIUM_BULLETS.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <div className="mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7C5CFC] to-[#ffb35c]">
                      <Check className="h-2.5 w-2.5 text-white" />
                    </div>
                    <span className="text-xs leading-snug text-gray-600">{f}</span>
                  </li>
                ))}
              </ul>

              <FunnelCtaLink
                href={PARENT_LANDING_CTA_HREF}
                ctaId="parinti_pricing_enroll"
                placement="parinti_pricing"
                className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#c77bff] text-sm font-bold text-white shadow-[0_3px_0_#5B47D6] transition-[filter] duration-200 hover:brightness-110"
              >
                {back2school
                  ? `${PARENT_CTA_LABEL_ENROLL} · ${BACK_TO_SCHOOL_MONTHLY_RON} RON prima lună`
                  : `${PARENT_CTA_LABEL_ENROLL} · ${EARLYBIRD_YEARLY_RON} RON/an`}
              </FunnelCtaLink>
            </div>
          </div>
        </FadeInUp>
      </div>
    </section>
  )
}
