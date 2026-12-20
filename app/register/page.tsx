"use client"

import { GoogleIcon } from "@/components/onboarding/google-icon"
import { PhysicsOnboarding } from "@/components/onboarding/physics-onboarding"
import Image from "next/image"
import { Suspense, useEffect, useRef, useState, useTransition } from "react"
import { ChevronLeft, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import type { OAuthPopupResult } from "@/lib/oauth-popup"
import { OnboardingLessonOfferPhase } from "@/components/invata/onboarding-lesson-offer-phase"
import { OnboardingAccountStep } from "@/components/onboarding/onboarding-account-step"
import { OnboardingSubjectCards } from "@/components/onboarding/onboarding-subject-cards"
import {
  OnboardingGoalCards,
  OnboardingGradeCards,
} from "@/components/onboarding/onboarding-grade-goal-cards"
import { StudentTestimonialsStep } from "@/components/onboarding/student-testimonials-step"
import { LoadingVideoOverlay } from "@/components/loading-video-overlay"
import { signUpWithEmailPassword } from "@/lib/onboarding-email-signup"
import { trialSession } from "@/lib/dashboard-trial-session"
import { finalizeStudentOnboarding } from "@/lib/student-onboarding-complete"
import { tiktokPixel } from "@/lib/tiktok-pixel"
import { metaPixel } from "@/lib/meta-pixel"
import { CheckPreferences, PlanPreview } from "@/components/bac-check"
import { PLAN_KEY, parsePlan, readPendingResult, labels, type CheckPlan, type CheckResult } from "@/lib/bac-check"
import { STUDENT_STEP_NAMES, trackFunnelEvent } from "@/lib/funnel-analytics"
import { useOnboardingFunnel } from "@/hooks/use-onboarding-funnel"
import { supabase } from "@/lib/supabaseClient"
import {
  clampSelfGrade,
} from "@/lib/student-onboarding-plan"
import { getPostOnboardingDiscountStorageKey } from "@/hooks/use-post-onboarding-discount-window"
import {
  getPostOnboardingLearningPathItemHref,
} from "@/lib/supabase-learning-paths"
import { parseLearningPathItemHref } from "@/lib/learning-path-routes"
import { prefetchLearningPathItem } from "@/lib/learning-path-item-client-cache"
import { playOnboardingSelectSound } from "@/lib/onboarding-sounds"
import {
  canAccessStudentOnboarding,
  consumePostOnboardingRedirect,
  getDashboardPathForUserType,
  getOnboardingBlockedToast,
  isOnboardingSubjectId,
  OAUTH_ONBOARDING_PARAM,
  GUEST_DEMO_ONBOARDING_PARAM,
  CAMPAIGN_1LEU_ONBOARDING_PARAM,
  CAMPAIGN_1LEU_SUBJECT_OPTIONS,
  type OnboardingSubjectId,
  type GuestDemoStatus,
  markGuestDemoStarted,
  clearGuestDemo,
  getGuestDemoStatus,
} from "@/lib/onboarding"
import {
  endOnboardingLessonHandoff,
  startOnboardingLessonHandoff,
} from "@/lib/onboarding-lesson-handoff"

type SubjectOption = OnboardingSubjectId
type GradeOption = "9" | "10" | "11" | "12"
type DailyTimeOption = "15" | "30" | "60"
type LearningGoal = "clasa" | "bac"
type RegisterStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | "name" | "lesson_choice" | "offer"
type OnboardingDestination = "dashboard" | "lesson"
type PremiumOfferResume = "name" | "dashboard"

type CampaignSignup = "1leu"

type OnboardingState = {
  checkPlan?: CheckPlan | null
  checkStartedAt?: number
  step: RegisterStep
  subject: SubjectOption | null
  grade: GradeOption | null
  selfGrade: number | null
  targetGrade: number | null
  dailyTime: DailyTimeOption | null
  learningGoal: LearningGoal | null
  displayName: string
  awaitingPostAuth: boolean
  guestDemo: GuestDemoStatus | null
  campaignSignup: CampaignSignup | null
  offerResume: PremiumOfferResume | null
  offerSeen: boolean
}

const ACCOUNT_STEP = 9
const LEGACY_SPLASH_STEP = 10
const REGISTER_ONBOARDING_STORAGE_KEY = "planck_register_onboarding"
const ONBOARDING_AFTER_OAUTH_KEY = "planck_onboarding_after_oauth"

const defaultOnboardingState: OnboardingState = {
  step: 1,
  subject: null,
  grade: null,
  selfGrade: null,
  targetGrade: null,
  dailyTime: null,
  learningGoal: null,
  displayName: "",
  awaitingPostAuth: false,
  guestDemo: null,
  campaignSignup: null,
  offerResume: null,
  offerSeen: false,
}

const ONE_LEU_ALLOWED_STEPS = new Set<RegisterStep>([ACCOUNT_STEP, "name", 2, "lesson_choice"])
const ONE_LEU_SUBJECTS_WITHOUT_DEMO = new Set<SubjectOption>(["biologie", "chimie"])

const skips1LeuDemoPath = (subject: SubjectOption | null) =>
  subject != null && ONE_LEU_SUBJECTS_WITHOUT_DEMO.has(subject)

function prefetchDemoLessonHref(href: string, prefetchRoute: (href: string) => void) {
  prefetchRoute(href)
  const parsed = parseLearningPathItemHref(href)
  if (parsed) {
    prefetchLearningPathItem(parsed.chapterSlug, parsed.lessonSlug, parsed.itemIndex)
  }
}

const subjectHeadlines: Record<SubjectOption, string> = {
  matematica: "Excelent, construim raționament matematic pas cu pas.",
  fizica: "Perfect, facem fizica mai clară împreună.",
  informatica: "Excelent, construim logică de programator.",
  biologie: "Super, explorăm lumea vie împreună.",
  chimie: "Super, facem chimia mai clară împreună.",
}

const timeHeadlines: Record<DailyTimeOption, string> = {
  "15": "Puțin și zilnic bate maratonul.",
  "30": "30 de minute schimbă ritmul.",
  "60": "Ritm intens, progres accelerat.",
}

const mainCtaClassName =
  "inline-flex min-w-[200px] items-center justify-center rounded-full bg-[#2a2a2a] px-6 py-3 text-sm font-semibold text-[#f5f4f2] shadow-[0_4px_0_#050505] transition-[transform,box-shadow] hover:translate-y-1 hover:shadow-[0_1px_0_#050505] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-[0_4px_0_#050505]"

const choiceButtonClassName =
  "w-full rounded-full border px-5 py-3 text-left text-sm font-semibold transition-colors"

const isNumericStep = (step: RegisterStep): step is 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 =>
  typeof step === "number"

const sanitizeStep = (value: unknown): RegisterStep => {
  if (value === "name") return "name"
  if (value === "lesson_choice") return "lesson_choice"
  if (value === "offer") return "offer"
  if (value === 0 || value === "coming_soon") return 1
  if (typeof value === "number") {
    if (value === LEGACY_SPLASH_STEP) return "name"
    if (value >= 1 && value <= 9) return value as RegisterStep
  }
  return 1
}

const sanitizeGradeValue = (value: unknown): number | null => {
  if (typeof value !== "number" || !Number.isFinite(value)) return null
  return clampSelfGrade(value)
}

const sanitizeSubject = (value: unknown): SubjectOption | null =>
  isOnboardingSubjectId(value) ? value : null

const sanitizeGrade = (value: unknown): GradeOption | null =>
  value === "9" || value === "10" || value === "11" || value === "12" ? value : null

const sanitizeDailyTime = (value: unknown): DailyTimeOption | null =>
  value === "15" || value === "30" || value === "60" ? value : null

const sanitizeLearningGoal = (value: unknown): LearningGoal | null =>
  value === "clasa" || value === "bac" ? value : null

const sanitizeGuestDemo = (value: unknown): GuestDemoStatus | null =>
  value === "started" || value === "completed" ? value : null

const sanitizeCampaignSignup = (value: unknown): CampaignSignup | null =>
  value === "1leu" ? "1leu" : null

const sanitizeOfferResume = (value: unknown): PremiumOfferResume | null =>
  value === "name" || value === "dashboard" ? value : null

const sanitizeDisplayName = (value: unknown): string => {
  if (typeof value !== "string") return ""
  return value.trim().slice(0, 60)
}

const is1LeuAllowedStep = (step: RegisterStep) => ONE_LEU_ALLOWED_STEPS.has(step)

function AnimatedWords({
  text,
  className,
  startDelay = 0,
  as: Tag = "p",
}: {
  text: string
  className?: string
  startDelay?: number
  as?: "p" | "h1"
}) {
  const words = text.split(" ")

  return (
    <Tag className={className}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="inline-block opacity-0"
          style={{
            animation: "registerWordFade 420ms ease-out forwards",
            animationDelay: `${startDelay + index * 80}ms`,
          }}
        >
          {word}
          {index === words.length - 1 ? "" : "\u00A0"}
        </span>
      ))}
    </Tag>
  )
}

const STEP_ENTER_ANIM = "registerStepEnter 500ms ease-out forwards"
const STEP_POP_FROM_LEFT_ANIM = "registerStepPopFromLeft 420ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards"
const STEP_IMAGE_ANIM = "registerStepImageEnter 450ms ease-out forwards"
const STEP_BUTTON_ANIM = "registerStepButtonEnter 400ms ease-out forwards"
const LESSON_CHOICE_IMAGE_ANIM =
  "registerLessonChoiceImageEnter 700ms cubic-bezier(0.22, 1, 0.36, 1) forwards"

function StepHeadingWithIcon({
  children,
  subtitle,
  className,
  popFromLeft,
}: {
  children: React.ReactNode
  subtitle?: React.ReactNode
  className?: string
  popFromLeft?: boolean
}) {
  const headingText = typeof children === "string" ? children : String(children)
  const useWordByWord = !popFromLeft
  const headingClassName = "text-[25px] font-semibold leading-tight text-[#0f1115] sm:text-[32px]"

  return (
    <div className={`mb-5 flex items-start gap-3 sm:mb-7 sm:gap-5 ${className ?? ""}`}>
      <div
        className="-mt-0.5 flex-shrink-0 opacity-0"
        style={{ animation: STEP_IMAGE_ANIM }}
      >
        <Image
          src="/streak-icon.png"
          alt=""
          width={64}
          height={64}
          className="h-12 w-12 rounded-lg object-contain sm:h-16 sm:w-16"
        />
      </div>
      <div className="min-w-0 flex-1">
        {useWordByWord ? (
          <AnimatedWords
            as="h1"
            text={headingText}
            className={headingClassName}
            startDelay={80}
          />
        ) : (
          <h1
            key={headingText}
            className={`${headingClassName} opacity-0`}
            style={{ animation: STEP_POP_FROM_LEFT_ANIM, animationDelay: "0ms" }}
          >
            {children}
          </h1>
        )}
        {subtitle && (
          <p
            className="mt-2 text-[13px] text-[#666a73] opacity-0 sm:text-sm"
            style={{ animation: STEP_ENTER_ANIM, animationDelay: "180ms" }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  )
}

function ChoiceStepHeading({ children }: { children: string }) {
  return (
    <div className="mb-5 flex items-center justify-center gap-3 sm:mb-6 sm:gap-4">
      <Image
        src="/streak-icon.png"
        alt=""
        width={64}
        height={64}
        className="h-11 w-11 flex-shrink-0 rounded-lg object-contain sm:h-14 sm:w-14"
      />
      <h1 className="text-[1.35rem] font-bold leading-tight tracking-tight text-[#111111] sm:text-[2rem]">
        {children}
      </h1>
    </div>
  )
}

// Keep the dedicated campaign, completed demo and assessment hand-offs separate.
// Their query string can be removed after mounting, including during Google sign-in.
function RegisterPageContent() {
  const params = useSearchParams()
  const [special, setSpecial] = useState<boolean | null>(null)
  useEffect(() => {
    const source = params.get("onboarding")
    const explicit = source === CAMPAIGN_1LEU_ONBOARDING_PARAM ||
      source === GUEST_DEMO_ONBOARDING_PARAM || params.get("source") === "evaluare-bac"
    if (explicit) return setSpecial(true)
    if (special !== null) return
    try {
      const saved = JSON.parse(localStorage.getItem(REGISTER_ONBOARDING_STORAGE_KEY) || "{}")
      setSpecial(saved.campaignSignup === "1leu" || getGuestDemoStatus() === "completed" ||
        Boolean(saved.checkPlan && saved.awaitingPostAuth))
    } catch {
      setSpecial(false)
    }
  }, [params, special])
  if (special === null) return null
  return special ? <SpecialRegistration /> : <PhysicsOnboarding />
}

function SpecialRegistration() {
  const [checkResult, setCheckResult] = useState<CheckResult | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [welcomePhase, setWelcomePhase] = useState<"intro" | "final">("intro")
  const [onboardingState, setOnboardingState] = useState<OnboardingState>(() => {
    if (typeof window === "undefined") return defaultOnboardingState
    try {
      const onboarding = new URLSearchParams(window.location.search).get("onboarding")
      if (onboarding === CAMPAIGN_1LEU_ONBOARDING_PARAM) {
        return { ...defaultOnboardingState, step: ACCOUNT_STEP, campaignSignup: "1leu" }
      }
    } catch {
      // ignore
    }
    return defaultOnboardingState
  })
  const [oauthLoading, setOauthLoading] = useState<"google" | "email" | null>(null)
  const [displayName, setDisplayName] = useState("")
  const [nameSaving, setNameSaving] = useState(false)
  const [guestFirstItemHref, setGuestFirstItemHref] = useState<string | null>(null)
  // Set right after the name is saved successfully, while we resolve the redirect target and
  // navigate away: masks the brief "onboarding restarts" flash caused by the hydration effect
  // re-running (it clears onboardingState back to step 1) once `profile` refreshes with the new name.
  const [isFinalizing, setIsFinalizing] = useState(false)
  const leavingToLessonRef = useRef(false)
  const [isNameStepPending, startNameStepTransition] = useTransition()

  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, profile, profileSyncedUserId, userType, needsOnboarding, refreshProfile } = useAuth()

  const { markCompleted } = useOnboardingFunnel({
    flow: "student",
    step: onboardingState.step,
    stepName:
      checkResult && onboardingState.step === 2 ? "check_preferences" :
      checkResult && onboardingState.step === 7 ? "plan_preview" :
      onboardingState.campaignSignup === "1leu" && onboardingState.step === 2
        ? "subject"
        : (STUDENT_STEP_NAMES[String(onboardingState.step)] ?? String(onboardingState.step)),
    extra: {
      subject: onboardingState.subject,
      grade: onboardingState.grade,
      source: checkResult || onboardingState.checkPlan ? "evaluare-bac" : undefined,
    },
    enabled: hydrated,
  })

  const fromCheck = searchParams.get("source") === "evaluare-bac"
  const shouldForcePostAuthStep = searchParams.get("onboarding") === "1"
  const shouldForceOAuthOnboarding = searchParams.get("onboarding") === OAUTH_ONBOARDING_PARAM
  const shouldForceGuestSignup = searchParams.get("onboarding") === GUEST_DEMO_ONBOARDING_PARAM
  const shouldForce1LeuSignup = searchParams.get("onboarding") === CAMPAIGN_1LEU_ONBOARDING_PARAM

  useEffect(() => {
    const referralFromUrl = searchParams.get("ref")
    if (!referralFromUrl) return
    localStorage.setItem("planck_referral_code", referralFromUrl.toUpperCase())
  }, [searchParams])

  useEffect(() => {
    if (leavingToLessonRef.current || isFinalizing) return
    let parsedState = { ...defaultOnboardingState }
    const rawState = localStorage.getItem(REGISTER_ONBOARDING_STORAGE_KEY)
    if (rawState) {
      try {
        const decoded = JSON.parse(rawState) as Partial<OnboardingState>
        parsedState = {
          step: sanitizeStep(decoded.step),
          checkPlan: parsePlan(decoded.checkPlan),
          checkStartedAt: typeof decoded.checkStartedAt === "number" ? decoded.checkStartedAt : undefined,
          subject: sanitizeSubject(decoded.subject),
          grade: sanitizeGrade(decoded.grade),
          selfGrade: sanitizeGradeValue(decoded.selfGrade),
          targetGrade: sanitizeGradeValue(decoded.targetGrade),
          dailyTime: sanitizeDailyTime(decoded.dailyTime),
          learningGoal: sanitizeLearningGoal(decoded.learningGoal),
          displayName: sanitizeDisplayName(decoded.displayName),
          awaitingPostAuth: Boolean(decoded.awaitingPostAuth),
          guestDemo: sanitizeGuestDemo(decoded.guestDemo) ?? getGuestDemoStatus(),
          campaignSignup: sanitizeCampaignSignup(decoded.campaignSignup),
          offerResume: sanitizeOfferResume(decoded.offerResume),
          offerSeen: Boolean(decoded.offerSeen),
        }
      } catch {
        parsedState = { ...defaultOnboardingState }
      }
    }

    const pending = fromCheck && !user ? readPendingResult() : null
    setCheckResult(pending?.result ?? null)
    if (!pending && !user && parsedState.checkStartedAt && !parsedState.awaitingPostAuth &&
        !shouldForcePostAuthStep && !shouldForceOAuthOnboarding) {
      parsedState = { ...defaultOnboardingState }
    }
    if (pending && parsedState.checkStartedAt !== pending.startedAt) {
      clearGuestDemo()
      localStorage.removeItem(ONBOARDING_AFTER_OAUTH_KEY)
      parsedState = {
        ...defaultOnboardingState,
        checkStartedAt: pending.startedAt,
        step: 2,
        subject: pending.result.subject,
      }
    } else if (pending && !parsedState.awaitingPostAuth) {
      // Resume this tab's class/goal, plan preview or signup without replaying the quiz.
      if (!parsedState.checkPlan) parsedState.step = 2
    } else if (shouldForceOAuthOnboarding && user) {
      const oauthFromRegister =
        localStorage.getItem(ONBOARDING_AFTER_OAUTH_KEY) === "1" ||
        parsedState.awaitingPostAuth ||
        parsedState.step === "name"
      if (oauthFromRegister) {
        parsedState.step = "name"
        parsedState.awaitingPostAuth = false
      } else {
        parsedState.step = 2
        parsedState.awaitingPostAuth = false
      }
    } else if (shouldForce1LeuSignup || parsedState.campaignSignup === "1leu") {
      parsedState.campaignSignup = "1leu"
      parsedState.awaitingPostAuth = false
      if (!user) {
        parsedState.step = ACCOUNT_STEP
      } else if (!is1LeuAllowedStep(parsedState.step) || parsedState.step === ACCOUNT_STEP) {
        parsedState.step = "name"
      }
      if (user) {
        localStorage.removeItem(ONBOARDING_AFTER_OAUTH_KEY)
      }
      if (
        parsedState.subject &&
        !CAMPAIGN_1LEU_SUBJECT_OPTIONS.some((option) => option.id === parsedState.subject)
      ) {
        parsedState.subject = null
      }
    } else if (shouldForcePostAuthStep) {
      parsedState.step = "name"
      parsedState.awaitingPostAuth = true
    } else if (
      user &&
      (parsedState.awaitingPostAuth || localStorage.getItem(ONBOARDING_AFTER_OAUTH_KEY) === "1") &&
      parsedState.step !== "name" &&
      parsedState.step !== "offer"
    ) {
      const showGuestOffer =
        parsedState.guestDemo === "completed" &&
        parsedState.campaignSignup !== "1leu" &&
        !parsedState.offerSeen
      parsedState.step = showGuestOffer ? "offer" : "name"
      parsedState.offerResume = showGuestOffer ? "name" : parsedState.offerResume
      parsedState.offerSeen = showGuestOffer || parsedState.offerSeen
      parsedState.awaitingPostAuth = false
    } else if (
      !user &&
      (shouldForceGuestSignup || parsedState.guestDemo === "completed" || getGuestDemoStatus() === "completed")
    ) {
      parsedState.step = ACCOUNT_STEP
      parsedState.guestDemo = "completed"
      parsedState.awaitingPostAuth = false
    }

    const guestDemoInProgress =
      parsedState.guestDemo === "started" || parsedState.guestDemo === "completed"
    const wasInAccountCreationFlow =
      parsedState.step === ACCOUNT_STEP ||
      parsedState.step === "name" ||
      parsedState.step === "offer" ||
      parsedState.awaitingPostAuth
    if (
      !user &&
      wasInAccountCreationFlow &&
      !parsedState.awaitingPostAuth &&
      !(fromCheck && parsedState.checkPlan) &&
      !guestDemoInProgress &&
      parsedState.campaignSignup !== "1leu"
    ) {
      parsedState = { ...defaultOnboardingState }
      if (typeof window !== "undefined") {
        localStorage.removeItem(REGISTER_ONBOARDING_STORAGE_KEY)
        localStorage.removeItem(ONBOARDING_AFTER_OAUTH_KEY)
        clearGuestDemo()
      }
    }

    if (parsedState.campaignSignup || parsedState.guestDemo) {
      parsedState.checkPlan = null
      parsedState.checkStartedAt = undefined
    }
    if (parsedState.step === 5) parsedState.step = 6
    if (parsedState.step === 8) parsedState.step = ACCOUNT_STEP
    setOnboardingState(parsedState)
    setDisplayName(parsedState.displayName || profile?.name || profile?.nickname || "")
    setHydrated(true)
  }, [
    fromCheck,
    isFinalizing,
    profile?.name,
    profile?.nickname,
    shouldForceGuestSignup,
    shouldForce1LeuSignup,
    shouldForceOAuthOnboarding,
    shouldForcePostAuthStep,
    user,
  ])

  useEffect(() => {
    if (
      !shouldForcePostAuthStep &&
      !shouldForceOAuthOnboarding &&
      !shouldForceGuestSignup &&
      !shouldForce1LeuSignup
    ) {
      return
    }
    router.replace("/register")
  }, [
    router,
    shouldForce1LeuSignup,
    shouldForceGuestSignup,
    shouldForceOAuthOnboarding,
    shouldForcePostAuthStep,
  ])

  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem(REGISTER_ONBOARDING_STORAGE_KEY, JSON.stringify(onboardingState))
  }, [onboardingState, hydrated])

  useEffect(() => {
    if (onboardingState.step !== 1) return
    setWelcomePhase("intro")
    const timer = window.setTimeout(() => setWelcomePhase("final"), 3000)
    return () => window.clearTimeout(timer)
  }, [onboardingState.step])

  useEffect(() => {
    if (!hydrated || !user || profileSyncedUserId !== user.id) return

    if (!needsOnboarding) {
      if (!leavingToLessonRef.current && !isFinalizing) {
        router.replace(getDashboardPathForUserType(userType))
      }
      return
    }

    if (!canAccessStudentOnboarding(profile)) {
      const blockedToast = getOnboardingBlockedToast(userType, "student")
      toast({
        title: blockedToast.title,
        description: blockedToast.description,
        variant: "destructive",
      })
      router.replace(getDashboardPathForUserType(userType))
      return
    }

    const oauthFromRegister =
      onboardingState.awaitingPostAuth ||
      localStorage.getItem(ONBOARDING_AFTER_OAUTH_KEY) === "1"

    const isOnboardingFinalFlow =
      shouldForcePostAuthStep ||
      onboardingState.awaitingPostAuth ||
      oauthFromRegister ||
      onboardingState.step === "name" ||
      onboardingState.step === "lesson_choice" ||
      onboardingState.step === "offer"
    const isAuthenticatedOnboardingStep =
      onboardingState.step === 2 ||
      onboardingState.step === 3 ||
      onboardingState.step === 4 ||
      onboardingState.step === 5 ||
      onboardingState.step === 6 ||
      onboardingState.step === 7 ||
      onboardingState.step === ACCOUNT_STEP ||
      onboardingState.step === "name" ||
      onboardingState.step === "lesson_choice" ||
      onboardingState.step === "offer"

    const canLeaveNameOn1Leu =
      onboardingState.campaignSignup === "1leu" &&
      (onboardingState.step === 2 || onboardingState.step === "lesson_choice")

    if (oauthFromRegister && onboardingState.step === "name") {
      clearOAuthFlag()
      if (onboardingState.awaitingPostAuth) {
        setOnboardingState((prev) => ({ ...prev, awaitingPostAuth: false }))
        return
      }
    } else if (oauthFromRegister && onboardingState.step === "offer") {
      clearOAuthFlag()
      if (onboardingState.awaitingPostAuth) {
        setOnboardingState((prev) => ({ ...prev, awaitingPostAuth: false }))
        return
      }
    } else if (oauthFromRegister && canLeaveNameOn1Leu) {
      clearOAuthFlag()
      if (onboardingState.awaitingPostAuth) {
        setOnboardingState((prev) => ({ ...prev, awaitingPostAuth: false }))
        return
      }
    } else if (oauthFromRegister && onboardingState.step !== "name") {
      clearOAuthFlag()
      const showGuestOffer =
        onboardingState.guestDemo === "completed" &&
        onboardingState.campaignSignup !== "1leu" &&
        !onboardingState.offerSeen
      setOnboardingState((prev) => ({
        ...prev,
        step: showGuestOffer ? "offer" : "name",
        offerResume: showGuestOffer ? "name" : prev.offerResume,
        offerSeen: showGuestOffer || prev.offerSeen,
        awaitingPostAuth: false,
      }))
      return
    }

    if (
      onboardingState.campaignSignup === "1leu" &&
      !is1LeuAllowedStep(onboardingState.step)
    ) {
      setOnboardingState((prev) => ({
        ...prev,
        step: "name",
        awaitingPostAuth: false,
      }))
      return
    }

    if (needsOnboarding && !isOnboardingFinalFlow && !isAuthenticatedOnboardingStep) {
      setOnboardingState((prev) => ({ ...prev, step: 2 }))
    }
  }, [
    hydrated,
    isFinalizing,
    needsOnboarding,
    onboardingState.awaitingPostAuth,
    onboardingState.campaignSignup,
    onboardingState.step,
    profile,
    profileSyncedUserId,
    router,
    shouldForcePostAuthStep,
    toast,
    user,
    userType,
  ])

  useEffect(() => {
    if (!hydrated) return
    const prefetchForGuestAccount =
      onboardingState.step === ACCOUNT_STEP && onboardingState.campaignSignup !== "1leu"
    const prefetchForLessonChoice = onboardingState.step === "lesson_choice"
    const prefetchForNameStep =
      onboardingState.step === "name" && onboardingState.campaignSignup !== "1leu"
    if (!prefetchForGuestAccount && !prefetchForLessonChoice && !prefetchForNameStep) return
    let cancelled = false
    void (async () => {
      try {
        const href = await getPostOnboardingLearningPathItemHref(
          onboardingState.subject,
          onboardingState.grade,
        )
        if (!cancelled) {
          setGuestFirstItemHref(href)
          if (href) prefetchDemoLessonHref(href, (path) => router.prefetch(path))
        }
      } catch {
        if (!cancelled) setGuestFirstItemHref(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [
    hydrated,
    onboardingState.campaignSignup,
    onboardingState.grade,
    onboardingState.step,
    onboardingState.subject,
    router,
  ])

  const is1LeuSignup = onboardingState.campaignSignup === "1leu"
  const showProgressBar =
    !is1LeuSignup && isNumericStep(onboardingState.step) && onboardingState.step <= ACCOUNT_STEP
  const show1LeuBack =
    is1LeuSignup && (onboardingState.step === 2 || onboardingState.step === "lesson_choice")
  const showBackButton =
    show1LeuBack ||
    (!is1LeuSignup &&
      isNumericStep(onboardingState.step) &&
      onboardingState.step >= 2 &&
      (onboardingState.step <= 8 || onboardingState.step === ACCOUNT_STEP))
  const showBottomCta =
    !(checkResult && onboardingState.step === 2) &&
    isNumericStep(onboardingState.step) && onboardingState.step >= 1 && onboardingState.step <= 8
  const isTestimonialsStep = onboardingState.step === 7
  const isCardChoiceStep =
    onboardingState.step === 2 || onboardingState.step === 3 || onboardingState.step === 4
  const isOAuthOnboardingFlow =
    Boolean(user && needsOnboarding) &&
    !onboardingState.awaitingPostAuth &&
    onboardingState.step !== 7 &&
    onboardingState.step !== 8 &&
    onboardingState.step !== ACCOUNT_STEP

  const progressPercent =
    checkResult && onboardingState.step === 2 ? 40 :
    checkResult && onboardingState.step === 7 ? 75 :
    onboardingState.step === ACCOUNT_STEP
      ? 100
      : isNumericStep(onboardingState.step) && onboardingState.step <= 8
        ? (({ 1: 0, 2: 1, 3: 2, 4: 3, 5: 3, 6: 4, 7: 5, 8: 6 }[onboardingState.step] ?? 0) / 6) * 100
        : 0

  const continueLabel = onboardingState.step === 7
    ? checkResult ? "Creează cont gratuit și salvează planul" : "Salvează-ți progresul"
    : "Continuă"

  const isContinueDisabled =
    (onboardingState.step === 2 && (is1LeuSignup ? !onboardingState.subject : !onboardingState.grade)) ||
    (onboardingState.step === 3 && !onboardingState.subject) ||
    (onboardingState.step === 4 && !onboardingState.learningGoal) ||
    (onboardingState.step === 6 && !onboardingState.dailyTime)

  const setStep = (step: RegisterStep) =>
    setOnboardingState((prev) => ({
      ...prev,
      step,
    }))

  const handleBack = () => {
    if (nameSaving || isNameStepPending) return
    if (is1LeuSignup) {
      if (onboardingState.step === "lesson_choice") {
        setStep(2)
        return
      }
      if (onboardingState.step === 2) {
        setNameSaving(false)
        setStep("name")
      }
      return
    }
    if (!isNumericStep(onboardingState.step)) return
    if (onboardingState.step <= 1) return
    if (checkResult && onboardingState.step === 2) {
      router.replace("/evaluare-bac?subject=" + checkResult.subject)
      return
    }
    if (checkResult && onboardingState.step === 7) {
      setStep(2)
      return
    }
    if (onboardingState.step === ACCOUNT_STEP) {
      setStep(7)
      return
    }
    if (onboardingState.step === 6) {
      setStep(4)
      return
    }
    setStep((onboardingState.step - 1) as RegisterStep)
  }

  const handleContinue = () => {
    switch (onboardingState.step) {
      case 1:
        setStep(2)
        break
      case 2:
        if (is1LeuSignup) {
          if (!onboardingState.subject) {
            toast({
              title: "Alege o opțiune",
              description: "Selectează o materie ca să continuăm.",
              variant: "destructive",
            })
            return
          }
          tiktokPixel.trackCustomizeProduct({
            contents: [
              {
                content_id: onboardingState.subject,
                content_type: "product",
                content_name: subjectHeadlines[onboardingState.subject],
              },
            ],
            value: 0,
            currency: "RON",
          })
          if (skips1LeuDemoPath(onboardingState.subject)) {
            void completeStudentOnboarding("dashboard")
            break
          }
          setStep("lesson_choice")
          break
        }
        if (!onboardingState.grade) {
          toast({
            title: "Alege clasa",
            description: "Avem nevoie de clasă pentru a adapta parcursul.",
            variant: "destructive",
          })
          return
        }
        setStep(3)
        break
      case 3:
        if (!onboardingState.subject) {
          toast({
            title: "Alege o opțiune",
            description: "Selectează o materie ca să continuăm.",
            variant: "destructive",
          })
          return
        }
        tiktokPixel.trackCustomizeProduct({
          contents: [
            {
              content_id: onboardingState.subject,
              content_type: "product",
              content_name: subjectHeadlines[onboardingState.subject],
            },
          ],
          value: 0,
          currency: "RON",
        })
        setStep(4)
        break
      case 4:
        if (!onboardingState.learningGoal) {
          toast({
            title: "Alege motivul",
            description: "Spune-ne dacă înveți pentru clasă sau pentru bac.",
            variant: "destructive",
          })
          return
        }
        setStep(6)
        break
      case 5:
        setStep(6)
        break
      case 6:
        if (!onboardingState.dailyTime) {
          toast({
            title: "Alege timpul zilnic",
            description: "Doar un interval scurt ne ajută să-ți calibrăm ritmul.",
            variant: "destructive",
          })
          return
        }
        if (isOAuthOnboardingFlow) {
          setStep("name")
          break
        }
        setStep(7)
        break
      case 7:
        setStep(ACCOUNT_STEP)
        break
      case 8:
        setStep(ACCOUNT_STEP)
        break
      default:
        break
    }
  }

  const handleSubjectSelect = (subject: SubjectOption) => {
    playOnboardingSelectSound()
    setOnboardingState((prev) => ({
      ...prev,
      subject,
    }))
  }

  const handleGradeSelect = (grade: GradeOption) => {
    playOnboardingSelectSound()
    setOnboardingState((prev) => ({
      ...prev,
      grade,
    }))
  }

  const handleLearningGoalSelect = (learningGoal: LearningGoal) => {
    playOnboardingSelectSound()
    setOnboardingState((prev) => ({
      ...prev,
      learningGoal,
    }))
  }

  const handleDailyTimeSelect = (dailyTime: DailyTimeOption) => {
    playOnboardingSelectSound()
    setOnboardingState((prev) => ({
      ...prev,
      dailyTime,
    }))
  }

  const markStateForOAuthReturn = () => {
    const nextState: OnboardingState = {
      ...onboardingState,
      awaitingPostAuth: true,
    }
    localStorage.setItem(REGISTER_ONBOARDING_STORAGE_KEY, JSON.stringify(nextState))
    localStorage.setItem(ONBOARDING_AFTER_OAUTH_KEY, "1")
    setOnboardingState(nextState)
  }

  const clearOAuthFlag = () => localStorage.removeItem(ONBOARDING_AFTER_OAUTH_KEY)

  const handleTryWithoutAccount = async () => {
    markGuestDemoStarted()
    setOnboardingState((prev) => ({
      ...prev,
      guestDemo: "started",
    }))
    try {
      const target =
        guestFirstItemHref ??
        (await getPostOnboardingLearningPathItemHref(
          onboardingState.subject,
          onboardingState.grade,
        ))
      if (target) {
        router.push(target)
        return
      }
    } catch {
      // toast below
    }
    toast({
      title: "Nu am putut deschide lecția",
      description: "Încearcă din nou peste câteva secunde.",
      variant: "destructive",
    })
  }

  const handleGoHomeFromGuestSignup = () => {
    clearGuestDemo()
    localStorage.removeItem(REGISTER_ONBOARDING_STORAGE_KEY)
    localStorage.removeItem(ONBOARDING_AFTER_OAUTH_KEY)
    router.push("/")
  }

  const handleEmailSignup = async (email: string, password: string) => {
    setOauthLoading("email")
    markStateForOAuthReturn()

    const result = await signUpWithEmailPassword(email, password)
    if (!result.ok) {
      clearOAuthFlag()
      setOnboardingState((prev) => ({
        ...prev,
        step: ACCOUNT_STEP,
        awaitingPostAuth: false,
      }))
      toast({
        title: result.alreadyRegistered ? "Ai deja un cont" : "Nu am putut crea contul",
        description: result.message,
        variant: "destructive",
      })
    }
    setOauthLoading(null)
  }

  const handleGoogleOAuthStart = () => {
    setOauthLoading("google")
    markStateForOAuthReturn()
  }

  const handleGoogleOAuthResult = (result: OAuthPopupResult) => {
    if (result.cancelled) {
      clearOAuthFlag()
      setOauthLoading(null)
      setOnboardingState((prev) => ({
        ...prev,
        awaitingPostAuth: false,
      }))
      return
    }

    if (result.error) {
      clearOAuthFlag()
      setOnboardingState((prev) => ({
        ...prev,
        step: ACCOUNT_STEP,
        awaitingPostAuth: false,
      }))
      toast({
        title: "Eroare la autentificare cu Google",
        description: result.popupBlocked
          ? "Permite ferestrele pop-up pentru acest site, apoi încearcă din nou."
          : result.error.message,
        variant: "destructive",
      })
    }
    setOauthLoading(null)
  }

  const completeStudentOnboarding = async (destination: OnboardingDestination = "dashboard") => {
    if (!user) {
      toast({
        title: "Conectează-te mai întâi",
        description: "Pentru a salva numele, trebuie să fii autentificat.",
        variant: "destructive",
      })
      setStep(ACCOUNT_STEP)
      return
    }

    if (!canAccessStudentOnboarding(profile)) {
      const blockedToast = getOnboardingBlockedToast(userType, "student")
      toast({
        title: blockedToast.title,
        description: blockedToast.description,
        variant: "destructive",
      })
      router.replace(getDashboardPathForUserType(userType))
      return
    }

    const cleanName = displayName.trim() || onboardingState.displayName.trim()
    if (cleanName.length < 2) {
      toast({
        title: "Nume prea scurt",
        description: "Introdu un nume de cel puțin 2 caractere.",
        variant: "destructive",
      })
      return
    }

    if (
      destination === "dashboard" &&
      onboardingState.campaignSignup !== "1leu" &&
      onboardingState.step !== "offer" &&
      !onboardingState.offerSeen
    ) {
      setOnboardingState((prev) => ({
        ...prev,
        step: "offer",
        offerResume: "dashboard",
        offerSeen: true,
        awaitingPostAuth: false,
      }))
      return
    }

    setNameSaving(true)
    const keepLessonChoiceVisible =
      destination === "lesson" && onboardingState.campaignSignup === "1leu"
    if (destination === "lesson") {
      leavingToLessonRef.current = true
    }
    if (keepLessonChoiceVisible) {
      startOnboardingLessonHandoff()
    }

    if (onboardingState.checkPlan) {
      try {
        const saved = await supabase.auth.updateUser({ data: { [PLAN_KEY]: onboardingState.checkPlan } })
        if (saved.error) throw saved.error
      } catch {
        leavingToLessonRef.current = false
        setNameSaving(false)
        toast({ title: "Nu am putut salva planul", description: "Încearcă din nou.", variant: "destructive" })
        return
      }
    }

    const { error } = await finalizeStudentOnboarding(supabase, {
      userId: user.id,
      name: cleanName,
      subject: onboardingState.subject,
      schoolGrade: onboardingState.grade,
      selfGrade: onboardingState.selfGrade,
      targetGrade: onboardingState.targetGrade,
      dailyTime: onboardingState.dailyTime,
      learningGoal: onboardingState.learningGoal,
    })

    if (error) {
      leavingToLessonRef.current = false
      if (keepLessonChoiceVisible) endOnboardingLessonHandoff()
      toast({
        title: "Nu am putut salva numele",
        description: "Mai încearcă o dată, te rog.",
        variant: "destructive",
      })
      setNameSaving(false)
      return
    }

    trialSession(user).markSeen()
    const trackRegistration = () => {
      if (onboardingState.checkPlan) {
        try { sessionStorage.removeItem(PLAN_KEY) } catch { /* Already saved to the account. */ }
        trackFunnelEvent("signup_completed", { source: "evaluare-bac", subject: onboardingState.subject })
      }
      markCompleted({
        subject: onboardingState.subject,
        grade: onboardingState.grade,
      })
      const registrationParams = {
        contents: [
          {
            content_id: "account_elev",
            content_type: "product" as const,
            content_name: "Cont elev Planck",
          },
        ],
        value: 0,
        currency: "RON",
      }
      tiktokPixel.trackCompleteRegistration(registrationParams, user.id)
      metaPixel.trackCompleteRegistration(
        {
          content_ids: ["account_elev"],
          content_type: "product",
          content_name: "Cont elev Planck",
          value: 0,
          currency: "RON",
        },
        user.id,
      )
    }

    const persistCompletionLocally = () => {
      try {
        localStorage.setItem(getPostOnboardingDiscountStorageKey(user.id), String(Date.now()))
      } catch {
        // ignore
      }
    }

    const identifyPixels = async () => {
      await tiktokPixel.identify({
        email: user.email,
        phone: user.phone,
        externalId: user.id,
      })
      metaPixel.identify({
        email: user.email,
        phone: user.phone,
        externalId: user.id,
      })
    }

    if (destination === "lesson") {
      let target: string | null = guestFirstItemHref
      try {
        target =
          target ??
          (await getPostOnboardingLearningPathItemHref(
            onboardingState.subject,
            onboardingState.grade,
          ))
      } catch {
        target = null
      }

      if (target) {
        persistCompletionLocally()
        trackRegistration()
        consumePostOnboardingRedirect()
        localStorage.removeItem(REGISTER_ONBOARDING_STORAGE_KEY)
        localStorage.removeItem(ONBOARDING_AFTER_OAUTH_KEY)
        clearGuestDemo()
        prefetchDemoLessonHref(target, (path) => router.prefetch(path))
        void identifyPixels()
        void refreshProfile()
        router.push(target)
        return
      }

      if (keepLessonChoiceVisible) endOnboardingLessonHandoff()
      toast({
        title: "Nu am putut deschide lecția",
        description:
          onboardingState.campaignSignup === "1leu"
            ? "Te ducem la roată. Poți învârti de acolo."
            : onboardingState.subject === "fizica"
              ? "Te ducem la testul de început. Poți începe de acolo."
              : "Te ducem pe dashboard. Poți începe de acolo.",
        variant: "destructive",
      })
      leavingToLessonRef.current = false
    }

    // From here on we're committed to leaving this page: show the same loading screen as the
    // dashboard instead of the onboarding wizard while we refresh the profile and resolve the
    // redirect target (refreshProfile() below re-triggers the localStorage-hydration effect,
    // which would otherwise briefly reset onboardingState back to step 1).
    setIsFinalizing(true)

    localStorage.removeItem(REGISTER_ONBOARDING_STORAGE_KEY)
    localStorage.removeItem(ONBOARDING_AFTER_OAUTH_KEY)
    clearGuestDemo()
    persistCompletionLocally()

    await refreshProfile()
    await identifyPixels()
    trackRegistration()
    consumePostOnboardingRedirect()
    router.push(
      onboardingState.campaignSignup === "1leu"
        ? "/castiga"
        : onboardingState.subject === "fizica"
          ? "/test-initial"
          : "/dashboard",
    )
  }

  const handlePremiumOfferDecline = () => {
    if (onboardingState.offerResume === "name") {
      setOnboardingState((prev) => ({
        ...prev,
        step: "name",
        offerResume: null,
        awaitingPostAuth: false,
      }))
      return
    }
    void completeStudentOnboarding("dashboard")
  }

  useEffect(() => {
    if (!hydrated || !user || nameSaving || isFinalizing) return
    if (onboardingState.campaignSignup !== "1leu") return
    if (onboardingState.step !== "lesson_choice") return
    if (!skips1LeuDemoPath(onboardingState.subject)) return
    void completeStudentOnboarding("dashboard")
  }, [
    hydrated,
    isFinalizing,
    nameSaving,
    onboardingState.campaignSignup,
    onboardingState.step,
    onboardingState.subject,
    user,
  ])

  const handleNameSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanName = displayName.trim()
    if (cleanName.length < 2) {
      toast({
        title: "Nume prea scurt",
        description: "Introdu un nume de cel puțin 2 caractere.",
        variant: "destructive",
      })
      return
    }
    if (is1LeuSignup) {
      setNameSaving(true)
      clearOAuthFlag()
      startNameStepTransition(() => {
        setOnboardingState((prev) => ({
          ...prev,
          displayName: cleanName,
          awaitingPostAuth: false,
          step: 2,
        }))
        setNameSaving(false)
      })
      return
    }
    await completeStudentOnboarding(onboardingState.checkPlan ? "lesson" : "dashboard")
  }

  const renderStepContent = () => {
    if (!hydrated) {
      return (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
        </div>
      )
    }

    switch (onboardingState.step) {
      case 1:
        return (
          <div className="mx-auto max-w-[560px] text-center">
            {welcomePhase === "intro" ? (
              <div className="space-y-3">
                <AnimatedWords
                  text="Materia nu e grea."
                  className="text-[1.75rem] font-bold text-[#111111] sm:text-4xl"
                />
                <AnimatedWords
                  text="Doar n-ai avut unealta potrivită."
                  className="text-base font-semibold text-[#222222] sm:text-lg"
                  startDelay={850}
                />
              </div>
            ) : (
              <AnimatedWords
                text="Hai să vedem unde ești acum și să construim de acolo."
                className="text-[1.75rem] font-bold text-[#111111] sm:text-4xl"
              />
            )}
          </div>
        )

      case 2:
        if (checkResult) {
          return <CheckPreferences subject={checkResult.subject} previous={onboardingState.checkPlan}
            onContinue={(grade, goal) => {
              setOnboardingState(prev => ({
                ...prev, step: 7, subject: checkResult.subject, grade,
                learningGoal: goal === "bac" || goal === "clasa" ? goal : null,
                checkPlan: { ...checkResult, grade, goal },
              }))
              trackFunnelEvent("plan_preview_viewed", { subject: checkResult.subject, goal })
            }}
          />
        }
        if (is1LeuSignup) {
          return (
            <div className="mx-auto w-full max-w-[760px]">
              <ChoiceStepHeading>Ce materie vrei să înveți?</ChoiceStepHeading>
              <OnboardingSubjectCards
                selected={onboardingState.subject}
                onSelect={handleSubjectSelect}
              />
            </div>
          )
        }
        return (
          <div className="mx-auto w-full max-w-[920px]">
            <ChoiceStepHeading>În ce clasă ești?</ChoiceStepHeading>
            <OnboardingGradeCards selected={onboardingState.grade} onSelect={handleGradeSelect} />
          </div>
        )

      case 3:
        return (
          <div className="mx-auto w-full max-w-[760px]">
            <ChoiceStepHeading>Ce materie vrei să înveți?</ChoiceStepHeading>
            <OnboardingSubjectCards
              selected={onboardingState.subject}
              onSelect={handleSubjectSelect}
            />
          </div>
        )

      case 4:
        return (
          <div className="mx-auto w-full max-w-[760px]">
            <ChoiceStepHeading>De ce vrei să înveți?</ChoiceStepHeading>
            <OnboardingGoalCards
              selected={onboardingState.learningGoal}
              onSelect={handleLearningGoalSelect}
            />
          </div>
        )

      case 5:
        return null

      case 6:
        return (
          <div className="mx-auto w-full max-w-[520px]">
            <StepHeadingWithIcon
              popFromLeft={!!onboardingState.dailyTime}
              subtitle="Nu îți cerem mult. Chiar și 15 minute pe zi fac diferența."
            >
              {onboardingState.dailyTime ? timeHeadlines[onboardingState.dailyTime] : "Cât timp ai zilnic?"}
            </StepHeadingWithIcon>
            <div className="space-y-3">
              <button
                type="button"
                className={`${choiceButtonClassName} opacity-0 ${
                  onboardingState.dailyTime === "15"
                    ? "border-[#8043f0] bg-[#f4eeff] text-[#5f2fc3]"
                    : "border-[#ececef] bg-[#f8f8fb] text-[#101216] hover:bg-[#f2f2f6]"
                }`}
                style={{ animation: STEP_BUTTON_ANIM, animationDelay: "280ms" }}
                onClick={() => handleDailyTimeSelect("15")}
              >
                15 min
              </button>
              <button
                type="button"
                className={`${choiceButtonClassName} opacity-0 ${
                  onboardingState.dailyTime === "30"
                    ? "border-[#8043f0] bg-[#f4eeff] text-[#5f2fc3]"
                    : "border-[#ececef] bg-[#f8f8fb] text-[#101216] hover:bg-[#f2f2f6]"
                }`}
                style={{ animation: STEP_BUTTON_ANIM, animationDelay: "360ms" }}
                onClick={() => handleDailyTimeSelect("30")}
              >
                30 min
              </button>
              <button
                type="button"
                className={`${choiceButtonClassName} opacity-0 ${
                  onboardingState.dailyTime === "60"
                    ? "border-[#8043f0] bg-[#f4eeff] text-[#5f2fc3]"
                    : "border-[#ececef] bg-[#f8f8fb] text-[#101216] hover:bg-[#f2f2f6]"
                }`}
                style={{ animation: STEP_BUTTON_ANIM, animationDelay: "440ms" }}
                onClick={() => handleDailyTimeSelect("60")}
              >
                1h+
              </button>
            </div>
          </div>
        )

      case 7:
        if (checkResult && onboardingState.checkPlan) {
          return <div className="mx-auto w-full max-w-[520px]"><PlanPreview plan={onboardingState.checkPlan} /></div>
        }
        return <StudentTestimonialsStep />

      case 9: {
        return (
          <OnboardingAccountStep
            selfGrade={onboardingState.selfGrade ?? undefined}
            targetGrade={onboardingState.targetGrade ?? undefined}
            dailyTime={onboardingState.dailyTime}
            title={
              onboardingState.checkPlan ? "Salvează planul gratuit" : !is1LeuSignup && onboardingState.selfGrade == null ? "Ești gata să începi" : undefined
            }
            subtitle={
              onboardingState.checkPlan
                ? `${labels[onboardingState.checkPlan.subject]} · Clasa a ${onboardingState.checkPlan.grade}-a. După înscriere începi lecția introductivă și găsești planul în profil.`
                : !is1LeuSignup && onboardingState.selfGrade == null
                ? "Creează un cont ca să-ți păstrăm clasa, materia și ritmul."
                : undefined
            }
            oauthLoading={oauthLoading}
            onGoogleStart={is1LeuSignup ? undefined : handleGoogleOAuthStart}
            onGoogleResult={is1LeuSignup ? undefined : handleGoogleOAuthResult}
            onEmailSignup={handleEmailSignup}
            onTryWithoutAccount={is1LeuSignup || onboardingState.checkPlan ? undefined : handleTryWithoutAccount}
            onGoHome={handleGoHomeFromGuestSignup}
            variant={
              is1LeuSignup
                ? "email-only"
                : onboardingState.guestDemo === "completed"
                  ? "after-demo"
                  : "default"
            }
            googleIcon={is1LeuSignup ? undefined : <GoogleIcon />}
          />
        )
      }

      case "name": {
        const isNameButtonBusy = nameSaving || isNameStepPending
        return (
          <div className="mx-auto w-full max-w-[420px]">
            <div className="rounded-3xl border border-[#ececf1] bg-white p-7 shadow-[0_30px_70px_-45px_rgba(18,20,28,0.5)]">
              <h1 className="text-3xl font-semibold text-[#0f1115]">Cum te cheamă?</h1>
              <p className="mb-6 mt-2 text-sm text-[#666a73]">
                Așa te vor recunoaște colegii în timp ce înveți.
              </p>

              <form onSubmit={handleNameSubmit} className="space-y-4">
                <Input
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Numele tău"
                  maxLength={60}
                  disabled={isNameButtonBusy}
                  className="h-12 rounded-full border-[#d8dbe3] px-4 text-base text-[#101216] placeholder:text-[#9aa0ad] focus-visible:ring-[#8043f0]"
                />

                <button type="submit" disabled={isNameButtonBusy} className={`${mainCtaClassName} w-full`}>
                  {isNameButtonBusy ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {is1LeuSignup ? "Continuă" : "Salvăm..."}
                    </span>
                  ) : (
                    "Continuă"
                  )}
                </button>
              </form>
            </div>

            {is1LeuSignup ? (
            <button
              type="button"
              disabled={isNameButtonBusy}
              onClick={() => router.push("/castiga")}
              className="mt-4 w-full text-center text-sm font-medium text-[#666a73] transition-colors hover:text-[#101216] disabled:opacity-40"
            >
              {"Sau mergi direct la roată ->"}
            </button>
            ) : (
            <button
              type="button"
              disabled={isNameButtonBusy}
              onClick={() => void completeStudentOnboarding("dashboard")}
              className="mt-4 w-full text-center text-sm font-medium text-[#666a73] transition-colors hover:text-[#101216] disabled:opacity-40"
            >
              {"Sau mergi direct la dashboard ->"}
            </button>
            )}
          </div>
        )
      }

      case "lesson_choice":
        if (skips1LeuDemoPath(onboardingState.subject)) {
          return (
            <div className="flex items-center justify-center py-24">
              <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
            </div>
          )
        }
        return (
          <div className="mx-auto mt-16 w-full max-w-[420px] sm:mt-24">
            <div className="relative">
              <Image
                src="/images/exerseaza/pregatiri-icon.png"
                alt=""
                width={360}
                height={360}
                className="pointer-events-none absolute -top-[12rem] -right-4 z-0 h-72 w-72 select-none object-contain opacity-0 sm:-top-[14.5rem] sm:-right-8 sm:h-96 sm:w-96"
                style={{ animation: LESSON_CHOICE_IMAGE_ANIM, animationDelay: "520ms" }}
              />
              <div
                className="relative z-10 rounded-3xl border border-[#ececf1] bg-white p-7 opacity-0 shadow-[0_30px_70px_-45px_rgba(18,20,28,0.5)]"
                style={{ animation: STEP_ENTER_ANIM, animationDelay: "0ms" }}
              >
                <h1 className="text-3xl font-semibold text-[#0f1115]">Vrei să începi să înveți?</h1>
                <p className="mb-6 mt-2 text-sm text-[#666a73]">
                  Poți face primul traseu demo în aproximativ 2 minute, sau poți merge direct pe dashboard.
                </p>

                <button
                  type="button"
                  disabled={nameSaving}
                  onClick={() => void completeStudentOnboarding("lesson")}
                  className={`${mainCtaClassName} w-full`}
                >
                  {nameSaving ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Începe lecția demo (~2 min)
                    </span>
                  ) : (
                    "Începe lecția demo (~2 min)"
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={nameSaving}
              onClick={() => {
                if (is1LeuSignup) {
                  router.push("/castiga")
                } else {
                  void completeStudentOnboarding("dashboard")
                }
              }}
              className="mt-4 w-full text-center text-sm font-medium text-[#666a73] opacity-0 transition-colors hover:text-[#101216] disabled:opacity-40"
              style={{ animation: STEP_BUTTON_ANIM, animationDelay: "160ms" }}
            >
              {is1LeuSignup ? "Sau mergi direct la roată ->" : "Sau mergi direct la dashboard ->"}
            </button>
          </div>
        )

      default:
        return null
    }
  }

  if (isFinalizing) {
    return <LoadingVideoOverlay zIndex={500} />
  }

  if (onboardingState.step === "offer") {
    return <OnboardingLessonOfferPhase onDecline={handlePremiumOfferDecline} />
  }

  return (
    <div className="h-dvh w-full overflow-hidden bg-[#ffffff] sm:min-h-screen sm:h-auto sm:overflow-visible">
      <style jsx global>{`
        @keyframes registerWordFade {
          0% {
            opacity: 0;
            transform: translateY(12px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes registerStepEnter {
          0% {
            opacity: 0;
            transform: translateY(14px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes registerStepImageEnter {
          0% {
            opacity: 0;
            transform: translateX(-12px) scale(0.9);
          }
          100% {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        @keyframes registerStepButtonEnter {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes registerStepPopFromLeft {
          0% {
            opacity: 0;
            transform: translateX(-18px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        @keyframes registerLessonChoiceImageEnter {
          0% {
            opacity: 0;
            transform: translateY(36px) scale(0.88);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>

      <div className="mx-auto flex h-full w-full max-w-[1100px] flex-col sm:min-h-screen sm:h-auto">
        {(showProgressBar || show1LeuBack) && (
          <header className="w-full px-4 pb-1 pt-4 sm:px-8 sm:pt-7">
            <div className="mx-auto hidden w-full max-w-[520px] items-center gap-4 sm:flex">
              <div className="w-6">
                {showBackButton ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={nameSaving}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[#16181d] transition-colors hover:bg-[#f0f1f5] disabled:opacity-40"
                    aria-label="Înapoi"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              {showProgressBar ? (
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ebebef]">
                  <div
                    className="h-full rounded-full bg-[#8043f0] transition-[width] duration-500 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              ) : (
                <div className="flex-1" />
              )}
            </div>
            <div className="relative mx-auto flex w-full max-w-[520px] items-center justify-center sm:hidden">
              {showBackButton ? (
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={nameSaving}
                  className="absolute left-0 inline-flex h-7 w-7 items-center justify-center rounded-full text-[#16181d] transition-colors active:bg-[#f0f1f5] disabled:opacity-40"
                  aria-label="Înapoi"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              ) : null}
              {showProgressBar ? (
                <div className="h-1.5 w-[78%] overflow-hidden rounded-full bg-[#ebebef]">
                  <div
                    className="h-full rounded-full bg-[#8043f0] transition-[width] duration-500 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              ) : null}
            </div>
          </header>
        )}

        <main
          className={`flex min-h-0 flex-1 justify-center px-4 sm:px-6 ${
            checkResult && isTestimonialsStep
              ? "items-start overflow-y-auto pb-36 pt-5 sm:overflow-visible sm:pt-10"
              : isTestimonialsStep
              ? "items-center overflow-y-auto overflow-x-hidden pb-28 pt-2 sm:overflow-visible sm:pb-28 sm:pt-4"
              : isCardChoiceStep
                ? "items-center overflow-y-auto overflow-x-hidden pb-28 pt-0 sm:overflow-visible sm:pb-24 sm:pt-0"
              : showBottomCta
                ? "items-center overflow-y-auto overflow-x-hidden pb-28 pt-3 sm:items-center sm:overflow-visible sm:pb-28 sm:pt-8"
                : "items-center overflow-y-auto overflow-x-hidden py-4 sm:overflow-visible sm:py-8"
          }`}
        >
          <div
            className={
              isTestimonialsStep
                ? "flex w-full flex-1 flex-col items-center justify-center"
                : "flex w-full flex-col justify-center sm:block"
            }
          >
            {renderStepContent()}
          </div>
        </main>

        {showBottomCta && (
          <footer className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-white via-white to-transparent px-4 sm:px-6 pb-[calc(env(safe-area-inset-bottom)+14px)] sm:pb-6 pt-3 sm:pt-3">
            <div className="mx-auto flex max-w-[520px] justify-center">
              <button
                type="button"
                onClick={handleContinue}
                disabled={isContinueDisabled || nameSaving}
                className={`${mainCtaClassName} w-full sm:w-auto ${checkResult ? "!text-sm sm:!text-base" : ""}`}
              >
                {continueLabel}
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white">
          <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
        </div>
      }
    >
      <RegisterPageContent />
    </Suspense>
  )
}