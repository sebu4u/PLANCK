"use client"

import { DashboardTrial, useDashboardTrial } from "./dashboard-trial"
import { useTabFreshness } from "@/hooks/use-tab-freshness"
import { useCallback, useEffect, useRef, useState, useMemo } from "react"
import { useMobilePath } from "./free-mobile/mobile-path-context"
import { MobilePathMenu } from "./free-mobile/mobile-path-menu"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { useDailyLessonUsed } from "@/hooks/use-daily-lesson-used"
import { useSubscriptionPlan } from "@/hooks/use-subscription-plan"
import { supabase } from "@/lib/supabaseClient"
import { Navigation } from "@/components/navigation"
import { DashboardLoading } from "@/components/study-loading"
import { DashboardClientWrapper } from "@/components/dashboard/dashboard-client-wrapper"
import { DashboardSidebarProvider } from "@/components/dashboard/dashboard-sidebar-context"
import type { UserStats } from "@/lib/dashboard-data"
import { withDashboardItemReturn } from "@/lib/learning-path-item-return"
import {
  getLearningPathChapters,
  getLearningPathLessonsByChapterIds,
  getLastWorkedLearningPathChapterIdForUser,
  getLearningPathChapterDashboardSnapshot,
  getLearningPathResumeHrefForUser,
  type LearningPathChapter,
  type LearningPathLesson,
} from "@/lib/supabase-learning-paths"
import { withChapterIllustration, withLessonIllustration } from "@/lib/learning-path-images"
import type { DashboardPath } from "@/components/dashboard/free-mobile/student-current-path-card"
import { DesktopStudyDashboard } from "./desktop-study-dashboard"
import { FreeMobileDashboard } from "@/components/dashboard/free-mobile/free-mobile-dashboard"
import { PlanckPassDesktopShell } from "@/components/dashboard/free-mobile/planckpass-desktop-shell"
import { PlanckPassMobileShell } from "@/components/dashboard/free-mobile/planckpass-sheet"
import { WelcomeBackOverlay } from "@/components/dashboard/welcome-back-overlay"
import { PrizeWheelDashboardOverlay } from "@/components/prize-wheel/prize-wheel-dashboard-overlay"
import { DashboardUnusedPrizeNudge } from "@/components/prize-wheel/dashboard-unused-prize-nudge"
import { DashboardOpenWheelNudge } from "@/components/prize-wheel/dashboard-open-wheel-nudge"
import { FirstPathUnlockOverlay } from "@/components/dashboard/first-path-unlock-overlay"
import type { FirstPathChoice } from "@/lib/learning-path-keys"
import { useSocialProofTrigger } from "@/hooks/engagement/use-social-proof-trigger"
import { useProductGuideBlocking } from "@/components/product-guide/product-guide-blocking"
import { usePlanckPassIntro } from "@/components/planckpass/planckpass-season-intro-gate"
import { getDashboardPrimaryLearningPathSlug, practiceSubjectFromProfile } from "@/lib/practice-subject"
import type { DiagnosticRoadmap } from "@/lib/diagnostic/roadmap"
import {
  SUBJECT_CHANGE_CELEBRATION_COMPLETE_EVENT,
  type SubjectChangeCelebrationCompleteDetail,
} from "@/lib/subject-change-celebration"
import {
  clearLearningPathUnlocksStaleToken,
  PLANCK_PATH_KEYS_CHANGED_EVENT,
  readLearningPathUnlockEpoch,
  readLearningPathUnlocksStaleToken,
} from "@/lib/learning-path-key-events"
import {
  getPrizeWheelLiveRefreshDelay,
  getPrizeWheelOpenDismissedStorageKey,
  PRIZE_WHEEL_CAMPAIGN_START_AT,
} from "@/lib/prize-wheel/campaign"

export function DashboardAuth() {
  const router = useRouter()
  const { user, loading: authLoading, profile, isStudent, isAdmin, isDev, profileSyncedUserId } = useAuth()
  const { isPaid } = useSubscriptionPlan()
  const [giftOwner, setGiftOwner] = useState<string | null>(null)
  useEffect(() => {
    if (!isPaid || !user?.id || Date.now() > Date.parse("2027-02-01T00:00:00+02:00")) return
    const controller = new AbortController()
    void fetch("/api/cadou", { signal: controller.signal, cache: "no-store" })
      .then(res => res.ok ? res.json() : null)
      .then(data => setGiftOwner(data?.gifts?.some(Boolean) ? user.id : null))
      .catch(() => {})
    return () => controller.abort()
  }, [isPaid, user?.id])
  const dailyLessonUsed = useDailyLessonUsed(isStudent && !isPaid && !isAdmin && !isDev ? user?.id : undefined)
  const { setBlocked: setProductGuideBlocked } = useProductGuideBlocking()
  const { isOpen: showPlanckPassIntro, isPending: planckPassIntroPending } = usePlanckPassIntro()
  const dashboardRead = useTabFreshness(JSON.stringify([user?.id, profile?.grade, profile?.preferred_materie]))
  const roadmapRead = useTabFreshness(JSON.stringify([user?.id, isStudent, profile?.preferred_materie]))
  const keysRead = useTabFreshness(JSON.stringify([user?.id, isStudent]))
  const [firstPathGate, setFirstPathGate] = useState<"loading" | "open" | "closed">("loading")
  const holdDashboardOverlays = showPlanckPassIntro || planckPassIntroPending || firstPathGate !== "closed"
  const [loading, setLoading] = useState(true)
  const isInitialLoadRef = useRef(true)
  const isFetchingRef = useRef(false)
  const realtimeUpdateTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const [showWelcomeBack, setShowWelcomeBack] = useState(false)
  const [welcomeCtaLoading, setWelcomeCtaLoading] = useState(false)
  const { mobileSelection, setMobileSelection, setDashboardTitle } = useMobilePath()
  const [studyRoadmap, setStudyRoadmap] = useState<DiagnosticRoadmap | null | undefined>(undefined)
  const [showPrizeWheel, setShowPrizeWheel] = useState(false)
  const [showOpenWheelNudge, setShowOpenWheelNudge] = useState(false)
  const [unlimitedKeys, setUnlimitedKeys] = useState(false)
  const [firstPathChoices, setFirstPathChoices] = useState<FirstPathChoice[]>([])
  const [dashboardData, setDashboardData] = useState<{
    stats: UserStats
    dashboardLearningPaths: LearningPathChapter[]
    dashboardLessonsByChapter: Record<string, LearningPathLesson[]>
    dashboardStartHrefByChapter: Record<string, string>
    dashboardLevelByChapter: Record<string, number>
    dashboardHasStartedByChapter: Record<string, boolean>
    dashboardLessonProgressByChapter: Record<string, { completed: number; total: number }>
    pathCatalog: DashboardLearningPathsData["catalog"]
    dashboardPaths: DashboardPath[]
} | null>(null)

  const trial = useDashboardTrial(user?.id,
    !authLoading && profileSyncedUserId === user?.id && !!profile && isStudent && !isPaid && !isAdmin && !isDev &&
    !loading && !!dashboardData && studyRoadmap !== undefined && dailyLessonUsed !== null &&
    !holdDashboardOverlays && !showWelcomeBack && !showPrizeWheel,
  )

  useSocialProofTrigger({
    enabled:
      Boolean(user?.id) &&
      !authLoading &&
      !loading &&
      !trial.open &&
      !showWelcomeBack &&
      !showPrizeWheel &&
      !holdDashboardOverlays,
    solvedTotal: dashboardData?.stats.problems_solved_total,
  })

  useEffect(() => {
    if (authLoading) return
    if (!user || !isStudent) {
      setFirstPathGate("closed")
      return
    }

    if (keysRead.fresh() && !readLearningPathUnlocksStaleToken()) return
    let cancelled = false
    void fetch("/api/learning-path/keys", { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) return null
        return (await response.json()) as { needsFirstPathPick?: boolean; unlimitedKeys?: boolean; paths?: FirstPathChoice[] }
      })
      .then((data) => {
        if (cancelled) return
        if (data && !data.needsFirstPathPick) keysRead.complete()
        if (data?.needsFirstPathPick && data.paths && data.paths.length > 0) {
          setUnlimitedKeys(data.unlimitedKeys === true)
          setFirstPathChoices(data.paths)
          setFirstPathGate("open")
          return
        }
        setFirstPathGate("closed")
      })
      .catch(() => {
        if (!cancelled) setFirstPathGate("closed")
      })

    return () => {
      cancelled = true
    }
  }, [authLoading, isStudent, user?.id, keysRead])

  useEffect(() => {
    setProductGuideBlocked("welcome-back", showWelcomeBack || trial.open)
    setProductGuideBlocked("prize-wheel", showPrizeWheel)
    setProductGuideBlocked("first-path", firstPathGate === "open")
    return () => {
      setProductGuideBlocked("welcome-back", false)
      setProductGuideBlocked("prize-wheel", false)
      setProductGuideBlocked("first-path", false)
    }
  }, [
    setProductGuideBlocked,
    trial.open,
    showWelcomeBack,
    showPrizeWheel,
    firstPathGate,
  ])

  const refreshDashboardLearningPaths = useCallback(
    async (preferredMaterie: string | null | undefined) => {
      if (!user?.id) return

      const staleToken = readLearningPathUnlocksStaleToken()
      const unlockEpoch = readLearningPathUnlockEpoch()
      try {
        const learningPathsData = await fetchDashboardLearningPaths(user.id, preferredMaterie)
        if (
          readLearningPathUnlocksStaleToken() !== staleToken ||
          readLearningPathUnlockEpoch() !== unlockEpoch
        ) {
          return
        }
        const pathPatch = dashboardLearningPathPatch(learningPathsData)
        setDashboardData((prev) => {
          if (!prev) return prev
          return { ...prev, ...pathPatch }
        })
        patchDashboardLearningPathSessionCache(user.id, pathPatch)
        clearLearningPathUnlocksStaleToken(staleToken)
      } catch (error) {
        console.error("[dashboard] Failed to refresh learning paths after subject change:", error)
      }
    },
    [user?.id],
  )

  useEffect(() => {
    if (authLoading || !user?.id) return

    const refreshPaths = () => {
      void refreshDashboardLearningPaths(profile?.preferred_materie)
    }
    const refreshPathsIfUnlocksChanged = () => {
      if (document.hidden) return
      if (readLearningPathUnlocksStaleToken()) refreshPaths()
    }

    window.addEventListener(PLANCK_PATH_KEYS_CHANGED_EVENT, refreshPaths)
    window.addEventListener("pageshow", refreshPathsIfUnlocksChanged)
    document.addEventListener("visibilitychange", refreshPathsIfUnlocksChanged)

    return () => {
      window.removeEventListener(PLANCK_PATH_KEYS_CHANGED_EVENT, refreshPaths)
      window.removeEventListener("pageshow", refreshPathsIfUnlocksChanged)
      document.removeEventListener("visibilitychange", refreshPathsIfUnlocksChanged)
    }
  }, [authLoading, profile?.preferred_materie, refreshDashboardLearningPaths, user?.id])

  useEffect(() => {
    const handleSubjectChangeCelebrationComplete = (event: Event) => {
      const detail = (event as CustomEvent<SubjectChangeCelebrationCompleteDetail>).detail
      if (!detail?.to) return
      void refreshDashboardLearningPaths(detail.to)
    }

    window.addEventListener(
      SUBJECT_CHANGE_CELEBRATION_COMPLETE_EVENT,
      handleSubjectChangeCelebrationComplete,
    )

    return () => {
      window.removeEventListener(
        SUBJECT_CHANGE_CELEBRATION_COMPLETE_EVENT,
        handleSubjectChangeCelebrationComplete,
      )
    }
  }, [refreshDashboardLearningPaths])

  useEffect(() => {
    if (authLoading) return

    if (!user) {
      router.push('/')
      return
    }

    const fetchDashboardData = async () => {
      if (dashboardRead.fresh() && !readLearningPathUnlocksStaleToken()) {
        isInitialLoadRef.current = false
        return
      }
      // Prevent multiple simultaneous fetches
      if (isFetchingRef.current) return
      isFetchingRef.current = true

      try {
        // Check cache in dev mode
        const cacheKey = `dashboard_cache_v3_${user.id}`
        const cacheExpiry = 5 * 60 * 1000 // 5 minutes
        const isDev = process.env.NODE_ENV === 'development'

        const staleTokenAtStart = readLearningPathUnlocksStaleToken()
        const unlockEpochAtStart = readLearningPathUnlockEpoch()
        const unlocksChanged = Boolean(staleTokenAtStart)
        if (isDev && !unlocksChanged && typeof window !== 'undefined') {
          const cached = sessionStorage.getItem(cacheKey)
          if (cached) {
            const { data, timestamp } = JSON.parse(cached)
            if (data?.pathCatalog && data.dashboardPaths && Date.now() - timestamp < cacheExpiry) {
              setDashboardData(data)
              setLoading(false)
            }
          }
        }

        // Maintain the daily challenge without blocking the study dashboard.
        void supabase.rpc("ensure_daily_challenge_for_today").then(({ error }) => {
          if (error) console.warn("Daily challenge unavailable", error.message)
        })
        const [statsData, learningPathsData] = await Promise.all([
          fetchUserStats(user.id),
          fetchDashboardLearningPaths(user.id, profile?.preferred_materie),
        ])

        let freshLearningPaths = learningPathsData
        let staleToken = staleTokenAtStart
        let unlockEpoch = unlockEpochAtStart
        if (readLearningPathUnlockEpoch() !== unlockEpoch) {
          unlockEpoch = readLearningPathUnlockEpoch()
          staleToken = readLearningPathUnlocksStaleToken()
          freshLearningPaths = await fetchDashboardLearningPaths(user.id, profile?.preferred_materie)
        }
        const unlocksStillMatch =
          readLearningPathUnlockEpoch() === unlockEpoch &&
          readLearningPathUnlocksStaleToken() === staleToken

        // Set complete data all at once
        const completeData = {
          stats: statsData,
          ...dashboardLearningPathPatch(freshLearningPaths),
        }

        setDashboardData(completeData)
        if (unlocksStillMatch) {
          dashboardRead.complete()
          clearLearningPathUnlocksStaleToken(staleToken)
        } else {
          void refreshDashboardLearningPaths(profile?.preferred_materie)
        }

        // Cache in dev mode. Skip a snapshot that started before the latest unlock.
        if (isDev && unlocksStillMatch && typeof window !== 'undefined') {
          sessionStorage.setItem(cacheKey, JSON.stringify({
            data: completeData,
            timestamp: Date.now(),
          }))
        }

        // Only set loading to false after ALL data is loaded
        setLoading(false)
        isInitialLoadRef.current = false
        isFetchingRef.current = false
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
        setLoading(false)
        isInitialLoadRef.current = false
        isFetchingRef.current = false
      }
    }

    fetchDashboardData()

    // Subscribe to realtime updates for user_stats
    const statsChannel = supabase
      .channel(`user_stats_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'user_stats',
          filter: `user_id=eq.${user.id}`,
        },
        async (payload) => {
          // Ignore updates during initial load to prevent flickering
          if (isInitialLoadRef.current || isFetchingRef.current) return

          // Clear any pending timeout
          if (realtimeUpdateTimeoutRef.current) {
            clearTimeout(realtimeUpdateTimeoutRef.current)
          }

          // Debounce realtime updates to prevent rapid flickering
          realtimeUpdateTimeoutRef.current = setTimeout(async () => {
            try {
              const stats = await fetchUserStats(user.id)
              setDashboardData((prev) => prev ? { ...prev, stats } : prev)
            } catch (error) {
              // Silently handle errors in realtime updates to prevent unhandled errors
              console.warn('Error updating dashboard stats from realtime:', error)
              // Don't throw - allow dashboard to continue functioning
            }
          }, 500) // 500ms debounce
        }
      )
      .subscribe()

    // Cleanup subscriptions on unmount
    return () => {
      if (realtimeUpdateTimeoutRef.current) {
        clearTimeout(realtimeUpdateTimeoutRef.current)
      }
      supabase.removeChannel(statsChannel)
      isFetchingRef.current = false
      isInitialLoadRef.current = true
    }
  }, [user?.id, authLoading, router, profile?.grade, dashboardRead])

  const roadmapUser = useRef(user?.id)
  useEffect(() => {
    if (roadmapUser.current !== user?.id) setStudyRoadmap(undefined)
    roadmapUser.current = user?.id
  }, [user?.id])

  useEffect(() => {
    if (authLoading) return
    if (!user || profileSyncedUserId !== user.id) return

    let cancelled = false
    if (roadmapRead.fresh()) return
    void fetchStudyRoadmap(isStudent, profile?.preferred_materie).then((roadmap) => {
      if (!cancelled) {
        roadmapRead.complete()
        setStudyRoadmap(roadmap)
      }
    })

    return () => {
      cancelled = true
    }
  }, [authLoading, isStudent, profile?.preferred_materie, profileSyncedUserId, user?.id, roadmapRead])

  useEffect(() => {
    if (authLoading || loading || !dashboardData || !user || holdDashboardOverlays) return

    if (!isPaid) {
      setShowWelcomeBack(false)
      return
    }

    try {
      const lastVisitKey = `planck_last_dashboard_visit_${user.id}`
      const activityAckKey = `welcome_back_ack_activity_${user.id}`
      const today = new Date()
      const lastVisitRaw = localStorage.getItem(lastVisitKey)

      if (!lastVisitRaw) {
        localStorage.setItem(lastVisitKey, String(Date.now()))
        setShowWelcomeBack(false)
        return
      }

      const lastVisitDate = parseStoredDate(lastVisitRaw)
      const visitInactive = lastVisitDate ? getCalendarDayDiff(lastVisitDate, today) > 3 : false

      const lastActivityRaw = dashboardData.stats.last_activity_date
      const activityDate = parseIsoDateOnly(lastActivityRaw)
      const activityInactive = activityDate ? getCalendarDayDiff(activityDate, today) > 3 : false

      const acknowledgedActivity = localStorage.getItem(activityAckKey)
      const activitySuppressed =
        Boolean(lastActivityRaw) &&
        Boolean(acknowledgedActivity) &&
        lastActivityRaw === acknowledgedActivity

      setShowWelcomeBack(visitInactive || (activityInactive && !activitySuppressed))
    } catch {
      setShowWelcomeBack(false)
    }
  }, [authLoading, loading, dashboardData, user?.id, holdDashboardOverlays, isPaid])

  useEffect(() => {
    if (authLoading || loading || !dashboardData || !user || holdDashboardOverlays) return

    if (!isStudent) {
      return
    }

    let cancelled = false
    let timeoutId: number | undefined
    const userId = user.id

    const applyOpenState = (payload: {
      campaign?: { isLive?: boolean; endsAt?: string | null }
      user?: { isStudent?: boolean; prize?: unknown }
    }) => {
      const canPlay = Boolean(
        payload?.campaign?.isLive && payload?.user?.isStudent && !payload?.user?.prize,
      )
      if (!canPlay) return Boolean(payload?.campaign?.isLive)
      let dismissed = false
      try {
        dismissed = localStorage.getItem(getPrizeWheelOpenDismissedStorageKey(userId)) === "1"
      } catch {
        dismissed = false
      }
      if (dismissed) {
        setShowOpenWheelNudge(true)
      } else {
        setShowPrizeWheel(true)
      }
      return true
    }

    const loadPrizeWheel = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        const accessToken = sessionData.session?.access_token
        if (!accessToken) return null
        const response = await fetch("/api/prize-wheel", {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        if (!response.ok) return null
        return await response.json()
      } catch {
        return null
      }
    }

    const scheduleUntilLive = async () => {
      if (timeoutId != null) {
        window.clearTimeout(timeoutId)
        timeoutId = undefined
      }
      const payload = await loadPrizeWheel()
      if (cancelled) return
      if (payload && applyOpenState(payload)) return
      const delay = getPrizeWheelLiveRefreshDelay(payload?.campaign ?? null)
      if (delay == null) return
      timeoutId = window.setTimeout(() => {
        void scheduleUntilLive()
      }, delay)
    }

    void scheduleUntilLive()

    const onVisibility = () => {
      if (document.hidden) return
      if (Date.now() < PRIZE_WHEEL_CAMPAIGN_START_AT.getTime()) return
      void scheduleUntilLive()
    }
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      cancelled = true
      if (timeoutId != null) window.clearTimeout(timeoutId)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [authLoading, loading, dashboardData, user?.id, isStudent, holdDashboardOverlays])

  const persistWelcomeBackDismissState = () => {
    if (!user) return

    try {
      const lastVisitKey = `planck_last_dashboard_visit_${user.id}`
      const activityAckKey = `welcome_back_ack_activity_${user.id}`
      localStorage.setItem(lastVisitKey, String(Date.now()))

      const lastActivityDate = dashboardData?.stats.last_activity_date
      if (lastActivityDate) {
        localStorage.setItem(activityAckKey, lastActivityDate)
      } else {
        localStorage.removeItem(activityAckKey)
      }
    } catch {
      // Ignore storage errors silently
    }
  }

  const dismissWelcomeBack = () => {
    if (!user) {
      setShowWelcomeBack(false)
      return
    }

    persistWelcomeBackDismissState()
    setShowWelcomeBack(false)
  }

  const handleWelcomeCtaClick = async () => {
    if (welcomeCtaLoading || !user) return

    setWelcomeCtaLoading(true)
    try {
      const targetHref = withDashboardItemReturn(await getLearningPathResumeHrefForUser(user.id, supabase))
      persistWelcomeBackDismissState()
      router.prefetch(targetHref)
      router.push(targetHref)
      // Nu resetăm loading: overlay-ul rămâne până la navigare (unmount); la succes nu mai e nevoie de setState
    } catch {
      setWelcomeCtaLoading(false)
    }
  }

  // Memoize userData to prevent recreation on every render
  // Must be called before any conditional returns to follow Rules of Hooks
  const userData = useMemo(() => {
    if (!user) {
      return {
        id: '',
        email: '',
        avatar_url: undefined,
        username: undefined,
      }
    }
    return {
      id: user.id,
      email: user.email!,
      avatar_url: profile?.user_icon,
      username: profile?.nickname || profile?.name,
    }
  }, [user?.id, user?.email, profile?.user_icon, profile?.nickname, profile?.name])

  const profilePending = Boolean(user) && profileSyncedUserId !== user?.id
  const studyPlanPending = isStudent && studyRoadmap === undefined

  // Keep navigation available while the study plan loads.
  if (authLoading || profilePending || loading || !dashboardData || studyPlanPending || dailyLessonUsed === null) {
    return <DashboardLoading />
  }

  if (!user) return null

  const paths = dashboardData.dashboardPaths ?? []
  const accessible = paths.filter((path) => path.lessons.length && (isPaid || isAdmin || isDev || !path.locked))
  const selected = accessible.find(({ snapshot }) => snapshot.hasStarted && !snapshot.finished)
    ?? accessible.find(({ snapshot }) => snapshot.hasStarted)
    ?? accessible[0]
    ?? paths.find((path) => path.lessons.length)
  const activePath = selected ? { ...selected, locked: selected.locked && !isPaid && !isAdmin && !isDev } : null


  const availableChapters = dashboardData.pathCatalog
    .filter(entry => entry.unlocked || isAdmin || isDev)
    .map(entry => entry.chapter)
  const chosenPath = mobileSelection?.userId === user.id &&
    availableChapters.some(chapter => chapter.id === mobileSelection.path.chapter.id)
    ? paths.find(path => path.chapter.id === mobileSelection.path.chapter.id && path.lessons.length) ?? mobileSelection.path : null
  const displayedPath = chosenPath ?? activePath
  const displayedPlan = chosenPath ? null : studyRoadmap ?? null

  const pathMenuProps = {
    onSelect: (path: DashboardPath) => setMobileSelection({ userId: user.id, path }),
    title: displayedPlan?.current?.chapterTitle || displayedPath?.chapter.title || "Planul meu",
    userId: user.id,
    chapters: availableChapters,
    paths,
  }

  return (
    <DashboardSidebarProvider>
      <Navigation mobileStudyMenu={isStudent && (
        <MobilePathMenu
          onTitleChange={setDashboardTitle}
          {...pathMenuProps}
          avatar={profile?.user_icon}
        />
      )} />

      {/* Main Container - Fixed Height matching viewport minus header */}
      <div className="h-[100dvh] pt-16 overflow-hidden bg-[#ffffff] relative flex flex-row">
        <DashboardClientWrapper user={userData} />

        {/* Content Wrapper - takes remaining width */}
        <div className="flex-1 h-full transition-all duration-300 bg-[#ffffff] flex flex-col min-w-0">
          {/* Mobile — same FreeMobileDashboard hub for free + plus/premium */}
          <div data-insight-chapter={displayedPath?.chapter.id} className="m-0 flex flex-1 min-h-0 flex-col overflow-hidden bg-white md:hidden">
            <div className="flex-1 min-h-0 overflow-hidden overscroll-none bg-white">
              <main className="flex h-full min-h-0 flex-col overflow-hidden p-0 animate-fade-in-up">
                <div className="mx-auto flex h-full min-h-0 w-full flex-col">
                  <PlanckPassMobileShell>
                    <FreeMobileDashboard
                      dailyLessonUsed={dailyLessonUsed}
                      path={displayedPath}
                      rank={dashboardData.stats.rank}
                      problemsSolvedTotal={dashboardData.stats.problems_solved_total}
                      hideDiagnosticStart={
                        trial.open || firstPathGate !== "closed" || showPrizeWheel || showWelcomeBack || showOpenWheelNudge
                      }
                      studyRoadmap={displayedPlan}
                    />
                  </PlanckPassMobileShell>
                </div>
              </main>
            </div>
          </div>

          {/* Desktop — PlanckPass right panel (free + paid) */}
          <PlanckPassDesktopShell className="hidden md:flex flex-1 min-h-0 w-full">
            <DesktopStudyDashboard
              dailyLessonUsed={dailyLessonUsed}
              path={displayedPath}
              plan={displayedPlan}
              pathMenu={pathMenuProps}
              userId={user.id}
              profileGrade={profile?.grade}
              subject={practiceSubjectFromProfile(profile)}
              stats={dashboardData.stats}
              studentName={profile?.nickname || profile?.name || "Tu"}
              showPremium={!isPaid}
              hideDiagnostic={trial.open || firstPathGate !== "closed" || showPrizeWheel || showWelcomeBack || showOpenWheelNudge}
            />
          </PlanckPassDesktopShell>
        </div>
      </div>

      {giftOwner === user.id && isPaid && !holdDashboardOverlays && (
        <aside className="fixed bottom-24 left-1/2 z-50 flex w-max max-w-[94vw] -translate-x-1/2 items-center rounded-2xl bg-[#123e34] px-4 text-sm font-bold text-white shadow-xl md:bottom-8">
          <a className="py-4" href="/cadou">🎁 Ai o lună Premium de oferit →</a>
          <button className="ml-3 p-2" aria-label="Închide" onClick={() => setGiftOwner(null)}>×</button>
        </aside>
      )}
      {trial.open && <DashboardTrial userId={user.id} returning={trial.returning} onClose={trial.dismiss} />}

      {firstPathGate === "open" && firstPathChoices.length > 0 ? (
        <FirstPathUnlockOverlay paths={firstPathChoices} unlimitedKeys={unlimitedKeys} />
      ) : null}

      {showPrizeWheel ? (
        <PrizeWheelDashboardOverlay
          onClose={() => {
            setShowPrizeWheel(false)
            setShowOpenWheelNudge(true)
            if (user?.id) {
              try {
                localStorage.setItem(getPrizeWheelOpenDismissedStorageKey(user.id), "1")
              } catch {
                // ignore
              }
            }
          }}
        />
      ) : null}

      {showOpenWheelNudge && !showPrizeWheel ? <DashboardOpenWheelNudge /> : null}

      <DashboardUnusedPrizeNudge
        key={showPrizeWheel ? "hidden" : "visible"}
        hidden={trial.open || showPrizeWheel || showOpenWheelNudge}
      />

      {showWelcomeBack && isPaid ? (
        <WelcomeBackOverlay
          username={userData.username}
          onBackdropClick={dismissWelcomeBack}
          onCtaClick={handleWelcomeCtaClick}
          ctaLoading={welcomeCtaLoading}
        />
      ) : null}

    </DashboardSidebarProvider>
  )
}

async function fetchStudyRoadmap(
  student: boolean,
  preferredMaterie: string | null | undefined,
): Promise<DiagnosticRoadmap | null> {
  if (!student || preferredMaterie !== "fizica") return null

  try {
    const response = await fetch("/api/diagnostic/roadmap", { credentials: "same-origin" })
    if (!response.ok) return null
    const body = (await response.json()) as { roadmap?: DiagnosticRoadmap | null }
    const roadmap = body.roadmap ?? null
    if (!roadmap || roadmap.nodes.length === 0) return null
    return roadmap
  } catch {
    return null
  }
}

function parseStoredDate(value: string | null): Date | null {
  if (!value) return null

  const numeric = Number(value)
  if (Number.isFinite(numeric)) {
    const date = new Date(numeric)
    return Number.isNaN(date.getTime()) ? null : date
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number)
    if (!year || !month || !day) return null
    return new Date(year, month - 1, day)
  }

  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function parseIsoDateOnly(value: string | null): Date | null {
  if (!value) return null
  return parseStoredDate(value)
}

function getCalendarDayDiff(from: Date, to: Date): number {
  const fromMidnight = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const toMidnight = new Date(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.floor((toMidnight.getTime() - fromMidnight.getTime()) / 86400000)
}

// Helper functions for client-side data fetching
async function fetchUserStats(userId: string): Promise<UserStats> {
  const { data, error } = await supabase
    .from('user_stats')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error || !data) {
    return {
      elo: 520,
      rank: 'Bronze II',
      current_streak: 4,
      best_streak: 7,
      total_time_minutes: 12,
      problems_solved_today: 0,
      problems_solved_total: 0,
      last_activity_date: null,
    }
  }

  return data as UserStats
}

interface DashboardLearningPathsData {
  catalog: { chapter: LearningPathChapter; unlocked: boolean }[]
  chapters: LearningPathChapter[]
  lessonsByChapter: Record<string, LearningPathLesson[]>
  startHrefByChapterId: Record<string, string>
  levelByChapterId: Record<string, number>
  hasStartedByChapterId: Record<string, boolean>
  lessonProgressByChapterId: Record<string, { completed: number; total: number }>
  paths: DashboardPath[]
}

function dashboardLearningPathPatch(learningPathsData: DashboardLearningPathsData) {
  return {
    dashboardLearningPaths: learningPathsData.chapters,
    dashboardLessonsByChapter: learningPathsData.lessonsByChapter,
    dashboardStartHrefByChapter: learningPathsData.startHrefByChapterId,
    dashboardLevelByChapter: learningPathsData.levelByChapterId,
    dashboardHasStartedByChapter: learningPathsData.hasStartedByChapterId,
    dashboardLessonProgressByChapter: learningPathsData.lessonProgressByChapterId,
    pathCatalog: learningPathsData.catalog,
    dashboardPaths: learningPathsData.paths,
  }
}

function patchDashboardLearningPathSessionCache(
  userId: string,
  pathPatch: ReturnType<typeof dashboardLearningPathPatch>,
) {
  if (process.env.NODE_ENV !== "development" || typeof window === "undefined") return
  const cacheKey = `dashboard_cache_v3_${userId}`
  try {
    const raw = sessionStorage.getItem(cacheKey)
    if (!raw) return
    const parsed = JSON.parse(raw) as { data?: Record<string, unknown>; timestamp?: number }
    if (!parsed?.data) return
    sessionStorage.setItem(
      cacheKey,
      JSON.stringify({
        data: { ...parsed.data, ...pathPatch },
        timestamp: parsed.timestamp ?? Date.now(),
      }),
    )
  } catch {
    // Ignore storage errors.
  }
}

function findDashboardChapterBySlug(
  chapters: LearningPathChapter[],
  slug: string,
): LearningPathChapter | undefined {
  return (
    chapters.find((chapter) => chapter.slug === slug) ??
    chapters.find((chapter) => chapter.slug?.toLowerCase() === slug.toLowerCase())
  )
}

function selectDashboardLearningPathChapters(
  chapters: LearningPathChapter[],
  primarySlug: string | null,
): LearningPathChapter[] {
  const physicsSlugs = ["cinematica-punctului-material", "dinamica", "optica-geometrica"]
  const preferredSlugs = primarySlug ? [primarySlug, ...physicsSlugs] : physicsSlugs
  const picked: LearningPathChapter[] = []
  const pickedIds = new Set<string>()

  for (const slug of preferredSlugs) {
    const chapter = findDashboardChapterBySlug(chapters, slug)
    if (!chapter || pickedIds.has(chapter.id)) continue
    picked.push(chapter)
    pickedIds.add(chapter.id)
  }

  const titleMatchers = [
    /(cinematica|punctului material)/i,
    /dinamica/i,
    /optica/i,
  ]

  for (const matcher of titleMatchers) {
    if (picked.length >= 3) break
    const chapter = chapters.find(
      (item) => !pickedIds.has(item.id) && matcher.test(item.title)
    )
    if (!chapter) continue
    picked.push(chapter)
    pickedIds.add(chapter.id)
  }

  if (picked.length < 3) {
    for (const chapter of chapters) {
      if (pickedIds.has(chapter.id)) continue
      picked.push(chapter)
      pickedIds.add(chapter.id)
      if (picked.length >= 3) break
    }
  }

  return picked.slice(0, 3)
}

function orderDashboardLearningPathChapters(
  selectedChapters: LearningPathChapter[],
  allChapters: LearningPathChapter[],
  lastWorkedChapterId: string | null,
  primarySlug: string | null,
): LearningPathChapter[] {
  if (selectedChapters.length === 0) return selectedChapters

  const ordered: LearningPathChapter[] = []
  const usedIds = new Set<string>()

  const pushChapter = (chapter: LearningPathChapter | null | undefined) => {
    if (!chapter || usedIds.has(chapter.id)) return
    ordered.push(chapter)
    usedIds.add(chapter.id)
  }

  if (primarySlug) {
    pushChapter(
      findDashboardChapterBySlug(selectedChapters, primarySlug) ??
        findDashboardChapterBySlug(allChapters, primarySlug),
    )
  }

  if (lastWorkedChapterId) {
    pushChapter(
      selectedChapters.find((chapter) => chapter.id === lastWorkedChapterId) ??
        allChapters.find((chapter) => chapter.id === lastWorkedChapterId),
    )
  }

  for (const chapter of selectedChapters) {
    pushChapter(chapter)
    if (ordered.length >= 3) break
  }

  return ordered.slice(0, 3)
}

/** Unlocked paths stay first. A path the user already opened is included even if it was outside the preferred three. */
function prioritizeUnlockedDashboardChapters(
  selectedChapters: LearningPathChapter[],
  allChapters: LearningPathChapter[],
  unlockedIds: Set<string>,
): LearningPathChapter[] {
  if (unlockedIds.size === 0) return selectedChapters
  const unlocked = [
    ...selectedChapters.filter((chapter) => unlockedIds.has(chapter.id)),
    ...allChapters.filter(
      (chapter) =>
        unlockedIds.has(chapter.id) && !selectedChapters.some((selected) => selected.id === chapter.id),
    ),
  ]
  if (unlocked.length === 0) return selectedChapters
  const locked = selectedChapters.filter((chapter) => !unlockedIds.has(chapter.id))
  return [...unlocked, ...locked].slice(0, 3)
}

async function fetchDashboardLearningPaths(
  userId: string,
  preferredMaterie?: string | null,
): Promise<DashboardLearningPathsData> {
  const primarySlug = getDashboardPrimaryLearningPathSlug(preferredMaterie)
  const [chapters, lastWorkedChapterId, unlockRows] = await Promise.all([
    getLearningPathChapters(),
    getLastWorkedLearningPathChapterIdForUser(supabase, userId),
    supabase.from("user_learning_path_unlocks").select("chapter_id").eq("user_id", userId),
  ])
  const unlockedChapterIds = (unlockRows.data ?? [])
    .map((row) => (typeof row.chapter_id === "string" ? row.chapter_id : ""))
    .filter(Boolean)
  const selectedChapters = prioritizeUnlockedDashboardChapters(
    orderDashboardLearningPathChapters(
      selectDashboardLearningPathChapters(chapters, primarySlug),
      chapters,
      lastWorkedChapterId,
      primarySlug,
    ),
    chapters,
    new Set(unlockedChapterIds),
  )
  const lessonsByChapter: Record<string, LearningPathLesson[]> = {}
  const startHrefByChapterId: Record<string, string> = {}
  const levelByChapterId: Record<string, number> = {}
  const hasStartedByChapterId: Record<string, boolean> = {}
  const lessonProgressByChapterId: Record<string, { completed: number; total: number }> = {}
  const lessonsById = await getLearningPathLessonsByChapterIds(selectedChapters.map(({ id }) => id))
  const paths = await Promise.all(
    selectedChapters.map(async (chapter) => {
      const lessons = lessonsById[chapter.id] ?? []
      const snapshot = await getLearningPathChapterDashboardSnapshot(
        supabase,
        userId,
        chapter,
        lessons
      )
      lessonsByChapter[chapter.id] = snapshot.previewLessons
      startHrefByChapterId[chapter.id] = snapshot.resumeHref
      levelByChapterId[chapter.id] = snapshot.currentLevel
      hasStartedByChapterId[chapter.id] = snapshot.hasStarted
      lessonProgressByChapterId[chapter.id] = snapshot.currentLessonProgress
      return {
        chapter: withChapterIllustration(chapter),
        lessons: lessons.map(({ id, slug, title, image_url }) =>
          withLessonIllustration(chapter, { id, slug, title, image_url }),
        ),
        snapshot,
        locked: !unlockedChapterIds.includes(chapter.id),
      }
    })
  )

  return {
    catalog: chapters.map(chapter => ({
      chapter: withChapterIllustration(chapter),
      unlocked: unlockedChapterIds.includes(chapter.id),
    })),
    chapters: selectedChapters.map(withChapterIllustration),
    lessonsByChapter,
    startHrefByChapterId,
    levelByChapterId,
    hasStartedByChapterId,
    lessonProgressByChapterId,
    paths: paths.sort(
      (a, b) => Number(b.chapter.id === lastWorkedChapterId) - Number(a.chapter.id === lastWorkedChapterId),
    ),
  }
}
