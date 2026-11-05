"use client"

import { useEffect, useRef, useState } from "react"
import { Star } from "lucide-react"
import {
  getStudentTestimonialsCopy,
  STUDENT_TESTIMONIALS,
  type StudentTestimonial,
} from "@/lib/student-testimonials"

const SWAP_MS = 5500
const EXIT_MS = 280
const ENTER_MS = 520
const ENTER_EASE = "cubic-bezier(0.34, 1.4, 0.64, 1)"

type CardPhase = "enter" | "idle" | "exit"

function usePrefersReducedMotion() {
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduceMotion(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])

  return reduceMotion
}

function StarRating({ rating }: { rating: StudentTestimonial["rating"] }) {
  const fullStars = Math.floor(rating)
  const hasHalf = rating % 1 !== 0

  return (
    <div className="flex items-center justify-center gap-0.5" role="img" aria-label={`${rating} din 5 stele`}>
      {Array.from({ length: 5 }, (_, index) => {
        const starIndex = index + 1
        const isFull = starIndex <= fullStars
        const isHalf = hasHalf && starIndex === fullStars + 1

        return (
          <span key={starIndex} className="relative h-4 w-4 shrink-0">
            <Star className="h-4 w-4 text-[#e5e7eb]" aria-hidden />
            {(isFull || isHalf) && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: isHalf ? "50%" : "100%" }}
              >
                <Star className="h-4 w-4 fill-[#f59e3a] text-[#f59e3a]" aria-hidden />
              </span>
            )}
          </span>
        )
      })}
    </div>
  )
}

export function StudentTestimonialsStep() {
  const copy = getStudentTestimonialsCopy()
  const reduceMotion = usePrefersReducedMotion()
  const [index, setIndex] = useState(0)
  const [cardPhase, setCardPhase] = useState<CardPhase>("enter")
  const exitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const enterTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const testimonial = STUDENT_TESTIMONIALS[index] ?? STUDENT_TESTIMONIALS[0]

  useEffect(() => {
    if (reduceMotion) {
      setCardPhase("idle")
      return
    }
    enterTimeoutRef.current = window.setTimeout(() => setCardPhase("idle"), ENTER_MS)
    return () => {
      if (enterTimeoutRef.current) window.clearTimeout(enterTimeoutRef.current)
    }
  }, [reduceMotion])

  useEffect(() => {
    if (STUDENT_TESTIMONIALS.length < 2) return

    const interval = window.setInterval(() => {
      if (reduceMotion) {
        setIndex((current) => (current + 1) % STUDENT_TESTIMONIALS.length)
        return
      }

      setCardPhase("exit")
      if (exitTimeoutRef.current) window.clearTimeout(exitTimeoutRef.current)
      exitTimeoutRef.current = window.setTimeout(() => {
        setIndex((current) => (current + 1) % STUDENT_TESTIMONIALS.length)
        setCardPhase("enter")
        if (enterTimeoutRef.current) window.clearTimeout(enterTimeoutRef.current)
        enterTimeoutRef.current = window.setTimeout(() => setCardPhase("idle"), ENTER_MS)
      }, EXIT_MS)
    }, SWAP_MS)

    return () => {
      window.clearInterval(interval)
      if (exitTimeoutRef.current) window.clearTimeout(exitTimeoutRef.current)
      if (enterTimeoutRef.current) window.clearTimeout(enterTimeoutRef.current)
    }
  }, [reduceMotion])

  const cardAnimation =
    reduceMotion || cardPhase === "idle"
      ? undefined
      : cardPhase === "exit"
        ? `onboardingReviewExit ${EXIT_MS}ms ease-in forwards`
        : `onboardingReviewEnter ${ENTER_MS}ms ${ENTER_EASE} forwards`

  if (!testimonial) return null

  return (
    <>
      <style>{`
        @keyframes onboardingReviewEnter {
          0% {
            opacity: 0;
            transform: translateY(22px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes onboardingReviewExit {
          0% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translateY(-14px) scale(0.98);
          }
        }
        @keyframes onboardingReviewHeadingEnter {
          0% {
            opacity: 0;
            transform: translateY(12px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>

      <div className="mx-auto flex w-full max-w-[560px] flex-col items-center justify-center text-center">
        <h1
          className="text-[22px] font-bold leading-tight tracking-tight text-[#111111] opacity-0 sm:text-[32px]"
          style={
            reduceMotion
              ? { opacity: 1 }
              : {
                  animation: `onboardingReviewHeadingEnter 480ms ${ENTER_EASE} forwards`,
                }
          }
        >
          {copy.title}
        </h1>
        <p
          className="mt-3 max-w-[460px] text-[13px] leading-relaxed text-[#666a73] opacity-0 sm:text-base"
          style={
            reduceMotion
              ? { opacity: 1 }
              : {
                  animation: `onboardingReviewHeadingEnter 480ms ${ENTER_EASE} 80ms forwards`,
                }
          }
        >
          {copy.subtitle}
        </p>

        <div
          className="relative mt-6 grid w-full min-h-[260px] place-items-center sm:mt-8"
          aria-live="polite"
        >
          <article
            key={testimonial.id}
            className="col-start-1 row-start-1 w-full max-w-[440px] rounded-[28px] border border-[#eceff3] px-5 py-6 will-change-transform sm:px-7 sm:py-8"
            style={{
              backgroundImage: "linear-gradient(145deg, #eef0f3 0%, #ffffff 68%)",
              animation: cardAnimation,
            }}
          >
            <StarRating rating={testimonial.rating} />
            <p className="mt-4 text-[15px] leading-relaxed text-[#374151] sm:text-base">
              „{testimonial.quote}"
            </p>
            <div className="mt-5">
              <p className="text-sm font-semibold text-[#111827]">{testimonial.name}</p>
              <p className="text-xs text-[#6b7280]">{testimonial.role}</p>
            </div>
          </article>
        </div>
      </div>
    </>
  )
}
