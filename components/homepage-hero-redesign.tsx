"use client"

import Link from "next/link"
import { ArrowRight, Award, ShieldCheck, Star } from "lucide-react"
import { LiveStats } from "@/components/live-stats"
import { HomePageNavbar } from "@/components/homepage-navbar"
import { HomePageScrollNavbar } from "@/components/homepage-scroll-navbar"
import Image from "next/image"
import { FunnelCtaLink } from "@/components/funnel-cta-link"
import { HOME_HERO_HEADLINE, HOME_HERO_SUBTITLE, TESTIMONIALS_COUNT } from "@/lib/platform-marketing"
import { GUARDIAN_ONBOARDING_PATH } from "@/lib/onboarding"
import { trackFunnelEvent } from "@/lib/funnel-analytics"

function HeroOnboardingLink() {
  return <FunnelCtaLink
    href="/register"
    ctaId="home_hero_onboarding"
    placement="home_hero"
    onClick={() => trackFunnelEvent("hero_cta_click")}
    className="mt-4 inline-flex min-h-12 w-full max-w-[18rem] items-center justify-center gap-2 rounded-xl border border-violet-700 bg-violet-600 px-5 text-sm font-semibold text-white shadow-[0_3px_0_#5b21b6] transition hover:bg-violet-700 active:translate-y-0.5 active:shadow-none md:mt-7 md:min-h-11 md:w-auto md:max-w-none md:text-base">
    Creează-mi planul de studiu <ArrowRight size={16} className="md:hidden" aria-hidden />
  </FunnelCtaLink>
}

export function HeroReviews() {
  return (
    <div className="mt-6 w-full">
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-gray-200" aria-hidden />
        <p className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500">
          Au încredere în noi
        </p>
        <div className="h-px flex-1 bg-gray-200" aria-hidden />
      </div>

      <p className="mt-3 text-center text-lg font-bold leading-snug text-gray-800 sm:text-xl">
        <span className="text-[#4F6EF7]">5.000+</span>{" "}
        elevi, părinți și profesori
      </p>

      <div className="mt-4 flex items-center justify-center gap-2 sm:gap-2.5">
        <Award
          className="hidden h-7 w-7 shrink-0 text-[#F59E3A] sm:block"
          aria-hidden
        />

        <div
          className="flex w-full max-w-[280px] overflow-hidden rounded-xl border border-amber-100 bg-white shadow-[0_6px_24px_rgba(15,23,42,0.06)] sm:max-w-[320px]"
          role="group"
          aria-label="Evaluări și testimoniale"
        >
          <div className="flex min-w-0 flex-1 flex-col items-center justify-center border-r border-gray-100 px-2.5 py-2.5 sm:px-3 sm:py-3">
            <div className="flex items-center gap-0.5" aria-hidden>
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  className="h-3 w-3 fill-[#F59E3A] text-[#F59E3A] sm:h-3.5 sm:w-3.5"
                />
              ))}
            </div>
            <p className="mt-1 text-lg font-bold text-[#4F6EF7] sm:text-xl">
              4,8/5
            </p>
            <p className="mt-0.5 text-[11px] text-gray-500 sm:text-xs">
              rating mediu
            </p>
          </div>

          <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-2.5 py-2.5 sm:px-3 sm:py-3">
            <div className="flex items-center gap-1">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-[#4F6EF7]"
                aria-hidden
              />
              <p className="text-lg font-bold text-[#4F6EF7] sm:text-xl">
                {TESTIMONIALS_COUNT}
              </p>
            </div>
            <p className="mt-1 text-[11px] text-gray-500 sm:text-xs">
              testimoniale
            </p>
          </div>
        </div>

        <Award
          className="hidden h-7 w-7 shrink-0 scale-x-[-1] text-[#F59E3A] sm:block"
          aria-hidden
        />
      </div>
    </div>
  )
}

export function HomePageHeroRedesign({ mobile }: { mobile: boolean }) {
  return (
    <section id="home-hero" className="relative bg-white">
      <div className="relative h-16 md:h-24">
        <HomePageNavbar physicsHome variant="light" barClassName="h-16 md:h-24" />
      </div>
      <HomePageScrollNavbar />
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 pt-8 sm:px-8 md:pt-6 lg:grid-cols-[1.08fr_1fr] lg:gap-16 lg:pt-0">
        <div className="mx-auto w-full min-w-0 max-w-xl [container-type:inline-size] text-center lg:mx-0 lg:self-start lg:pt-[clamp(44px,7vh,100px)] lg:text-left">
          <LiveStats variant="light" centerOnMobile instant placeholder compactOnMobile />
          <h1 className="mt-4 text-[min(10.5cqw,48px)] md:mt-6 md:text-[8.5cqw] font-black leading-[1.09] tracking-[-0.05em] text-[#19172d]">
            {mobile ? <>Sistemul ce<br />te ajută să iei</> : HOME_HERO_HEADLINE}<br />
            <span className="bg-gradient-to-r from-[#6843e9] via-[#944acb] to-[#dc6248] bg-clip-text text-transparent">10 în BAC la fizică</span>
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-base leading-6 text-zinc-600 max-md:text-balance md:mt-5 md:max-w-lg md:text-xl lg:mx-0">{HOME_HERO_SUBTITLE}</p>
          <HeroOnboardingLink />
          <p className="mt-3 text-sm font-medium text-zinc-700 max-md:text-balance md:mt-5">Personalizează-ți pregătirea în funcție de clasa și obiectivul tău.</p>
          <p className="mt-1 text-[13px] text-zinc-500 md:mt-2 md:text-sm">Fără card bancar</p>
          <Link href={GUARDIAN_ONBOARDING_PATH} className="mt-1 inline-block text-sm max-md:py-2 md:mt-5 font-semibold text-violet-700 hover:underline">
            Pentru părinți și profesori →
          </Link>
          {!mobile && <HeroReviews />}
        </div>
        {!mobile && (
          <div className="flex min-w-0 justify-center mt-2 lg:mt-0 lg:self-start">
            <Image
              src="/hero-phone.png"
              alt="Aplicația PLANCK pe telefon"
              width={1080}
              height={1920}
              priority
              sizes="(min-width: 1280px) 480px, (min-width: 1024px) 40vw, (min-width: 640px) 400px, 88vw"
              className="h-auto w-[min(360px,88vw)] max-w-none object-contain sm:w-[400px] lg:w-[min(480px,40vw)]"
            />
          </div>
        )}
      </div>
    </section>
  )
}
