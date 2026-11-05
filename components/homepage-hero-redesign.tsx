"use client"

import Image from "next/image"
import Link from "next/link"
import { FunnelCtaLink } from "@/components/funnel-cta-link"
import { type CSSProperties, useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { ArrowRight, Award, ShieldCheck, Star } from "lucide-react"
import { LiveStats } from "@/components/live-stats"
import { HomePageNavbar } from "@/components/homepage-navbar"
import {
  HOME_HERO_HEADLINE_GRADIENT,
  HOME_HERO_SUBTITLE,
  HOME_HERO_SUBTITLE_MOBILE,
} from "@/lib/platform-marketing"
import { GUARDIAN_ONBOARDING_PATH } from "@/lib/onboarding"

function BlackFridayPromoBanner() {
    const [compact, setCompact] = useState(false)
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    useEffect(() => {
        let rafId = 0
        const update = () => {
            const next = window.scrollY > 40
            setCompact((prev) => (prev === next ? prev : next))
        }
        const onScroll = () => {
            if (rafId) return
            rafId = requestAnimationFrame(() => {
                rafId = 0
                update()
            })
        }
        update()
        window.addEventListener("scroll", onScroll, { passive: true })
        return () => {
            window.removeEventListener("scroll", onScroll)
            if (rafId) cancelAnimationFrame(rafId)
        }
    }, [])

    const card = (
        <Link
            href="/pricing"
            aria-label="Black Friday: prima lună de Premium la 35 RON. Vezi prețurile."
            className={`relative mx-auto block w-full origin-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#3a3a44] via-[#16161c] to-black shadow-[0_10px_30px_rgba(15,23,42,0.18)] transition-[height,max-width,transform] duration-300 ease-out ${
                compact ? "h-[58px] max-w-2xl scale-[0.94] sm:h-[62px]" : "h-[72px] max-w-3xl scale-100 sm:h-[80px]"
            }`}
        >
            <div className="pointer-events-none absolute inset-0" aria-hidden>
                <span className="absolute left-[58%] top-[22%] h-1 w-1 rounded-full bg-[#c4b5fd] sm:left-[62%]" />
                <span className="absolute left-[68%] top-[72%] h-1.5 w-1.5 rounded-full bg-[#a78bfa]/80" />
                <span className="absolute left-[74%] top-[18%] h-0.5 w-0.5 rounded-full bg-violet-200" />
                <span className="absolute left-[64%] top-[48%] hidden h-px w-2.5 rotate-[24deg] bg-[#a78bfa] sm:block" />
                <span className="absolute right-[28%] top-[28%] h-3 w-3 rounded-full border border-[#c4b5fd]/70 sm:right-[32%]">
                    <span className="absolute -inset-x-1 top-1/2 h-px -translate-y-1/2 bg-[#c4b5fd]/80" />
                </span>
                <span className="absolute right-[22%] top-[68%] h-1.5 w-1.5 rounded-full bg-[#a78bfa] shadow-[0_0_10px_#a78bfa]" />
            </div>

            <div className="relative z-10 flex h-full max-w-[70%] flex-col justify-center px-4 sm:px-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#c4b5fd] sm:text-[11px]">
                    Black Friday · 6–13 noiembrie
                </p>
                <p className="mt-0.5 text-sm font-bold leading-snug text-white sm:text-base">
                    Prima lună de Premium la doar{" "}
                    <span className="text-[#ddd6fe]">35 RON</span>
                </p>
            </div>

            <img
                src="/images/exerseaza/pregatiri-icon.png"
                alt=""
                className="pointer-events-none absolute top-0 right-0 h-[142.86%] w-auto max-w-none select-none"
            />
        </Link>
    )

    const slotClass = compact ? "h-[58px] sm:h-[62px]" : "h-[72px] sm:h-[80px]"

    if (!mounted) {
        return <div className="h-[72px] sm:h-[80px]" aria-hidden />
    }

    return (
        <>
            <div className={`transition-[height] duration-300 ease-out ${slotClass}`} aria-hidden />
            {createPortal(
                <div
                    className={`fixed inset-x-0 z-50 px-4 transition-[top] duration-300 ease-out sm:px-6 lg:px-8 ${
                        compact ? "top-[4.25rem] sm:top-[4.75rem]" : "top-[6.15rem]"
                    }`}
                >
                    {card}
                </div>,
                document.body
            )}
        </>
    )
}

export function HomePageHeroRedesign() {
    return (
        <section
            id="hero-section"
            className="flex w-full flex-col bg-white min-h-[100dvh]"
        >
            <div className="relative h-24 shrink-0">
                <HomePageNavbar variant="light" />
            </div>

            <div className="relative z-10 flex flex-col px-4 pb-12 pt-2 sm:px-6 sm:pt-4 lg:px-8 lg:pb-16">
                <BlackFridayPromoBanner />

                <div className="mt-8 flex flex-col translate-y-[3px] sm:mt-10 lg:mt-12">
                    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2 lg:items-start lg:gap-x-16">
                        <div className="max-lg:contents lg:flex lg:flex-col lg:gap-6">
                            <div className="order-1 mx-auto flex w-full max-w-2xl flex-col text-left lg:mx-0 lg:max-w-2xl">
                                <LiveStats variant="light" centerOnMobile />

                                <h1 className="scroll-animate-fade-up mb-4 text-center text-3xl font-black leading-[1.08] tracking-tight text-gray-900 sm:mb-6 sm:text-4xl lg:text-left lg:text-5xl xl:text-6xl">
                                    Materia pe care nu ai{" "}
                                    <br className="hidden sm:block" />
                                    înțeles-o niciodată,{" "}
                                    <span className="bg-gradient-to-r from-[#9a7bff] via-[#c77bff] to-[#ffb56b] bg-clip-text text-transparent">
                                        {HOME_HERO_HEADLINE_GRADIENT}
                                    </span>
                                </h1>
                                <p className="scroll-animate-fade-up animate-delay-200 mb-6 text-center text-base leading-relaxed text-gray-600 sm:mb-8 sm:text-lg lg:mb-0 lg:hidden">
                                    {HOME_HERO_SUBTITLE_MOBILE}
                                </p>
                                <p className="scroll-animate-fade-up animate-delay-200 mb-6 hidden text-base leading-relaxed text-gray-600 sm:mb-8 sm:text-lg lg:mb-0 lg:block">
                                    {HOME_HERO_SUBTITLE}
                                </p>
                            </div>

                            <div className="scroll-animate-fade-up animate-delay-400 order-2 mx-auto flex w-full max-w-2xl flex-col items-center justify-center gap-3 lg:mx-0 lg:max-w-2xl lg:flex-row lg:flex-wrap lg:items-center lg:justify-start lg:gap-4">
                                <FunnelCtaLink
                                    href="/register"
                                    ctaId="home_hero_try_free"
                                    placement="home_hero"
                                    className="dashboard-start-glow box-border inline-flex h-11 w-full max-w-[260px] shrink-0 items-center justify-center rounded-full bg-[#7C5CFC] px-7 text-sm font-semibold text-white shadow-[0_3px_0_#5B47D6] transition-[filter] duration-200 hover:brightness-110 active:brightness-[0.98] lg:h-14 lg:max-w-none lg:w-auto lg:px-9 lg:text-base lg:shadow-[0_4px_0_#5B47D6]"
                                    style={{ "--start-glow-tint": "rgba(224, 215, 255, 0.88)" } as CSSProperties}
                                >
                                    <span className="relative z-10 inline-flex items-center gap-1.5 text-white lg:gap-2">
                                        Încearcă gratuit
                                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white lg:h-4 lg:w-4" aria-hidden />
                                    </span>
                                </FunnelCtaLink>

                                <FunnelCtaLink
                                    href={GUARDIAN_ONBOARDING_PATH}
                                    ctaId="home_hero_parents"
                                    placement="home_hero"
                                    className="box-border inline-flex h-12 w-full max-w-[260px] shrink-0 items-center justify-center rounded-full border border-gray-300 border-b-4 border-b-[#b8bcc4] bg-white px-7 text-sm font-semibold leading-snug text-gray-900 transition-[background-color,border-color] hover:bg-gray-50 hover:border-gray-400 hover:border-b-[#a8adb6] lg:h-[62px] lg:max-w-none lg:w-auto lg:border-b-[5px] lg:px-9 lg:text-base"
                                >
                                    Pentru părinți și profesori
                                </FunnelCtaLink>
                            </div>

                            <div className="order-3 w-full max-w-2xl pt-6 sm:pt-8 lg:order-3 lg:mx-0 lg:pt-5">
                                <div className="flex items-center gap-3">
                                    <div className="h-px flex-1 bg-gray-200" aria-hidden />
                                    <p className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500">
                                        Au încredere în noi
                                    </p>
                                    <div className="h-px flex-1 bg-gray-200" aria-hidden />
                                </div>

                                <p className="mt-3 text-center text-lg font-bold leading-snug text-gray-800 sm:text-xl">
                                    <span className="text-[#4F6EF7]">5000+</span>{" "}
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
                                        aria-label="Rating mediu 4,8 din 5 și peste 100 de recenzii verificate"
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
                                                    100+
                                                </p>
                                            </div>
                                            <p className="mt-1 text-[11px] text-gray-500 sm:text-xs">
                                                recenzii verificate
                                            </p>
                                        </div>
                                    </div>

                                    <Award
                                        className="hidden h-7 w-7 shrink-0 scale-x-[-1] text-[#F59E3A] sm:block"
                                        aria-hidden
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="hero-phone-enter scroll-animate-slide-up animate-delay-300 order-4 mx-auto flex w-full justify-center bg-white lg:order-none lg:col-start-2 lg:row-start-1 lg:mx-0 lg:-mt-16 lg:justify-end xl:-mt-20">
                            <Image
                                src="/hero-phone.png"
                                alt="Aplicația PLANCK pe telefon"
                                width={1080}
                                height={1920}
                                priority
                                className="h-auto w-[min(320px,85vw)] bg-white object-contain sm:w-[min(360px,80vw)] lg:w-[min(480px,42vw)]"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
